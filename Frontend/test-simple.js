const { exec } = require('child_process');

console.log('Running simple test...');

exec('npx ng test --watch=false --browsers=ChromeHeadless', { cwd: './frontend' }, (error, stdout, stderr) => {
  if (error) {
    console.error('Test execution error:', error);
    return;
  }
  if (stderr) {
    console.error('Test stderr:', stderr);
  }
  console.log('Test stdout:', stdout);
}); 