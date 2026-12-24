const express = require('express');
const router = express.Router();
const tasksController = require('./tasksController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');

// Teacher route: view assigned task feed
router.get('/my-feed', authenticateToken, requireRoles(['TEACHER', 'SUPER_ADMIN']), tasksController.getMyTaskFeed);

// Teacher & Admin route: view unseen & seen notifications ("What's New" inbox)
router.get('/notifications', authenticateToken, tasksController.getMyNotifications);

// Mark all notifications as seen
router.post('/notifications/read-all', authenticateToken, tasksController.markAllNotificationsRead);

// Mark single notification as seen
router.post('/notifications/:id/read', authenticateToken, tasksController.markNotificationRead);

// Admin broadcast new announcement/notification to teachers
router.post('/notifications/broadcast', authenticateToken, requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN']), tasksController.broadcastNotification);

// Teacher route: mark activity as completed
router.post('/mark-completed', authenticateToken, requireRoles(['TEACHER', 'SUPER_ADMIN']), tasksController.markTaskCompleted);

// Admin route: directly assign tasks to registered teachers
router.post('/assign-direct', authenticateToken, requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN']), tasksController.assignTaskDirect);

// Administrative route: view all assignments
router.get('/assignments', authenticateToken, requireRoles(['SUPER_ADMIN', 'DISTRICT_ADMIN', 'BLOCK_ADMIN']), tasksController.getAllAssignments);

// Super Admin routes: edit or delete dispatched task directives
router.put('/assignments/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), tasksController.updateDirectAssignment);
router.delete('/assignments/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), tasksController.deleteDirectAssignment);

module.exports = router;
