const crypto = require('crypto');
const dotenv = require('dotenv');
dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';

// Require a strong JWT_SECRET in production; generate a random ephemeral secret in dev/test
let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 16) {
  if (NODE_ENV === 'production') {
    console.error('[FATAL SECURITY ERROR] JWT_SECRET environment variable must be set (>= 16 chars) in production.');
    process.exit(1);
  }
  jwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[Security] Generated ephemeral dev JWT_SECRET. Set JWT_SECRET in .env for persistent local sessions.');
}

const allowedOriginsRaw = process.env.ALLOWED_ORIGINS || '';
const ALLOWED_ORIGINS = allowedOriginsRaw
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

module.exports = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV,
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '2h',

  // PostgreSQL Configuration
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/kuzu_phonics_db',

  // Storage paths
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'public/uploads',

  // Base URL & Allowed CORS Origins
  BASE_URL: process.env.BASE_URL || 'http://localhost:5000',
  ALLOWED_ORIGINS
};
