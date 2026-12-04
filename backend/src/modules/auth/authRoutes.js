const express = require('express');
const router = express.Router();
const authController = require('./authController');
const { authenticateToken, optionalAuthenticateToken, requireRoles } = require('../../middleware/auth');
const { createRateLimiter } = require('../../middleware/security');

// Strict brute-force protection on authentication endpoints
const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25,
  message: 'Too many login attempts from this IP. Please try again after 15 minutes.'
});

const registerRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many registration requests. Please try again later.'
});

// Public / optionally authenticated routes
router.post('/login', loginRateLimiter, authController.login);
router.post('/register-teacher', registerRateLimiter, optionalAuthenticateToken, authController.registerTeacher);
router.get('/training-sessions', optionalAuthenticateToken, authController.getTrainingSessions);

// Protected routes
router.post('/logout', authenticateToken, authController.logout);
router.post('/change-password', authenticateToken, authController.changePassword);
router.get('/me', authenticateToken, authController.getProfile);
router.put('/profile', authenticateToken, authController.updateMyProfile);
router.post('/verify-training-qr', authenticateToken, authController.verifyTrainingQr);
router.post('/training-sessions', authenticateToken, requireRoles(['SUPER_ADMIN']), authController.createTrainingSession);

// Teacher Registration Governance (Super Admin Direct Registration + Self-Registration Approval Queue)
router.get('/teacher-registrations', authenticateToken, requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN']), authController.getTeacherRegistrations);
router.post('/teacher-registrations/:id/approve', authenticateToken, requireRoles(['SUPER_ADMIN']), authController.approveTeacherRegistration);
router.post('/nomination-requisition', authenticateToken, requireRoles(['SUPER_ADMIN']), authController.sendNominationRequisition);

module.exports = router;
