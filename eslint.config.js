// Lint: ESLint's recommended rules, with the right globals for each place the code runs (`npm run lint`, and in CI).
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'node_modules/', 'dalaman/', 'test-results/', 'playwright-report/', '.claude/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser, __I18N_FILES__: 'readonly' } },
  },
  { files: ['src/sw.js'], languageOptions: { globals: { ...globals.serviceworker } } },
  {
    files: ['api/**/*.mjs', 'scripts/**/*.mjs', 'server.js', 'test/**/*.js', '*.config.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node } },
  },
  { files: ['scripts/images.mjs', 'scripts/record.mjs', 'scripts/judge-pack.mjs', 'test/e2e/**/*.js'], languageOptions: { globals: { ...globals.browser, ...globals.node } } },
];
