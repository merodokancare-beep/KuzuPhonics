const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const router = express.Router();
const submissionsController = require('./submissionsController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');
const { ALLOWED_MEDIA_MIMES } = require('../../utils/security');

const uploadDir = path.join(__dirname, '../../../public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    // Derive extension strictly from validated MIME whitelist (never trust user filename)
    const safeExt = ALLOWED_MEDIA_MIMES.get((file.mimetype || '').toLowerCase());
    if (!safeExt) {
      const err = new Error('Unsupported media file type.');
      err.code = 'INVALID_FILE_TYPE';
      return cb(err);
    }
    cb(null, `kuzu_${Date.now()}_${crypto.randomUUID().slice(0, 8)}${safeExt}`);
  }
});

const fileFilter = (req, file, cb) => {
  const mime = (file.mimetype || '').toLowerCase();
  const origExt = path.extname(file.originalname || '').toLowerCase();
  const forbiddenExts = new Set(['.html', '.htm', '.svg', '.js', '.mjs', '.cjs', '.php', '.exe', '.sh', '.bat', '.cmd', '.ps1', '.jsp', '.asp', '.aspx']);

  if (!ALLOWED_MEDIA_MIMES.has(mime) || forbiddenExts.has(origExt)) {
    const err = new Error('Invalid file type. Only MP4, WebM, MOV, MP3, WAV, OGG, M4A, JPG, PNG, and WebP media files are permitted.');
    err.code = 'INVALID_FILE_TYPE';
    return cb(err, false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max upload
    files: 1
  }
});

router.post('/upload-media', authenticateToken, upload.single('media'), submissionsController.uploadMediaFile);
router.post('/', authenticateToken, requireRoles(['TEACHER', 'SUPER_ADMIN']), submissionsController.createSubmission);
router.get('/my-history', authenticateToken, requireRoles(['TEACHER', 'SUPER_ADMIN']), submissionsController.getMySubmissions);

module.exports = router;
