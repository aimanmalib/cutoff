import { defineConfig } from 'vitest/config';

// Root suite: the geometry engine and the Forge backend. The demo site under site/ has its own runner.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
