const { Sequelize } = require('sequelize');
const pg = require('pg');
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

const baseConfig = {
    dialect: 'postgres',
    dialectModule: pg,
    logging: false,
    pool: {
        max: isProduction ? 3 : 10,
        min: 0,
        acquire: 30000,
        idle: 10000
    },
    dialectOptions: isProduction
        ? {
              ssl: {
                  require: true,
                  rejectUnauthorized: false
              }
          }
        : {}
};

const sequelize = process.env.DATABASE_URL
    ? new Sequelize(process.env.DATABASE_URL, baseConfig)
    : new Sequelize(
          process.env.DB_NAME || 'lansiacare_db',
          process.env.DB_USER || 'postgres',
          process.env.DB_PASSWORD,
          {
              ...baseConfig,
              host: process.env.DB_HOST || 'localhost',
              port: Number(process.env.DB_PORT) || 5432
          }
      );

module.exports = sequelize;
