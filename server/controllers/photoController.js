
// server/controllers/photoController.js
const { Photo, Album, Tag, PhotoTag, User, Favorite, Comment, Notification, AnalyticsEvent } = require('../models');
const storageConfig = require('../../config/cloudStorage');
const storageClient = storageConfig.storageClient;
const provider = storageConfig.provider || 'local';
const { addWatermark } = require('../middleware/watermark');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const aiTagGenerator = require('../utils/aiTags');
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs/promises');

// Get all photos (with pagination, filters)
exports.getAllPhotos = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, album, tag, search, sort = 'createdAt', order = 'DESC' } = req.query;
    const where = { privacy: 'public', status: 'approved' };
    if (album) where.albumId = album;

    const options = {
      where,
      include: [
        { model: User, attributes: ['id', 'username', 'avatar'] },
        { model: Album, attributes: ['id', 'title'] },
        { model: Tag, through: { attributes: [] } }
      ],
      order: [[sort, order]],
      offset: (page - 1) * limit,
      limit: parseInt(limit, 10),
      distinct: true,
    };

    if (tag) {
      options.include[2].where = { name: tag };
    }
    if (search) {
      options.where = {
        ...where,
        [Op.or]: [
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
        ],
      };
    }

    const { count, rows } = await Photo.findAndCountAll(options);

    const photos = rows.map((photo) => {
      const result = photo.toJSON();
      if (!result.url && result.filename) {
        result.url = result.filename;
      }
      
      // Convert to relative URLs to support proxying correctly
      if (result.filename && typeof result.filename === 'string' && result.filename.startsWith('http')) {
        try {
          const urlObj = new URL(result.filename);
          result.filename = urlObj.pathname + urlObj.search;
        } catch(e) {}
      }
      if (result.url && typeof result.url === 'string' && result.url.startsWith('http')) {
        try {
          const urlObj = new URL(result.url);
          result.url = urlObj.pathname + urlObj.search;
        } catch(e) {}
      }
      
      // Prefix with SERVER_URL in production
      const serverUrl = process.env.SERVER_URL ? process.env.SERVER_URL.replace(/\/$/, '') : '';
      if (serverUrl && result.filename && result.filename.startsWith('/')) {
        result.filename = `${serverUrl}${result.filename}`;
      }
      if (serverUrl && result.url && result.url.startsWith('/')) {
        result.url = `${serverUrl}${result.url}`;
      }
      
      return result;
    });

    res.json({ photos, total: count, page: parseInt(page, 10), pages: Math.ceil(count / limit) });
  } catch (err) { next(err); }
};

// Get single photo with metadata, comments, etc.
exports.getPhoto = async (req, res, next) => {
  try {
    const photo = await Photo.findByPk(req.params.id, {
      include: [
        { model: User, attributes: ['id', 'username', 'avatar'] },
        { model: Album, attributes: ['id', 'title'] },
        { model: Tag, through: { attributes: [] } },
        { model: Comment, include: [User], order: [['createdAt', 'DESC']] },
      ]
    });
    if (!photo) return res.status(404).json({ error: 'Photo not found' });
    // Increment view count
    photo.views += 1;
    await photo.save();
    // Track analytics
    await AnalyticsEvent.create({ event: 'view', photoId: photo.id, userId: req.user?.id });

    const result = photo.toJSON();
    if (result.filename && typeof result.filename === 'string' && result.filename.startsWith('http')) {
      try {
        const urlObj = new URL(result.filename);
        result.filename = urlObj.pathname + urlObj.search;
      } catch(e) {}
    }
    if (result.url && typeof result.url === 'string' && result.url.startsWith('http')) {
      try {
        const urlObj = new URL(result.url);
        result.url = urlObj.pathname + urlObj.search;
      } catch(e) {}
    }

    const serverUrl = process.env.SERVER_URL ? process.env.SERVER_URL.replace(/\/$/, '') : '';
    if (serverUrl && result.filename && result.filename.startsWith('/')) {
      result.filename = `${serverUrl}${result.filename}`;
    }
    if (serverUrl && result.url && result.url.startsWith('/')) {
      result.url = `${serverUrl}${result.url}`;
    }

    res.json(result);
  } catch (err) { next(err); }
};

