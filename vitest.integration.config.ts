import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    globals: true,
    include: ["tests/**/*.integration.test.ts"],
    setupFiles: ["./tests/setup/integration.setup.ts"],
    clearMocks: true,
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});