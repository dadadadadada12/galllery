require('dotenv').config();
const { User } = require('./server/models');

async function makeAdmin() {
  try {
    const user = await User.findOne({ where: { username: 'mokshe' } });
    if (user) {
      user.role = 'admin';
      await user.save();
      console.log('Successfully updated mokshe to admin.');
    } else {
      console.log('User mokshe not found.');
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
makeAdmin();
