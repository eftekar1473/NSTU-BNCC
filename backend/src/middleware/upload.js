/**
 * NSTU BNCC — Secure Media Upload Middleware
 * Enforces filetype whitelisting, size limits, and multi-directory synchronization
 * Ensures uploaded assets are immediately accessible to Express, Root, and Frontend static contexts.
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinaryConfig = require('../config/cloudinary');

const backendUploadDir = path.resolve(__dirname, '../../uploads');
const rootUploadDir = path.resolve(__dirname, '../../../uploads');
const frontendUploadDir = path.resolve(__dirname, '../../../frontend/uploads');

const uploadDirs = [backendUploadDir, rootUploadDir, frontendUploadDir];
uploadDirs.forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

/**
 * Synchronizes an uploaded file across root, frontend, and backend upload directories
 */
function syncUploadedFile(filename) {
  if (!filename) return;
  const primaryFile = path.join(backendUploadDir, filename);
  if (!fs.existsSync(primaryFile)) return;

  const targets = [
    path.join(rootUploadDir, filename),
    path.join(frontendUploadDir, filename)
  ];

  targets.forEach((targetPath) => {
    try {
      fs.copyFileSync(primaryFile, targetPath);
    } catch (err) {
      console.warn(`[Upload Sync Warning] Failed copying ${filename} to ${targetPath}:`, err.message);
    }
  });
}

/**
 * Handles permanent cloud storage upload to Cloudinary with transparent local fallback
 */
async function handleCloudinaryUpload(file) {
  if (!file) return null;

  if (cloudinaryConfig.isConfigured()) {
    try {
      let resourceType = 'image';
      if (file.mimetype.startsWith('video/')) {
        resourceType = 'video';
      } else if (file.mimetype === 'application/pdf') {
        resourceType = 'raw';
      }

      console.log(`[Cloudinary] Uploading ${file.filename} (${file.size} bytes) to Cloudinary...`);
      const res = await cloudinaryConfig.cloudinary.uploader.upload(file.path, {
        folder: 'nstu_bncc',
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true
      });

      console.log(`[Cloudinary] Successfully uploaded: ${res.secure_url}`);

      // Also keep local copy synced for immediate local requests
      syncUploadedFile(file.filename);

      return {
        url: res.secure_url,
        path: res.secure_url,
        public_id: res.public_id,
        isCloud: true
      };
    } catch (err) {
      console.error('[Cloudinary Upload Error, falling back to local]:', err);
      syncUploadedFile(file.filename);
      const localPath = `uploads/${file.filename}`;
      return {
        url: localPath,
        path: localPath,
        isCloud: false,
        error: err.message || (typeof err === 'object' ? JSON.stringify(err) : String(err))
      };
    }
  }

  // Fallback to local storage
  syncUploadedFile(file.filename);
  const localPath = `uploads/${file.filename}`;
  return {
    url: localPath,
    path: localPath,
    isCloud: false
  };
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, backendUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${safeBase}_${Date.now()}${ext}`);
  }
});

const allowedMimes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
  'application/pdf'
];

const fileFilter = (req, file, cb) => {
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File format ${file.mimetype} is prohibited. Allowed: MP4, WebM, WebP, JPG, PNG, PDF.`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 35 * 1024 * 1024 // 35 MB max limit (allows video & high-res photos)
  }
});

const allowedImageMimes = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

const imageOnlyFilter = (req, file, cb) => {
  if (allowedImageMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error(`File format ${file.mimetype} is not allowed. Please upload JPG, PNG, or WebP images only.`);
    err.status = 400;
    err.code = 'INVALID_IMAGE_TYPE';
    cb(err);
  }
};

const publicImageUpload = multer({
  storage,
  fileFilter: imageOnlyFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB max for public cadet portrait submissions
  }
});

upload.syncUploadedFile = syncUploadedFile;
upload.handleCloudinaryUpload = handleCloudinaryUpload;
upload.isCloudinaryConfigured = () => cloudinaryConfig.isConfigured();
upload.publicImageUpload = publicImageUpload;
upload.backendUploadDir = backendUploadDir;
upload.rootUploadDir = rootUploadDir;
upload.frontendUploadDir = frontendUploadDir;

module.exports = upload;
