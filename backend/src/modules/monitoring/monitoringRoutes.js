const express = require('express');
const router = express.Router();
const monitoringController = require('./monitoringController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');

// 1. Master / District / Block Consolidated State Dashboard (6 Filters)
router.get(
  '/state-dashboard',
  authenticateToken,
  requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN']),
  monitoringController.getStateDashboard
);

// 2. Teacher Weekly Activity Calendar Checklist (Nursery / LKG / UKG)
router.get(
  '/teacher-calendar',
  authenticateToken,
  monitoringController.getTeacherCalendar
);
router.post(
  '/teacher-calendar',
  authenticateToken,
  requireRoles(['TEACHER', 'SUPER_ADMIN']),
  monitoringController.saveTeacherCalendar
);

// 3. School Head Monthly Checklist, Observations, Fortnightly Discussions & Teacher Evidence
router.get(
  '/school-reviews',
  authenticateToken,
  requireRoles(['SCHOOL_USER', 'SCHOOL_ADMIN', 'BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']),
  monitoringController.getSchoolHeadReviews
);
router.post(
  '/school-reviews',
  authenticateToken,
  requireRoles(['SCHOOL_USER', 'SCHOOL_ADMIN', 'SUPER_ADMIN']),
  monitoringController.saveSchoolHeadReview
);
router.get(
  '/school-evidence',
  authenticateToken,
  requireRoles(['SCHOOL_USER', 'SCHOOL_ADMIN', 'SUPER_ADMIN']),
  monitoringController.getSchoolTeacherEvidence
);
router.post(
  '/school-teacher-feedback',
  authenticateToken,
  requireRoles(['SCHOOL_USER', 'SCHOOL_ADMIN', 'BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']),
  monitoringController.sendTeacherAcademicFeedback
);

// 4. Block Consolidated Monthly Feedback Report to DIET Master User
router.get(
  '/block-reports',
  authenticateToken,
  requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']),
  monitoringController.getBlockMonthlyReports
);
router.post(
  '/block-reports',
  authenticateToken,
  requireRoles(['BLOCK_ADMIN', 'SUPER_ADMIN']),
  monitoringController.submitBlockMonthlyReport
);

// 5. Two-Way Implementation Challenges & Academic Support Tracker
router.get(
  '/challenges',
  authenticateToken,
  monitoringController.getChallenges
);
router.post(
  '/challenges',
  authenticateToken,
  monitoringController.createChallenge
);
router.post(
  '/challenges/:id/respond',
  authenticateToken,
  requireRoles(['SCHOOL_USER', 'SCHOOL_ADMIN', 'BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']),
  monitoringController.respondToChallenge
);

// 6. Consolidated 33-Block / DIET / District / School Progress CSV Export
router.get(
  '/export-progress',
  authenticateToken,
  requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN', 'SCHOOL_USER', 'SCHOOL_ADMIN']),
  monitoringController.exportProgressReport
);

module.exports = router;
