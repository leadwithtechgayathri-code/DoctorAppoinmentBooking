const jwt = require('jsonwebtoken');
const db = require('../config/database');

// JWT Middleware for authentication
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    // 1. The token must still have a live session. Logging out, an admin ending the
    //    session, or a password reset deletes it, so the token stops working at once.
    db.query(
      'SELECT 1 FROM user_session WHERE jwt_token = ? AND expires_at > NOW() LIMIT 1',
      [token],
      (dbErr, rows) => {
        if (dbErr) {
          console.error('❌ Session check failed:', dbErr.message);
          return res.status(500).json({ message: 'Could not verify session' });
        }
        if (!rows || rows.length === 0) {
          return res.status(401).json({ message: 'Session has ended. Please log in again.', code: 'SESSION_ENDED' });
        }

        // 2. After an admin password reset the user must choose a new password before
        //    doing anything else. Only changing the password and logging out are allowed.
        if (user.mustChangePassword) {
          const path = (req.originalUrl || '').split('?')[0];
          if (path !== '/api/change-password' && path !== '/api/logout') {
            return res.status(403).json({ message: 'You must change your password first', code: 'PASSWORD_CHANGE_REQUIRED' });
          }
        }

        req.user = user;
        next();
      }
    );
  });
};

// Session management functions
const createSession = (userId, token) => {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
  console.log('💾 Creating session in database for user ID:', userId);
  
  return new Promise((resolve, reject) => {
    db.query(
      'INSERT INTO user_session (user_id, jwt_token, expires_at) VALUES (?, ?, ?)',
      [userId, token, expiresAt],
      (err, result) => {
        if (err) {
          console.error('❌ Error creating session:', err);
          reject(err);
        } else {
          console.log('✅ Session created successfully, session ID:', result.insertId);
          resolve(result);
        }
      }
    );
  });
};

const validateSession = (token) => {
  return new Promise((resolve, reject) => {
    db.query(
      'SELECT * FROM user_session WHERE jwt_token = ? AND expires_at > NOW()',
      [token],
      (err, results) => {
        if (err) {
          console.error('Error validating session:', err);
          reject(err);
        } else {
          resolve(results.length > 0);
        }
      }
    );
  });
};

const deleteSession = (token) => {
  console.log('🗑️ Deleting session from database');
  return new Promise((resolve, reject) => {
    db.query(
      'DELETE FROM user_session WHERE jwt_token = ?',
      [token],
      (err, result) => {
        if (err) {
          console.error('❌ Error deleting session:', err);
          reject(err);
        } else {
          console.log('✅ Session deleted successfully, affected rows:', result.affectedRows);
          resolve(result);
        }
      }
    );
  });
};

const cleanupExpiredSessions = () => {
  return new Promise((resolve, reject) => {
    db.query(
      'DELETE FROM user_session WHERE expires_at <= NOW()',
      (err, result) => {
        if (err) {
          console.error('Error cleaning up expired sessions:', err);
          reject(err);
        } else {
          console.log(`Cleaned up ${result.affectedRows} expired sessions`);
          resolve(result);
        }
      }
    );
  });
};

// Clean up expired sessions every hour
setInterval(cleanupExpiredSessions, 60 * 60 * 1000);

module.exports = {
  authenticateToken,
  createSession,
  validateSession,
  deleteSession,
  cleanupExpiredSessions
}; 