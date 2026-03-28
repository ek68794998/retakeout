import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    ...configDefaults,
    coverage: {
      exclude: [
        ...(configDefaults.coverage.exclude ?? []),
        "**/_*/**",
        "**/build/**",
        "**/coverage/**",
        "**/dist/**",
        "**/node_modules/**",
      ],
      provider: "v8",
      reporter: ["text", "html", "json"],
    },
    exclude: [...configDefaults.exclude, "**/build/**"],
    include: ["**/src/**/*.{test,spec}.?(c|m)ts?(x)"],
    onConsoleLog(log, type) {
      throw new Error(`Unexpected console.${type}: ${log}`);
    },
    projects: [
      {
        test: {
          environment: "node",
          include: ["**/*.e2e.{test,spec}.ts"],
          name: "e2e",
        },
      },
      {
        test: {
          environment: "node",
          include: ["**/*.{test,spec}.ts", "!**/*.e2e.*"],
          name: "unit",
        },
      },
    ],
  },
});
