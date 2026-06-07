
const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../../config/db');

// User model
const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  password: { type: DataTypes.STRING, allowNull: true }, // null for OAuth users
  googleId: { type: DataTypes.STRING, unique: true },
  microsoftId: { type: DataTypes.STRING, unique: true },
  avatar: { type: DataTypes.STRING },
  fullName: { type: DataTypes.STRING(100) },
  bio: { type: DataTypes.TEXT },
  profilePhoto: { type: DataTypes.TEXT('long') }, // base64 encoded image
  role: { type: DataTypes.ENUM('user', 'admin'), defaultValue: 'user' },
  isVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
  verificationCode: { type: DataTypes.STRING },
  verificationExpires: { type: DataTypes.DATE },
  resetPasswordToken: { type: DataTypes.STRING },
  resetPasswordExpires: { type: DataTypes.DATE },
  theme: { type: DataTypes.ENUM('light', 'dark'), defaultValue: 'light' },
  storageUsed: { type: DataTypes.BIGINT, defaultValue: 0 },
}, { timestamps: true, paranoid: true });

// Photo model
const Photo = sequelize.define('Photo', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING(200) },
  description: { type: DataTypes.TEXT },
  filename: { type: DataTypes.STRING, allowNull: false },
  originalName: { type: DataTypes.STRING },
  mimeType: { type: DataTypes.STRING },
  size: { type: DataTypes.INTEGER },
  width: { type: DataTypes.INTEGER },
  height: { type: DataTypes.INTEGER },
  tags: { type: DataTypes.JSON }, // array of strings
  cameraInfo: { type: DataTypes.JSON }, // exif data
  privacy: { type: DataTypes.ENUM('public', 'private'), defaultValue: 'public' },
  status: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), defaultValue: 'pending' },
  views: { type: DataTypes.INTEGER, defaultValue: 0 },
  downloads: { type: DataTypes.INTEGER, defaultValue: 0 },
  watermarked: { type: DataTypes.BOOLEAN, defaultValue: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  albumId: { type: DataTypes.INTEGER, allowNull: true },
  imageData: { type: DataTypes.BLOB('long') },
}, { 
  timestamps: true,
  defaultScope: {
    attributes: { exclude: ['imageData'] }
  }
});

// Album model
const Album = sequelize.define('Album', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  title: { type: DataTypes.STRING(100), allowNull: false },
  description: { type: DataTypes.TEXT },
  coverPhotoId: { type: DataTypes.INTEGER },
  privacy: { type: DataTypes.ENUM('public', 'private'), defaultValue: 'public' },
  userId: { type: DataTypes.INTEGER, allowNull: false },
}, { timestamps: true });

// Comment model
const Comment = sequelize.define('Comment', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  photoId: { type: DataTypes.INTEGER, allowNull: false },
}, { timestamps: true });

// Favorite model
const Favorite = sequelize.define('Favorite', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  photoId: { type: DataTypes.INTEGER, allowNull: false },
}, { timestamps: true, indexes: [{ unique: true, fields: ['userId', 'photoId'] }] });

// Tag model (global tag list)
const Tag = sequelize.define('Tag', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
}, { timestamps: false });

// PhotoTag junction
const PhotoTag = sequelize.define('PhotoTag', {
  photoId: { type: DataTypes.INTEGER, primaryKey: true },
  tagId: { type: DataTypes.INTEGER, primaryKey: true },
}, { timestamps: false });

// Notification model
const Notification = sequelize.define('Notification', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.ENUM('comment', 'like', 'upload_approved', 'upload_rejected', 'system'), allowNull: false },
  message: { type: DataTypes.STRING(255), allowNull: false },
  read: { type: DataTypes.BOOLEAN, defaultValue: false },
  relatedPhotoId: { type: DataTypes.INTEGER },
}, { timestamps: true });

// Chat message model
const ChatMessage = sequelize.define('ChatMessage', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  parentId: { type: DataTypes.INTEGER, allowNull: true },
  photoAttachmentId: { type: DataTypes.INTEGER, allowNull: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
}, { timestamps: true });

// Analytics event
const AnalyticsEvent = sequelize.define('AnalyticsEvent', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  event: { type: DataTypes.STRING, allowNull: false }, // 'view', 'download', 'upload', 'user_registered'
  userId: { type: DataTypes.INTEGER },
  photoId: { type: DataTypes.INTEGER },
  metadata: { type: DataTypes.JSON },
}, { timestamps: true });

// Relationships
User.hasMany(Photo, { foreignKey: 'userId', onDelete: 'CASCADE' });
Photo.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(Album, { foreignKey: 'userId', onDelete: 'CASCADE' });
Album.belongsTo(User, { foreignKey: 'userId' });

Album.hasMany(Photo, { foreignKey: 'albumId', onDelete: 'SET NULL' });
Photo.belongsTo(Album, { foreignKey: 'albumId' });

Photo.belongsToMany(Tag, { through: PhotoTag, foreignKey: 'photoId' });
Tag.belongsToMany(Photo, { through: PhotoTag, foreignKey: 'tagId' });

User.hasMany(Comment, { foreignKey: 'userId' });
Comment.belongsTo(User, { foreignKey: 'userId' });
Photo.hasMany(Comment, { foreignKey: 'photoId', onDelete: 'CASCADE' });
Comment.belongsTo(Photo, { foreignKey: 'photoId' });

User.hasMany(Favorite, { foreignKey: 'userId', onDelete: 'CASCADE' });
Favorite.belongsTo(User, { foreignKey: 'userId' });
Photo.hasMany(Favorite, { foreignKey: 'photoId', onDelete: 'CASCADE' });
Favorite.belongsTo(Photo, { foreignKey: 'photoId' });

User.hasMany(Notification, { foreignKey: 'userId', onDelete: 'CASCADE' });
Notification.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(ChatMessage, { foreignKey: 'userId', onDelete: 'CASCADE' });
ChatMessage.belongsTo(User, { foreignKey: 'userId' });

Photo.hasMany(ChatMessage, { foreignKey: 'photoAttachmentId', onDelete: 'SET NULL' });
ChatMessage.belongsTo(Photo, { foreignKey: 'photoAttachmentId' });

ChatMessage.hasMany(ChatMessage, { as: 'Replies', foreignKey: 'parentId' });
ChatMessage.belongsTo(ChatMessage, { as: 'Parent', foreignKey: 'parentId' });

// Sync function
const syncModels = async () => {
  await sequelize.sync(); // existing schema is already up to date
  console.log('Database synchronized');
};

module.exports = {
  sequelize,
  User,
  Photo,
  Album,
  Comment,
  Favorite,
  Tag,
  PhotoTag,
  Notification,
  AnalyticsEvent,
  ChatMessage,
  syncModels,
};