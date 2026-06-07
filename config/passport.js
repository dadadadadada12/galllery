const passport = require('passport');

passport.serializeUser((user, done) => done(null, user?.id || null));
passport.deserializeUser((id, done) => done(null, { id }));

module.exports = passport;
