
// server/controllers/adminController.js (includes analytics)
const { User, Photo, Album, AnalyticsEvent, Notification, sequelize } = require('../models');
const { Op } = require('sequelize');

exports.getDashboardStats = async (req, res, next) => {
  const totalUsers = await User.count();
  const totalPhotos = await Photo.count();
  const pendingPhotos = await Photo.count({ where: { status: 'pending' } });
  const totalViews = await AnalyticsEvent.sum('id', { where: { event: 'view' } }) || 0;
  const totalDownloads = await AnalyticsEvent.sum('id', { where: { event: 'download' } }) || 0;
  const storageUsed = await User.sum('storageUsed');
  res.json({ totalUsers, totalPhotos, pendingPhotos, totalViews, totalDownloads, storageUsed });
};

exports.getPendingPhotos = async (req, res, next) => {
  const pendingPhotos = await Photo.findAll({
    where: { status: 'pending' },
    include: [
      { model: User, attributes: ['id', 'username', 'avatar'] },
      { model: Album, attributes: ['id', 'title'] }
    ],
    order: [['createdAt', 'DESC']],
    limit: 100,
  });

  res.json(pendingPhotos);
};

exports.getAnalytics = async (req, res, next) => {
  const viewsByDay = await AnalyticsEvent.findAll({
    attributes: [[sequelize.fn('date', sequelize.col('createdAt')), 'date'],
                [sequelize.fn('count', 'id'), 'count']],
    where: { event: 'view' },
    group: [sequelize.fn('date', sequelize.col('createdAt'))],
    order: [[sequelize.fn('date', sequelize.col('createdAt')), 'ASC']],
    limit: 30
  });
  res.json(viewsByDay);
};

exports.approvePhoto = async (req, res, next) => {
  const photo = await Photo.findByPk(req.params.id);
  if (!photo) return res.status(404).json({ error: 'Photo not found' });
  photo.status = 'approved';
  await photo.save();
  await Notification.create({
    userId: photo.userId,
    type: 'upload_approved',
    message: 'Your photo has been approved',
    relatedPhotoId: photo.id,
  });
  res.json(photo);
};

exports.rejectPhoto = async (req, res, next) => {
  const photo = await Photo.findByPk(req.params.id);
  if (!photo) return res.status(404).json({ error: 'Photo not found' });
  photo.status = 'rejected';
  await photo.save();
  await Notification.create({
    userId: photo.userId,
    type: 'upload_rejected',
    message: 'Your photo has been rejected',
    relatedPhotoId: photo.id,
  });
  res.json(photo);
};