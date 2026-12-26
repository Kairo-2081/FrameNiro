import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: "test", testMatch: "*.spec.js", timeout: 120000, workers: 1, reporter: "list", outputDir: "test-results" });
