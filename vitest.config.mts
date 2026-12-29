import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'tests/backend/**/*.test.ts',
      'tests/shared/**/*.test.ts',
      'tests/frontend/**/*.test.ts',
    ],
    setupFiles: ['tests/backend/setup.ts'],
  },
});