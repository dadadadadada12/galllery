const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const passport = require('passport');
const photoController = require('../controllers/photoController');
const adminController = require('../controllers/adminController');
const chatController = require('../controllers/chatController');
const { authenticateJWT, isAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Auth routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/verify-email', authController.verifyEmail);
router.post('/verify-email', authController.verifyEmailCode);
router.post('/verify-email/resend', authController.resendVerificationCode);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

// Profile routes (protected)
router.get('/profile/me', authenticateJWT, authController.getProfile);
router.put('/profile/update', authenticateJWT, upload.single('profilePhoto'), authController.updateProfile);
router.post('/profile/change-password', authenticateJWT, authController.changePassword);

// Photo routes
router.get('/photos', photoController.getAllPhotos);
router.get('/photos/image/:id', photoController.serveImage);
router.get('/photos/:id', photoController.getPhoto);
router.post('/photos/upload', authenticateJWT, isAdmin, upload.array('photos', 20), photoController.uploadPhoto);
router.delete('/photos/:id', authenticateJWT, photoController.deletePhoto);

router.get('/comments/:photoId', (req, res) => {
  res.json([]);
});

router.post('/comments', (req, res) => {
  res.status(201).json({ id: Date.now(), photoId: req.body.photoId, content: req.body.content, User: { username: 'demo_user' } });
});

// Chat routes
router.get('/chat/messages', authenticateJWT, chatController.getMessages);
router.post('/chat/messages', authenticateJWT, chatController.createMessage);

// Admin routes
router.get('/admin/stats', authenticateJWT, isAdmin, adminController.getDashboardStats);
router.get('/admin/pending-photos', authenticateJWT, isAdmin, adminController.getPendingPhotos);
router.get('/admin/analytics', authenticateJWT, isAdmin, adminController.getAnalytics);
router.put('/admin/approve/:id', authenticateJWT, isAdmin, adminController.approvePhoto);
router.put('/admin/reject/:id', authenticateJWT, isAdmin, adminController.rejectPhoto);

// Google OAuth (single callback, mode sent via state)
router.get('/auth/google', (req, res, next) => {
  const mode = req.query.mode || 'login';
  const state = JSON.stringify({ mode });
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account consent',
    accessType: 'offline',
    includeGrantedScopes: true,
    state,
  })(req, res, next);
});

router.get('/auth/google/callback', (req, res, next) => {
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5174').replace(/\/+$/, '');
  if (req.query.error) {
    return res.redirect(`${clientUrl}/login?error=google_auth_failed`);
  }
  passport.authenticate('google', { session: false }, (err, user, info) => {
    if (err) {
      console.error('OAuth callback error:', err);
      return res.redirect(`${clientUrl}/login?error=google_auth_failed`);
    }
    if (!user) {
      const errCode = info?.message?.includes('not found') ? 'google_not_registered' : 'google_auth_failed';
      return res.redirect(`${clientUrl}/login?error=${errCode}`);
    }
    req.user = user;
    return authController.oauthCallback(req, res);
  })(req, res, next);
});

router.get('/photos/download/:id', (req, res) => {
  res.status(204).end();
});

module.exports = router;
