const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-secret-key';

// Test token generation
const testUser = {
  userId: 'admin-001',
  email: 'admin@example.com',
  role: 'ADMIN',
  name: 'Admin User'
};

console.log('🧪 Testing JWT Token Generation and Validation...\n');

// Generate a token
const token = jwt.sign(testUser, JWT_SECRET, { expiresIn: '24h' });
console.log('✅ Token generated successfully');
console.log('Token:', token);
console.log('');

// Verify the token
try {
  const decoded = jwt.verify(token, JWT_SECRET);
  console.log('✅ Token verification successful');
  console.log('Decoded payload:', decoded);
  console.log('');
  
  // Test with a different secret (should fail)
  try {
    jwt.verify(token, 'wrong-secret');
    console.log('❌ Error: Token should have failed with wrong secret');
  } catch (error) {
    console.log('✅ Correctly failed with wrong secret');
  }
  
} catch (error) {
  console.log('❌ Token verification failed:', error.message);
}

console.log('🎉 JWT test completed!'); 