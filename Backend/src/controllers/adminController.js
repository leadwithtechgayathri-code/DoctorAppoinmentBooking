const db = require('../config/database');
const { handleForeignKeyError } = require('../utils/helpers');

// Get all patients (admin only)
const getAllPatients = (req, res) => {
  console.log('👥 ADMIN: Fetching all patients');
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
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
      p.updatedAt,
      (SELECT MAX(a.appointmentDate) FROM appointment a
        WHERE a.patientId = p.id AND a.status = 'COMPLETED') AS lastVisit
    FROM users u
    LEFT JOIN patient p ON u.id = p.user_id
    WHERE u.role = 'PATIENT'
    ORDER BY u.createdAt DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching patients:', err);
      return res.status(500).json({ message: 'Error fetching patients' });
    }

    console.log(`✅ Successfully fetched ${results.length} patients`);
    res.json(results);
  });
};

// Get patient by ID (admin only)
const getPatientById = (req, res) => {
  const { patientId } = req.params;
  
  console.log('👥 ADMIN: Fetching patient by ID:', patientId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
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
      p.updatedAt,
      (SELECT MAX(a.appointmentDate) FROM appointment a
        WHERE a.patientId = p.id AND a.status = 'COMPLETED') AS lastVisit
    FROM users u
    LEFT JOIN patient p ON u.id = p.user_id
    WHERE u.id = ? AND u.role = 'PATIENT'
  `;

  db.query(query, [patientId], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching patient:', err);
      return res.status(500).json({ message: 'Error fetching patient' });
    }

    if (results.length === 0) {
      console.log('❌ Patient not found:', patientId);
      return res.status(404).json({ message: 'Patient not found' });
    }

    console.log('✅ Successfully fetched patient:', patientId);
    res.json(results[0]);
  });
};

// Delete patient (admin only)
const deletePatient = (req, res) => {
  const { patientId } = req.params;
  
  console.log('🗑️ ADMIN: Deleting patient:', patientId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  db.beginTransaction((err) => {
    if (err) {
      console.error('❌ Error starting transaction:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    const deleteUserAccount = () => {
      db.query('DELETE FROM users WHERE id = ? AND role = "PATIENT"', [patientId], (err, result) => {
        if (err) {
          console.error('❌ Error deleting user:', err);
          return db.rollback(() => {
            handleForeignKeyError('users', `id = ${patientId}`, err, (error) => {
              res.status(500).json({ message: error.message });
            });
          });
        }

        if (result.affectedRows === 0) {
          return db.rollback(() => {
            res.status(404).json({ message: 'Patient not found' });
          });
        }

        console.log('✅ Patient deleted successfully:', patientId);
        commitTransaction();
      });
    };

    const commitTransaction = () => {
      db.commit((err) => {
        if (err) {
          console.error('❌ Error committing transaction:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error deleting patient' });
          });
        }
        res.json({ message: 'Patient deleted successfully' });
      });
    };

    deleteUserAccount();
  });
};

// Update patient status (admin only)
const updatePatientStatus = (req, res) => {
  const { patientId } = req.params;
  const { status } = req.body;
  
  console.log('📝 ADMIN: Updating patient status:', { patientId, status });
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  if (!status) {
    return res.status(400).json({ message: 'Status is required' });
  }

  db.query('UPDATE users SET status = ? WHERE id = ? AND role = "PATIENT"', [status, patientId], (err, result) => {
    if (err) {
      console.error('❌ Error updating patient status:', err);
      return res.status(500).json({ message: 'Error updating patient status' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    console.log('✅ Patient status updated successfully:', patientId);
    res.json({ message: 'Patient status updated successfully' });
  });
};

// Send message to patient (admin only)
const sendMessageToPatient = (req, res) => {
  const { patientId } = req.params;
  const { message } = req.body;
  
  console.log('💬 ADMIN: Sending message to patient:', patientId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  if (!message) {
    return res.status(400).json({ message: 'Message is required' });
  }

  const messageData = {
    sender_id: req.user.userId,
    receiver_id: patientId,
    message: message,
    created_at: new Date()
  };

  db.query('INSERT INTO messages SET ?', messageData, (err, result) => {
    if (err) {
      console.error('❌ Error sending message:', err);
      return res.status(500).json({ message: 'Error sending message' });
    }

    console.log('✅ Message sent successfully to patient:', patientId);
    res.json({ message: 'Message sent successfully' });
  });
};

// Get all doctors (admin only)
const getAllDoctors = (req, res) => {
  console.log('👨‍⚕️ ADMIN: Fetching all doctors');
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    SELECT 
      u.id as userId,
      u.email,
      u.name,
      u.role,
      u.createdAt,
      d.id as id,
      d.full_name,
      d.qualification,
      d.experience,
      d.contact_number,
      d.department,
      d.gender,
      d.languages,
      d.licence_key,
      d.schedule,
      d.joiningMonth,
      d.joiningYear,
      d.status,
      d.avatar,
      d.profileImage,
      d.createdBy,
      d.created_at,
      d.availableSlots
    FROM users u
    LEFT JOIN doctor d ON u.id = d.user_id
    WHERE u.role = 'DOCTOR'
    ORDER BY u.createdAt DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching doctors:', err);
      return res.status(500).json({ message: 'Error fetching doctors' });
    }

    console.log(`✅ Successfully fetched ${results.length} doctors`);
    res.json(results);
  });
};

// Get doctor profile image (admin only)
const getDoctorProfileImage = (req, res) => {
  const { doctorId } = req.params;
  
  console.log('🖼️ ADMIN: Fetching doctor profile image:', doctorId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    SELECT d.avatar, d.profileImage
    FROM doctor d
    JOIN users u ON d.user_id = u.id
    WHERE u.id = ? AND u.role = 'DOCTOR'
  `;

  db.query(query, [doctorId], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching doctor image:', err);
      return res.status(500).json({ message: 'Error fetching doctor image' });
    }

    if (results.length === 0) {
      console.log('❌ Doctor not found:', doctorId);
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const doctor = results[0];
    
    // Check for avatar first (TEXT field), then profileImage (BLOB field)
    let profileImage = null;
    
    if (doctor.avatar) {
      profileImage = doctor.avatar;
      console.log('✅ Found avatar (TEXT) for doctor:', doctorId);
    } else if (doctor.profileImage) {
      // Convert BLOB to base64 if needed
      profileImage = doctor.profileImage.toString('base64');
      console.log('✅ Found profileImage (BLOB) for doctor:', doctorId);
    }

    if (!profileImage) {
      console.log('❌ No profile image found for doctor:', doctorId);
      return res.status(404).json({ message: 'Profile image not found' });
    }

    console.log('✅ Successfully fetched doctor profile image');
    res.json({ 
      profile_image: profileImage,
      image_type: doctor.avatar ? 'text' : 'blob'
    });
  });
};

