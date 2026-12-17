const express = require('express');
const router = express.Router();
const hierarchyController = require('./hierarchyController');
const { authenticateToken, optionalAuthenticateToken, requireRoles } = require('../../middleware/auth');
const { cacheEndpoint, invalidateCache } = require('../../middleware/cache');

// Micro-cached public directory lookups (60s TTL — non-PII master data only)
router.get('/districts', cacheEndpoint(60), hierarchyController.getDistricts);
router.get('/blocks', cacheEndpoint(60), hierarchyController.getBlocks);
router.get('/schools', cacheEndpoint(60), hierarchyController.getSchools);
router.get('/classes', cacheEndpoint(60), hierarchyController.getClasses);
// Masters bundle never cached globally so authenticated admin users are never leaked to anonymous callers
router.get('/masters-bundle', optionalAuthenticateToken, hierarchyController.getMastersBundle);
router.get('/scoped-view', authenticateToken, hierarchyController.getScopedHierarchy);

// Student Roster endpoints (for weekly 5-6 student NCF-FS / HPC observation checklist)
router.get('/students', authenticateToken, hierarchyController.getStudents);
router.post('/students', authenticateToken, requireRoles(['TEACHER', 'BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy/students');
  next();
}, hierarchyController.createStudent);

// Administrative onboarding & Master Data CRUD endpoints
router.post('/districts', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.createDistrict);
router.put('/districts/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.updateDistrict);
router.delete('/districts/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.deleteDistrict);

router.post('/blocks', authenticateToken, requireRoles(['DISTRICT_ADMIN', 'SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.createBlock);
router.put('/blocks/:id', authenticateToken, requireRoles(['DISTRICT_ADMIN', 'SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.updateBlock);
router.delete('/blocks/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.deleteBlock);

router.post('/schools', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.createSchool);
router.put('/schools/:id', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.updateSchool);
router.delete('/schools/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.deleteSchool);

router.post('/classes', authenticateToken, requireRoles(['SUPER_ADMIN']), hierarchyController.createClass);
router.put('/classes/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), hierarchyController.updateClass);
router.delete('/classes/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), hierarchyController.deleteClass);

router.get('/users', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), hierarchyController.getUsers);
router.post('/users', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.createScopedUser);
router.put('/users/:id', authenticateToken, requireRoles(['BLOCK_ADMIN', 'DISTRICT_ADMIN', 'SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.updateUser);
router.delete('/users/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/hierarchy');
  next();
}, hierarchyController.deleteUser);

// Dynamic Content Management (CMS) endpoints (Super Admin)
router.put('/cms', authenticateToken, requireRoles(['SUPER_ADMIN']), hierarchyController.updateCmsContent);
router.post('/cms/phonemes', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/phonics');
  next();
}, hierarchyController.savePhonemeItem);
router.delete('/cms/phonemes/:code', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/phonics');
  next();
}, hierarchyController.deletePhonemeItem);
router.post('/cms/curriculums', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/phonics');
  next();
}, hierarchyController.saveCurriculumItem);
router.delete('/cms/curriculums/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/phonics');
  next();
}, hierarchyController.deleteCurriculumItem);

module.exports = router;
