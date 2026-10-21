/**
 * NSTU BNCC — Secure Media Upload Middleware
 * Enforces filetype whitelisting, size limits, and multi-directory synchronization
 * Ensures uploaded assets are immediately accessible to Express, Root, and Frontend static contexts.
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');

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

upload.syncUploadedFile = syncUploadedFile;
upload.backendUploadDir = backendUploadDir;
upload.rootUploadDir = rootUploadDir;
upload.frontendUploadDir = frontendUploadDir;

module.exports = upload;