// Create doctor (admin only)
const createDoctor = async (req, res) => {
  try {
    const { 
      email, 
      password, 
      name, 
      department, // Changed from specialization to department
      qualification, 
      experience, 
      contact_number,
      gender,
      languages,
      licence_key,
      schedule,
      joiningMonth,
      joiningYear,
      avatar,
      profileImage
    } = req.body;

    console.log('👨‍⚕️ ADMIN: Creating new doctor:', { email, name, department });

    // Check if user is admin
    if (req.user.role !== 'ADMIN') {
      console.log('❌ Access denied: User is not admin');
      return res.status(403).json({ message: 'Admin access required' });
    }

    // Validate required fields
    if (!email || !password || !name || !department) {
      return res.status(400).json({ message: 'Email, password, name, and department are required' });
    }

    // Set default values for missing fields only
    const defaultValues = {
      gender: gender || 'Not specified',
      languages: languages || 'English',
      licence_key: licence_key || 'PENDING',
      schedule: schedule || 'To be scheduled',
      joiningMonth: joiningMonth || new Date().getMonth() + 1, // Current month
      joiningYear: joiningYear || new Date().getFullYear(), // Current year
      avatar: avatar || null,
      profileImage: profileImage || null
    };

    // Log the received data to debug
    console.log('📥 Received doctor data from frontend:', {
      email,
      name,
      department,
      gender,
      languages,
      licence_key,
      schedule,
      joiningMonth,
      joiningYear,
      avatar: avatar ? 'Present' : 'Not provided',
      profileImage: profileImage ? 'Present' : 'Not provided'
    });

    // Check if user already exists
    db.query('SELECT id FROM users WHERE email = ?', [email], async (err, results) => {
      if (err) {
        console.error('❌ Database error checking existing user:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      if (results.length > 0) {
        console.log('❌ Doctor creation failed: Email already exists');
        return res.status(400).json({ message: 'Email already registered' });
      }

      // Hash password
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(password, 10);

      // Generate doctor ID
      const { generateUserId } = require('../utils/helpers');
      generateUserId('DOCTOR', async (err, doctorId) => {
        if (err) {
          console.error('❌ Error generating doctor ID:', err);
          return res.status(500).json({ message: 'Error creating doctor' });
        }

        // Create user
        const userData = {
          id: doctorId,
          email,
          password_hash: hashedPassword,
          name,
          role: 'DOCTOR'
        };

        db.query('INSERT INTO users SET ?', userData, (err, result) => {
          if (err) {
            console.error('❌ Error creating user:', err);
            return res.status(500).json({ message: 'Error creating doctor' });
          }

          // Generate a separate doctor ID for the doctor table
          const doctorTableId = `DR${Date.now()}`;
          
          // Create doctor profile
          const doctorData = {
            id: doctorTableId, // Use separate ID for doctor table
            user_id: doctorId, // Reference to user table
            full_name: name,
            qualification: qualification || '',
            experience: experience || 0,
            contact_number: contact_number || '',
            department: department || '', // Use department directly
            email: email, // Add email field which is required
            gender: gender || defaultValues.gender, // Use actual value if provided, otherwise default
            languages: languages || defaultValues.languages, // Use actual value if provided, otherwise default
            licence_key: licence_key || defaultValues.licence_key, // Use actual value if provided, otherwise default
            schedule: schedule || defaultValues.schedule, // Use actual value if provided, otherwise default
            joiningMonth: joiningMonth || defaultValues.joiningMonth, // Use actual value if provided, otherwise default
            joiningYear: joiningYear || defaultValues.joiningYear, // Use actual value if provided, otherwise default
            status: 'active',
            avatar: avatar || defaultValues.avatar,
            profileImage: profileImage || defaultValues.profileImage,
            createdBy: req.user.userId || 'ADMIN', // Set created by to current admin
            created_at: new Date().toISOString().slice(0, 19).replace('T', ' ')
          };

          // Debug: Log the email value
          console.log('🔍 Debug - Email value:', email);
          console.log('🔍 Debug - Email type:', typeof email);
          
          // Use explicit INSERT statement to ensure all required fields are included
          const insertQuery = `
            INSERT INTO doctor (id, user_id, full_name, qualification, experience, contact_number, department, email, gender, languages, licence_key, schedule, joiningMonth, joiningYear, status, avatar, profileImage, createdBy, created_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;
          
          const insertParams = [
            doctorTableId, // Separate doctor table ID
            doctorId, // User ID reference
            name,
            qualification || '',
            experience || 0,
            contact_number || '',
            department || '',
            email, // Use email directly without fallback
            gender || defaultValues.gender, // Use actual value if provided, otherwise default
            languages || defaultValues.languages, // Use actual value if provided, otherwise default
            licence_key || defaultValues.licence_key, // Use actual value if provided, otherwise default
            schedule || defaultValues.schedule, // Use actual value if provided, otherwise default
            joiningMonth || defaultValues.joiningMonth, // Use actual value if provided, otherwise default
            joiningYear || defaultValues.joiningYear, // Use actual value if provided, otherwise default
            'active',
            avatar || defaultValues.avatar,
            profileImage || defaultValues.profileImage,
            req.user.userId || 'ADMIN', // Set created by to current admin
            new Date().toISOString().slice(0, 19).replace('T', ' ')
          ];
          
          console.log('🔍 Debug - Insert params:', insertParams);
          console.log('🔍 Debug - Using values:', {
            gender: defaultValues.gender,
            languages: defaultValues.languages,
            licence_key: defaultValues.licence_key,
            schedule: defaultValues.schedule,
            joiningMonth: defaultValues.joiningMonth,
            joiningYear: defaultValues.joiningYear
          });

          db.query(insertQuery, insertParams, (err, result) => {
            if (err) {
              console.error('❌ Error creating doctor profile:', err);
              return res.status(500).json({ message: 'Error creating doctor profile' });
            }

            console.log('✅ Doctor created successfully:', doctorId);
            res.status(201).json({
              message: 'Doctor created successfully',
              doctor: {
                id: doctorTableId, // Return the doctor table ID
                doctorId: doctorId, // Return the user ID for reference
                email,
                name,
                department, // Return department instead of specialization
                role: 'DOCTOR'
              }
            });
          });
        });
      });
    });
  } catch (error) {
    console.error('❌ Doctor creation error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get doctor by ID (admin only)
const getDoctorById = (req, res) => {
  const { doctorId } = req.params;
  
  console.log('👨‍⚕️ ADMIN: Fetching doctor by ID:', doctorId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    SELECT 
      u.id,
      u.email,
      u.name,
      u.role,
      u.createdAt,
      d.department,
      d.qualification,
      d.experience,
      d.contact_number,
      d.gender,
      d.languages,
      d.licence_key,
      d.schedule,
      d.joiningMonth,
      d.joiningYear,
      d.status,
      d.avatar,
      d.profileImage,
      d.createdBy,
      d.created_at,
      d.availableSlots
    FROM users u
    LEFT JOIN doctor d ON u.id = d.user_id
    WHERE u.id = ? AND u.role = 'DOCTOR'
  `;

  db.query(query, [doctorId], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching doctor:', err);
      return res.status(500).json({ message: 'Error fetching doctor' });
    }

    if (results.length === 0) {
      console.log('❌ Doctor not found:', doctorId);
      return res.status(404).json({ message: 'Doctor not found' });
    }

    console.log('✅ Successfully fetched doctor:', doctorId);
    res.json(results[0]);
  });
};

// Update doctor (admin only)
const updateDoctor = (req, res) => {
  let { doctorId } = req.params;
  const updateData = req.body;
  
  console.log('📝 ADMIN: Updating doctor:', doctorId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  // If doctorId looks like a doctor table ID (starts with DR), look up the user_id
  if (doctorId.startsWith('DR')) {
    db.query('SELECT user_id FROM doctor WHERE id = ?', [doctorId], (err, results) => {
      if (err || results.length === 0) {
        return res.status(404).json({ message: 'Doctor not found' });
      }
      doctorId = results[0].user_id;
      // Call the update logic with the resolved user_id
      return updateDoctorByUserId(doctorId, updateData, req, res);
    });
    return;
  }

  // Otherwise, proceed with the update logic using doctorId as user_id
  return updateDoctorByUserId(doctorId, updateData, req, res);
};

// Helper function to perform the update using user_id
function updateDoctorByUserId(doctorId, updateData, req, res) {
  // Update user data
  const userUpdateData = {};
  if (updateData.email) userUpdateData.email = updateData.email;
  if (updateData.name) userUpdateData.name = updateData.name;

  // Update doctor data
  const doctorUpdateData = {};
  if (updateData.department) doctorUpdateData.department = updateData.department;
  if (updateData.qualification) doctorUpdateData.qualification = updateData.qualification;
  if (updateData.experience !== undefined) doctorUpdateData.experience = updateData.experience;
  if (updateData.contact_number) doctorUpdateData.contact_number = updateData.contact_number;
  if (updateData.gender !== undefined) doctorUpdateData.gender = updateData.gender;
  if (updateData.languages) doctorUpdateData.languages = updateData.languages;
  if (updateData.licence_key) doctorUpdateData.licence_key = updateData.licence_key;
  if (updateData.schedule) doctorUpdateData.schedule = updateData.schedule;
  if (updateData.joiningMonth !== undefined) doctorUpdateData.joiningMonth = updateData.joiningMonth;
  if (updateData.joiningYear !== undefined) doctorUpdateData.joiningYear = updateData.joiningYear;
  if (updateData.status) doctorUpdateData.status = updateData.status;
  if (updateData.avatar) doctorUpdateData.avatar = updateData.avatar;
  if (updateData.profileImage) doctorUpdateData.profileImage = updateData.profileImage;
  if (updateData.availableSlots !== undefined) doctorUpdateData.availableSlots = updateData.availableSlots;

  const db = require('../config/database');
  db.beginTransaction((err) => {
    if (err) {
      console.error('❌ Error starting transaction:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    // Update user if there are user fields to update
    if (Object.keys(userUpdateData).length > 0) {
      db.query('UPDATE users SET ? WHERE id = ? AND role = "DOCTOR"', [userUpdateData, doctorId], (err, result) => {
        if (err) {
          console.error('❌ Error updating user:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error updating doctor' });
          });
        }

        if (result.affectedRows === 0) {
          return db.rollback(() => {
            res.status(404).json({ message: 'Doctor not found' });
          });
        }

        // Update doctor profile
        if (Object.keys(doctorUpdateData).length > 0) {
          db.query('UPDATE doctor SET ? WHERE user_id = ?', [doctorUpdateData, doctorId], (err, result) => {
            if (err) {
              console.error('❌ Error updating doctor profile:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Error updating doctor profile' });
              });
            }

            commitTransaction();
          });
        } else {
          commitTransaction();
        }
      });
    } else {
      // Only update doctor profile
      if (Object.keys(doctorUpdateData).length > 0) {
        db.query('UPDATE doctor SET ? WHERE user_id = ?', [doctorUpdateData, doctorId], (err, result) => {
          if (err) {
            console.error('❌ Error updating doctor profile:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Error updating doctor profile' });
            });
          }

          commitTransaction();
        });
      } else {
        return res.status(400).json({ message: 'No data to update' });
      }
    }

    function commitTransaction() {
      db.commit((err) => {
        if (err) {
          console.error('❌ Error committing transaction:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error updating doctor' });
          });
        }
        console.log('✅ Doctor updated successfully:', doctorId);
        res.json({ message: 'Doctor updated successfully' });
      });
    }
  });
}

