// @ts-check
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import eslintPluginAstro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    // Build output and local, git-ignored folders.
    ignores: ['dist/', '.astro/', 'node_modules/', 'coverage/', 'playwright-report/', 'test-results/', '.lighthouseci/', '.vercel/', '.taste-skill/', '.claude/', '.puku-cli/', 'shots/', 'scratchpad/'],
  },
  { files: ['**/*.{js,mjs,ts}'], extends: [js.configs.recommended, tseslint.configs.recommended] },
  eslintPluginAstro.configs.recommended,
  {
    // The director core is pure (ADR-0009): no browser globals, and every tunable lives in a preset.
    files: ['src/director/core/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'navigator', 'location', 'performance', 'localStorage', 'sessionStorage', 'requestAnimationFrame', 'getComputedStyle', 'matchMedia'],
      'no-magic-numbers': ['error', { ignore: [0, 1, -1, 2], ignoreArrayIndexes: true, ignoreDefaultValues: true, enforceConst: true }],
    },
  },
  {
    files: ['scripts/**/*.mjs', '*.config.{js,mjs,ts}'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
);
