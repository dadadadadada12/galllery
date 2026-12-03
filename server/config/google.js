const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { User } = require('../models');

const clientID = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID.trim();
const clientSecret = process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CLIENT_SECRET.trim();
const serverUrl = (process.env.SERVER_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');
const callbackURL = `${serverUrl}/api/auth/google/callback`;

if (clientID && clientSecret) {
  passport.use(new GoogleStrategy({
    clientID,
    clientSecret,
    callbackURL,
    passReqToCallback: true,
  }, async (req, accessToken, refreshToken, profile, done) => {
    try {
      const googleId = profile.id;
      const email = profile.emails?.[0]?.value || null;
      const avatar = profile.photos?.[0]?.value || null;
      const fullName = profile.displayName || null;
      const rawBase = (profile.displayName || `google_${googleId}`)
        .replace(/[^a-zA-Z0-9_]/g, '_')
        .toLowerCase()
        .slice(0, 25);
      const usernameBase = rawBase.replace(/_+/g, '_').replace(/^_+|_+$/g, '') || `user_${googleId.slice(0, 8)}`;

      // Determine mode from state (preferred) or query param as fallback
      let mode = 'login';
      try {
        const s = req.query.state;
        if (s) {
          const parsed = JSON.parse(s);
          if (parsed && parsed.mode) mode = parsed.mode;
        }
      } catch (e) {
        // ignore parse errors
      }
      if (!mode && req.query.mode) mode = req.query.mode;

      // 1. Try finding by googleId
      let user = await User.findOne({ where: { googleId } });

      // 2. If not found by googleId, check by email to link existing account
      if (!user && email) {
        user = await User.findOne({ where: { email } });
        if (user) {
          user.googleId = googleId;
          if (avatar && !user.avatar) user.avatar = avatar;
          if (fullName && !user.fullName) user.fullName = fullName;
          user.isVerified = true;
          await user.save();
          return done(null, user);
        }
      }

      // 3. If user still not found:
      if (!user) {
        if (mode !== 'register') {
          return done(null, false, { message: 'No Google account found. Please register first.' });
        }
        // ensure unique username
        let username = usernameBase;
        let suffix = 1;
        while (await User.findOne({ where: { username } })) {
          username = `${usernameBase}_${suffix++}`;
        }
        user = await User.create({
          username,
          email,
          googleId,
          avatar,
          fullName,
          isVerified: true,
        });
      }
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));
}

module.exports = passport;
