require('dotenv').config();
const { Sequelize } = require('sequelize');
const path = require('path');
const fs = require('fs/promises');
const { Photo, User, Album, Tag, PhotoTag, Comment, Favorite, Notification, ChatMessage, AnalyticsEvent, sequelize: mysqlSequelize } = require('./server/models');

const sqliteSequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'database', 'gallery.sqlite'),
  logging: false,
});

async function migrate() {
  try {
    console.log('Testing MySQL connection...');
    await mysqlSequelize.authenticate();
    console.log('Testing SQLite connection...');
    await sqliteSequelize.authenticate();
    
    console.log('Syncing MySQL models...');
    await mysqlSequelize.sync();

    console.log('Migrating Users...');
    const [users] = await sqliteSequelize.query('SELECT * FROM Users');
    for (const u of users) {
      await User.upsert(u);
    }
    
    console.log('Migrating Albums...');
    const [albums] = await sqliteSequelize.query('SELECT * FROM Albums');
    for (const a of albums) {
      await Album.upsert(a);
    }

    console.log('Migrating Tags...');
    const [tags] = await sqliteSequelize.query('SELECT * FROM Tags');
    for (const t of tags) {
      await Tag.upsert(t);
    }

    console.log('Migrating Photos and reading image files into BLOBs...');
    const [photos] = await sqliteSequelize.query('SELECT * FROM Photos');
    const uploadsFolder = path.join(__dirname, 'uploads');
    
    for (const p of photos) {
      // Find the physical file
      // filename in sqlite might be /uploads/photos/filename.jpg
      let localPath = null;
      if (p.filename && p.filename.includes('/uploads/')) {
        const key = p.filename.split('/uploads/')[1];
        localPath = path.join(uploadsFolder, key.replace(/\//g, path.sep));
      }
      
      let imageBuffer = null;
      if (localPath) {
        try {
          imageBuffer = await fs.readFile(localPath);
        } catch (e) {
          console.log(`Warning: Could not read file for photo ${p.id} at ${localPath}`);
        }
      }

      await Photo.upsert({
        ...p,
        imageData: imageBuffer,
        filename: `/api/photos/image/${p.id}` // Set new route for filename
      });
    }

    console.log('Migrating PhotoTags...');
    const [photoTags] = await sqliteSequelize.query('SELECT * FROM PhotoTags');
    for (const pt of photoTags) {
      await PhotoTag.upsert(pt);
    }

    console.log('Migrating Comments...');
    const [comments] = await sqliteSequelize.query('SELECT * FROM Comments');
    for (const c of comments) {
      await Comment.upsert(c);
    }

    console.log('Migrating Favorites...');
    const [favorites] = await sqliteSequelize.query('SELECT * FROM Favorites');
    for (const f of favorites) {
      await Favorite.upsert(f);
    }

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await sqliteSequelize.close();
    await mysqlSequelize.close();
  }
}

migrate();
