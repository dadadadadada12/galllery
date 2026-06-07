const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { User } = require('../models');

const clientID = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID.trim();
const clientSecret = process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CLIENT_SECRET.trim();
const callbackURL = `${(process.env.SERVER_URL || 'http://localhost:5000').trim()}/api/auth/google/callback`;

if (clientID && clientSecret) {
  passport.use(new GoogleStrategy({
    clientID,
    clientSecret,
    callbackURL,
    passReqToCallback: true,
  }, async (req, accessToken, refreshToken, profile, done) => {
    try {
      const googleId = profile.id;
      const email = profile.emails?.[0]?.value;
      const usernameBase = (profile.displayName || `google_${googleId}`).replace(/\s+/g, '_').toLowerCase();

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

      let user = await User.findOne({ where: { googleId } });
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
        user = await User.create({ username, email: email || null, googleId, isVerified: true });
      }
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));
}

module.exports = passport;
