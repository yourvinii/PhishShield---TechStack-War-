import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'http', message: 'Network modules are forbidden in @phishshield/analyzer.' },
            { name: 'https', message: 'Network modules are forbidden in @phishshield/analyzer.' },
            { name: 'node:http', message: 'Network modules are forbidden in @phishshield/analyzer.' },
            { name: 'node:https', message: 'Network modules are forbidden in @phishshield/analyzer.' },
            { name: 'net', message: 'Network modules are forbidden in @phishshield/analyzer.' },
            { name: 'node:net', message: 'Network modules are forbidden in @phishshield/analyzer.' },
            { name: 'dns', message: 'Network modules are forbidden in @phishshield/analyzer.' },
            { name: 'node:dns', message: 'Network modules are forbidden in @phishshield/analyzer.' },
            { name: 'axios', message: 'Network clients are forbidden in @phishshield/analyzer.' },
            { name: 'node-fetch', message: 'Network clients are forbidden in @phishshield/analyzer.' },
            { name: 'undici', message: 'Network clients are forbidden in @phishshield/analyzer.' }
          ]
        }
      ],
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'fetch() is forbidden in @phishshield/analyzer.' },
        { name: 'XMLHttpRequest', message: 'XMLHttpRequest is forbidden in @phishshield/analyzer.' },
        { name: 'WebSocket', message: 'WebSocket is forbidden in @phishshield/analyzer.' }
      ]
    }
  }
);
