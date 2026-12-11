require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');

// Import database configuration
const db = require('./config/database');

// Import routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const patientRoutes = require('./routes/patientRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const validateRoutes = require('./routes/validateRoutes');
const publicRoutes = require('./routes/publicRoutes');
const contentRoutes = require('./routes/contentRoutes');
const documentRoutes = require('./routes/documentRoutes');
const clinicalRoutes = require('./routes/clinicalRoutes');

const app = express();

// Enhanced CORS configuration for frontend
app.use(cors({
  origin: ['http://localhost:4200', 'http://127.0.0.1:4200', 'http://192.168.1.43:8080','http://127.0.0.1:8080'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Increase payload size limit for image uploads
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`\n🌐 [${timestamp}] ${req.method} ${req.url}`);
  // Never log credentials: drop the Authorization header and password-like fields.
  if (req.body && Object.keys(req.body).length > 0) {
    const safeBody = JSON.stringify(req.body, (key, value) =>
      /pass(word)?|token|secret/i.test(key) ? '[REDACTED]' : value, 2);
    console.log(`📦 Body:`, safeBody.length > 2000 ? safeBody.slice(0, 2000) + '…' : safeBody);
  }
  next();
});

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Doctor Appointment API is running!' });
});

// API Routes
app.use('/api', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api', validateRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/clinical', clinicalRoutes);

// Legacy route for backward compatibility
app.get('/users', (req, res) => {
  res.json({ message: 'This endpoint is deprecated. Use /api/patient/users instead.' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📊 Database connection status: ${db.state}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
