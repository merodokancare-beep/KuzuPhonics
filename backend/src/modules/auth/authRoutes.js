const express = require('express');
const router = express.Router();
const authController = require('./authController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');

// Public routes
router.post('/login', authController.login);
router.post('/register-teacher', authController.registerTeacher);
router.get('/training-sessions', authController.getTrainingSessions);

// Protected routes
router.get('/me', authenticateToken, authController.getProfile);
router.post('/verify-training-qr', authenticateToken, authController.verifyTrainingQr);
router.post('/training-sessions', authenticateToken, requireRoles(['SUPER_ADMIN']), authController.createTrainingSession);

// Teacher Registration Governance (Super Admin Direct Registration + Self-Registration Approval Queue)
router.get('/teacher-registrations', authenticateToken, requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN']), authController.getTeacherRegistrations);
router.post('/teacher-registrations/:id/approve', authenticateToken, requireRoles(['SUPER_ADMIN']), authController.approveTeacherRegistration);
router.post('/nomination-requisition', authenticateToken, requireRoles(['SUPER_ADMIN']), authController.sendNominationRequisition);

module.exports = router;
