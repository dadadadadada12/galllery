const { Sequelize } = require('sequelize');
const path = require('path');

const dialect = process.env.DB_DIALECT || (process.env.DB_HOST ? 'mysql' : 'sqlite');
const useSsl = process.env.DB_SSL === 'true';

const sequelize = dialect === 'mysql'
  ? new Sequelize({
      dialect: 'mysql',
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
      username: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'gallery',
      dialectOptions: useSsl
        ? {
            ssl: {
              require: true,
              ca: process.env.DB_SSL_CA || undefined,
              rejectUnauthorized: process.env.DB_SSL_CA
                ? true
                : process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true',
            },
          }
        : undefined,
      pool: {
        max: 10,
        min: 0,
        acquire: 30000,
        idle: 10000,
      },
      logging: false,
    })
  : new Sequelize({
      dialect: 'sqlite',
      storage: process.env.DB_STORAGE || path.join(__dirname, '..', 'database', 'gallery.sqlite'),
      logging: false,
    });

module.exports = sequelize;
