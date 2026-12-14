// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

/** Import boundaries from Angular-Architecture-Rules.md, section 2. */
const restrict = (patterns) => ({
  'no-restricted-imports': ['error', { patterns: patterns.map((group) => ({ group: [group] })) }],
});

module.exports = defineConfig([
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'app', style: 'camelCase' }],
      '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': ['error', { allow: ['error'] }],
    },
  },
  {
    files: ['src/app/core/**/*.ts'],
    rules: restrict(['@shared/*', '@features/*', '@layout/*']),
  },
  {
    files: ['src/app/shared/**/*.ts'],
    rules: restrict(['@features/*', '@layout/*', '@core/repositories/*', '@core/mock-data/*']),
  },
  {
    files: ['src/app/layout/**/*.ts'],
    rules: restrict(['@features/*', '@core/repositories/*', '@core/mock-data/*']),
  },
  {
    files: ['src/app/features/**/*.ts'],
    rules: restrict(['@features/*', '@core/repositories/mock/*', '@core/mock-data/*']),
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {},
  },
]);