// Delete doctor (admin only)
const deleteDoctor = (req, res) => {
  const { doctorId } = req.params; // This is actually the user ID (e.g., DOC002)
  
  console.log('🗑️ ADMIN: Deleting doctor with user ID:', doctorId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  db.beginTransaction((err) => {
    if (err) {
      console.error('❌ Error starting transaction:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    // First, find the doctor record using the user_id
    const findDoctorRecord = () => {
      console.log('🔍 Step 0: Finding doctor record for user ID:', doctorId);
      db.query('SELECT id FROM doctor WHERE user_id = ?', [doctorId], (err, results) => {
        if (err) {
          console.error('❌ Error finding doctor record:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error finding doctor record' });
          });
        }

        if (results.length === 0) {
          console.log('❌ Doctor record not found for user ID:', doctorId);
          return db.rollback(() => {
            res.status(404).json({ message: 'Doctor not found' });
          });
        }

        const actualDoctorId = results[0].id; // This is the doctor table ID (e.g., DR001)
        console.log('✅ Found doctor record:', actualDoctorId);
        
        // Continue with deletion using the actual doctor ID
        deleteAppointments(actualDoctorId);
      });
    };

    // Step 1: Delete all appointments for this doctor
    const deleteAppointments = (actualDoctorId) => {
      console.log('🗑️ Step 1: Deleting appointments for doctor:', actualDoctorId);
      db.query('DELETE FROM appointment WHERE doctorId = ?', [actualDoctorId], (err, result) => {
        if (err) {
          console.error('❌ Error deleting appointments:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error deleting appointments' });
          });
        }
        console.log(`✅ Deleted ${result.affectedRows} appointments`);
        deleteDoctorSlots(actualDoctorId);
      });
    };

    // Step 2: Delete all doctor slots for this doctor
    const deleteDoctorSlots = (actualDoctorId) => {
      console.log('🗑️ Step 2: Deleting doctor slots for doctor:', actualDoctorId);
      db.query('DELETE FROM doctor_slot WHERE doctor_id = ?', [actualDoctorId], (err, result) => {
        if (err) {
          console.error('❌ Error deleting doctor slots:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error deleting doctor slots' });
          });
        }
        console.log(`✅ Deleted ${result.affectedRows} doctor slots`);
        deleteDoctorRecord(actualDoctorId);
      });
    };

    // Step 3: Delete the doctor record
    const deleteDoctorRecord = (actualDoctorId) => {
      console.log('🗑️ Step 3: Deleting doctor record:', actualDoctorId);
      db.query('DELETE FROM doctor WHERE id = ?', [actualDoctorId], (err, result) => {
        if (err) {
          console.error('❌ Error deleting doctor record:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error deleting doctor record' });
          });
        }
        if (result.affectedRows === 0) {
          return db.rollback(() => {
            res.status(404).json({ message: 'Doctor record not found' });
          });
        }
        console.log('✅ Deleted doctor record');
        deleteUserSession();
      });
    };

    // Step 4: Delete user session
    const deleteUserSession = () => {
      console.log('🗑️ Step 4: Deleting user session for user ID:', doctorId);
      db.query('DELETE FROM user_session WHERE user_id = ?', [doctorId], (err, result) => {
        if (err) {
          console.error('❌ Error deleting user session:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error deleting user session' });
          });
        }
        console.log(`✅ Deleted ${result.affectedRows} user sessions`);
        deleteUserAccount();
      });
    };

    // Step 5: Delete the user account
    const deleteUserAccount = () => {
      console.log('🗑️ Step 5: Deleting user account:', doctorId);
      db.query('DELETE FROM users WHERE id = ? AND role = "DOCTOR"', [doctorId], (err, result) => {
        if (err) {
          console.error('❌ Error deleting user account:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error deleting user account' });
          });
        }
        if (result.affectedRows === 0) {
          return db.rollback(() => {
            res.status(404).json({ message: 'Doctor user account not found' });
          });
        }
        console.log('✅ Deleted user account');
        commitTransaction();
      });
    };

    const commitTransaction = () => {
      db.commit((err) => {
        if (err) {
          console.error('❌ Error committing transaction:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error deleting doctor' });
          });
        }
        console.log('✅ Doctor deleted successfully:', doctorId);
        res.json({ message: 'Doctor deleted successfully' });
      });
    };

    // Start the deletion process
    findDoctorRecord();
  });
};

