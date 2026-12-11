const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { createSession, deleteSession } = require('../middleware/auth');
const { generateUserId } = require('../utils/helpers');

// Login endpoint
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    console.log('🔐 Login attempt for email:', email);

    // Find user by email
    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
      if (err) {
        console.error('❌ Database error during login:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      if (results.length === 0) {
        console.log('❌ Login failed: User not found');
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const user = results[0];
      console.log('👤 User found:', { id: user.id, role: user.role, email: user.email });

      // Check password
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        console.log('❌ Login failed: Invalid password');
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      // Generate JWT token. A user logging in with a temporary password (set by an
      // admin reset) gets a token that only allows changing the password.
      const mustChangePassword = !!user.mustChangePassword;
      const token = jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role,
          name: user.name,
          mustChangePassword
        },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
      );

      console.log('✅ Login successful for user:', user.id);

      // Create session
      try {
        await createSession(user.id, token);
      } catch (sessionError) {
        // Every request checks for a live session, so a token without one is useless
        console.error('❌ Session creation failed:', sessionError);
        return res.status(500).json({ message: 'Could not start a session. Please try again.' });
      }

      res.json({
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          mustChangePassword
        }
      });
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Register endpoint
const register = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    // Public sign-up creates patients only. Doctors are added by an admin
    // (POST /api/admin/doctors); admins are never created through sign-up.
    const role = String(req.body.role || 'PATIENT').toUpperCase();
    if (role !== 'PATIENT') {
      return res.status(403).json({ message: 'Only patient accounts can be created through sign-up' });
    }

    if (!email || !password || !name) {
      return res.status(400).json({ message: 'Email, password and name are required' });
    }

    console.log('📝 Registration attempt for:', { email, name, role });

    // Check if user already exists
    db.query('SELECT id FROM users WHERE email = ?', [email], async (err, results) => {
      if (err) {
        console.error('❌ Database error checking existing user:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      if (results.length > 0) {
        console.log('❌ Registration failed: Email already exists');
        return res.status(400).json({ message: 'Email already registered' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Generate user ID
      generateUserId(role, async (err, userId) => {
        if (err) {
          console.error('❌ Error generating user ID:', err);
          return res.status(500).json({ message: 'Error creating user' });
        }

        // Create user
        const userData = {
          id: userId,
          email,
          password_hash: hashedPassword,
          name,
          role
        };

        console.log('Role value at registration:', role);
        db.query('INSERT INTO users SET ?', userData, (err, result) => {
          if (err) {
            console.error('❌ Error creating user:', err);
            return res.status(500).json({ message: 'Error creating user' });
          }

          console.log('✅ User created successfully:', userId);

          function sendRegistrationResponse() {
            // Generate JWT token
            const token = jwt.sign(
              { 
                userId: userId, 
                email: email, 
                role: role,
                name: name 
              },
              process.env.JWT_SECRET || 'your-secret-key',
              { expiresIn: '24h' }
            );

            // Create the session before handing out the token (every request checks it)
            const respond = () => res.status(201).json({
              message: 'User registered successfully',
              token,
              user: {
                id: userId,
                email,
                name,
                role
              }
            });
            createSession(userId, token).then(respond).catch(err => {
              console.error('❌ Session creation failed:', err);
              // The account exists; the user can still log in normally
              res.status(201).json({ message: 'User registered successfully. Please log in.', user: { id: userId, email, name, role } });
            });
          }

          // Normalize role check to handle case and whitespace
          if (role && role.trim().toUpperCase() === 'PATIENT') {
            const patientId = userId; // Use the same ID for patient table
            const patientData = {
              id: patientId,
              user_id: userId,
              full_name: name,
              gender: '',
              dateOfBirth: null,
              address: '',
              city: '',
              state: '',
              country: '',
              zipCode: '',
              phone: '',
              contact_number: '',
              emergencyContact: '',
              emergencyPhone: '',
              emergencyRelation: '',
              occupation: '',
              preferredLanguage: '',
              bloodType: '',
              allergies: '',
              chronicConditions: '',
              currentMedications: '',
              previousSurgeries: '',
              familyMedicalHistory: '',
              primaryCarePhysician: '',
              medicalHistory: '',
              alcoholConsumption: '',
              smokingStatus: '',
              exerciseFrequency: '',
              profileCompleted: false,
              profileCompletionPercentage: 0,
              registrationDate: new Date(),
              lastLoginDate: null,
              status: 'active',
              token: null,
              profileImage: null,
              createdAt: new Date(),
              updatedAt: new Date()
            };
            console.log('Attempting to insert patient row:', patientData);
            db.query('INSERT INTO patient SET ?', patientData, (err, result) => {
              if (err) {
                console.error('❌ Error creating patient row:', err);
                return res.status(500).json({ message: 'Error creating patient row' });
              }
              console.log('✅ Patient row inserted:', result);
              // Only send response after patient insert
              sendRegistrationResponse();
            });
          } else {
            // For non-patients, send response immediately
            sendRegistrationResponse();
          }
        });
      });
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Logout endpoint
const logout = async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      try {
        await deleteSession(token);
        console.log('✅ Logout successful for user:', req.user.userId);
      } catch (sessionError) {
        console.error('❌ Session deletion failed:', sessionError);
      }
    }

    res.json({ message: 'Logout successful' });
  } catch (error) {
    console.error('❌ Logout error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Change own password (any logged-in user). Also used to replace a temporary
// password after an admin reset; returns a fresh token without the restriction.
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from the current one' });
    }

    db.query('SELECT * FROM users WHERE id = ?', [req.user.userId], async (err, results) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      if (results.length === 0) return res.status(404).json({ message: 'User not found' });

      const user = results[0];
      const valid = await bcrypt.compare(currentPassword, user.password_hash);
      if (!valid) {
        return res.status(401).json({ message: 'Current password is incorrect' });
      }

      const hash = await bcrypt.hash(newPassword, 10);
      db.query('UPDATE users SET password_hash = ?, mustChangePassword = FALSE WHERE id = ?', [hash, user.id], async (err2) => {
        if (err2) return res.status(500).json({ message: 'Error updating password' });

        // Issue a normal token and replace the restricted session
        const token = jwt.sign(
          { userId: user.id, email: user.email, role: user.role, name: user.name, mustChangePassword: false },
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: '24h' }
        );
        const oldToken = (req.headers['authorization'] || '').split(' ')[1];
        try {
          if (oldToken) await deleteSession(oldToken);
          await createSession(user.id, token);
        } catch (sessionError) {
          console.error('❌ Session update after password change failed:', sessionError);
        }

        res.json({
          message: 'Password changed successfully',
          token,
          user: { id: user.id, email: user.email, name: user.name, role: user.role, mustChangePassword: false }
        });
      });
    });
  } catch (error) {
    console.error('❌ Change password error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  login,
  register,
  logout,
  changePassword
}; 