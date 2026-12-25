import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite-plus';
import type { DummyRule, DummyRuleMap } from 'vite-plus/lint';
import { configDefaults } from 'vite-plus/test/config';

// Resolve a path relative to this config file to an absolute path for Vitest aliases.
const fromRoot = (relativePath: string) => fileURLToPath(new URL(relativePath, import.meta.url));

/**
 * Default Vite+ config.
 *
 * fmt:    tabs/4/110, LF, single quotes, semis, all-trailing commas, JSX
 *         bracket on same line, arrow parens always, deterministic import
 *         order, Tailwind sorted, package.json sorted.
 * lint:   type-aware oxlint with a small curated rule set + Astro overrides.
 * staged: run `vp check --fix` on staged files (install via `vp config`).
 */

const hasShadcnLint = existsSync('node_modules/@shadcn/lint');
const hasNoComments = existsSync('tools/oxlint/no-comments/index.ts');

/**
 * Wrap a rule map so `defineConfig` accepts JS plugin rule names.
 *
 * @param rules - Built-in oxlint rules plus anti-slop / shadcn entries
 * @returns The closed `DummyRuleMap` catalog `lint.rules` expects
 */
function lintRules(rules: Record<string, DummyRule>): DummyRuleMap {
	// SAFETY: DummyRuleMap lists built-in oxlint rules only. JS plugin ids
	// (anti-slop/*, shadcn/*) are valid at runtime; each value is a DummyRule.
	return rules as DummyRuleMap;
}

/** Comment policy (vendored `tools/oxlint/no-comments`): on only when the plugin is in the repo. */
function noCommentsRules(): DummyRuleMap {
	if (!hasNoComments) {
		return {};
	}

	return lintRules({
		'no-comments/english-only': 'error',
		'no-comments/no-caller-lists': 'error',
		'no-comments/no-commented-out-code': 'error',
		'no-comments/no-narration': 'error',
		'no-comments/no-restated-names': 'error',
		'no-comments/no-stacked-line-comments': 'error',
		'no-comments/no-ticket-ids': 'error',
		'no-comments/no-unexplained-suppressions': 'error',
		'no-comments/no-unlinked-constraints': 'error',
	});
}

const shadcnOn: DummyRule = hasShadcnLint ? 'error' : 'off';

