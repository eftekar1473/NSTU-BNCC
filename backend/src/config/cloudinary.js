/**
 * NSTU BNCC — Cloudinary Media Storage Configuration
 * Provides permanent, high-performance cloud storage and CDN delivery for all uploaded assets.
 * Robustly parses CLOUDINARY_URL or separate API credentials.
 */

const cloudinary = require('cloudinary').v2;
const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

let isConfigured = false;
let configDetails = null;

function initCloudinary() {
  const urlStr = process.env.CLOUDINARY_URL;
  if (urlStr && urlStr.trim()) {
    const cleanUrl = urlStr.replace(/^["']|["']$/g, '').trim();
    try {
      const parsed = new URL(cleanUrl);
      const conf = {
        cloud_name: parsed.hostname,
        api_key: decodeURIComponent(parsed.username),
        api_secret: decodeURIComponent(parsed.password),
        secure: true
      };
      cloudinary.config(conf);
      isConfigured = Boolean(conf.cloud_name && conf.api_key && conf.api_secret);
      configDetails = { cloud_name: conf.cloud_name };
      console.log(`[Cloudinary] Successfully configured for cloud: ${conf.cloud_name}`);
      return;
    } catch (e) {
      console.warn('[Cloudinary URL Parse Warning]:', e.message);
    }
  }

  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    const conf = {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
      api_key: process.env.CLOUDINARY_API_KEY.trim(),
      api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
      secure: true
    };
    cloudinary.config(conf);
    isConfigured = true;
    configDetails = { cloud_name: conf.cloud_name };
    console.log(`[Cloudinary] Successfully configured for cloud: ${conf.cloud_name}`);
    return;
  }

  console.log('[Cloudinary] Not configured. Media will be stored on local disk fallback.');
}

initCloudinary();

module.exports = {
  cloudinary,
  isConfigured: () => isConfigured,
  getConfigDetails: () => configDetails
};
