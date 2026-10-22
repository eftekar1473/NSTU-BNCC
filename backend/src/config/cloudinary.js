/**
 * NSTU BNCC — Cloudinary Media Storage Configuration
 * Provides permanent, high-performance cloud storage and CDN delivery for all uploaded assets.
 * Automatically activates when CLOUDINARY_URL or CLOUDINARY credentials are present in environment.
 */

const cloudinary = require('cloudinary').v2;
const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

let isConfigured = false;

if (process.env.CLOUDINARY_URL && process.env.CLOUDINARY_URL.trim()) {
  cloudinary.config();
  isConfigured = true;
  console.log('[Cloudinary] Configured via CLOUDINARY_URL.');
} else if (
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim()
  });
  isConfigured = true;
  console.log(`[Cloudinary] Configured for cloud: ${process.env.CLOUDINARY_CLOUD_NAME}`);
} else {
  console.log('[Cloudinary] Not configured. Media will be stored on local disk fallback.');
}

module.exports = {
  cloudinary,
  isConfigured: () => isConfigured
};
