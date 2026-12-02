import { defineConfig } from "vitest/config";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://nexus:nexus@localhost:5432/nexusops_test";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup.ts"],
    env: { DATABASE_URL: TEST_DATABASE_URL, GEMINI_API_KEY: "test-key" },
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 120_000,
  },
});
