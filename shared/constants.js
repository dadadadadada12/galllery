// Shared application constants
module.exports = {
  ROLES: { USER: 'user', ADMIN: 'admin' },
  PHOTO_STATUS: { PENDING: 'pending', APPROVED: 'approved', REJECTED: 'rejected' },
  PRIVACY: { PUBLIC: 'public', PRIVATE: 'private' },
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_MIMETYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  THUMBNAIL_SIZES: { SMALL: 200, MEDIUM: 800, LARGE: 1600 },
};