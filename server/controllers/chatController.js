const { ChatMessage, User, Photo } = require('../models');

const formatMessage = (message) => ({
  id: message.id,
  content: message.content,
  parentId: message.parentId,
  photoAttachmentId: message.photoAttachmentId,
  createdAt: message.createdAt,
  updatedAt: message.updatedAt,
  user: message.User ? {
    id: message.User.id,
    username: message.User.username,
    avatar: message.User.avatar,
  } : null,
  photo: message.Photo ? {
    id: message.Photo.id,
    title: message.Photo.title,
    filename: message.Photo.filename,
  } : null,
  replies: [],
});

const buildThreadTree = (messages) => {
  const nodes = messages.map((message) => ({ ...formatMessage(message) }));
  const map = {};
  nodes.forEach(node => { map[node.id] = node; });
  const roots = [];
  nodes.forEach(node => {
    if (node.parentId && map[node.parentId]) {
      map[node.parentId].replies.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
};

const getMessages = async (req, res, next) => {
  try {
    const messages = await ChatMessage.findAll({
      order: [['createdAt', 'ASC']],
      include: [
        { model: User, attributes: ['id', 'username', 'avatar'] },
        { model: Photo, attributes: ['id', 'title', 'filename'] },
      ],
    });
    res.json(buildThreadTree(messages));
  } catch (err) {
    next(err);
  }
};

const createMessage = async (req, res, next) => {
  try {
    const { content, parentId, photoAttachmentId } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    const message = await ChatMessage.create({
      content: content.trim(),
      parentId: parentId || null,
      photoAttachmentId: photoAttachmentId || null,
      userId: req.user.id,
    });

    const savedMessage = await ChatMessage.findByPk(message.id, {
      include: [
        { model: User, attributes: ['id', 'username', 'avatar'] },
        { model: Photo, attributes: ['id', 'title', 'filename'] },
      ],
    });

    const formatted = formatMessage(savedMessage);
    const io = req.app.get('io');
    if (io) {
      io.emit('chatMessage:new', formatted);
    }

    res.status(201).json({ message: formatted });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMessages, createMessage };
