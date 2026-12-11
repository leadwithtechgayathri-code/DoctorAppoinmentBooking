const db = require('../config/database');

// Get doctor profile
const getDoctorProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    
    console.log('👨‍⚕️ DOCTOR: Fetching doctor profile:', userId);
    
    // Check if user is requesting their own profile or is admin
    if (req.user.role !== 'ADMIN' && req.user.userId !== userId) {
      console.log('❌ Access denied: User can only access their own profile');
      return res.status(403).json({ message: 'Access denied' });
    }

    // First try to get doctor profile by user_id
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
        d.status,
        d.avatar,
        d.created_at
      FROM users u
      LEFT JOIN doctor d ON u.id = d.user_id
      WHERE u.id = ? AND u.role = 'DOCTOR'
    `;

    db.query(query, [userId], (err, results) => {
      if (err) {
        console.error('❌ Database error fetching doctor profile:', err);
        return res.status(500).json({ message: 'Error fetching doctor profile' });
      }

      if (results.length === 0) {
        console.log('❌ Doctor not found by user_id, trying alternative query:', userId);
        
        // Try alternative query to find doctor by different criteria
        const altQuery = `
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
            d.status,
            d.avatar,
            d.created_at
          FROM doctor d
          LEFT JOIN users u ON d.user_id = u.id
          WHERE u.id = ? OR d.id = ? OR u.email = ?
        `;
        
        db.query(altQuery, [userId, userId, userId], (err2, altResults) => {
          if (err2) {
            console.error('❌ Alternative query also failed:', err2);
            return res.status(500).json({ message: 'Error fetching doctor profile' });
          }
          
          if (altResults.length === 0) {
            console.log('❌ Doctor not found with any criteria:', userId);
            return res.status(404).json({ message: 'Doctor not found' });
          }
          
          console.log('✅ Found doctor with alternative query:', altResults[0]);
          res.json(altResults[0]);
        });
        return;
      }

      console.log('✅ Successfully fetched doctor profile:', results[0]);
      
      // Log avatar information for debugging
      const doctor = results[0];
      if (doctor.avatar) {
        if (doctor.avatar.startsWith('data:image/')) {
          console.log('✅ Found base64 avatar data (length:', doctor.avatar.length, ')');
        } else {
          console.log('✅ Found file path avatar:', doctor.avatar);
        }
      } else {
        console.log('❌ No avatar data found');
      }
      
      res.json(doctor);
    });
  } catch (error) {
    console.error('❌ Error fetching doctor profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get doctor dashboard stats
const getDoctorDashboard = async (req, res) => {
  try {
    const { userId } = req.params;
    
    console.log('📊 DOCTOR: Fetching dashboard stats for doctor:', userId);
    
    // Check if user is requesting their own dashboard or is admin
    if (req.user.role !== 'ADMIN' && req.user.userId !== userId) {
      console.log('❌ Access denied: User can only access their own dashboard');
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get doctor ID from user ID
    db.query('SELECT id FROM doctor WHERE user_id = ?', [userId], (err, doctorResults) => {
      if (err) {
        console.error('❌ Error getting doctor ID:', err);
        return res.status(500).json({ message: 'Error fetching dashboard' });
      }

      if (doctorResults.length === 0) {
        return res.status(404).json({ message: 'Doctor not found' });
      }

      const doctorId = doctorResults[0].id;
      const today = new Date().toISOString().split('T')[0];

      // Get total appointments
      db.query('SELECT COUNT(*) as total FROM appointment WHERE doctorId = ?', [doctorId], (err, appointmentResults) => {
        if (err) {
          console.error('❌ Error getting appointment count:', err);
          return res.status(500).json({ message: 'Error fetching dashboard' });
        }

        // Get today's appointments
        db.query('SELECT COUNT(*) as today FROM appointment WHERE doctorId = ? AND appointmentDate = ?', [doctorId, today], (err, todayResults) => {
          if (err) {
            console.error('❌ Error getting today\'s appointments:', err);
            return res.status(500).json({ message: 'Error fetching dashboard' });
          }

          // Get total slots
          db.query('SELECT COUNT(*) as total FROM doctor_slot WHERE doctor_id = ?', [doctorId], (err, slotResults) => {
            if (err) {
              console.error('❌ Error getting slot count:', err);
              return res.status(500).json({ message: 'Error fetching dashboard' });
            }

            // Get available slots
            db.query('SELECT COUNT(*) as available FROM doctor_slot WHERE doctor_id = ? AND isAvailable = TRUE', [doctorId], (err, availableResults) => {
              if (err) {
                console.error('❌ Error getting available slots:', err);
                return res.status(500).json({ message: 'Error fetching dashboard' });
              }

              // Get pending appointments
              db.query('SELECT COUNT(*) as pending FROM appointment WHERE doctorId = ? AND status = "PENDING"', [doctorId], (err, pendingResults) => {
                if (err) {
                  console.error('❌ Error getting pending appointments:', err);
                  return res.status(500).json({ message: 'Error fetching dashboard' });
                }

                const dashboard = {
                  totalAppointments: appointmentResults[0].total,
                  todayAppointments: todayResults[0].today,
                  totalSlots: slotResults[0].total,
                  availableSlots: availableResults[0].available,
                  pendingAppointments: pendingResults[0].pending,
                  doctorId: doctorId
                };

                console.log('✅ Successfully fetched doctor dashboard:', userId);
                res.json(dashboard);
              });
            });
          });
        });
      });
    });
  } catch (error) {
    console.error('❌ Error fetching doctor dashboard:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get doctor appointments
const getDoctorAppointments = async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, date } = req.query;
    
    console.log('📋 DOCTOR: Fetching appointments for doctor:', userId);
    
    // Check if user is requesting their own appointments or is admin
    if (req.user.role !== 'ADMIN' && req.user.userId !== userId) {
      console.log('❌ Access denied: User can only access their own appointments');
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get doctor ID from user ID
    db.query('SELECT id FROM doctor WHERE user_id = ?', [userId], (err, doctorResults) => {
      if (err) {
        console.error('❌ Error getting doctor ID:', err);
        return res.status(500).json({ message: 'Error fetching appointments' });
      }

      if (doctorResults.length === 0) {
        return res.status(404).json({ message: 'Doctor not found' });
      }

      const doctorId = doctorResults[0].id;
      let query = 'SELECT * FROM appointment WHERE doctorId = ?';
      let params = [doctorId];

      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }

      if (date) {
        query += ' AND appointmentDate = ?';
        params.push(date);
      }

      query += ' ORDER BY appointmentDate DESC, appointmentTime ASC';

      db.query(query, params, (err, results) => {
        if (err) {
          console.error('❌ Database error fetching appointments:', err);
          return res.status(500).json({ message: 'Error fetching appointments' });
        }

        console.log(`✅ Successfully fetched ${results.length} appointments for doctor:`, userId);
        res.json(results);
      });
    });
  } catch (error) {
    console.error('❌ Error fetching doctor appointments:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Update appointment status (doctor only)
const updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status } = req.body;
    
    console.log('📝 DOCTOR: Updating appointment status:', { appointmentId, status });
    
    // Check if user is doctor
    if (req.user.role !== 'DOCTOR') {
      console.log('❌ Access denied: Only doctors can update appointment status');
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get doctor ID from user ID
    db.query('SELECT id FROM doctor WHERE user_id = ?', [req.user.userId], (err, doctorResults) => {
      if (err) {
        console.error('❌ Error getting doctor ID:', err);
        return res.status(500).json({ message: 'Error updating appointment' });
      }

      if (doctorResults.length === 0) {
        return res.status(404).json({ message: 'Doctor not found' });
      }

      const doctorId = doctorResults[0].id;

      // First, get the current appointment to check its status and slot
      db.query('SELECT * FROM appointment WHERE id = ? AND doctorId = ?', [appointmentId, doctorId], (err, appointmentResults) => {
        if (err) {
          console.error('❌ Error getting appointment details:', err);
          return res.status(500).json({ message: 'Error updating appointment' });
        }

        if (appointmentResults.length === 0) {
          return res.status(404).json({ message: 'Appointment not found or not authorized' });
        }

        const appointment = appointmentResults[0];
        const previousStatus = appointment.status;
        const slotId = appointment.slotId;

        // Update appointment status
        db.query('UPDATE appointment SET status = ?, updatedAt = NOW() WHERE id = ? AND doctorId = ?', 
          [status, appointmentId, doctorId], (err, result) => {
          if (err) {
            console.error('❌ Error updating appointment status:', err);
            return res.status(500).json({ message: 'Error updating appointment' });
          }

          if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Appointment not found or not authorized' });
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
    });
  } catch (error) {
    console.error('❌ Error updating appointment status:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Update doctor profile
const updateDoctorProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;
    
    console.log('👨‍⚕️ DOCTOR: Updating doctor profile:', userId);
    console.log('📝 Update data:', updateData);
    
    // Check if user is updating their own profile or is admin
    if (req.user.role !== 'ADMIN' && req.user.userId !== userId) {
      console.log('❌ Access denied: User can only update their own profile');
      return res.status(403).json({ message: 'Access denied' });
    }

    // Handle file upload
    if (req.file) {
      console.log('📸 Profile image uploaded:', req.file.filename);
      updateData.avatar = `uploads/doctor-profiles/${req.file.filename}`;
    }

    // Update user data
    const userUpdateData = {};
    if (updateData.email) userUpdateData.email = updateData.email;
    if (updateData.name) userUpdateData.name = updateData.name;

    // Update doctor data
    const doctorUpdateData = {};
    if (updateData.full_name) doctorUpdateData.full_name = updateData.full_name;
    if (updateData.contact_number) doctorUpdateData.contact_number = updateData.contact_number;
    if (updateData.department) doctorUpdateData.department = updateData.department;
    if (updateData.qualification) doctorUpdateData.qualification = updateData.qualification;
    if (updateData.experience) doctorUpdateData.experience = updateData.experience;
    if (updateData.licence_key) doctorUpdateData.licence_key = updateData.licence_key;
    if (updateData.schedule) doctorUpdateData.schedule = updateData.schedule;
    if (updateData.status) doctorUpdateData.status = updateData.status;
    if (updateData.specialization) doctorUpdateData.specialization = updateData.specialization;
    if (updateData.bio) doctorUpdateData.bio = updateData.bio;
    if (updateData.address) doctorUpdateData.address = updateData.address;
    if (updateData.city) doctorUpdateData.city = updateData.city;
    if (updateData.state) doctorUpdateData.state = updateData.state;
    if (updateData.zipCode) doctorUpdateData.zipCode = updateData.zipCode;
    if (updateData.country) doctorUpdateData.country = updateData.country;
    if (updateData.avatar) doctorUpdateData.avatar = updateData.avatar;

    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error('❌ Error starting transaction:', err);
        return res.status(500).json({ message: 'Error updating profile' });
      }

      const updateUserData = () => {
        if (Object.keys(userUpdateData).length === 0) {
          updateDoctorData();
          return;
        }

        const userQuery = 'UPDATE users SET ? WHERE id = ?';
        db.query(userQuery, [userUpdateData, userId], (err) => {
          if (err) {
            console.error('❌ Error updating user data:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Error updating profile' });
            });
          }
          updateDoctorData();
        });
      };

      const updateDoctorData = () => {
        if (Object.keys(doctorUpdateData).length === 0) {
          commitTransaction();
          return;
        }

        const doctorQuery = 'UPDATE doctor SET ? WHERE user_id = ?';
        db.query(doctorQuery, [doctorUpdateData, userId], (err) => {
          if (err) {
            console.error('❌ Error updating doctor data:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Error updating profile' });
            });
          }

          // Update appointment data if doctor info changed
          if (doctorUpdateData.full_name || doctorUpdateData.email || doctorUpdateData.department || doctorUpdateData.contact_number) {
            const doctorName = cleanField(doctorUpdateData.full_name || userUpdateData.name);
            const doctorEmail = cleanField(userUpdateData.email);
            const doctorSpecialization = cleanField(doctorUpdateData.department || doctorUpdateData.specialization || doctorUpdateData.qualification);
            const doctorPhone = cleanField(doctorUpdateData.contact_number);
            const updateAppointmentQuery = `UPDATE appointment SET doctorName = ?, doctorEmail = ?, doctorSpecialization = ?, doctorPhone = ? WHERE doctorId = ?`;
            
            db.query('SELECT id FROM doctor WHERE user_id = ?', [userId], (err, results) => {
              if (err || results.length === 0) {
                console.error('❌ Error getting doctor ID for appointment update:', err);
                return db.rollback(() => {
                  res.status(500).json({ message: 'Error updating profile' });
                });
              }
              
              const doctorId = results[0].id;
              db.query(updateAppointmentQuery, [doctorName, doctorEmail, doctorSpecialization, doctorPhone, doctorId], (err) => {
                if (err) {
                  console.error('❌ Error updating appointment data:', err);
                  return db.rollback(() => {
                    res.status(500).json({ message: 'Error updating profile' });
                  });
                }
                commitTransaction();
              });
            });
          } else {
            commitTransaction();
          }
        });
      };

      const commitTransaction = () => {
        function cleanField(val) {
          return val ? val.toString().trim() : '';
        }

        db.commit((err) => {
          if (err) {
            console.error('❌ Error committing transaction:', err);
            return db.rollback(() => {
              res.status(500).json({ message: 'Error updating profile' });
            });
          }
          console.log('✅ Doctor profile updated successfully:', userId);
          res.json({ 
            message: 'Doctor profile updated successfully',
            avatar: updateData.avatar || null
          });
        });
      };

      updateUserData();
    });
  } catch (error) {
    console.error('❌ Error updating doctor profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get doctor profile by doctorId (for admin or the doctor themselves)
const getDoctorProfileByDoctorId = async (req, res) => {
  try {
    const { doctorId } = req.params;
    // Allow admin or the doctor themselves
    if (req.user.role !== 'ADMIN' && req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Access denied' });
    }
    // If doctor, ensure they are fetching their own profile
    if (req.user.role === 'DOCTOR' && req.user.doctorId !== doctorId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    // Fetch doctor profile by doctorId
    const query = `
      SELECT 
        d.id as id,
        d.user_id,
        d.full_name,
        d.qualification,
        d.experience,
        d.contact_number,
        d.department,
        d.gender,
        d.languages,
        d.licence_key,
        d.schedule,
        d.status,
        d.avatar,
        d.created_at,
        u.email,
        u.role,
        u.createdAt as userCreatedAt
      FROM doctor d
      LEFT JOIN users u ON d.user_id = u.id
      WHERE d.id = ?
    `;
    db.query(query, [doctorId], (err, results) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      if (results.length === 0) return res.status(404).json({ message: 'Doctor not found' });
      res.json(results[0]);
    });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get doctor slots
const getDoctorSlots = (req, res) => {
  const { doctorId } = req.params;
  
  console.log('📅 DOCTOR: Fetching slots for doctor:', doctorId);
  
  const query = `
    SELECT 
      id,
      doctor_id,
      date,
      startTime,
      endTime,
      maxPatients,
      maxCapacity,
      bookedCount,
      isAvailable,
      createdAt,
      updatedAt
    FROM doctor_slot
    WHERE doctor_id = ?
    ORDER BY date ASC, startTime ASC
  `;

  db.query(query, [doctorId], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching doctor slots:', err);
      return res.status(500).json({ message: 'Error fetching doctor slots' });
    }

    console.log(`✅ Successfully fetched ${results.length} slots for doctor:`, doctorId);
    res.json(results);
  });
};

// // Get doctor weekly schedule
// const getDoctorWeeklySchedule = (req, res) => {
//   const { doctorId } = req.params;
//   const { startDate, endDate } = req.query;

//   console.log('📅 DOCTOR: Fetching weekly schedule for doctor:', doctorId);
//   console.log(`📅 Date range requested: ${startDate} to ${endDate}`);

//   if (!startDate || !endDate) {
//     return res.status(400).json({ message: 'Start date and end date are required' });
//   }

//   // Parse dates and ensure correct time range
//   const weekStartDate = new Date(startDate);
//   weekStartDate.setHours(0, 0, 0, 0);
//   const weekEndDate = new Date(endDate);
//   weekEndDate.setHours(23, 59, 59, 999);

//   // Validate that startDate is a Sunday and endDate is a Saturday
//   if (weekStartDate.getDay() !== 0) {
//     console.warn('⚠️ Warning: Start date is not a Sunday');
//   }
//   if (weekEndDate.getDay() !== 6) {
//     console.warn('⚠️ Warning: End date is not a Saturday');
//   }

//   const query = `
//     SELECT 
//       id,
//       doctor_id,
//       date,
//       startTime,
//       endTime,
//       maxPatients,
//       maxCapacity,
//       bookedCount,
//       isAvailable,
//       createdAt,
//       updatedAt
//     FROM doctor_slot
//     WHERE doctor_id = ? AND date BETWEEN ? AND ?
//     ORDER BY date ASC, startTime ASC
//   `;

