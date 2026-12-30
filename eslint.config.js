import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y-x'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const MAX_COMPLEXITY = 15

// ESLint's TypeScript rules don't support TypeScript 7 yet, so the repo root has TypeScript 6 for them.
// The frontend has its own TypeScript, which checks the types.

export default defineConfig(
  {
    ignores: [
      'course',
      'community_contributions',
      'docs',
      '**/dist',
      '**/coverage',
      'test-results',
      'playwright-report',
    ],
  },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: { complexity: ['error', MAX_COMPLEXITY] },
  },
  {
    files: ['frontend/src/**'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.configs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['scripts/**', 'e2e/**', '*.{js,ts}', 'frontend/*.ts'],
    languageOptions: { globals: globals.node },
  },
)
