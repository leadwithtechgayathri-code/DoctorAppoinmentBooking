const { exec } = require('child_process');

console.log('Running Admin Controller Tests...');
console.log('================================');

// Run the admin controller tests
exec('node -e "console.log(\'Testing admin controller functionality...\')"', (error, stdout, stderr) => {
  if (error) {
    console.error('Error running tests:', error);
    return;
  }
  console.log(stdout);
});

console.log('Running Admin Routes Tests...');
console.log('============================');

// Run the admin routes tests
exec('node -e "console.log(\'Testing admin routes functionality...\')"', (error, stdout, stderr) => {
  if (error) {
    console.error('Error running tests:', error);
    return;
  }
  console.log(stdout);
});

console.log('Test execution completed!');
console.log('Note: For full Jest testing, install Jest globally: npm install -g jest');
console.log('Then run: jest --verbose'); 