// Get all appointments (admin only)
const getAllAppointments = (req, res) => {
  console.log('📅 ADMIN: Fetching all appointments');
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  const query = `
    SELECT 
      a.id, a.patientId, a.doctorId, a.appointmentDate, a.appointmentTime, a.status, a.purpose, a.createdAt,
      p.full_name as patientName, d.full_name as doctorName, a.doctorSpecialization, u.email as patientEmail, p.contact_number as patientPhone
    FROM appointment a
    LEFT JOIN patient p ON a.patientId = p.user_id
    LEFT JOIN doctor d ON a.doctorId = d.id
    LEFT JOIN users u ON a.patientId = u.id
    ORDER BY a.appointmentDate DESC, a.appointmentTime DESC
  `;
  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching appointments:', err);
      return res.status(500).json({ message: 'Error fetching appointments' });
    }
    res.json(results);
  });
};

// Update appointment status (admin only)
const updateAppointmentStatus = (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  const { appointmentId } = req.params;
  const { status } = req.body;
  if (!status) {
    return res.status(400).json({ message: 'Status is required' });
  }

  // First, get the current appointment to check its status and slot
  db.query('SELECT * FROM appointment WHERE id = ?', [appointmentId], (err, appointmentResults) => {
    if (err) {
      console.error('❌ Error getting appointment details:', err);
      return res.status(500).json({ message: 'Error updating appointment status' });
    }

    if (appointmentResults.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const appointment = appointmentResults[0];
    const previousStatus = appointment.status;
    const slotId = appointment.slotId;

    // Update appointment status
    const query = 'UPDATE appointment SET status = ?, updatedAt = NOW() WHERE id = ?';
    db.query(query, [status, appointmentId], (err, result) => {
      if (err) {
        console.error('❌ Error updating appointment status:', err);
        return res.status(500).json({ message: 'Error updating appointment status' });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      // Update slot booked count based on status change
      let slotCountChange = 0;
      
      // If appointment was cancelled or marked as no-show, decrease slot count
      if ((status === 'CANCELLED' || status === 'NO_SHOW') && 
          (previousStatus === 'PENDING' || previousStatus === 'CONFIRMED')) {
        slotCountChange = -1;
      }
      // If appointment was confirmed from pending, no change needed
      else if (status === 'CONFIRMED' && previousStatus === 'PENDING') {
        slotCountChange = 0;
      }
      // If appointment was completed, no change needed
      else if (status === 'COMPLETED') {
        slotCountChange = 0;
      }

      if (slotCountChange !== 0 && slotId) {
        // Update the slot's booked count
        db.query('UPDATE doctor_slot SET bookedCount = GREATEST(0, bookedCount + ?), updatedAt = NOW() WHERE id = ?', 
          [slotCountChange, slotId], (err, slotResult) => {
          if (err) {
            console.error('❌ Error updating slot booked count:', err);
            // Don't fail the request, just log the error
          } else {
            console.log(`✅ Slot booked count updated by ${slotCountChange} for slot:`, slotId);
          }
          
          console.log('✅ Appointment status updated successfully:', appointmentId);
          res.json({ message: 'Appointment status updated successfully' });
        });
      } else {
        console.log('✅ Appointment status updated successfully:', appointmentId);
        res.json({ message: 'Appointment status updated successfully' });
      }
    });
  });
};

// Get all reschedule requests (admin only)
const getAllRescheduleRequests = (req, res) => {
  console.log('📅 ADMIN: Fetching all reschedule requests');
  
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Admin access required' });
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
      a.notes,
      a.createdAt,
      a.updatedAt,
      p.full_name as patientName,
      p.contact_number as patientPhone,
      d.full_name as doctorName,
      d.department as doctorSpecialization
    FROM appointment a
    LEFT JOIN patient p ON a.patientId = p.user_id
    LEFT JOIN doctor d ON a.doctorId = d.id
    WHERE a.rescheduleStatus IS NOT NULL
    ORDER BY a.updatedAt DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching reschedule requests:', err);
      return res.status(500).json({ message: 'Error fetching reschedule requests' });
    }

    console.log(`✅ Successfully fetched ${results.length} reschedule requests`);
    res.json(results);
  });
};

