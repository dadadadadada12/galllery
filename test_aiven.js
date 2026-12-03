const { Photo } = require('./server/models');

async function test() {
  try {
    const photo = await Photo.unscoped().findOne();
    if (!photo) {
      console.log('No photos found in database.');
    } else {
      console.log('Photo ID:', photo.id);
      console.log('Photo Filename:', photo.filename);
      console.log('Image Data Length:', photo.imageData ? photo.imageData.length : 'NULL');
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
test();
