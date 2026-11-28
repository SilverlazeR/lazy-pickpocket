import { defineConfig } from 'eslint/config';
import base from './eslint.config.mjs';

export default defineConfig(base, {
  files: ['src/**/*.{js,mjs,cjs}'],
  ignores: ['**/*.test.*', '**/*.spec.*'],
  rules: {
    'max-lines': ['warn', { max: 500, skipBlankLines: true, skipComments: true }],
    'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],
    'max-depth': ['warn', 3],
    'max-params': ['warn', 3],
    complexity: ['warn', { max: 14, variant: 'classic' }],
  },
});
