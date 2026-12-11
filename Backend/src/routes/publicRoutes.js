const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all doctors (public access)
router.get('/doctors', (req, res) => {
  const query = `
    SELECT 
      d.id,
      d.full_name as name,
      d.email,
      d.contact_number as phone,
      d.department,
      d.qualification as specialization,
      d.gender,
      d.languages,
      d.qualification,
      d.experience,
      d.availableSlots as consultation_fee,
      d.availableSlots as rating,
      d.status,
      d.avatar,
      d.created_at,
      d.created_at as updated_at
    FROM doctor d
    WHERE d.status = 'active'
    ORDER BY d.full_name
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ Error fetching doctors:', err);
      return res.status(500).json({ message: 'Error fetching doctors' });
    }

    // Process the results to format languages as arrays
    const processedResults = results.map(doctor => ({
      ...doctor,
      languages: doctor.languages ? doctor.languages.split(',').map(lang => lang.trim()) : ['English']
    }));

    console.log('✅ Retrieved doctors for public access:', processedResults.length);
    res.json({ 
      success: true, 
      data: processedResults,
      message: 'Doctors retrieved successfully'
    });
  });
});

// Must come before /doctors/:doctorId, which would otherwise match "available" as an id.
// Get available doctors with filters (public access)
router.get('/doctors/available', (req, res) => {
  const { 
    date, 
    department, 
    gender, 
    language, 
    search,
    showAll = 'false' 
  } = req.query;

  let baseQuery = `
    SELECT DISTINCT
      d.id,
      d.full_name as name,
      d.email,
      d.contact_number as phone,
      d.department,
      d.qualification as specialization,
      d.gender,
      d.languages,
      d.qualification,
      d.experience,
      d.availableSlots as consultation_fee,
      d.availableSlots as rating,
      d.status,
      d.avatar,
      d.created_at,
      d.created_at as updated_at
    FROM doctor d
  `;

  const conditions = ['d.status = "active"'];
  const params = [];

  // Add filters
  if (department && department !== '') {
    conditions.push('d.department = ?');
    params.push(department);
  }

  if (gender && gender !== '') {
    conditions.push('d.gender = ?');
    params.push(gender);
  }

  if (language && language !== '') {
    conditions.push('d.languages LIKE ?');
    params.push(`%${language}%`);
  }

  if (search && search !== '') {
    conditions.push('(d.full_name LIKE ? OR d.department LIKE ? OR d.qualification LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  // If showAll is false and date is provided, filter by available slots
  if (showAll === 'false' && date) {
    baseQuery += `
      INNER JOIN doctor_slot ds ON d.id = ds.doctor_id
      WHERE ds.date = ? AND ds.isAvailable = TRUE AND ds.bookedCount < ds.maxPatients
    `;
    if (conditions.length > 0) baseQuery += ' AND ';
    params.unshift(date);
  } else {
    baseQuery += ' WHERE ';
  }

  if (conditions.length > 0) {
    baseQuery += conditions.join(' AND ');
  }

  baseQuery += ' ORDER BY d.full_name';

  db.query(baseQuery, params, (err, results) => {
    if (err) {
      console.error('❌ Error fetching available doctors:', err);
      return res.status(500).json({ message: 'Error fetching available doctors' });
    }

    // Process the results to format languages as arrays
    const processedResults = results.map(doctor => ({
      ...doctor,
      languages: doctor.languages ? doctor.languages.split(',').map(lang => lang.trim()) : ['English']
    }));

    console.log(`✅ Retrieved ${processedResults.length} available doctors with filters`);
    res.json({ 
      success: true, 
      data: processedResults,
      message: 'Available doctors retrieved successfully'
    });
  });
});

// Get doctor by ID (public access)
router.get('/doctors/:doctorId', (req, res) => {
  const { doctorId } = req.params;

  const query = `
    SELECT 
      d.id,
      d.full_name as name,
      d.email,
      d.contact_number as phone,
      d.department,
      d.qualification as specialization,
      d.gender,
      d.languages,
      d.qualification,
      d.experience,
      d.availableSlots as consultation_fee,
      d.availableSlots as rating,
      d.status,
      d.avatar,
      d.created_at,
      d.created_at as updated_at
    FROM doctor d
    WHERE d.id = ? AND d.status = 'active'
  `;

  db.query(query, [doctorId], (err, results) => {
    if (err) {
      console.error('❌ Error fetching doctor:', err);
      return res.status(500).json({ message: 'Error fetching doctor' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Process the result to format languages as array
    const doctor = {
      ...results[0],
      languages: results[0].languages ? results[0].languages.split(',').map(lang => lang.trim()) : ['English']
    };

    console.log('✅ Retrieved doctor for public access:', doctor.name);
    res.json({ 
      success: true, 
      data: doctor,
      message: 'Doctor retrieved successfully'
    });
  });
});

// Get doctor slots by date (public access)
router.get('/doctor/slots/:doctorId/date/:date', (req, res) => {
  const { doctorId, date } = req.params;

  const query = `
    SELECT 
      ds.id,
      ds.doctor_id as doctorId,
      ds.date,
      ds.startTime,
      ds.endTime,
      ds.maxPatients,
      ds.bookedCount,
      ds.isAvailable,
      ds.createdAt,
      ds.updatedAt
    FROM doctor_slot ds
    WHERE ds.doctor_id = ? AND ds.date = ? AND ds.isAvailable = TRUE
    ORDER BY ds.startTime
  `;

  db.query(query, [doctorId, date], (err, results) => {
    if (err) {
      console.error('❌ Error fetching doctor slots:', err);
      return res.status(500).json({ message: 'Error fetching doctor slots' });
    }

    console.log(`✅ Retrieved slots for doctor ${doctorId} on ${date}:`, results.length);
    res.json({ 
      success: true, 
      data: results,
      message: 'Doctor slots retrieved successfully'
    });
  });
});

module.exports = router; 