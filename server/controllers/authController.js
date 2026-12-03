
// server/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Op } = require('sequelize');
const { User, Notification } = require('../models');
const emailTransporter = require('../../config/email');
const { registerSchema } = require('../../shared/validators');

exports.register = async (req, res, next) => {
  try {
    const { error } = registerSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { username, email, password } = req.body;
    const existingUser = await User.findOne({ where: { username } });
    if (existingUser) return res.status(400).json({ error: 'Username already in use' });

    const existingEmail = await User.findOne({ where: { email } });
    if (existingEmail) return res.status(400).json({ error: 'Email already in use' });

    const hashedPassword = await bcrypt.hash(password, 12);
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 3600000; // 1 hour
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      verificationCode,
      verificationExpires: expiresAt,
    });

    try {
      await emailTransporter.sendMail({
        to: email,
        subject: 'Your verification code',
        html: `<p>Your verification code is <strong>${verificationCode}</strong>.</p>
               <p>This code expires in one hour.</p>`,
      });
    } catch (mailErr) {
      console.error('Registration email failed:', mailErr);
      await user.destroy({ force: true }).catch(() => null);
      return res.status(500).json({ error: 'Unable to send verification email. Please check email server configuration.' });
    }

    // Notify an admin about new registration without failing signup if none exists
    try {
      const admin = await User.findOne({ where: { role: 'admin' }, order: [['id', 'ASC']] });
      if (admin) {
        await Notification.create({
          userId: admin.id,
          type: 'system',
          message: `New user registered: ${username}`,
        });
      }
    } catch (notifyErr) {
      console.warn('Admin notification skipped:', notifyErr.message);
    }

    res.status(201).json({ message: 'Registration successful. A verification code has been sent to your email.', email });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      const conflictField = err.errors?.[0]?.path || 'username or email';
      return res.status(400).json({ error: `${conflictField} already in use` });
    }
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (!user.password) return res.status(401).json({ error: 'Use OAuth login' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    if (!user.isVerified) return res.status(403).json({ error: 'Please verify your email first' });

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        fullName: user.fullName,
        bio: user.bio,
        profilePhoto: user.profilePhoto,
      },
    });
  } catch (err) { next(err); }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);
    if (!user) return res.status(400).json({ error: 'Invalid token' });
    user.isVerified = true;
    await user.save();
    res.json({ message: 'Email verified' });
  } catch (err) { next(err); }
};

exports.verifyEmailCode = async (req, res, next) => {
  try {
    const { email, code } = req.body;
    const user = await User.findOne({
      where: {
        email,
        verificationCode: code,
        verificationExpires: { [Op.gt]: Date.now() },
      },
    });
    if (!user) return res.status(400).json({ error: 'Invalid or expired verification code' });

    user.isVerified = true;
    user.verificationCode = null;
    user.verificationExpires = null;
    await user.save();

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        fullName: user.fullName,
        bio: user.bio,
        profilePhoto: user.profilePhoto,
      },
    });
  } catch (err) { next(err); }
};

exports.resendVerificationCode = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(200).json({ message: 'If the email exists, a new verification code has been sent.' });
    if (user.isVerified) return res.status(200).json({ message: 'Email already verified. Please login.' });

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationCode = verificationCode;
    user.verificationExpires = Date.now() + 3600000;
    await user.save();

    await emailTransporter.sendMail({
      to: email,
      subject: 'Your verification code',
      html: `<p>Your verification code is <strong>${verificationCode}</strong>.</p>
             <p>This code expires in one hour.</p>`,
    });

    res.json({ message: 'A new verification code has been sent to your email.' });
  } catch (err) { next(err); }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(200).json({ message: 'If the email exists, a reset link has been sent.' });
    const token = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();
    const url = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
    await emailTransporter.sendMail({ to: email, subject: 'Password Reset', html: `<a href="${url}">Reset Password</a>` });
    res.json({ message: 'Password reset link sent' });
  } catch (err) { next(err); }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    const user = await User.findOne({ where: { resetPasswordToken: token, resetPasswordExpires: { $gt: Date.now() } } });
    if (!user) return res.status(400).json({ error: 'Token invalid or expired' });
    user.password = await bcrypt.hash(newPassword, 12);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
    res.json({ message: 'Password updated' });
  } catch (err) { next(err); }
};

// OAuth callbacks are handled by passport routes, but we generate tokens
exports.oauthCallback = (req, res) => {
  const token = jwt.sign({ id: req.user.id, role: req.user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5174').replace(/\/+$/, '');
  res.redirect(`${clientUrl}/oauth?token=${token}`);
};

// Get current user profile
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password', 'resetPasswordToken', 'resetPasswordExpires'] },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// Update user profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { email, fullName, bio } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Check if email is already in use by another user
    if (email && email !== user.email) {
      const existing = await User.findOne({
        where: {
          email,
          id: { [Op.ne]: user.id },
        },
      });
      if (existing) return res.status(400).json({ error: 'Email already in use' });
      user.email = email;
    }

    user.fullName = fullName || user.fullName;
    user.bio = bio || user.bio;

    // Handle profile photo if provided or removed
    if (req.file) {
      user.profilePhoto = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    } else if (req.body.removeProfilePhoto === 'true') {
      user.profilePhoto = null;
    }

    await user.save();
    const safeUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      fullName: user.fullName,
      bio: user.bio,
      profilePhoto: user.profilePhoto,
      isVerified: user.isVerified,
      theme: user.theme,
    };
    res.json({ message: 'Profile updated successfully', user: safeUser });
  } catch (err) {
    next(err);
  }
};

// Change password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) return res.status(400).json({ error: 'Current password is incorrect' });

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
};

// Get user profile for /profile/me endpoint
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password', 'resetPasswordToken', 'resetPasswordExpires'] },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};
