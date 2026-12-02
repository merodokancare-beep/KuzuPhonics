const express = require('express');
const router = express.Router();
const verificationsController = require('./verificationsController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');

router.get('/queue', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), verificationsController.getVerificationQueue);
router.post('/:id/review', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), verificationsController.reviewSubmission);
router.get('/statistics', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), verificationsController.getStatistics);
router.get('/export-report', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), verificationsController.exportComplianceReport);

module.exports = router;