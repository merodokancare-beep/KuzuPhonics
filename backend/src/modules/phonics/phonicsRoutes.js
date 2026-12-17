const express = require('express');
const router = express.Router();
const phonicsController = require('./phonicsController');
const { authenticateToken, requireRoles } = require('../../middleware/auth');
const { cacheEndpoint, invalidateCache } = require('../../middleware/cache');

// Micro-cached for 60 seconds (NCF-FS 2022 standardized phonemes & 2027 curriculum)
router.get('/curriculum', cacheEndpoint(60), phonicsController.getCurriculum);
router.get('/teachers-guide', cacheEndpoint(60), phonicsController.getTeachersGuide);
router.get('/phonemes-library', cacheEndpoint(120), phonicsController.getPhonemesLibrary);
router.get('/tasks/:id', cacheEndpoint(30), phonicsController.getTaskById);
router.get('/tasks/:id/interactive-reference', cacheEndpoint(60), phonicsController.getInteractiveReference);
router.put('/tasks/:id/cue-points', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res, next) => {
  invalidateCache('/phonics');
  next();
}, phonicsController.updateInteractiveCuePoints);

module.exports = router;
