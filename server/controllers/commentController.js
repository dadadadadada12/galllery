
// server/controllers/commentController.js
const { Comment, Photo, Notification } = require('../models');

exports.addComment = async (req, res, next) => {
  const { content, photoId } = req.body;
  const comment = await Comment.create({ content, userId: req.user.id, photoId });
  const photo = await Photo.findByPk(photoId);
  // Notify photo owner
  if (photo && String(photo.userId) !== String(req.user.id)) {
    await Notification.create({
      userId: photo.userId,
      type: 'comment',
      message: `${req.user.username} commented on your photo`,
      relatedPhotoId: photoId,
    });
  }
  res.status(201).json(comment);
};