//   db.query(query, [doctorId, startDate, endDate], (err, results) => {
//     if (err) {
//       console.error('❌ Database error fetching weekly schedule:', err);
//       return res.status(500).json({ message: 'Error fetching weekly schedule' });
//     }

//     // Group slots by date
//     const weeklySchedule = {
//       doctorId,
//       weekStartDate: startDate,
//       weekEndDate: endDate,
//       dailySlots: {}
//     };

//     results.forEach(slot => {
//       // Convert Date object to YYYY-MM-DD string format
//       let dateString;
//       if (slot.date instanceof Date) {
//         // Extract YYYY-MM-DD from Date object
//         const year = slot.date.getFullYear();
//         const month = String(slot.date.getMonth() + 1).padStart(2, '0');
//         const day = String(slot.date.getDate()).padStart(2, '0');
//         dateString = `${year}-${month}-${day}`;
//       } else {
//         // If it's already a string, use as-is
//         dateString = slot.date;
//       }
//       if (!weeklySchedule.dailySlots[dateString]) {
//         weeklySchedule.dailySlots[dateString] = [];
//       }
//       // Create a clean slot object with proper date format
//       const cleanSlot = {
//         ...slot,
//         date: dateString
//       };
//       weeklySchedule.dailySlots[dateString].push(cleanSlot);
//     });

