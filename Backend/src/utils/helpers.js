const db = require('../config/database');

const calculateProfileCompletion = (profileData) => {
  if (!profileData) return 0;
  
  const fields = [
    'full_name',
    'contact_number',
    'dateOfBirth',
    'gender',
    'address',
    'city',
    'state',
    'zipCode',
    'country',
    'emergencyContact',
    'emergencyPhone',
    'emergencyRelation',
    'allergies',
    'currentMedications',
    'medicalHistory',
    'chronicConditions',
    'previousSurgeries',
    'familyMedicalHistory',
    'primaryCarePhysician',
    'preferredLanguage',
    'occupation',
    'smokingStatus',
    'alcoholConsumption',
    'exerciseFrequency'
  ];
  
  let completedFields = 0;
  fields.forEach(field => {
    if (profileData[field] && profileData[field] !== '' && profileData[field] !== null) {
      completedFields++;
    }
  });
  
  return Math.round((completedFields / fields.length) * 100);
};

const isDefaultValue = (value) => {
  return value === '' || value === null || value === undefined || value === 'null';
};

const generateUserId = (role, callback) => {
  const prefix = role === 'DOCTOR' ? 'DOC' : role === 'PATIENT' ? 'PAT' : 'ADM';
  
  // For doctors, use sequential numbering
  if (role === 'DOCTOR') {
    generateSequentialId(prefix, callback);
  } else {
    // For other roles, use the existing timestamp-based approach
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const userId = `${prefix}${timestamp}${random}`;
    
    // Check if ID already exists
    db.query('SELECT id FROM users WHERE id = ?', [userId], (err, results) => {
      if (err) {
        return callback(err);
      }
      if (results.length > 0) {
        // If ID exists, generate a new one
        generateUserId(role, callback);
      } else {
        callback(null, userId);
      }
    });
  }
};

const generateSequentialId = (prefix, callback) => {
  // Get the highest existing ID for this prefix
  const query = `SELECT id FROM users WHERE id LIKE '${prefix}%' ORDER BY CAST(NULLIF(regexp_replace(SUBSTRING(id, ${prefix.length + 1}), '[^0-9]', '', 'g'), '') AS BIGINT) DESC NULLS LAST LIMIT 1`;
  
  db.query(query, (err, results) => {
    if (err) {
      return callback(err);
    }
    
    let nextNumber = 1;
    if (results.length > 0) {
      const lastId = results[0].id;
      const lastNumber = parseInt(lastId.substring(prefix.length));
      nextNumber = lastNumber + 1;
    }
    
    const newId = `${prefix}${nextNumber.toString().padStart(3, '0')}`;
    callback(null, newId);
  });
};

const handleForeignKeyError = (tableName, condition, error, callback) => {
  if (error.code === 'ER_ROW_IS_REFERENCED_2') {
    console.error(`❌ Cannot delete from ${tableName} because it is referenced by other tables`);
    return callback(new Error(`Cannot delete ${tableName} record because it is referenced by other tables`));
  }
  callback(error);
};

module.exports = {
  calculateProfileCompletion,
  isDefaultValue,
  generateUserId,
  generateSequentialId,
  handleForeignKeyError
}; 