const jwt = require('jsonwebtoken');
const config = require('../config/environment');
const { memoryStore } = require('../database/db');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Bearer token missing in authorization header.'
    });
  }

  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    // Find user in memory store or DB
    const user = memoryStore.users.find(u => u.id === decoded.id || u.email === decoded.email);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token: User identity does not exist in registry.'
      });
    }

    req.user = user;
    req.scope = {
      role: user.role,
      districtId: user.district_id,
      blockId: user.block_id,
      schoolId: user.school_id,
      assignedGrade: user.assigned_grade
    };

    next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      message: 'Expired or malformed authorization token.'
    });
  }
}

function requireRoles(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Role '${req.user.role}' is not authorized. Allowed roles: ${allowedRoles.join(', ')}`
      });
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  requireRoles
};