// Approve reschedule request (admin only)
const approveRescheduleRequest = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { appointmentId } = req.params;

    // Get appointment details
    db.query('SELECT * FROM appointment WHERE id = ?', [appointmentId], (err, results) => {
      if (err) {
        console.error('❌ Database error fetching appointment:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      if (!results || results.length === 0) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      const appointment = results[0];

      // Check if reschedule request exists
      if (!appointment.rescheduleStatus || appointment.rescheduleStatus !== 'REQUESTED') {
        return res.status(400).json({ message: 'No pending reschedule request found for this appointment' });
      }

      // Check if new slot is available
      const checkSlotQuery = `
        SELECT * FROM doctor_slot 
        WHERE doctor_id = ? AND date = ? AND startTime = ? AND isAvailable = TRUE AND bookedCount < maxPatients
      `;

      db.query(checkSlotQuery, [appointment.doctorId, appointment.newAppointmentDate, appointment.newAppointmentTime], (err, slotResults) => {
        if (err) {
          console.error('❌ Database error checking slot availability:', err);
          return res.status(500).json({ message: 'Database error' });
        }

        if (!slotResults || slotResults.length === 0) {
          return res.status(400).json({ message: 'Requested new slot is not available' });
        }

        const newSlot = slotResults[0];

        // Start transaction to update appointment and slot
        db.beginTransaction(async (err) => {
          if (err) {
            return res.status(500).json({ message: 'Database error (begin transaction)' });
          }

          try {
            // Update appointment with new date/time and mark as successful
            const updateAppointmentQuery = `
              UPDATE appointment 
              SET 
                appointmentDate = ?,
                appointmentTime = ?,
                slotId = ?,
                rescheduleStatus = 'SUCCESSFUL',
                rescheduleStatusChangedAt = NOW(),
                updatedAt = NOW()
              WHERE id = ?
            `;

            await new Promise((resolve, reject) => {
              db.query(updateAppointmentQuery, [
                appointment.newAppointmentDate,
                appointment.newAppointmentTime,
                newSlot.id,
                appointmentId
              ], (err, result) => {
                if (err) return reject(err);
                resolve(result);
              });
            });

            // Update new slot booked count
            await new Promise((resolve, reject) => {
              db.query('UPDATE doctor_slot SET bookedCount = bookedCount + 1 WHERE id = ?', [newSlot.id], (err, result) => {
                if (err) return reject(err);
                resolve(result);
              });
            });

            // Decrease old slot booked count if it exists
            if (appointment.slotId) {
              await new Promise((resolve, reject) => {
                db.query('UPDATE doctor_slot SET bookedCount = GREATEST(bookedCount - 1, 0) WHERE id = ?', [appointment.slotId], (err, result) => {
                  if (err) return reject(err);
                  resolve(result);
                });
              });
            }

            db.commit((err) => {
              if (err) {
                return db.rollback(() => {
                  res.status(500).json({ message: 'Database error (commit)' });
                });
              }

              console.log('✅ Reschedule request approved successfully:', appointmentId);
              res.json({ 
                message: 'Reschedule request approved successfully',
                appointmentId: appointmentId,
                newAppointmentDate: appointment.newAppointmentDate,
                newAppointmentTime: appointment.newAppointmentTime
              });
            });
          } catch (error) {
            db.rollback(() => {
              res.status(500).json({ message: 'Database error (transaction)', error: error.message });
            });
          }
        });
      });
    });
  } catch (error) {
    console.error('❌ Error approving reschedule request:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// Reject reschedule request (admin only)
const rejectRescheduleRequest = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { appointmentId } = req.params;
    const { rejectionReason } = req.body;

    // Get appointment details
    db.query('SELECT * FROM appointment WHERE id = ?', [appointmentId], (err, results) => {
      if (err) {
        console.error('❌ Database error fetching appointment:', err);
        return res.status(500).json({ message: 'Database error' });
      }

      if (!results || results.length === 0) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      const appointment = results[0];

      // Check if reschedule request exists
      if (!appointment.rescheduleStatus || appointment.rescheduleStatus !== 'REQUESTED') {
        return res.status(400).json({ message: 'No pending reschedule request found for this appointment' });
      }

      // Update appointment to mark reschedule as rejected
      const updateQuery = `
        UPDATE appointment 
        SET 
          rescheduleStatus = 'REJECTED',
          rescheduleStatusChangedAt = NOW(),
          notes = CONCAT(COALESCE(notes, ''), '\n\nReschedule Rejected Reason: ', ?::text),
          updatedAt = NOW()
        WHERE id = ?
      `;

      db.query(updateQuery, [rejectionReason || 'No reason provided'], (err, result) => {
        if (err) {
          console.error('❌ Error rejecting reschedule request:', err);
          return res.status(500).json({ message: 'Error updating appointment' });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({ message: 'Appointment not found' });
        }

        console.log('✅ Reschedule request rejected successfully:', appointmentId);
        res.json({ 
          message: 'Reschedule request rejected successfully',
          appointmentId: appointmentId
        });
      });
    });
  } catch (error) {
    console.error('❌ Error rejecting reschedule request:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// System management endpoints
const truncateTables = (req, res) => {
  console.log('🗑️ ADMIN: Truncating all tables');
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const tables = [
    'appointment',
    'doctor_slot',
    'patient',
    'doctor',
    'user_session',
    'users'
  ];

  db.beginTransaction((err) => {
    if (err) {
      console.error('❌ Error starting transaction:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    let completedCount = 0;
    const totalTables = tables.length;

    tables.forEach(table => {
      db.query(`TRUNCATE TABLE ${table}`, (err) => {
        if (err) {
          console.error(`❌ Error truncating table ${table}:`, err);
          return db.rollback(() => {
            res.status(500).json({ message: `Error truncating table ${table}` });
          });
        }

        console.log(`✅ Table ${table} truncated successfully`);
        completedCount++;

        if (completedCount === totalTables) {
          db.commit((err) => {
            if (err) {
              console.error('❌ Error committing transaction:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Error truncating tables' });
              });
            }
            console.log('✅ All tables truncated successfully');
            res.json({ message: 'All tables truncated successfully' });
          });
        }
      });
    });
  });
};

const clearAllData = (req, res) => {
  console.log('🗑️ ADMIN: Clearing all data');
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const tables = [
    'appointment',
    'doctor_slot',
    'patient',
    'doctor',
    'user_session',
    'users'
  ];

  db.beginTransaction((err) => {
    if (err) {
      console.error('❌ Error starting transaction:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    let completedCount = 0;
    const totalTables = tables.length;

    tables.forEach(table => {
      db.query(`DELETE FROM ${table}`, (err) => {
        if (err) {
          console.error(`❌ Error clearing table ${table}:`, err);
          return db.rollback(() => {
            res.status(500).json({ message: `Error clearing table ${table}` });
          });
        }

        console.log(`✅ Table ${table} cleared successfully`);
        completedCount++;

        if (completedCount === totalTables) {
          db.commit((err) => {
            if (err) {
              console.error('❌ Error committing transaction:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Error clearing data' });
              });
            }
            console.log('✅ All data cleared successfully');
            res.json({ message: 'All data cleared successfully' });
          });
        }
      });
    });
  });
};

// Change doctor for an appointment (admin only)
const changeAppointmentDoctor = async (req, res) => {
  const { appointmentId } = req.params;
  const { newDoctorId, newSlotId, reason } = req.body;
  
  console.log('👨‍⚕️ ADMIN: Changing doctor for appointment:', appointmentId, 'New doctor:', newDoctorId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  db.beginTransaction(async (err) => {
    if (err) {
      console.error('❌ Error starting transaction:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    try {
      // Get current appointment details
      const appointmentQuery = `
        SELECT a.*, d.full_name as doctorName, d.department as doctorSpecialization, d.avatar as doctorAvatar
        FROM appointment a
        JOIN doctor d ON a.doctorId = d.id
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
      const oldDoctorId = appointment.doctorId;
      const oldSlotId = appointment.slotId;

      // Get new doctor details
      const doctorQuery = `
        SELECT id, full_name, department, avatar
        FROM doctor
        WHERE id = ?
      `;
      
      const doctorResult = await new Promise((resolve, reject) => {
        db.query(doctorQuery, [newDoctorId], (err, results) => {
          if (err) reject(err);
          else resolve(results);
        });
      });

      if (doctorResult.length === 0) {
        return db.rollback(() => {
          res.status(404).json({ message: 'New doctor not found' });
        });
      }

      const newDoctor = doctorResult[0];

      // Get new slot details
      const slotQuery = `
        SELECT id, date, startTime, endTime, maxPatients, bookedCount
        FROM doctor_slot
        WHERE id = ? AND doctor_id = ?
      `;
      
      const slotResult = await new Promise((resolve, reject) => {
        db.query(slotQuery, [newSlotId, newDoctorId], (err, results) => {
          if (err) reject(err);
          else resolve(results);
        });
      });

      if (slotResult.length === 0) {
        return db.rollback(() => {
          res.status(404).json({ message: 'New slot not found or not available' });
        });
      }

      const newSlot = slotResult[0];

      // Check if new slot has capacity
      if (newSlot.bookedCount >= newSlot.maxPatients) {
        return db.rollback(() => {
          res.status(400).json({ message: 'New slot is at full capacity' });
        });
      }

      // Update appointment with new doctor and slot
      const updateAppointmentQuery = `
        UPDATE appointment 
        SET 
          doctorId = ?,
          doctorName = ?,
          doctorSpecialization = ?,
          doctorAvatar = ?,
          slotId = ?,
          appointmentDate = ?,
          appointmentTime = ?,
          notes = CONCAT(COALESCE(notes, ''), '\n\nDoctor Changed: ', ?::text),
          updatedAt = NOW()
        WHERE id = ?
      `;

      const updateParams = [
        newDoctorId,
        newDoctor.full_name,
        newDoctor.department,
        newDoctor.avatar,
        newSlotId,
        newSlot.date,
        newSlot.startTime,
        `Changed from Dr. ${appointment.doctorName} to Dr. ${newDoctor.full_name}. Reason: ${reason || 'Admin request'}`,
        appointmentId
      ];

      await new Promise((resolve, reject) => {
        db.query(updateAppointmentQuery, updateParams, (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      });

      // Update old slot booked count (decrease)
      await new Promise((resolve, reject) => {
        db.query('UPDATE doctor_slot SET bookedCount = bookedCount - 1 WHERE id = ?', [oldSlotId], (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      });

      // Update new slot booked count (increase)
      await new Promise((resolve, reject) => {
        db.query('UPDATE doctor_slot SET bookedCount = bookedCount + 1 WHERE id = ?', [newSlotId], (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      });

      db.commit((err) => {
        if (err) {
          console.error('❌ Error committing transaction:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error changing appointment doctor' });
          });
        }

        console.log('✅ Appointment doctor changed successfully:', appointmentId);
        res.json({
          message: 'Appointment doctor changed successfully',
          appointmentId: appointmentId,
          oldDoctor: appointment.doctorName,
          newDoctor: newDoctor.full_name,
          oldSlot: oldSlotId,
          newSlot: newSlotId
        });
      });

    } catch (error) {
      console.error('❌ Error in changeAppointmentDoctor:', error);
      return db.rollback(() => {
        res.status(500).json({ message: 'Error changing appointment doctor' });
      });
    }
  });
};

// Reassign appointment to another doctor with same specialization
const reassignAppointmentToSimilarDoctor = async (req, res) => {
  const { appointmentId } = req.params;
  const { reason } = req.body;
  
  console.log('🔄 ADMIN: Reassigning appointment to similar doctor:', appointmentId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  try {
    // Get current appointment details
    const appointmentQuery = `
      SELECT a.*, d.department as doctorSpecialization
      FROM appointment a
      JOIN doctor d ON a.doctorId = d.id
      WHERE a.id = ?
    `;
    
    const appointmentResult = await new Promise((resolve, reject) => {
      db.query(appointmentQuery, [appointmentId], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });

    if (appointmentResult.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const appointment = appointmentResult[0];
    const specialization = appointment.doctorSpecialization;

    // Find available doctors with same specialization
    const doctorsQuery = `
      SELECT d.id, d.full_name, d.department, d.avatar,
             COUNT(s.id) as availableSlots
      FROM doctor d
      LEFT JOIN doctor_slot s ON d.id = s.doctor_id 
        AND s.date = ? 
        AND s.isAvailable = TRUE 
        AND s.bookedCount < s.maxPatients
      WHERE d.id != ? 
        AND d.status = 'active'
        AND (d.department LIKE ? OR d.qualification LIKE ?)
      GROUP BY d.id
      HAVING COUNT(s.id) > 0
      ORDER BY availableSlots DESC, d.full_name ASC
      LIMIT 5
    `;

    const doctorsResult = await new Promise((resolve, reject) => {
      db.query(doctorsQuery, [
        appointment.appointmentDate,
        appointment.doctorId,
        `%${specialization}%`,
        `%${specialization}%`
      ], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });

    if (doctorsResult.length === 0) {
      return res.status(404).json({ 
        message: 'No available doctors found with the same specialization for the appointment date' 
      });
    }

    // Get available slots for the first available doctor
    const bestDoctor = doctorsResult[0];
    const slotsQuery = `
      SELECT id, date, startTime, endTime, maxPatients, bookedCount
      FROM doctor_slot
      WHERE doctor_id = ? 
        AND date = ? 
        AND isAvailable = TRUE 
        AND bookedCount < maxPatients
      ORDER BY startTime ASC
      LIMIT 1
    `;

    const slotsResult = await new Promise((resolve, reject) => {
      db.query(slotsQuery, [bestDoctor.id, appointment.appointmentDate], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });

    if (slotsResult.length === 0) {
      return res.status(404).json({ message: 'No available slots found for the selected doctor' });
    }

    const newSlot = slotsResult[0];

    // Start transaction
    await new Promise((resolve, reject) => {
      db.beginTransaction((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    try {
      // Update appointment with new doctor and slot
      const updateAppointmentQuery = `
        UPDATE appointment 
        SET 
          doctorId = ?,
          doctorName = ?,
          doctorSpecialization = ?,
          doctorAvatar = ?,
          slotId = ?,
          appointmentTime = ?,
          notes = CONCAT(COALESCE(notes, ''), '\n\nAuto-reassigned to Dr. ', ?::text, '. Reason: ', ?::text),
          updatedAt = NOW()
        WHERE id = ?
      `;

      const updateParams = [
        bestDoctor.id,
        bestDoctor.full_name,
        bestDoctor.department,
        bestDoctor.avatar,
        newSlot.id,
        newSlot.startTime,
        bestDoctor.full_name,
        reason || 'Auto-reassignment due to doctor unavailability',
        appointmentId
      ];

      await new Promise((resolve, reject) => {
        db.query(updateAppointmentQuery, updateParams, (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      });

      // Update old slot booked count (decrease)
      await new Promise((resolve, reject) => {
        db.query('UPDATE doctor_slot SET bookedCount = bookedCount - 1 WHERE id = ?', [appointment.slotId], (err, result) => {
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

      // Commit transaction
      await new Promise((resolve, reject) => {
        db.commit((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      console.log('✅ Appointment reassigned successfully:', appointmentId);
      res.json({
        message: 'Appointment reassigned successfully',
        appointmentId: appointmentId,
        oldDoctor: appointment.doctorName,
        newDoctor: bestDoctor.full_name,
        oldSlot: appointment.slotId,
        newSlot: newSlot.id,
        specialization: specialization
      });

    } catch (error) {
      // Rollback transaction on error
      await new Promise((resolve) => {
        db.rollback(() => resolve());
      });
      throw error;
    }

  } catch (error) {
    console.error('❌ Error in reassignAppointmentToSimilarDoctor:', error);
    res.status(500).json({ message: 'Error reassigning appointment' });
  }
};

// Admin profile management functions
const getAdminProfile = (req, res) => {
  const adminId = req.user.userId;
  
  console.log('👤 ADMIN: Fetching admin profile:', adminId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  const query = `
    SELECT 
      id,
      name,
      email,
      phone,
      department,
      profileImage,
      createdAt,
      status
    FROM users
    WHERE id = ? AND role = 'ADMIN'
  `;

  db.query(query, [adminId], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching admin profile:', err);
      return res.status(500).json({ message: 'Error fetching admin profile' });
    }

    if (results.length === 0) {
      console.log('❌ Admin profile not found:', adminId);
      return res.status(404).json({ message: 'Admin profile not found' });
    }

    const adminProfile = results[0];
    
    // Convert BLOB to base64 if profileImage exists
    if (adminProfile.profileImage) {
      adminProfile.profileImage = adminProfile.profileImage.toString('base64');
    }

    console.log('✅ Admin profile fetched successfully');
    res.json(adminProfile);
  });
};

const updateAdminProfile = (req, res) => {
  const adminId = req.user.userId;
  const { name, email, phone, department } = req.body;
  
  console.log('📝 ADMIN: Updating admin profile:', adminId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  // Validate required fields
  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required' });
  }

  // Check if email is already taken by another user
  const checkEmailQuery = 'SELECT id FROM users WHERE email = ? AND id != ?';
  db.query(checkEmailQuery, [email, adminId], (err, results) => {
    if (err) {
      console.error('❌ Database error checking email:', err);
      return res.status(500).json({ message: 'Error checking email availability' });
    }

    if (results.length > 0) {
      console.log('❌ Email already exists:', email);
      return res.status(400).json({ message: 'Email already exists' });
    }

    // Update admin profile
    const updateData = {
      name: name,
      email: email,
      phone: phone || null,
      department: department || 'Administration'
    };

    db.query('UPDATE users SET ? WHERE id = ? AND role = "ADMIN"', [updateData, adminId], (err, result) => {
      if (err) {
        console.error('❌ Error updating admin profile:', err);
        return res.status(500).json({ message: 'Error updating admin profile' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Admin profile not found' });
      }

      console.log('✅ Admin profile updated successfully');
      res.json({ 
        message: 'Admin profile updated successfully',
        profile: updateData
      });
    });
  });
};

const updateAdminPassword = (req, res) => {
  const adminId = req.user.userId;
  const { currentPassword, newPassword } = req.body;
  
  console.log('🔐 ADMIN: Updating admin password:', adminId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  // Validate required fields
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current password and new password are required' });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters long' });
  }

  // Get current password hash
  db.query('SELECT password_hash FROM users WHERE id = ? AND role = "ADMIN"', [adminId], async (err, results) => {
    if (err) {
      console.error('❌ Database error fetching admin password:', err);
      return res.status(500).json({ message: 'Error fetching admin password' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Admin profile not found' });
    }

    const currentPasswordHash = results[0].password_hash;

    // Verify current password
    const bcrypt = require('bcryptjs');
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, currentPasswordHash);

    if (!isCurrentPasswordValid) {
      console.log('❌ Current password is incorrect');
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password
    db.query('UPDATE users SET password_hash = ? WHERE id = ? AND role = "ADMIN"', [newPasswordHash, adminId], (err, result) => {
      if (err) {
        console.error('❌ Error updating admin password:', err);
        return res.status(500).json({ message: 'Error updating admin password' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Admin profile not found' });
      }

      console.log('✅ Admin password updated successfully');
      res.json({ message: 'Password updated successfully' });
    });
  });
};

const updateAdminProfileImage = (req, res) => {
  const adminId = req.user.userId;
  
  console.log('🖼️ ADMIN: Updating admin profile image:', adminId);
  
  // Check if user is admin
  if (req.user.role !== 'ADMIN') {
    console.log('❌ Access denied: User is not admin');
    return res.status(403).json({ message: 'Admin access required' });
  }

  // Check if file was uploaded
  if (!req.file) {
    return res.status(400).json({ message: 'No image file uploaded' });
  }

  // Validate file type
  if (!req.file.mimetype.startsWith('image/')) {
    return res.status(400).json({ message: 'Uploaded file must be an image' });
  }

  // Validate file size (max 5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (req.file.size > maxSize) {
    return res.status(400).json({ message: 'Image size must be less than 5MB' });
  }

  // Convert image to BLOB
  const imageBuffer = req.file.buffer;

  // Update admin profile image
  db.query('UPDATE users SET profileImage = ? WHERE id = ? AND role = "ADMIN"', [imageBuffer, adminId], (err, result) => {
    if (err) {
      console.error('❌ Error updating admin profile image:', err);
      return res.status(500).json({ message: 'Error updating admin profile image' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Admin profile not found' });
    }

    console.log('✅ Admin profile image updated successfully');
    res.json({ 
      message: 'Profile image updated successfully',
      imageSize: req.file.size,
      imageType: req.file.mimetype
    });
  });
};

module.exports = {
  getAllPatients,
  getPatientById,
  deletePatient,
  updatePatientStatus,
  sendMessageToPatient,
  getAllDoctors,
  getDoctorProfileImage,
  createDoctor,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
  getAllAppointments,
  updateAppointmentStatus,
  truncateTables,
  clearAllData,
  getAllRescheduleRequests,
  approveRescheduleRequest,
  rejectRescheduleRequest,
  changeAppointmentDoctor,
  reassignAppointmentToSimilarDoctor,
  getAdminProfile,
  updateAdminProfile,
  updateAdminPassword,
  updateAdminProfileImage
}; 