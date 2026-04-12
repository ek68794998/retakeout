import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import onlyWarn from "eslint-plugin-only-warn";
import preferArrow from "eslint-plugin-prefer-arrow";
import sortDestructureKeys from "eslint-plugin-sort-destructure-keys";
import typescriptSortKeys from "eslint-plugin-typescript-sort-keys";
import vitest from "eslint-plugin-vitest";
import tseslint from "typescript-eslint";

/**
 * A shared ESLint configuration for the repository.
 * @type {import("eslint").Linter.Config[]}
 */
export default [
  js.configs.recommended,
  eslintConfigPrettier,
  ...tseslint.configs.recommendedTypeChecked,
  {
    plugins: {
      onlyWarn,
      "prefer-arrow": preferArrow,
      "sort-destructure-keys": sortDestructureKeys,
      "typescript-sort-keys": typescriptSortKeys,
    },
    rules: {
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        {
          assertionStyle: "never",
        },
      ],
      "@typescript-eslint/naming-convention": [
        "error",
        {
          format: ["strictCamelCase"],
          selector: "default",
        },
        {
          filter: {
            match: true,
            regex: "^(toISOString$)",
          },
          format: null,
          selector: "default",
        },
        {
          filter: {
            match: true,
            regex: "Component$",
          },
          format: ["StrictPascalCase"],
          selector: "default",
        },
        {
          format: null,
          modifiers: ["async"],
          selector: ["function", "variable"],
          suffix: ["Async"],
        },
        {
          format: null,
          leadingUnderscore: "require",
          modifiers: ["unused"],
          selector: ["parameter", "variable"],
        },
        {
          format: ["camelCase", "PascalCase"],
          selector: "import",
        },
        {
          format: ["camelCase", "PascalCase"],
          modifiers: ["exported"],
          selector: "variable",
        },
        {
          format: ["camelCase"],
          selector: "variable",
        },
        {
          filter: {
            match: true,
            regex: "^(&|--)",
          },
          format: null,
          selector: "objectLiteralProperty",
        },
        {
          format: ["camelCase"],
          selector: "objectLiteralProperty",
        },
        {
          filter: {
            match: true,
            regex: "^(OData)",
          },
          format: ["PascalCase"],
          selector: ["class", "enum", "interface", "typeAlias"],
        },
        {
          format: ["StrictPascalCase"],
          selector: ["class", "enum", "interface", "typeAlias"],
        },
        {
          format: ["PascalCase"],
          selector: "typeParameter",
        },
        {
          format: ["UPPER_CASE"],
          modifiers: ["static", "readonly"],
          selector: "classProperty",
        },
      ],
      "@typescript-eslint/no-unnecessary-condition": "error",
      "@typescript-eslint/no-unused-vars": "off", // Handled by JS/Biome.
      "arrow-body-style": ["error", "as-needed"],
      "no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          ignoreRestSiblings: true,
          varsIgnorePattern: "^_",
        },
      ],
      "object-shorthand": "error",
      "prefer-arrow/prefer-arrow-functions": "error",
      "sort-destructure-keys/sort-destructure-keys": [
        "error",
        { caseSensitive: false },
      ],
      "sort-keys": [
        "error",
        "asc",
        {
          allowLineSeparatedGroups: true,
          caseSensitive: false,
          natural: true,
        },
      ],
      "typescript-sort-keys/interface": "error",
      "typescript-sort-keys/string-enum": "error",
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["*.mjs"],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["**/*.test.ts"],
    plugins: { vitest },
    rules: vitest.configs.recommended.rules,
  },
  {
    files: ["**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/__test**"],
              message: "Test utilities may not be imported in non-test files.",
            },
          ],
        },
      ],
    },
  },
  {
    ignores: [
      "_local/**",
      ".github/**",
      "coverage/**",
      "dist/**",
      "*.config.mjs",
      "*.config.js",
      "*.config.ts",
    ],
  },
];
