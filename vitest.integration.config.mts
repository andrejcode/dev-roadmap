import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    include: ['lib/**/*.integration.test.ts'],
    testTimeout: 20000,
    hookTimeout: 30000,
  },
})
