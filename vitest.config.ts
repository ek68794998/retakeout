import { configDefaults, defineConfig } from "vitest/config";

console.log(configDefaults.exclude);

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
        "src/index.ts",
      ],
      include: ["src/**/*.ts"],
      provider: "v8",
      reporter: ["text", "html", "json"],
      thresholds: {
        branches: 45,
        functions: 45,
        lines: 45,
        statements: 45,
      },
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
          exclude: [...(configDefaults.exclude ?? []), "**/*.e2e.*"],
          include: ["**/*.{test,spec}.ts"],
          name: "unit",
        },
      },
    ],
  },
});
