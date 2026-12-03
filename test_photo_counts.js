const { Photo } = require('./server/models');

async function test() {
  try {
    const publicPhotos = await Photo.count({ where: { privacy: 'public' } });
    const privatePhotos = await Photo.count({ where: { privacy: 'private' } });
    console.log(`Public Photos: ${publicPhotos}`);
    console.log(`Private Photos: ${privatePhotos}`);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
test();