//     console.log(`✅ Successfully fetched weekly schedule for doctor:`, doctorId);
//     console.log('📊 Weekly schedule structure:', {
//       doctorId: weeklySchedule.doctorId,
//       weekStartDate: weeklySchedule.weekStartDate,
//       weekEndDate: weeklySchedule.weekEndDate,
//       dailySlotsKeys: Object.keys(weeklySchedule.dailySlots),
//       totalSlots: Object.values(weeklySchedule.dailySlots).reduce((total, slots) => total + slots.length, 0)
//     });
//     console.log('📅 Daily slots breakdown:', weeklySchedule.dailySlots);
//     res.json(weeklySchedule);
//   });
// };

  // Get doctor weekly schedule
const getDoctorWeeklySchedule = (req, res) => {
  const { doctorId } = req.params;
  const { startDate, endDate } = req.query;

  console.log('📅 DOCTOR: Fetching weekly schedule for doctor:', doctorId);
  console.log(`📅 Date range requested: ${startDate} to ${endDate}`);

  if (!startDate || !endDate) {
    return res.status(400).json({ message: 'Start date and end date are required' });
  }

  // Parse dates and ensure correct time range
  const weekStartDate = new Date(startDate);
  weekStartDate.setHours(0, 0, 0, 0);
  const weekEndDate = new Date(endDate);
  weekEndDate.setHours(23, 59, 59, 999);

  // Validate that startDate is a Sunday and endDate is a Saturday
  if (weekStartDate.getDay() !== 0) {
    console.warn('⚠️ Warning: Start date is not a Sunday');
  }
  if (weekEndDate.getDay() !== 6) {
    console.warn('⚠️ Warning: End date is not a Saturday');
  }

  const query = `
    SELECT 
      id,
      doctor_id,
      date,
      startTime,
      endTime,
      maxPatients,
      maxCapacity,
      bookedCount,
      isAvailable,
      createdAt,
      updatedAt
    FROM doctor_slot
    WHERE doctor_id = ? AND date BETWEEN ? AND ?
    ORDER BY date ASC, startTime ASC
  `;

  db.query(query, [doctorId, startDate, endDate], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching weekly schedule:', err);
      return res.status(500).json({ message: 'Error fetching weekly schedule' });
    }

    // Group slots by date
    const weeklySchedule = {
      doctorId,
      weekStartDate: startDate,
      weekEndDate: endDate,
      dailySlots: {}
    };

    results.forEach(slot => {
      // Normalize startTime and endTime to 'HH:mm' string
      function formatTimeToHHMM(timeVal) {
        if (!timeVal) return '';
        if (typeof timeVal === 'string' && /^\d{2}:\d{2}/.test(timeVal)) {
          // Already in 'HH:mm' or 'HH:mm:ss'
          return timeVal.slice(0, 5);
        }
        if (typeof timeVal === 'object' && 'hours' in timeVal && 'minutes' in timeVal) {
          // MySQL TIME object
          return `${String(timeVal.hours).padStart(2, '0')}:${String(timeVal.minutes).padStart(2, '0')}`;
        }
        // Try to parse as Date
        const d = new Date(`2000-01-01T${timeVal}`);
        if (!isNaN(d.getTime())) {
          return d.toISOString().substr(11, 5);
        }
        return '';
      }
      slot.startTime = formatTimeToHHMM(slot.startTime);
      slot.endTime = formatTimeToHHMM(slot.endTime);
      // Convert Date object to YYYY-MM-DD string format
      let dateString;
      if (slot.date instanceof Date) {
        // Extract YYYY-MM-DD from Date object
        const year = slot.date.getFullYear();
        const month = String(slot.date.getMonth() + 1).padStart(2, '0');
        const day = String(slot.date.getDate()).padStart(2, '0');
        dateString = `${year}-${month}-${day}`;
      } else {
        // If it's already a string, use as-is
        dateString = slot.date;
      }
      if (!weeklySchedule.dailySlots[dateString]) {
        weeklySchedule.dailySlots[dateString] = [];
      }
      // Create a clean slot object with proper date format
      const cleanSlot = {
        ...slot,
        date: dateString
      };
      weeklySchedule.dailySlots[dateString].push(cleanSlot);
    });

    console.log(`✅ Successfully fetched weekly schedule for doctor:`, doctorId);
    res.json(weeklySchedule);
  });
};
// Create doctor slot
const createDoctorSlot = (req, res) => {
  const slotData = req.body;
  
  console.log('📅 DOCTOR: Creating slot:', slotData);
  // Debug: Log slot date and week for slot creation
  try {
    const slotDateObj = new Date(slotData.date);
    slotDateObj.setHours(0, 0, 0, 0);
    console.log(`[DEBUG] Slot date: ${slotData.date} (parsed: ${slotDateObj.toISOString().split('T')[0]})`);
  } catch (e) {
    console.log('[DEBUG] Slot date parse error:', slotData.date, e);
  }
  
  // Validate required fields
  if (!slotData.doctorId || !slotData.date || !slotData.startTime || !slotData.endTime || !slotData.maxPatients) {
    return res.status(400).json({ message: 'Doctor ID, date, start time, end time, and max patients are required' });
  }

  // Generate unique slot ID
  const slotId = `slot_${slotData.doctorId}_${slotData.date}_${slotData.startTime.replace(':', '')}`;
  
  const query = `
    INSERT INTO doctor_slot 
    (id, doctor_id, date, startTime, endTime, maxPatients, maxCapacity, bookedCount, isAvailable, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
  `;

  const params = [
    slotId,
    slotData.doctorId,
    slotData.date,
    slotData.startTime,
    slotData.endTime,
    slotData.maxPatients,
    slotData.maxCapacity || slotData.maxPatients,
    slotData.bookedCount || 0,
    slotData.isAvailable !== false ? 1 : 0
  ];

  db.query(query, params, (err, result) => {
    if (err) {
      console.error('❌ Error creating doctor slot:', err);
      return res.status(500).json({ message: 'Error creating slot' });
    }

    console.log('✅ Doctor slot created successfully:', slotId);
    
    // Return the complete slot object for frontend use
    const createdSlot = {
      id: slotId,
      doctorId: slotData.doctorId,
      date: slotData.date,
      startTime: slotData.startTime,
      endTime: slotData.endTime,
      maxPatients: slotData.maxPatients,
      maxCapacity: slotData.maxCapacity || slotData.maxPatients,
      bookedCount: slotData.bookedCount || 0,
      isAvailable: slotData.isAvailable !== false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    res.status(201).json(createdSlot);
  });
};

// Update doctor slot
const updateDoctorSlot = (req, res) => {
  const { slotId } = req.params;
  const updateData = req.body;
  
  console.log('📝 DOCTOR: Updating slot:', slotId);
  
  const updateFields = [];
  const params = [];

  if (updateData.date) {
    updateFields.push('date = ?');
    params.push(updateData.date);
  }
  if (updateData.startTime) {
    updateFields.push('startTime = ?');
    params.push(updateData.startTime);
  }
  if (updateData.endTime) {
    updateFields.push('endTime = ?');
    params.push(updateData.endTime);
  }
  if (updateData.maxPatients !== undefined) {
    updateFields.push('maxPatients = ?');
    params.push(updateData.maxPatients);
  }
  if (updateData.maxCapacity !== undefined) {
    updateFields.push('maxCapacity = ?');
    params.push(updateData.maxCapacity);
  }
  if (updateData.bookedCount !== undefined) {
    updateFields.push('bookedCount = ?');
    params.push(updateData.bookedCount);
  }
  if (updateData.isAvailable !== undefined) {
    updateFields.push('isAvailable = ?');
    params.push(updateData.isAvailable ? 1 : 0);
  }

  if (updateFields.length === 0) {
    return res.status(400).json({ message: 'No data to update' });
  }

  updateFields.push('updatedAt = NOW()');
  params.push(slotId);

  const query = `UPDATE doctor_slot SET ${updateFields.join(', ')} WHERE id = ?`;

  db.query(query, params, (err, result) => {
    if (err) {
      console.error('❌ Error updating doctor slot:', err);
      return res.status(500).json({ message: 'Error updating slot' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    console.log('✅ Doctor slot updated successfully:', slotId);
    res.json({ message: 'Slot updated successfully' });
  });
};

// Delete doctor slot
const deleteDoctorSlot = (req, res) => {
  const { slotId } = req.params;
  
  console.log('🗑️ DOCTOR: Deleting slot:', slotId);
  
  db.query('DELETE FROM doctor_slot WHERE id = ?', [slotId], (err, result) => {
    if (err) {
      console.error('❌ Error deleting doctor slot:', err);
      return res.status(500).json({ message: 'Error deleting slot' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    console.log('✅ Doctor slot deleted successfully:', slotId);
    res.json({ message: 'Slot deleted successfully' });
  });
};

// Get available slots for a specific date
const getAvailableSlots = (req, res) => {
  const { doctorId, date } = req.params;
  
  console.log('📅 DOCTOR: Fetching available slots for doctor:', doctorId, 'on date:', date);
  
  const query = `
    SELECT 
      id,
      doctor_id,
      date,
      startTime,
      endTime,
      maxPatients,
      maxCapacity,
      bookedCount,
      isAvailable,
      createdAt,
      updatedAt
    FROM doctor_slot
    WHERE doctor_id = ? AND date = ? AND isAvailable = TRUE
    ORDER BY startTime ASC
  `;

  db.query(query, [doctorId, date], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching available slots:', err);
      return res.status(500).json({ message: 'Error fetching available slots' });
    }

    console.log(`✅ Successfully fetched ${results.length} available slots for doctor:`, doctorId);
    res.json(results);
  });
};

// Create bulk slots
const createBulkSlots = (req, res) => {
  const { slots } = req.body;
  
  console.log('📅 DOCTOR: Creating bulk slots:', slots.length);
  
  if (!slots || !Array.isArray(slots) || slots.length === 0) {
    return res.status(400).json({ message: 'Slots array is required' });
  }

  db.beginTransaction((err) => {
    if (err) {
      console.error('❌ Error starting transaction:', err);
      return res.status(500).json({ message: 'Database error' });
    }

    let completedCount = 0;
    const createdSlots = [];

    slots.forEach((slotData, index) => {
      // Validate required fields
      if (!slotData.doctorId || !slotData.date || !slotData.startTime || !slotData.endTime || !slotData.maxPatients) {
        return db.rollback(() => {
          res.status(400).json({ message: `Slot ${index + 1} is missing required fields` });
        });
      }

      const slotId = Date.now() + index; // Generate unique ID
      const query = `
        INSERT INTO doctor_slot 
        (id, doctor_id, date, startTime, endTime, maxPatients, maxCapacity, bookedCount, isAvailable, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      const params = [
        slotId,
        slotData.doctorId,
        slotData.date,
        slotData.startTime,
        slotData.endTime,
        slotData.maxPatients,
        slotData.maxCapacity || slotData.maxPatients,
        slotData.bookedCount || 0,
        slotData.isAvailable !== false ? 1 : 0
      ];
      
      db.query(query, params, (err, result) => {
        if (err) {
          console.error('❌ Error creating slot in bulk:', err);
          return db.rollback(() => {
            res.status(500).json({ message: 'Error creating slots' });
          });
        }
        
        const createdSlot = {
          id: slotId,
          doctorId: slotData.doctorId,
          date: slotData.date,
          startTime: slotData.startTime,
          endTime: slotData.endTime,
          maxPatients: slotData.maxPatients,
          maxCapacity: slotData.maxCapacity || slotData.maxPatients,
          bookedCount: slotData.bookedCount || 0,
          isAvailable: slotData.isAvailable !== false,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        createdSlots.push(createdSlot);
        completedCount++;
        
        if (completedCount === slots.length) {
          // All slots created successfully
          db.commit((err) => {
            if (err) {
              console.error('❌ Error committing transaction:', err);
              return db.rollback(() => {
                res.status(500).json({ message: 'Error creating slots' });
              });
            }
            console.log('✅ All bulk slots created successfully');
            res.status(201).json({
              message: 'All slots created successfully',
              slots: createdSlots
            });
          });
        }
      });
    });
  });
};

// Make slot unavailable (for doctors)
const makeSlotUnavailable = (req, res) => {
  const { slotId } = req.params;
  const { reason } = req.body;
  
  console.log('🚫 DOCTOR: Making slot unavailable:', slotId, 'Reason:', reason);
  
  // Check if slot exists and get its details
  const checkQuery = 'SELECT * FROM doctor_slot WHERE id = ?';
  
  db.query(checkQuery, [slotId], (err, results) => {
    if (err) {
      console.error('❌ Error checking slot:', err);
      return res.status(500).json({ message: 'Error checking slot' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    const slot = results[0];
    
    // Check if slot has any booked appointments
    const appointmentQuery = 'SELECT COUNT(*) as bookedCount FROM appointment WHERE slotId = ? AND status IN ("CONFIRMED", "PENDING")';
    
    db.query(appointmentQuery, [slotId], (err, appointmentResults) => {
      if (err) {
        console.error('❌ Error checking appointments:', err);
        return res.status(500).json({ message: 'Error checking appointments' });
      }

      const bookedAppointments = appointmentResults[0].bookedCount;
      
      if (bookedAppointments > 0) {
        return res.status(400).json({ 
          message: `Cannot make slot unavailable. ${bookedAppointments} appointment(s) are already booked for this slot.` 
        });
      }

      // Update slot to unavailable
      const updateQuery = `
        UPDATE doctor_slot 
        SET isAvailable = FALSE, updatedAt = NOW() 
        WHERE id = ?
      `;

      db.query(updateQuery, [slotId], (err, result) => {
        if (err) {
          console.error('❌ Error making slot unavailable:', err);
          return res.status(500).json({ message: 'Error making slot unavailable' });
        }

        console.log('✅ Slot made unavailable successfully:', slotId);
        res.json({ 
          message: 'Slot made unavailable successfully',
          slotId: slotId,
          reason: reason
        });
      });
    });
  });
};

// Get doctors by specialization (for reassignment)
const getDoctorsBySpecialization = (req, res) => {
  const { specialization } = req.params;
  const { excludeDoctorId } = req.query;
  
  console.log('🔍 DOCTOR: Searching doctors by specialization:', specialization, 'Exclude:', excludeDoctorId);
  
  let query = `
    SELECT 
      d.id,
      d.user_id,
      d.full_name,
      d.email,
      d.contact_number,
      d.department,
      d.qualification,
      d.experience,
      d.avatar,
      d.status,
      d.created_at AS createdAt,
      d.created_at AS updatedAt
    FROM doctor d
    WHERE d.status = 'active'
  `;
  
  const params = [];
  
  if (specialization && specialization !== 'any') {
    query += ` AND (d.department LIKE ? OR d.qualification LIKE ?)`;
    params.push(`%${specialization}%`, `%${specialization}%`);
  }
  
  if (excludeDoctorId) {
    query += ` AND d.id != ?`;
    params.push(excludeDoctorId);
  }
  
  query += ` ORDER BY d.full_name ASC`;
  
  db.query(query, params, (err, results) => {
    if (err) {
      console.error('❌ Database error fetching doctors by specialization:', err);
      return res.status(500).json({ message: 'Error fetching doctors' });
    }

    console.log(`✅ Successfully fetched ${results.length} doctors for specialization:`, specialization);
    res.json(results);
  });
};

// Get available slots for doctor reassignment
const getAvailableSlotsForReassignment = (req, res) => {
  const { doctorId, date } = req.params;
  
  console.log('📅 DOCTOR: Fetching available slots for reassignment - Doctor:', doctorId, 'Date:', date);
  
  // First, let's check if the doctor exists and has any slots
  const doctorCheckQuery = 'SELECT id, full_name, department FROM doctor WHERE id = ?';
  
  db.query(doctorCheckQuery, [doctorId], (err, doctorResults) => {
    if (err) {
      console.error('❌ Database error checking doctor:', err);
      return res.status(500).json({ message: 'Error checking doctor' });
    }
    
    if (doctorResults.length === 0) {
      console.log('❌ Doctor not found:', doctorId);
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    console.log('✅ Doctor found:', doctorResults[0]);
    
    // Let's also check what date format is expected vs what we're getting
    console.log('🔍 Date parameter received:', date);
    console.log('🔍 Date parameter type:', typeof date);
    
    // First, let's debug what slots exist for this doctor on this date
    const debugQuery = `
      SELECT 
        id,
        doctor_id,
        date,
        startTime,
        endTime,
        maxPatients,
        maxCapacity,
        bookedCount,
        isAvailable,
        createdAt,
        updatedAt
      FROM doctor_slot
      WHERE doctor_id = ? AND date = ?
      ORDER BY startTime ASC
    `;

    console.log('🔍 Debug: Checking all slots for doctor:', doctorId, 'on date:', date);

    db.query(debugQuery, [doctorId, date], (err, debugResults) => {
      if (err) {
        console.error('❌ Database error in debug query:', err);
        return res.status(500).json({ message: 'Error in debug query' });
      }

      console.log('🔍 Debug: All slots found (including unavailable):', debugResults.length);
      console.log('🔍 Debug: All slots:', debugResults);

      // Let's also check if this doctor has any slots at all
      const allSlotsQuery = 'SELECT COUNT(*) as total_slots FROM doctor_slot WHERE doctor_id = ?';
      db.query(allSlotsQuery, [doctorId], (err, countResults) => {
        if (err) {
          console.error('❌ Error checking total slots for doctor:', err);
        } else {
          console.log('🔍 Debug: Total slots for this doctor:', countResults[0].total_slots);
        }
      });

      // Now check for available slots
      const query = `
        SELECT 
          id,
          doctor_id,
          date,
          startTime,
          endTime,
          maxPatients,
          maxCapacity,
          bookedCount,
          isAvailable,
          createdAt,
          updatedAt
        FROM doctor_slot
        WHERE doctor_id = ? AND date = ? AND isAvailable = TRUE AND bookedCount < maxPatients
        ORDER BY startTime ASC
      `;

      console.log('🔍 Executing available slots query with params:', [doctorId, date]);

      db.query(query, [doctorId, date], (err, results) => {
        if (err) {
          console.error('❌ Database error fetching available slots for reassignment:', err);
          return res.status(500).json({ message: 'Error fetching available slots' });
        }

        console.log(`✅ Successfully fetched ${results.length} available slots for reassignment`);
        console.log('📋 Available slots found:', results);
        res.json(results);
      });
    });
  });
};

module.exports = {
  getDoctorProfile,
  getDoctorDashboard,
  getDoctorAppointments,
  updateAppointmentStatus,
  updateDoctorProfile,
  getDoctorProfileByDoctorId,
  getDoctorSlots,
  getDoctorWeeklySchedule,
  createDoctorSlot,
  updateDoctorSlot,
  deleteDoctorSlot,
  getAvailableSlots,
  createBulkSlots,
  makeSlotUnavailable,
  getDoctorsBySpecialization,
  getAvailableSlotsForReassignment
};