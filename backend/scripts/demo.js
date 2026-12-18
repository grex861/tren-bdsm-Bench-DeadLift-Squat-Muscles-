process.env.DEMO_MODE = 'true';
require('../src/server').start().catch((error) => {
  console.error('Demo startup failed:', error.message);
  process.exitCode = 1;
});