export default defineConfig({
	fmt: {
		useTabs: true,
		tabWidth: 4,
		printWidth: 110,
		endOfLine: 'lf',
		singleQuote: true,
		jsxSingleQuote: true,
		vueIndentScriptAndStyle: true,
		arrowParens: 'always',
		bracketSpacing: true,
		bracketSameLine: true,
		semi: true,
		quoteProps: 'as-needed',
		trailingComma: 'all',
		embeddedLanguageFormatting: 'auto',
		htmlWhitespaceSensitivity: 'css',
		proseWrap: 'preserve',
		sortImports: {
			groups: [
				'builtin',
				'external',
				['internal', 'subpath'],
				['parent', 'sibling', 'index'],
				'style',
				'unknown',
			],
			internalPattern: ['~/', '@/', '#'],
			newlinesBetween: true,
			order: 'asc',
			ignoreCase: true,
			sortSideEffects: false,
		},
		sortTailwindcss: true,
		sortPackageJson: true,
		ignorePatterns: [
			// oxfmt formats Astro markup as JSX and ignores htmlWhitespaceSensitivity, which adds visible spaces around inline links.
			'**/*.astro',
			'**/cache',
			'**/caches',
			'**/log',
			'**/logs',
			'**/tmp',
			'**/temp',
			'**/backup',
			'**/backups',
			'**/dump',
			'**/dumps',
			'**/.git',
			'**/.svn',
			'**/.hg',
			'**/.cache',
			'**/.next',
			'**/*.md',
			'**/node_modules',
			'**/var',
			'**/vendor',
			'**/public',
			'**/dist',
			'**/build',
			'**/.contentlayer',
			'**/package.json',
			'**/package-lock.json',
			'**/.yarn',
			'**/yarn.lock',
			'**/.yarn-integrity',
			'**/.pnp.*',
			'**/bun.lockb',
			'**/*.min.css',
			'**/*.min.js',
			'**/patches/**',
			'.agent/**',
			'.agents/**',
			'.claude/**',
			'.codex/**',
			'.continue/**',
			'.cursor/**',
			'.gemini/**',
			'.grok/**',
			'.opencode/**',
			'.pi/**',
			'.roo/**',
			'.serena/**',
			'.windsurf/**',
			'tools/oxlint/anti-slop/**',
			'tools/oxlint/no-comments/**',
		],
	},

	lint: {
		ignorePatterns: [
			'dist/**',
			'.cache/**',
			'public/**',
			'node_modules/**',
			'**/*.esm.js',
			'.agent/**',
			'.agents/**',
			'.claude/**',
			'.codex/**',
			'.continue/**',
			'.cursor/**',
			'.gemini/**',
			'.grok/**',
			'.opencode/**',
			'.pi/**',
			'.roo/**',
			'.serena/**',
			'.windsurf/**',
			'tools/oxlint/anti-slop/**',
			'tools/oxlint/no-comments/**',
		],
		// Vendored anti-slop (https://github.com/dmmulroy/anti-slop). @shadcn/lint loads only when installed.
		jsPlugins: [
			{ name: 'anti-slop', specifier: './tools/oxlint/anti-slop/index.ts' },
			...(hasNoComments
				? [{ name: 'no-comments', specifier: './tools/oxlint/no-comments/index.ts' }]
				: []),
			...(hasShadcnLint ? ['@shadcn/lint'] : []),
		],
		options: {
			typeAware: true,
			typeCheck: true,
		},
		// Curated overrides on top of oxlint `recommended`; keep the set tight.
		rules: lintRules({
			'no-param-reassign': 'error',
			'prefer-as-const': 'error',
			'no-else-return': 'error',
			'no-inferrable-types': 'error',
			'react/self-closing-comp': 'error',
			'prefer-number-properties': 'error',
			'no-explicit-any': 'error',
			'anti-slop/no-chained-type-assertions': 'error',
			'anti-slop/no-conditional-empty-object-spread': 'error',
			'anti-slop/no-known-value-widening': 'error',
			'anti-slop/no-module-mocking': 'error',
			'anti-slop/no-object-parameters': 'error',
			'anti-slop/no-reflect-apply': 'error',
			'anti-slop/no-reflect-get': 'error',
			// `typeof` narrowing is allowed only inside named type guards / assertion functions.
			'anti-slop/no-runtime-typeof': ['error', { allowInTypeGuards: true }],
			'anti-slop/no-shape-in-symbol-names': 'error',
			'anti-slop/no-unknown-parameters': 'error',
			'anti-slop/no-unknown-returns': 'error',
			'anti-slop/no-unknown-type-aliases': 'error',
			'anti-slop/no-unsafe-dictionary-type': 'error',
			'anti-slop/no-widen-then-assert': 'error',
			'anti-slop/require-safety-comment-for-type-assertion': 'error',
			...noCommentsRules(),
			'shadcn/no-restyle': hasShadcnLint ? ['error', { allow: ['layout'] }] : 'off',
			'shadcn/no-raw-colors': shadcnOn,
			'shadcn/no-arbitrary-values': shadcnOn,
			'shadcn/no-inline-styles': shadcnOn,
			'shadcn/no-unknown-classes': shadcnOn,
			'shadcn/require-static-classes': shadcnOn,
		}),
		overrides: [
			{
				// Astro's generated types require a `/// <reference path>` directive.
				files: ['**/*.d.ts'],
				rules: {
					'triple-slash-reference': 'off',
				},
			},
			{
				files: ['**/*.astro'],
				rules: {
					'prefer-const': 'off',
					'consistent-type-imports': 'off',
					'no-unused-vars': 'off',
					'no-inferrable-types': 'off',
					'no-explicit-any': 'off',
					'no-unused-expressions': 'off',
					'prefer-number-properties': 'off',
					// Flags `<style>` elements. Astro scoped CSS is not an inline style.
					'shadcn/no-inline-styles': 'off',
				},
			},
			{
				files: ['**/components/ui/**', '**/src/components/ui/**'],
				rules: {
					'shadcn/no-restyle': 'off',
				},
			},
			{
				// SCSS primitives (btn, form-group, h3, …) live outside the Tailwind theme graph.
				files: ['src/**/*.{astro,tsx}'],
				rules: {
					'shadcn/no-unknown-classes': [
						'error',
						{
							allow: [
								'btn',
								'button',
								'form-group',
								'h1',
								'h2',
								'h3',
								'h4',
								'h5',
								'h6',
								'secondary',
								'tertiary',
								'bordered',
								'fit',
								'starter',
								'primary',
								'disabled',
								'cookie-layer',
								'cookie-banner',
								'cookie-modal',
								'menu-button',
								'menu-line-1',
								'menu-line-2',
								'menu-line-3',
								'menu',
								'haveSubmenus',
								'isFooter',
								'submenus',
								'dash-rise',
								'is-visible',
								'title',
							],
						},
					],
				},
			},
		],
	},

	// Run on staged files at commit time. Hook is installed once with `vp config`.
	staged: {
		'*.{js,jsx,ts,tsx,vue,svelte,astro,json,css,scss,html,md}': 'vp check --fix',
		'*.{js,jsx,ts,tsx}': 'react-doctor --no-telemetry --no-supply-chain --blocking warning',
	},

	/**
	 * Vitest (`vp test`) shares the Vite alias graph. Astro virtual modules
	 * (`astro:actions`, `astro:env/server`) have no runtime outside a build,
	 * so tests resolve them to `tests/stubs/`. `astro:schema` needs no stub:
	 * schema files import `z` from `astro/zod`, a real subpath.
	 */
	test: {
		// The e2e runner owns tests/e2e (`vp run test:e2e`).
		exclude: [...configDefaults.exclude, 'tests/e2e/**'],
		// Reuse workers across files. tests/support/setup.ts resets timers, mocks, stubs and modules after each file.
		isolate: false,
		maxWorkers: 4,
		setupFiles: ['./tests/support/setup.ts'],
		env: {
			COOKIE_SIGNING_SECRET: 'test-cookie-signing-secret',
		},
		alias: {
			'@pages': fromRoot('./src/pages'),
			'@styles': fromRoot('./src/styles'),
			'@layouts': fromRoot('./src/layouts'),
			'@components': fromRoot('./src/components'),
			'@assets': fromRoot('./src/assets'),
			'@data': fromRoot('./src/data'),
			'@lib': fromRoot('./src/lib'),
			'@interfaces': fromRoot('./src/interfaces'),
			'@stores': fromRoot('./src/stores'),
			'@actions': fromRoot('./src/actions'),
			'astro:env/server': fromRoot('./tests/stubs/astroEnvServer.ts'),
			'astro:actions': fromRoot('./tests/stubs/astroActions.ts'),
		},
	},
});
