const { verifyToken } = require('../utils/auth');
const User = require('../models/User');
const Seller = require('../models/Seller');

/**
 * Middleware to verify JWT token and protect admin routes
 * Extracts token from Authorization header (Bearer <token>)
 * Decodes and validates token, attaches userId to request
 */
const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Missing or invalid authorization header' });
    }

    const token = authHeader.slice(7); // Remove "Bearer " prefix
    const decoded = verifyToken(token);

    // Attach userId and role to request for use in controllers
    req.userId = decoded.userId;
    req.userRole = decoded.role || 'admin'; // Backward compatibility
    
    console.log('Auth middleware - User ID:', req.userId, 'Role:', req.userRole);
    next();
  } catch (error) {
    console.error('Auth middleware error:', error.message);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

/**
 * Middleware to ensure only admins can access endpoint
 */
const adminOnly = async (req, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const user = await User.findById(req.userId);
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: 'Authorization check failed' });
  }
};

/**
 * Middleware to ensure only sellers can access endpoint
 */
const sellerOnly = async (req, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Verify role is seller
    if (req.userRole !== 'seller') {
      return res.status(403).json({ message: 'Seller access required' });
    }

    const seller = await Seller.findById(req.userId);
    if (!seller) {
      return res.status(403).json({ message: 'Seller account not found' });
    }

    if (!seller.isActive) {
      return res.status(403).json({ message: 'Seller account is inactive' });
    }

    if (!seller.isApproved) {
      return res.status(403).json({ message: 'Seller account is pending approval' });
    }

    req.seller = seller; // Attach seller object for convenience
    next();
  } catch (error) {
    console.error('Seller authorization error:', error);
    return res.status(500).json({ message: 'Authorization check failed' });
  }
};

module.exports = authMiddleware;
module.exports.adminOnly = adminOnly;
module.exports.sellerOnly = sellerOnly;
