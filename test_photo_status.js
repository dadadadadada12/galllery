const { Photo } = require('./server/models');
async function test() {
  try {
    const photo = await Photo.unscoped().findOne();
    if (!photo) {
      console.log('No photos found.');
    } else {
      console.log('ID:', photo.id);
      console.log('Privacy:', photo.privacy);
      console.log('Status:', photo.status);
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
test();
