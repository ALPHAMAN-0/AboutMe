/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/director/core'],
      reporter: ['text-summary'],
      // The director core is pure and fully unit-testable (PLAN 4b, SR-NFR-14).
      thresholds: { 'src/director/core/**': { lines: 90, branches: 90, functions: 90, statements: 90 } },
    },
  },
});
