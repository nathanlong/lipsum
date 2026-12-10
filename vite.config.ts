import { defineConfig } from 'vitest/config';

// Served from https://nathan-long.com/lipsum/ (and username.github.io/lipsum/),
// so every asset URL must be prefixed with /lipsum/. See spec/architecture.md.
export const BASE = '/lipsum/';

export default defineConfig({
  base: BASE,
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
