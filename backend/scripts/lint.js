const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..', '..');
const cli = path.join(__dirname, '..', 'node_modules', 'eslint', 'bin', 'eslint.js');
const result = spawnSync(process.execPath, [cli, 'backend/src', 'backend/tests', 'backend/scripts', 'backend/test-api.js', 'backend/playwright.config.js', 'frontend/static/js', 'eslint.config.cjs'], { cwd: root, stdio: 'inherit' });
process.exitCode = result.status ?? 1;
