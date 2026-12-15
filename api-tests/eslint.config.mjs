import eslint from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier";
import playwright from "eslint-plugin-playwright";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["node_modules", "playwright-report", "test-results"]),

  eslint.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true },
    },
  },

  // Playwright rules, for test files only
  {
    ...playwright.configs["flat/recommended"],
    files: ["tests/**"],
  },

  // The config file itself is plain JavaScript, so skip the type-aware rules
  {
    files: ["**/*.mjs"],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // Last, so it switches off any rule that clashes with Prettier
  prettier,
);
