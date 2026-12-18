const js = require('./backend/node_modules/@eslint/js');
const globals = require('./backend/node_modules/globals');

module.exports = [
  { ignores: ['**/node_modules/**', '**/test-results/**', '**/playwright-report/**'] },
  {
    basePath: __dirname,
    files: ['backend/**/*.js', 'eslint.config.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
    rules: { ...js.configs.recommended.rules, 'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }] },
  },
  {
    basePath: __dirname,
    files: ['frontend/static/js/**/*.js'],
    languageOptions: { sourceType: 'module', globals: globals.browser },
    rules: { ...js.configs.recommended.rules, 'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }] },
  },
];
