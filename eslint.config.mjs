// ESLint flat config (ESLint >=9 / v10). Uses .mjs so Node treats it as ESM regardless of package.json "type".
import js from "@eslint/js"
import { defineConfig } from "eslint/config"
import tseslint from "typescript-eslint"

export default defineConfig(
	// Global ignores - mirror tsconfig.json "exclude".
	{
		ignores: ["dist/**", "node_modules/**", "out/**", "plugins/**", "types/**", "scripts/**"],
	},

	// Base JS/TS recommended ruleset.
	js.configs.recommended,

	{
		files: ["src/**/*.ts", "types/**/*.d.ts"],
		// Type-aware TypeScript linting over src/ and types/.
		extends: [tseslint.configs.recommendedTypeChecked],
		languageOptions: {
			ecmaVersion: "latest",
			sourceType: "module",
			parserOptions: {
				// Point the TS parser at this project's tsconfig so type-aware
				// rules (no-floating-promises, no-unsafe-*, etc.) work correctly.
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
		rules: {
			// TSTL emits Lua; DOM/Node globals aren't available at runtime,
			// but Nanos provides many of them. Keep these off to avoid noise.
			"@typescript-eslint/no-explicit-any": "warn",
			"@typescript-eslint/no-unused-vars": [
				"warn",
				{
					argsIgnorePattern: "^_",
					varsIgnorePattern: "^_",
					caughtErrorsIgnorePattern: "^_",
				},
			],
			// Decorators + emitDecoratorMetadata are used heavily in this codebase.
			"@typescript-eslint/no-extraneous-class": "off",
			// The Nanos API surface is largely `any` until typings land; silence the cascade.
			"@typescript-eslint/no-unsafe-member-access": "off",
			"@typescript-eslint/no-unsafe-call": "off",
			"@typescript-eslint/no-unsafe-assignment": "off",
			"@typescript-eslint/no-unsafe-return": "off",
			"@typescript-eslint/no-unsafe-argument": "off",
			"@typescript-eslint/restrict-template-expressions": "off",
		},
	},

	// Plain-JS helper scripts (if any) live outside src/, keep them lax.
	{
		files: ["**/*.js", "**/*.cjs", "**/*.mjs"],
		extends: [tseslint.configs.disableTypeChecked],
	},
)
