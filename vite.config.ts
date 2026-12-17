import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'esnext',
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
