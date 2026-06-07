const Joi = require('joi');
const { ALLOWED_MIMETYPES, MAX_FILE_SIZE } = require('./constants');

const registerSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).pattern(/[A-Za-z0-9!@#$%^&*]/).required(),
});

const photoUploadSchema = Joi.object({
  title: Joi.string().max(200),
  description: Joi.string().max(2000),
  tags: Joi.array().items(Joi.string().max(50)),
  albumId: Joi.number().integer().positive().allow(null),
  privacy: Joi.string().valid('public', 'private'),
});

module.exports = { registerSchema, photoUploadSchema };
