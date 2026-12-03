require('dotenv').config();
const { User } = require('./server/models');

async function getUsers() {
  try {
    const users = await User.findAll({ attributes: ['id', 'username', 'email'] });
    console.log(JSON.stringify(users, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
getUsers();
