const express = require('express');
const router = express.Router();
const { validatePhone, validateEmail } = require('../controllers/patientController');

router.post('/validate/phone', validatePhone);
router.post('/validate/email', validateEmail);

module.exports = router; 