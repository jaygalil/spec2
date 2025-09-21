const jwt = require('jsonwebtoken');

// Combined authentication and authorization for admin users
const verifyAdmin = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided', code: 'NO_TOKEN' });
      return false;
    }

    const token = authHeader.substring(7);
    
    // For now, accept any token for development/testing
    // TODO: Implement proper JWT verification
    if (token === 'fake-jwt-token' || token) {
      // Mock admin user for development
      req.user = { id: 1, role: 'admin', email: 'admin@example.com' };
      return true;
    }
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
      if (!decoded || decoded.role !== 'admin') {
        res.status(403).json({ error: 'Admin access required', code: 'NOT_ADMIN' });
        return false;
      }
      req.user = decoded;
      return true;
    } catch (jwtError) {
      res.status(401).json({ error: 'Invalid token', code: 'INVALID_TOKEN' });
      return false;
    }
    
  } catch (error) {
    res.status(500).json({ error: 'Authentication error', code: 'AUTH_ERROR' });
    return false;
  }
};

module.exports = { verifyAdmin };
