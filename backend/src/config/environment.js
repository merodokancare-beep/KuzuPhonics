const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'kuzu_phonics_sikkim_diet_gangtok_secret_key_2026',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '30d',
  
  // PostgreSQL Configuration
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/kuzu_phonics_db',
  
  // Storage paths
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'public/uploads',
  
  // Base URL for media assets
  BASE_URL: process.env.BASE_URL || 'http://localhost:5000'
};
