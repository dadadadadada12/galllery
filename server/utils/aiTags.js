
// server/utils/aiTags.js
// Mock AI tagging – replace with real ML API (Google Vision, AWS Rekognition)
module.exports = async (imageBuffer) => {
  // Simulate async analysis
  return new Promise((resolve) => {
    setTimeout(() => {
      // Example: detect objects (could use sharp to analyze color histograms, etc.)
      const tags = ['nature', 'landscape', 'outdoor'];
      // In production, call cloud AI service
      resolve(tags);
    }, 100);
  });
};

// server/utils/notifications.js
const { Notification } = require('../models');

exports.sendInAppNotification = async (userId, message, type, photoId = null) => {
  await Notification.create({ userId, type, message, relatedPhotoId: photoId });
};