const express = require('express');
const router = express.Router();
const visitsController = require('./visitsController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');

// Protected visits endpoints
router.get('/', authenticateToken, requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN', 'SCHOOL_USER', 'SCHOOL_ADMIN']), visitsController.getVisits);
router.get('/school-status', authenticateToken, requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN']), visitsController.getSchoolVisitStatus);
router.post('/', authenticateToken, requireRoles(['BLOCK_ADMIN', 'SUPER_ADMIN']), visitsController.createVisit);
router.put('/:id', authenticateToken, requireRoles(['BLOCK_ADMIN', 'SUPER_ADMIN']), visitsController.updateVisit);
router.patch('/:id', authenticateToken, requireRoles(['BLOCK_ADMIN', 'SUPER_ADMIN']), visitsController.updateVisit);
router.delete('/:id', authenticateToken, requireRoles(['BLOCK_ADMIN', 'SUPER_ADMIN']), visitsController.deleteVisit);

module.exports = router;
