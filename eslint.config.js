import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser, // 👈 for React frontend
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      // Advice about speed, not a mistake.
      'react-hooks/set-state-in-effect': 'warn',
      // Logs in the browser can expose customer details.
      'no-console': ['error', { allow: ['error', 'warn'] }],
    },
  },
  {
    files: ['./backend/**/*.{js,ts}'], // 👈 adjust to match your backend folder
    languageOptions: {
      ecmaVersion: 'latest',
      globals: {
        ...globals.node, // 👈 enable Node.js globals like process, __dirname, require
      },
      sourceType: 'module',
    },
    rules: { 'no-console': 'off' },
  },
])