// Upload photo (bulk supported)
exports.uploadPhoto = async (req, res, next) => {
  try {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: 'No files uploaded' });

    const { title, description, tags, albumId, privacy } = req.body;
    const uploadedPhotos = [];
    const baseUrl = process.env.SERVER_URL || process.env.API_URL || 'http://localhost:5000';
    const uploadsFolder = path.join(__dirname, '..', '..', 'uploads');
    await fs.mkdir(uploadsFolder, { recursive: true });

    const normalizeTags = (value) => {
      if (!value) return [];
      if (Array.isArray(value)) return value.map((item) => item.trim()).filter(Boolean);
      try {
        return JSON.parse(value);
      } catch {
        return value.split(',').map((item) => item.trim()).filter(Boolean);
      }
    };

    for (const file of files) {
      const imageBuffer = file.buffer;
      const metadata = await sharp(imageBuffer).metadata();
      const watermarkedBuffer = privacy === 'public' ? await addWatermark(imageBuffer) : imageBuffer;
      const key = `photos/${uuidv4()}-${file.originalname}`;
      let fileUrl = key;

      if (provider === 'aws') {
        const { PutObjectCommand } = require('@aws-sdk/client-s3');
        await storageClient.send(new PutObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: key,
          Body: watermarkedBuffer,
          ContentType: file.mimetype,
        }));
        fileUrl = process.env.AWS_S3_BASE_URL ? `${process.env.AWS_S3_BASE_URL}/${key}` : key;
      } else if (provider === 'azure') {
        const containerClient = storageClient.getContainerClient(process.env.AZURE_CONTAINER);
        const blockBlobClient = containerClient.getBlockBlobClient(key);
        await blockBlobClient.uploadData(watermarkedBuffer);
        fileUrl = process.env.AZURE_BASE_URL ? `${process.env.AZURE_BASE_URL}/${key}` : key;
      } else if (provider === 'gcp') {
        const bucket = storageClient.bucket(process.env.GCP_BUCKET);
        const blob = bucket.file(key);
        await blob.save(watermarkedBuffer, { contentType: file.mimetype });
        fileUrl = process.env.GCP_BASE_URL ? `${process.env.GCP_BASE_URL}/${key}` : key;
      } else {
        const destination = path.join(uploadsFolder, key);
        await fs.mkdir(path.dirname(destination), { recursive: true });
        await sharp(watermarkedBuffer).toFile(destination);
        fileUrl = `/uploads/${key.replace(/\\/g, '/')}`;
      }

      const parsedTags = normalizeTags(tags);
      const photo = await Photo.create({
        title: title || file.originalname,
        description,
        filename: fileUrl,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        width: metadata.width,
        height: metadata.height,
        tags: parsedTags,
        privacy: privacy || 'public',
        status: 'approved',
        userId: req.user.id,
        albumId: albumId || null,
        watermarked: privacy === 'public',
        imageData: watermarkedBuffer,
      });

      if (!provider || provider === 'local') {
        photo.filename = `/api/photos/image/${photo.id}`;
        await photo.save();
      }

      if (parsedTags.length > 0) {
        for (const tagName of parsedTags) {
          const [tag] = await Tag.findOrCreate({ where: { name: tagName } });
          await PhotoTag.create({ photoId: photo.id, tagId: tag.id });
        }
      }

      const aiTags = await aiTagGenerator(imageBuffer);
      if (aiTags.length > 0) {
        const combinedTags = [...new Set([...(photo.tags || []), ...aiTags])];
        photo.tags = combinedTags;
        await photo.save();
        for (const tagName of aiTags) {
          const [tag] = await Tag.findOrCreate({ where: { name: tagName } });
          await PhotoTag.findOrCreate({ where: { photoId: photo.id, tagId: tag.id } });
        }
      }

      await User.increment({ storageUsed: file.size }, { where: { id: req.user.id } });

      try {
        const admin = await User.findOne({ where: { role: 'admin' }, order: [['id', 'ASC']] });
        const notifyUserId = admin ? admin.id : req.user.id;
        await Notification.create({
          userId: notifyUserId,
          type: 'upload_approved',
          message: `New photo uploaded by ${req.user.username}: ${photo.title}`,
          relatedPhotoId: photo.id,
        });
      } catch (notifyErr) {
        console.warn('Upload notification skipped:', notifyErr.message);
      }

      uploadedPhotos.push(photo);
    }

    res.status(201).json(uploadedPhotos);
  } catch (err) { next(err); }
};

// Download photo (with resolution option)
exports.downloadPhoto = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { resolution = 'original' } = req.query; // 'small', 'medium', 'large', 'original'
    const photo = await Photo.findByPk(id);
    if (!photo) return res.status(404).json({ error: 'Photo not found' });
    // Retrieve from cloud and optionally resize
    // ... cloud retrieval logic
    // Increment download count
    photo.downloads += 1;
    await photo.save();
    await AnalyticsEvent.create({ event: 'download', photoId: photo.id, userId: req.user?.id });
    res.redirect(`/cdn/${photo.filename}?size=${resolution}`); // CDN URL
  } catch (err) { next(err); }
};

exports.deletePhoto = async (req, res, next) => {
  try {
    const { id } = req.params;
    const photo = await Photo.findByPk(id);
    if (!photo) return res.status(404).json({ error: 'Photo not found' });
    if (String(photo.userId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this photo' });
    }

    const uploadsFolder = path.join(__dirname, '..', '..', 'uploads');
    if (!provider || provider === 'local') {
      const uploadKey = photo.filename.includes('/uploads/')
        ? photo.filename.split('/uploads/').pop()
        : photo.filename;
      if (uploadKey) {
        const destination = path.join(uploadsFolder, uploadKey);
        await fs.unlink(destination).catch(() => null);
      }
    } else if (provider === 'aws') {
      const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
      const key = photo.filename.split('/').slice(-1)[0];
      await storageClient.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key })).catch(() => null);
    } else if (provider === 'azure') {
      const containerClient = storageClient.getContainerClient(process.env.AZURE_CONTAINER);
      const key = photo.filename.split('/').slice(-1)[0];
      const blockBlobClient = containerClient.getBlockBlobClient(key);
      await blockBlobClient.deleteIfExists().catch(() => null);
    } else if (provider === 'gcp') {
      const key = photo.filename.split('/').slice(-1)[0];
      const bucket = storageClient.bucket(process.env.GCP_BUCKET);
      await bucket.file(key).delete().catch(() => null);
    }

    if (photo.size) {
      await User.decrement({ storageUsed: photo.size }, { where: { id: photo.userId } });
    }
    await photo.destroy();
    res.json({ success: true, message: 'Photo deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// Serve Image directly from database
exports.serveImage = async (req, res, next) => {
  try {
    const photo = await Photo.unscoped().findByPk(req.params.id, {
      attributes: ['imageData', 'mimeType']
    });
    
    if (!photo || !photo.imageData) {
      return res.status(404).send('Image not found');
    }
    
    res.set('Content-Type', photo.mimeType || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=31557600');
    res.send(photo.imageData);
  } catch (err) {
    next(err);
  }
};

// ... other CRUD operations (update, delete) similar pattern