const { Photo, User, Album, Tag } = require('./server/models');

async function test() {
  try {
    const options = {
      where: { privacy: 'public', status: 'approved' },
      include: [
        { model: User, attributes: ['id', 'username', 'avatar'] },
        { model: Album, attributes: ['id', 'title'] },
        { model: Tag, through: { attributes: [] } }
      ],
      offset: 0,
      limit: 20,
      distinct: true,
    };
    const { count, rows } = await Photo.findAndCountAll(options);
    console.log('Count:', count);
    console.log('Rows returned:', rows.length);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
test();
