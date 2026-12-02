import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['packages/core/tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['packages/core/src/**/*.ts'],
      exclude: ['packages/core/src/types.ts'],
      reporter: ['text', 'json-summary'],
      reportsDirectory: '.cache/coverage',
      thresholds: { lines: 80 },
    },
  },
})
