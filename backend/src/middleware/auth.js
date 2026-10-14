/**
 * NSTU BNCC — Authentication & Authorization Middleware
 * Server-Side Access Control (Least Privilege)
 */

const jwt = require('jsonwebtoken');
require('dotenv').config();
const { JWT_SECRET } = require('../config/security');

function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required. Authorization header missing.' }
    });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid token format. Expected Bearer token.' }
    });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Token is invalid or has expired.' }
    });
  }
}

function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' }
      });
    }

    const userRole = req.user.role || 'Editor';
    if (!allowedRoles.includes(userRole) && userRole !== 'Super Administrator') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Insufficient administrative privileges.' }
      });
    }
    next();
  };
}

module.exports = {
  verifyToken,
  requireRole
};
