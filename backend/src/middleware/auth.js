const jwt = require('jsonwebtoken');
const config = require('../config/environment');
const { memoryStore } = require('../database/db');
const { isTokenRevoked } = require('../utils/security');

function resolveUserFromToken(token) {
  const decoded = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });

  if (decoded.jti && isTokenRevoked(decoded.jti)) {
    const err = new Error('Session has been revoked. Please sign in again.');
    err.statusCode = 401;
    throw err;
  }

  const user = memoryStore.users.find(u => u.id === decoded.id);
  if (!user) {
    const err = new Error('Invalid token: User identity does not exist in registry.');
    err.statusCode = 401;
    throw err;
  }

  // Invalidate tokens issued before the last password change
  if (user.password_changed_at && decoded.iat) {
    const changedSec = Math.floor(new Date(user.password_changed_at).getTime() / 1000);
    if (decoded.iat < changedSec) {
      const err = new Error('Credentials were updated. Please sign in again.');
      err.statusCode = 401;
      throw err;
    }
  }

  return { decoded, user };
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Bearer token missing in authorization header.'
    });
  }

  try {
    const { decoded, user } = resolveUserFromToken(token);

    req.tokenClaims = decoded;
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
    const status = err.statusCode || 401;
    return res.status(status).json({
      success: false,
      message: err.statusCode ? err.message : 'Expired or malformed authorization token.'
    });
  }
}

// Optional auth: attaches req.user if a valid Bearer token is present, without blocking anonymous callers
function optionalAuthenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) return next();

  try {
    const { decoded, user } = resolveUserFromToken(token);
    req.tokenClaims = decoded;
    req.user = user;
    req.scope = {
      role: user.role,
      districtId: user.district_id,
      blockId: user.block_id,
      schoolId: user.school_id,
      assignedGrade: user.assigned_grade
    };
  } catch (_) {
    // Ignore invalid optional tokens; request proceeds unauthenticated
  }
  next();
}

function requireRoles(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (req.user.registration_status === 'REJECTED') {
      return res.status(403).json({
        success: false,
        message: 'Account registration has been rejected. Contact DIET Gangtok administrator.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to access this resource.'
      });
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  optionalAuthenticateToken,
  requireRoles,
  resolveUserFromToken
};
