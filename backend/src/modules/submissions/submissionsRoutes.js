const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const router = express.Router();
const submissionsController = require('./submissionsController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');

const uploadDir = path.join(__dirname, '../../../public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '') || '.mp4';
    cb(null, `kuzu_${Date.now()}_${Math.round(Math.random() * 1e4)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB max upload
});

router.post('/upload-media', authenticateToken, upload.single('media'), submissionsController.uploadMediaFile);
router.post('/', authenticateToken, requireRoles(['TEACHER', 'SUPER_ADMIN']), submissionsController.createSubmission);
router.get('/my-history', authenticateToken, requireRoles(['TEACHER', 'SUPER_ADMIN']), submissionsController.getMySubmissions);

module.exports = router;
