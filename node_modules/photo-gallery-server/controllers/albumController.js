
// server/controllers/albumController.js
const { Album, Photo, User } = require('../models');

exports.getUserAlbums = async (req, res, next) => {
  const albums = await Album.findAll({
    where: { userId: req.user.id },
    include: [{ model: Photo, as: 'photos', attributes: ['id', 'filename'] }]
  });
  res.json(albums);
};

exports.createAlbum = async (req, res, next) => {
  const album = await Album.create({ ...req.body, userId: req.user.id });
  res.status(201).json(album);
};
// ... update, delete