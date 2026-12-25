import { defineConfig } from 'oxlint';

export default defineConfig({
	categories: {
		correctness: 'error',
		suspicious: 'warn',
		pedantic: 'warn',
		perf: 'warn',
		style: 'off',
		restriction: 'off',
		nursery: 'off'
	},

	env: {
		node: true,
		builtin: true
	},

	globals: {
		Bun: 'readonly'
	},

	ignorePatterns: ['**/dist/**', '**/coverage/**', '**/.next/**'],

	plugins: ['typescript', 'oxc', 'import', 'unicorn', 'node', 'promise'],

	options: {
		denyWarnings: false,
		reportUnusedDisableDirectives: 'error',
		respectEslintDisableDirectives: true,
		typeAware: false,
		typeCheck: false
	},

	overrides: [
		{
			files: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.spec.tsx'],
			env: {
				vitest: true
			}
		}
	],

	rules: {
		'import/no-unassigned-import': ['warn', { allow: ['**/*.css'] }]
	}
});
