const db = require('../config/database');
const { calculateProfileCompletion } = require('../utils/helpers');

// Accept "HH:MM" or "HH:MM:SS" (the database returns times with seconds); return "HH:MM" or null.
const normalizeTime = (t) => {
  const m = typeof t === 'string' ? t.trim().match(/^(\d{2}):(\d{2})(?::\d{2})?$/) : null;
  return m ? `${m[1]}:${m[2]}` : null;
};

// Get patient profile
const getPatientProfile = async (req, res) => {
  try {
    const { patientId } = req.params;
    
    console.log('👤 PATIENT: Fetching patient profile:', patientId);
    
    // Check if user is requesting their own profile or is admin
    if (req.user.role !== 'ADMIN' && req.user.userId !== patientId) {
      console.log('❌ Access denied: User can only access their own profile');
      return res.status(403).json({ message: 'Access denied' });
    }

    const query = `
      SELECT 
        u.id,
        u.email,
        u.name,
        u.role,
        u.createdAt,
        p.full_name,
        p.contact_number,
        p.dateOfBirth,
        p.gender,
        p.bloodType,
        p.address,
        p.city,
        p.state,
        p.zipCode,
        p.country,
        p.emergencyContact,
        p.emergencyPhone,
        p.emergencyRelation,
        p.allergies,
        p.currentMedications,
        p.medicalHistory,
        p.chronicConditions,
        p.previousSurgeries,
        p.familyMedicalHistory,
        p.primaryCarePhysician,
        p.preferredLanguage,
        p.occupation,
        p.smokingStatus,
        p.alcoholConsumption,
        p.exerciseFrequency,
        p.profileCompleted,
        p.profileCompletionPercentage,
        p.createdAt,
        p.updatedAt
      FROM users u
      LEFT JOIN patient p ON u.id = p.user_id
      WHERE u.id = ? AND u.role = 'PATIENT'
    `;

    db.query(query, [patientId], (err, results) => {
      if (err) {
        console.error('❌ Database error fetching patient profile:', err);
        return res.status(500).json({ message: 'Error fetching patient profile' });
      }

      if (results.length === 0) {
        console.log('❌ Patient not found:', patientId);
        return res.status(404).json({ message: 'Patient not found' });
      }

      console.log('✅ Successfully fetched patient profile:', patientId);
      res.json(results[0]);
    });
  } catch (error) {
    console.error('❌ Error fetching patient profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Update patient profile
const updatePatientProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;
    
    console.log('📝 PATIENT: Updating patient profile:', userId);
    
    // Check if user is updating their own profile or is admin
    if (req.user.role !== 'ADMIN' && req.user.userId !== userId) {
      console.log('❌ Access denied: User can only update their own profile');
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update user data
    const userUpdateData = {};
    const patientUpdateData = {};
    // If either name or full_name is present, update both fields in both tables
    if (updateData.name || updateData.full_name) {
      const newName = updateData.name || updateData.full_name;
      userUpdateData.name = newName;
      patientUpdateData.full_name = newName;
    }
    if (updateData.email) userUpdateData.email = updateData.email;

    // Update patient data
    // Already handled full_name above
    if (updateData.contact_number) patientUpdateData.contact_number = updateData.contact_number;
    if (updateData.dateOfBirth) patientUpdateData.dateOfBirth = updateData.dateOfBirth;
    if (updateData.gender) patientUpdateData.gender = updateData.gender;
    if (updateData.bloodType) patientUpdateData.bloodType = updateData.bloodType;
    if (updateData.address) patientUpdateData.address = updateData.address;
    if (updateData.city) patientUpdateData.city = updateData.city;
    if (updateData.state) patientUpdateData.state = updateData.state;
    if (updateData.zipCode) patientUpdateData.zipCode = updateData.zipCode;
    if (updateData.country) patientUpdateData.country = updateData.country;
    if (updateData.emergencyContact) patientUpdateData.emergencyContact = updateData.emergencyContact;
    if (updateData.emergencyPhone) patientUpdateData.emergencyPhone = updateData.emergencyPhone;
    if (updateData.emergencyRelation) patientUpdateData.emergencyRelation = updateData.emergencyRelation;
    if (updateData.allergies) patientUpdateData.allergies = updateData.allergies;
    if (updateData.currentMedications) patientUpdateData.currentMedications = updateData.currentMedications;
    if (updateData.medicalHistory) patientUpdateData.medicalHistory = updateData.medicalHistory;
    if (updateData.chronicConditions) patientUpdateData.chronicConditions = updateData.chronicConditions;
    if (updateData.previousSurgeries) patientUpdateData.previousSurgeries = updateData.previousSurgeries;
    if (updateData.familyMedicalHistory) patientUpdateData.familyMedicalHistory = updateData.familyMedicalHistory;
    if (updateData.primaryCarePhysician) patientUpdateData.primaryCarePhysician = updateData.primaryCarePhysician;
    if (updateData.preferredLanguage) patientUpdateData.preferredLanguage = updateData.preferredLanguage;
    if (updateData.occupation) patientUpdateData.occupation = updateData.occupation;
    if (updateData.smokingStatus) patientUpdateData.smokingStatus = updateData.smokingStatus;
    if (updateData.alcoholConsumption) patientUpdateData.alcoholConsumption = updateData.alcoholConsumption;
    if (updateData.exerciseFrequency) patientUpdateData.exerciseFrequency = updateData.exerciseFrequency;

    db.beginTransaction((err) => {
      if (err) {
        console.error('❌ Error starting transaction:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      // Move function declarations above their usage
      const updatePatientProfileData = () => {
        // Fetch current patient data from DB for accurate completion calculation
        db.query('SELECT * FROM patient WHERE user_id = ?', [userId], (err, results) => {
          if (err) {
            console.error('❌ Error fetching patient for completion calculation:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Error updating patient profile' });
            });
          }
          const dbProfile = results[0] || {};
          const currentProfileData = { ...dbProfile, ...patientUpdateData };
          const completionPercentage = calculateProfileCompletion(currentProfileData);
          patientUpdateData.profileCompletionPercentage = completionPercentage;
          patientUpdateData.profileCompleted = completionPercentage >= 80;
          patientUpdateData.updatedAt = new Date();

          // Upsert logic: check if patient row exists
          db.query('SELECT id FROM patient WHERE user_id = ?', [userId], (err, results) => {
            if (err) {
              console.error('❌ Error checking patient existence:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Database error' });
              });
            }

            if (results.length > 0) {
              // Patient row exists, do UPDATE
              db.query('UPDATE patient SET ? WHERE user_id = ?', [patientUpdateData, userId], (err, result) => {
                if (err) {
                  console.error('❌ Error updating patient profile:', err);
                  return db.rollback(() => {
                    res.status(500).json({ message: 'Error updating patient profile' });
                  });
                }
                commitTransaction();
              });
            } else {
              // Patient row does not exist, do INSERT
              const newPatientId = 'PAT' + Date.now();
              const insertData = { id: newPatientId, user_id: userId, ...patientUpdateData };
              db.query('INSERT INTO patient SET ?', insertData, (err, result) => {
                if (err) {
                  console.error('❌ Error inserting new patient row:', err);
                  return db.rollback(() => {
                    res.status(500).json({ message: 'Error creating patient profile' });
                  });
                }
                commitTransaction();
              });
            }
          });
        });
      };

      const commitTransaction = () => {
        // Update all related appointments with new patient info
        const updateAppointmentQuery = `UPDATE appointment SET patientName = ?, patientEmail = ?, patientPhone = ? WHERE patientId = ?`;
        db.query(
          updateAppointmentQuery,
          [
            patientUpdateData.full_name || '',
            userUpdateData.email || '',
            patientUpdateData.contact_number || '',
            userId
          ],
          (err) => {
            if (err) {
              console.error('❌ Error updating appointments with new patient info:', err);
              // Continue to commit transaction even if appointment update fails
            }
            db.commit((err) => {
              if (err) {
                console.error('❌ Error committing transaction:', err);
                return db.rollback(() => {
                  res.status(500).json({ message: 'Error updating patient' });
                });
              }
              console.log('✅ Patient profile updated successfully:', userId);
              res.json({ 
                message: 'Patient profile updated successfully',
                profileCompletionPercentage: patientUpdateData.profileCompletionPercentage || 0
              });
            });
          }
        );
      };

      // Update user if there are user fields to update
      if (Object.keys(userUpdateData).length > 0) {
        db.query('UPDATE users SET ? WHERE id = ? AND role = "PATIENT"', [userUpdateData, userId], (err, result) => {
          if (err) {
            console.error('❌ Error updating user:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Error updating patient' });
            });
          }

          if (result.affectedRows === 0) {
            return db.rollback(() => {
              res.status(404).json({ message: 'Patient not found' });
            });
          }

          // Update patient profile
          if (Object.keys(patientUpdateData).length > 0) {
            updatePatientProfileData();
          } else {
            commitTransaction();
          }
        });
      } else {
        // Only update patient profile
        if (Object.keys(patientUpdateData).length > 0) {
          updatePatientProfileData();
        } else {
          return res.status(400).json({ message: 'No data to update' });
        }
      }
    });
  } catch (error) {
    console.error('❌ Error updating patient profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get user profile (general)
const getUserProfile = async (req, res) => {
  try {
    console.log('👤 USER: Fetching user profile for:', req.user.userId);

    const query = `
      SELECT 
        id,
        email,
        name,
        role,
        createdAt
      FROM users 
      WHERE id = ?
    `;

    db.query(query, [req.user.userId], (err, results) => {
      if (err) {
        console.error('❌ Database error fetching user profile:', err);
        return res.status(500).json({ message: 'Error fetching user profile' });
      }

      if (results.length === 0) {
        console.log('❌ User not found:', req.user.userId);
        return res.status(404).json({ message: 'User not found' });
      }

      console.log('✅ Successfully fetched user profile');
      res.json(results[0]);
    });
  } catch (error) {
    console.error('❌ Error fetching user profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get all users (admin only)
const getAllUsers = async (req, res) => {
  try {
    console.log('👥 ADMIN: Fetching all users');
    
    // Check if user is admin
    if (req.user.role !== 'ADMIN') {
      console.log('❌ Access denied: User is not admin');
      return res.status(403).json({ message: 'Admin access required' });
    }

    const query = `
      SELECT 
        id,
        email,
        name,
        role,
        createdAt
      FROM users 
      ORDER BY createdAt DESC
    `;

    db.query(query, (err, results) => {
      if (err) {
        console.error('❌ Database error fetching users:', err);
        return res.status(500).json({ message: 'Error fetching users' });
      }

      console.log(`✅ Successfully fetched ${results.length} users`);
      res.json(results);
    });
  } catch (error) {
    console.error('❌ Error fetching users:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get all sessions (admin only)
const getAllSessions = async (req, res) => {
  try {
    console.log('🔐 ADMIN: Fetching all sessions');
    
    // Check if user is admin
    if (req.user.role !== 'ADMIN') {
      console.log('❌ Access denied: User is not admin');
      return res.status(403).json({ message: 'Admin access required' });
    }

    const query = `
      SELECT 
        s.id,
        s.user_id,
        s.jwt_token,
        s.expires_at,
        s.created_at,
        u.name,
        u.email,
        u.role
      FROM user_session s
      JOIN users u ON s.user_id = u.id
      ORDER BY s.created_at DESC
    `;

    db.query(query, (err, results) => {
      if (err) {
        console.error('❌ Database error fetching sessions:', err);
        return res.status(500).json({ message: 'Error fetching sessions' });
      }

      console.log(`✅ Successfully fetched ${results.length} sessions`);
      res.json(results);
    });
  } catch (error) {
    console.error('❌ Error fetching sessions:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Delete session (admin only)
const deleteSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    console.log('🗑️ ADMIN: Deleting session:', sessionId);
    
    // Check if user is admin
    if (req.user.role !== 'ADMIN') {
      console.log('❌ Access denied: User is not admin');
      return res.status(403).json({ message: 'Admin access required' });
    }

    db.query('DELETE FROM user_session WHERE id = ?', [sessionId], (err, result) => {
      if (err) {
        console.error('❌ Error deleting session:', err);
        return res.status(500).json({ message: 'Error deleting session' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Session not found' });
      }

      console.log('✅ Session deleted successfully:', sessionId);
      res.json({ message: 'Session deleted successfully' });
    });
  } catch (error) {
    console.error('❌ Error deleting session:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Validate phone number
// const validatePhone = async (req, res) => {
//   try {
//     const { phone } = req.body;
    
//     if (!phone) {
//       return res.status(400).json({ message: 'Phone number is required' });
//     }

//     console.log('📞 Validating phone number:', phone);

//     // Check if phone number already exists
//     db.query('SELECT id FROM patient WHERE contact_number = ?', [phone], (err, results) => {
//       if (err) {
//         console.error('❌ Database error validating phone:', err);
//         return res.status(500).json({ message: 'Error validating phone number' });
//       }

//       const isAvailable = results.length === 0;
//       console.log('✅ Phone validation completed:', { phone, isAvailable });
//       res.json({ 
//         available: isAvailable,
//         message: isAvailable ? 'Phone number is available' : 'Phone number already exists'
//       });
//     });
//   } catch (error) {
//     console.error('❌ Error validating phone:', error);
//     res.status(500).json({ message: 'Internal server error' });
//   }
// };

// ✅ Add debug logs to validatePhone
const validatePhone = async (req, res) => {
  try {
    const { phone, userId } = req.body;
    
    console.log('📞 Phone validation request:', { phone, userId }); // Debug log
    
    if (!phone) {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    // ✅ Check if phone exists (excluding current user's phone)
    const query = userId 
      ? 'SELECT id FROM patient WHERE contact_number = ? AND user_id != ?' 
      : 'SELECT id FROM patient WHERE contact_number = ?';
    
    const params = userId ? [phone, userId] : [phone];

    db.query(query, params, (err, results) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({ message: 'Error validating phone' });
      }

      const isAvailable = results.length === 0;
      console.log('✅ Phone validation result:', { phone, isAvailable }); // Debug log
      res.json({ 
        available: isAvailable, // ✅ Ensure response uses 'available' (not 'isUnique')
        message: isAvailable ? 'Phone available' : 'Phone already exists'
      });
    });
  } catch (error) {
    console.error('❌ Validation error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};


// Validate email
const validateEmail = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    console.log('📧 Validating email:', email);

    // Check if email already exists
    db.query('SELECT id FROM users WHERE email = ?', [email], (err, results) => {
      if (err) {
        console.error('❌ Database error validating email:', err);
        return res.status(500).json({ message: 'Error validating email' });
      }

      const isAvailable = results.length === 0;
      console.log('✅ Email validation completed:', { email, isAvailable });
      res.json({ 
        available: isAvailable,
        message: isAvailable ? 'Email is available' : 'Email already exists'
      });
    });
  } catch (error) {
    console.error('❌ Error validating email:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Book an appointment (for logged-in patients)
const bookAppointment = async (req, res) => {
  try {
    // Only allow logged-in patients
    if (!req.user || req.user.role !== 'PATIENT') {
      return res.status(403).json({ message: 'Only logged-in patients can book appointments' });
    }

    const {
      doctorId,
      slotId,
      purpose,
      notes,
      insuranceProvider,
      patientIdNumber
    } = req.body;

    // Validate required fields
    if (!doctorId || !slotId || !purpose) {
      return res.status(400).json({ message: 'doctorId, slotId, and purpose are required' });
    }

    // Get patient info from DB
    const patientId = req.user.userId;
    let patient;
    let doctor;
    let slot;
    // Get patient
    const patientPromise = new Promise((resolve, reject) => {
      db.query('SELECT * FROM patient WHERE user_id = ?', [patientId], (err, results) => {
        if (err) return reject(err);
        if (!results || results.length === 0) return reject(new Error('Patient not found'));
        resolve(results[0]);
      });
    });
    // Get doctor
    const doctorPromise = new Promise((resolve, reject) => {
      db.query('SELECT * FROM doctor WHERE id = ?', [doctorId], (err, results) => {
        if (err) return reject(err);
        if (!results || results.length === 0) return reject(new Error('Doctor not found'));
        resolve(results[0]);
      });
    });
    // Get slot
    const slotPromise = new Promise((resolve, reject) => {
      db.query('SELECT * FROM doctor_slot WHERE id = ?', [slotId], (err, results) => {
        if (err) return reject(err);
        if (!results || results.length === 0) return reject(new Error('Slot not found'));
        resolve(results[0]);
      });
    });
    try {
      [patient, doctor, slot] = await Promise.all([patientPromise, doctorPromise, slotPromise]);
    } catch (err) {
      return res.status(404).json({ message: err.message });
    }

    // Check slot availability
    if (!slot.isAvailable || slot.bookedCount >= slot.maxPatients) {
      return res.status(400).json({ message: 'Slot is fully booked or unavailable' });
    }

    // Check if patient already has an active appointment for this slot
    const [existingRows] = await new Promise((resolve, reject) => {
      db.query(
        'SELECT id FROM appointment WHERE patientId = ? AND slotId = ? AND status NOT IN (\'CANCELLED\', \'NO_SHOW\')',
        [patient.id, slot.id],
        (err, results) => {
          if (err) return reject(err);
          resolve([results]);
        }
      );
    });
    if (existingRows && existingRows.length > 0) {
      return res.status(400).json({ message: 'You have already booked this slot.' });
    }

    // Check the patient has no other active appointment at an overlapping time (any doctor)
    const [clashRows] = await new Promise((resolve, reject) => {
      db.query(
        `SELECT a.id, a.doctorName, s.startTime
           FROM appointment a
           JOIN doctor_slot s ON s.id = a.slotId
          WHERE a.patientId = ?
            AND a.status NOT IN ('CANCELLED', 'NO_SHOW', 'COMPLETED')
            AND s.date = ?
            AND s.startTime < ? AND s.endTime > ?`,
        [patient.id, slot.date, slot.endTime, slot.startTime],
        (err, results) => {
          if (err) return reject(err);
          resolve([results]);
        }
      );
    });
    if (clashRows && clashRows.length > 0) {
      const clash = clashRows[0];
      return res.status(400).json({
        message: `You already have an appointment at this time (with Dr. ${clash.doctorName} at ${String(clash.startTime).slice(0, 5)}).`
      });
    }

    // Generate appointment ID (APT + 6 digit number)
    const generateAppointmentId = () => {
      const num = Math.floor(100000 + Math.random() * 900000);
      return `APT${num}`;
    };
    let appointmentId = generateAppointmentId();
    // Ensure uniqueness (very unlikely to collide, but check)
    let unique = false;
    while (!unique) {
      // eslint-disable-next-line no-await-in-loop
      const [rows] = await new Promise((resolve, reject) => {
        db.query('SELECT id FROM appointment WHERE id = ?', [appointmentId], (err, results) => {
          if (err) return reject(err);
          resolve([results]);
        });
      });
      if (!rows || rows.length === 0) unique = true;
      else appointmentId = generateAppointmentId();
    }

    // Insert appointment and update slot in a transaction
    db.beginTransaction(async (err) => {
      if (err) {
        return res.status(500).json({ message: 'Database error (begin transaction)' });
      }
      try {
        // Insert appointment
        const appointmentData = {
          id: appointmentId,
          patientId: patient.id,
          patientName: patient.full_name,
          patientEmail: patient.email,
          patientPhone: patient.contact_number,
          doctorId: doctor.id,
          doctorName: doctor.full_name,
          doctorSpecialization: doctor.department || doctor.qualification || '',
          slotId: slot.id,
          appointmentDate: slot.date,
          appointmentTime: slot.startTime,
          duration: 60, // default 60 min
          purpose,
          status: 'CONFIRMED',
          insuranceProvider: insuranceProvider || null,
          patientIdNumber: patientIdNumber || null,
          notes: notes || '',
          createdAt: new Date(),
          updatedAt: new Date(),
          doctorAvatar: doctor.avatar || null,
          rescheduleStatus: null,
          newAppointmentDate: null,
          newAppointmentTime: null,
          rescheduleStatusChangedAt: null
        };
        await new Promise((resolve, reject) => {
          db.query('INSERT INTO appointment SET ?', appointmentData, (err, result) => {
            if (err) return reject(err);
            resolve(result);
          });
        });
        // Update slot bookedCount
        await new Promise((resolve, reject) => {
          db.query('UPDATE doctor_slot SET bookedCount = bookedCount + 1 WHERE id = ?', [slot.id], (err, result) => {
            if (err) return reject(err);
            resolve(result);
          });
        });
        db.commit((err) => {
          if (err) {
            return db.rollback(() => {
              res.status(500).json({ message: 'Database error (commit)' });
            });
          }
          res.status(201).json({ message: 'Appointment booked successfully', appointment: appointmentData });
        });
      } catch (error) {
        db.rollback(() => {
          res.status(500).json({ message: 'Database error (transaction)', error: error.message });
        });
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// Cancel an appointment (for logged-in patients)
const cancelAppointment = async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'PATIENT') {
      return res.status(403).json({ message: 'Only logged-in patients can cancel appointments' });
    }
    const { appointmentId } = req.params;
    // Get appointment and check ownership
    db.query('SELECT * FROM appointment WHERE id = ?', [appointmentId], (err, results) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      if (!results || results.length === 0) return res.status(404).json({ message: 'Appointment not found' });
      const appointment = results[0];
      if (appointment.patientId !== req.user.userId) {
        return res.status(403).json({ message: 'Access denied: not your appointment' });
      }
      if (appointment.status === 'CANCELLED') {
        return res.status(400).json({ message: 'Appointment already cancelled' });
      }
      // Start transaction
      db.beginTransaction(err => {
        if (err) return res.status(500).json({ message: 'Database error (begin transaction)' });
        // Update appointment status
        db.query('UPDATE appointment SET status = ?, updatedAt = NOW() WHERE id = ?', ['CANCELLED', appointmentId], (err, result) => {
          if (err) return db.rollback(() => res.status(500).json({ message: 'Error updating appointment status' }));
          // Decrement slot bookedCount (not below 0)
          db.query('UPDATE doctor_slot SET bookedCount = GREATEST(bookedCount - 1, 0) WHERE id = ?', [appointment.slotId], (err, result) => {
            if (err) return db.rollback(() => res.status(500).json({ message: 'Error updating slot count' }));
            db.commit(err => {
              if (err) return db.rollback(() => res.status(500).json({ message: 'Database error (commit)' }));
              res.json({ message: 'Appointment cancelled and slot updated' });
            });
          });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// Request appointment reschedule (for logged-in patients)
const requestAppointmentReschedule = async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'PATIENT') {
      return res.status(403).json({ message: 'Only logged-in patients can request appointment reschedule' });
    }

    const { appointmentId } = req.params;
    const { newAppointmentDate, reason } = req.body;
    const newAppointmentTime = normalizeTime(req.body.newAppointmentTime);

    console.log('🔄 PATIENT: Requesting appointment reschedule:', {
      appointmentId,
      newAppointmentDate,
      newAppointmentTime,
      reason
    });

    // Validate required fields
    if (!newAppointmentDate || !newAppointmentTime || !reason) {
      return res.status(400).json({ 
        message: 'Missing required fields: newAppointmentDate, newAppointmentTime, and reason are required' 
      });
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(newAppointmentDate)) {
      return res.status(400).json({ 
        message: 'Invalid date format. Please use YYYY-MM-DD format' 
      });
    }

    // Validate time format (HH:MM, seconds already stripped by normalizeTime)
    if (!newAppointmentTime) {
      return res.status(400).json({
        message: 'Invalid time format. Please use HH:MM format'
      });
    }

    // Check if the new date is in the future
    const newDate = new Date(newAppointmentDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (newDate < today) {
      return res.status(400).json({ 
        message: 'New appointment date must be in the future' 
      });
    }

    // Check if appointment exists and can be rescheduled
    const checkQuery = `
      SELECT 
        a.*,
        d.full_name as doctorName,
        d.department as doctorSpecialization
      FROM appointment a
      LEFT JOIN doctor d ON a.doctorId = d.id
      WHERE a.id = ?
    `;

    db.query(checkQuery, [appointmentId], (err, results) => {
      if (err) {
        console.error('❌ Database error checking appointment:', err);
        return res.status(500).json({ message: 'Error checking appointment' });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      const appointment = results[0];

      if (appointment.patientId !== req.user.userId) {
        return res.status(403).json({ message: 'You can only reschedule your own appointments' });
      }

      // Check if appointment can be rescheduled
      if (appointment.status === 'CANCELLED' || appointment.status === 'COMPLETED') {
        return res.status(400).json({ 
          message: 'Cannot reschedule cancelled or completed appointments' 
        });
      }

      if (appointment.rescheduleStatus === 'REQUESTED') {
        return res.status(400).json({ 
          message: 'A reschedule request is already pending for this appointment' 
        });
      }

      if (appointment.rescheduleStatus === 'SUCCESSFUL' || appointment.rescheduleStatus === 'REJECTED') {
        return res.status(400).json({ 
          message: 'This appointment has already been processed for rescheduling' 
        });
      }

      // Truncate reason to max 30 characters for display
      const shortReason = reason.length > 30 ? reason.substring(0, 27) + '...' : reason;
      const updateQuery = `
        UPDATE appointment 
        SET 
          rescheduleStatus = 'REQUESTED',
          newAppointmentDate = ?,
          newAppointmentTime = ?,
          notes = ?,
          updatedAt = NOW()
        WHERE id = ?
      `;

      db.query(updateQuery, [newAppointmentDate, newAppointmentTime, shortReason, appointmentId], (err, result) => {
        if (err) {
          console.error('❌ Database error updating appointment:', err);
          return res.status(500).json({ message: 'Error updating appointment' });
        }

        console.log('✅ Successfully requested appointment reschedule:', appointmentId);
        res.json({ 
          message: 'Reschedule request submitted successfully',
          appointmentId,
          newAppointmentDate,
          newAppointmentTime,
          reason: shortReason
        });
      });
    });
  } catch (error) {
    console.error('❌ Error requesting appointment reschedule:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// Get patient's reschedule requests
const getPatientRescheduleRequests = async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'PATIENT') {
      return res.status(403).json({ message: 'Only logged-in patients can view reschedule requests' });
    }

    const { patientId } = req.params;
    
    // Check if user is requesting their own reschedule requests or is admin
    if (req.user.userId !== patientId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const query = `
      SELECT 
        a.id,
        a.patientId,
        a.doctorId,
        a.appointmentDate,
        a.appointmentTime,
        a.status,
        a.purpose,
        a.rescheduleStatus,
        a.newAppointmentDate,
        a.newAppointmentTime,
        a.rescheduleStatusChangedAt,
        a.createdAt,
        a.updatedAt,
        d.full_name as doctorName,
        d.department as doctorSpecialization
      FROM appointment a
      LEFT JOIN doctor d ON a.doctorId = d.id
      WHERE a.patientId = ? AND a.rescheduleStatus IS NOT NULL
      ORDER BY a.updatedAt DESC
    `;

    db.query(query, [patientId], (err, results) => {
      if (err) {
        console.error('❌ Database error fetching reschedule requests:', err);
        return res.status(500).json({ message: 'Error fetching reschedule requests' });
      }

      console.log('✅ Successfully fetched reschedule requests for patient:', patientId);
      res.json(results);
    });
  } catch (error) {
    console.error('❌ Error fetching reschedule requests:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// Upload patient profile image
const uploadPatientProfileImage = (req, res) => {
  const { patientId } = req.params;
  console.log('Uploading profile image for patient:', patientId);

  if (!req.file) {
    console.log('No file uploaded');
    return res.status(400).json({ message: 'No file uploaded' });
  }

  console.log('File info:', req.file);

  const imageBuffer = req.file.buffer;
  db.query('UPDATE patient SET profileImage = ? WHERE id = ?', [imageBuffer, patientId], (err, result) => {
    if (err) {
      console.error('❌ Error saving profile image:', err);
      if (err && err.stack) console.error('Stack trace:', err.stack);
      return res.status(500).json({ message: 'Error saving profile image', error: err });
    }
    console.log('Profile image upload DB result:', result);
    res.json({ message: 'Profile image uploaded successfully' });
  });
};

// Get patient profile image
const getPatientProfileImage = (req, res) => {
  const { patientId } = req.params;
  console.log('Fetching profile image for patient:', patientId);
  db.query('SELECT profileImage FROM patient WHERE id = ?', [patientId], (err, results) => {
    if (err) {
      console.error('❌ Error fetching profile image:', err);
      return res.status(500).json({ message: 'Error fetching profile image', error: err });
    }
    console.log('Profile image fetch DB results:', results);
    if (!results || results.length === 0 || !results[0].profileImage) {
      console.log('Profile image not found for patient:', patientId);
      return res.status(404).json({ message: 'Profile image not found' });
    }
    const imageBuffer = results[0].profileImage;
    res.set('Content-Type', 'image/jpeg');
    res.send(imageBuffer);
  });
};

// Change appointment date directly (for patients)
const changeAppointmentDate = async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'PATIENT') {
      return res.status(403).json({ message: 'Only logged-in patients can change appointment dates' });
    }

    const { appointmentId } = req.params;
    const { newDate, reason } = req.body;
    const newTime = normalizeTime(req.body.newTime);

    console.log('📅 PATIENT: Changing appointment date directly:', {
      appointmentId,
      newDate,
      newTime,
      reason
    });

    // Validate required fields
    if (!newDate || !newTime) {
      return res.status(400).json({ 
        message: 'Missing required fields: newDate and newTime are required' 
      });
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(newDate)) {
      return res.status(400).json({ 
        message: 'Invalid date format. Please use YYYY-MM-DD format' 
      });
    }

    // Validate time format (HH:MM; seconds stripped by normalizeTime)
    if (!newTime) {
      return res.status(400).json({ 
        message: 'Invalid time format. Please use HH:MM format' 
      });
    }

    // Check if the new date is in the future
    const newDateObj = new Date(newDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (newDateObj < today) {
      return res.status(400).json({ 
        message: 'New appointment date must be in the future' 
      });
    }

    db.beginTransaction(async (err) => {
      if (err) {
        console.error('❌ Error starting transaction:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      try {
        // Get current appointment details
        const appointmentQuery = `
          SELECT a.*, d.full_name as doctorName, d.department as doctorSpecialization
          FROM appointment a
          LEFT JOIN doctor d ON a.doctorId = d.id
          WHERE a.id = ?
        `;
        
        const appointmentResult = await new Promise((resolve, reject) => {
          db.query(appointmentQuery, [appointmentId], (err, results) => {
            if (err) reject(err);
            else resolve(results);
          });
        });

        if (appointmentResult.length === 0) {
          return db.rollback(() => {
            res.status(404).json({ message: 'Appointment not found' });
          });
        }

        const appointment = appointmentResult[0];
        
        // Check if user owns this appointment
        if (appointment.patientId !== req.user.userId) {
          return db.rollback(() => {
            res.status(403).json({ message: 'Access denied: not your appointment' });
          });
        }

        // Check if appointment can be changed
        if (appointment.status === 'CANCELLED' || appointment.status === 'COMPLETED') {
          return db.rollback(() => {
            res.status(400).json({ 
              message: 'Cannot change cancelled or completed appointments' 
            });
          });
        }

        // Check if there's already a pending reschedule request
        if (appointment.rescheduleStatus === 'REQUESTED') {
          return db.rollback(() => {
            res.status(400).json({ 
              message: 'Cannot change appointment while a reschedule request is pending' 
            });
          });
        }

        // Find available slot for the new date and time
        const slotQuery = `
          SELECT id, date, startTime, endTime, maxPatients, bookedCount
          FROM doctor_slot
          WHERE doctor_id = ? 
            AND date = ? 
            AND startTime = ?
            AND isAvailable = TRUE 
            AND bookedCount < maxPatients
        `;

        const slotResult = await new Promise((resolve, reject) => {
          db.query(slotQuery, [appointment.doctorId, newDate, newTime], (err, results) => {
            if (err) reject(err);
            else resolve(results);
          });
        });

        if (slotResult.length === 0) {
          return db.rollback(() => {
            res.status(400).json({ 
              message: 'No available slot found for the selected date and time' 
            });
          });
        }

        const newSlot = slotResult[0];
        const oldSlotId = appointment.slotId;

        // The patient must not already have another active appointment at that time (any doctor)
        const clashResult = await new Promise((resolve, reject) => {
          db.query(
            `SELECT a.id, a.doctorName, s.startTime
               FROM appointment a
               JOIN doctor_slot s ON s.id = a.slotId
              WHERE a.patientId = ?
                AND a.id <> ?
                AND a.status NOT IN ('CANCELLED', 'NO_SHOW', 'COMPLETED')
                AND s.date = ?
                AND s.startTime < ? AND s.endTime > ?`,
            [appointment.patientId, appointmentId, newSlot.date, newSlot.endTime, newSlot.startTime],
            (err, results) => (err ? reject(err) : resolve(results))
          );
        });
        if (clashResult.length > 0) {
          const clash = clashResult[0];
          return db.rollback(() => {
            res.status(400).json({
              message: `You already have an appointment at this time (with Dr. ${clash.doctorName} at ${String(clash.startTime).slice(0, 5)}).`
            });
          });
        }

        // Update appointment with new date, time, and slot
        const updateAppointmentQuery = `
          UPDATE appointment 
          SET 
            slotId = ?,
            appointmentDate = ?,
            appointmentTime = ?,
            notes = CONCAT(COALESCE(notes, ''), '\n\nDate Changed: ', ?::text),
            updatedAt = NOW()
          WHERE id = ?
        `;

        const changeNote = `Changed from ${appointment.appointmentDate} ${appointment.appointmentTime} to ${newDate} ${newTime}. Reason: ${reason || 'Patient request'}`;

        await new Promise((resolve, reject) => {
          db.query(updateAppointmentQuery, [newSlot.id, newDate, newTime, changeNote, appointmentId], (err, result) => {
            if (err) reject(err);
            else resolve(result);
          });
        });

        // Update old slot booked count (decrease)
        await new Promise((resolve, reject) => {
          db.query('UPDATE doctor_slot SET bookedCount = GREATEST(bookedCount - 1, 0) WHERE id = ?', [oldSlotId], (err, result) => {
            if (err) reject(err);
            else resolve(result);
          });
        });

        // Update new slot booked count (increase)
        await new Promise((resolve, reject) => {
          db.query('UPDATE doctor_slot SET bookedCount = bookedCount + 1 WHERE id = ?', [newSlot.id], (err, result) => {
            if (err) reject(err);
            else resolve(result);
          });
        });

        // A slot that is now full stops being offered. (The old slot's flag is left
        // alone: doctors also use it to block slots on purpose.)
        await new Promise((resolve, reject) => {
          db.query('UPDATE doctor_slot SET isAvailable = FALSE WHERE id = ? AND bookedCount >= maxPatients', [newSlot.id],
            (err, result) => (err ? reject(err) : resolve(result)));
        });

        db.commit((err) => {
          if (err) {
            console.error('❌ Error committing transaction:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Error changing appointment date' });
            });
          }

          console.log('✅ Appointment date changed successfully:', appointmentId);
          res.json({
            message: 'Appointment date changed successfully',
            appointmentId: appointmentId,
            oldDate: appointment.appointmentDate,
            oldTime: appointment.appointmentTime,
            newDate: newDate,
            newTime: newTime,
            oldSlot: oldSlotId,
            newSlot: newSlot.id
          });
        });

      } catch (error) {
        console.error('❌ Error in changeAppointmentDate:', error);
        return db.rollback(() => {
          res.status(500).json({ message: 'Error changing appointment date' });
        });
      }
    });
  } catch (error) {
    console.error('❌ Error changing appointment date:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

module.exports = {
  getPatientProfile,
  updatePatientProfile,
  getUserProfile,
  getAllUsers,
  getAllSessions,
  deleteSession,
  validatePhone,
  validateEmail,
  bookAppointment,
  cancelAppointment,
  requestAppointmentReschedule,
  getPatientRescheduleRequests,
  uploadPatientProfileImage,
  getPatientProfileImage,
  changeAppointmentDate
}; 