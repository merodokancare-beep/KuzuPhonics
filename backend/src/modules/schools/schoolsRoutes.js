const express = require('express');
const router = express.Router();
const schoolsController = require('./schoolsController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');

// Protected schools endpoints
router.get('/my-profile', authenticateToken, requireRoles(['SCHOOL_USER', 'SCHOOL_ADMIN', 'SUPER_ADMIN']), schoolsController.getMySchoolProfile);
router.get('/training-info', authenticateToken, requireRoles(['SCHOOL_USER', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'BLOCK_ADMIN', 'DISTRICT_ADMIN']), schoolsController.getTrainingInfo);
router.post('/nominations', authenticateToken, requireRoles(['SCHOOL_USER', 'SCHOOL_ADMIN', 'SUPER_ADMIN']), schoolsController.submitNominations);
router.get('/nominations', authenticateToken, requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN', 'SCHOOL_USER', 'SCHOOL_ADMIN']), schoolsController.getNominations);

module.exports = router;
