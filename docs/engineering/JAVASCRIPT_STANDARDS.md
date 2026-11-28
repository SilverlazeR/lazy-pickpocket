# JavaScript Project Standards

**Purpose:** A reusable starting standard for JavaScript projects that should remain understandable, testable, secure, and inexpensive to change.

**Research reviewed:** November 24, 2026. **Document version:** 1.5 (November 25, 2026). See `CHANGES_AND_TEST_FINDINGS_v1.5.md` for release verification.

This is the full reference guide. The one-page version to read before each task is `rules-cards/JAVASCRIPT_RULES_CARD.md`. Shared setup, CI, Git workflow, and agent rules are in `COMMON_STANDARDS.md`. Tool capabilities and support dates change: recheck the official documentation when starting a project or upgrading a major version.

## 1. How to adopt this file

Follow `COMMON_STANDARDS.md` section 2: copy the files into the repository, reference `rules-cards/JAVASCRIPT_RULES_CARD.md` from the contributor and agent instructions, and fill in the project record. The rule labels (**Required**, **Recommended**, **Context dependent**) are defined there.

Select the runtime and framework sections that apply. Do not install every optional tool listed here.

For an existing project, inspect its commands, architecture, public contracts, and tests first, and apply improvements incrementally. When an existing convention is coherent, keep it until the team deliberately changes it.

Routine reversible implementation decisions do not need an approval step. A rule suppression must name the particular rule and explain why it is appropriate.

## 2. Default decisions

| Area | Starting choice | Why this is the default |
| --- | --- | --- |
| Linter | ESLint with flat configuration and `@eslint/js` recommended rules | Explicit configuration, established integrations, and room for framework rules |
| Formatter | Prettier, run separately from ESLint | One owner for formatting; quality checks stay separate |
| Type feedback | Prefer TypeScript for a new long-lived project (see `TYPESCRIPT_STANDARDS.md`); use JSDoc plus TypeScript `checkJs` for existing or deliberately plain-JS code | Direct type syntax for growing contracts, or compiler-backed type checking while retaining `.js` source |
| Module format | ES modules for new applications when the host supports them | An explicit, consistent import/export model |
| Node runtime | A supported LTS release, pinned in development and CI | A documented upgrade path and predictable execution |
| Indentation and width | Two spaces; Prettier `printWidth: 100` | Consistent diffs and a practical shared preference |
| Project layout | Small modules grouped by feature | Related behavior is easier to find and change together |
| Tests | Node's test runner for straightforward Node code; framework-compatible tooling otherwise | Avoid unnecessary tooling while keeping meaningful coverage |
| Dependencies | One package manager, one committed lockfile | Reproducible installation and reviewable updates |

## 3. Choosing the linter and formatter

### Recommended default: ESLint plus Prettier

Use ESLint's current flat configuration, stored in `eslint.config.mjs`, and start with the recommended JavaScript rules. Add project-specific rules intentionally. Do not enable every rule just because it exists. The current configuration model supports file-scoped settings and imports; old `.eslintrc` examples should not be copied into a new flat-config project. [S1]

Run Prettier independently. Put `eslint-config-prettier` after other lint configurations so conflicting formatting rules are disabled. Avoid making Prettier run as an ESLint rule by default: Prettier's own guidance identifies extra runtime cost and unnecessary indirection in that setup. [S2, S3]

### Alternatives worth evaluating

| Tool | Strong fit | What to verify before adopting |
| --- | --- | --- |
| ESLint + Prettier | Projects needing familiar framework integrations, custom rules, or fine-grained policy | Plugin compatibility, configuration cost, and actual lint time |
| Biome | Projects wanting an integrated formatter, linter, and import-related assistance | Required language/framework coverage, rule parity, formatting differences, and migration output |
| Oxlint + a formatter | Large repositories or teams for which lint speed materially affects feedback | The particular rules, processors, framework files, plugin APIs, and fixes your project uses |

Biome includes recommended lint rules and has rules that use its inference engine; it is inaccurate to describe it as only a formatter or as having no type-related analysis. Its analysis does not eliminate the need for the project's type checker. [S4, S5]

Oxlint's current documentation describes broad native rule coverage, multi-file analysis, and type-aware linting. Its JavaScript plugin compatibility layer is currently marked alpha. It is a serious primary-linter candidate, not merely a mandatory preliminary pass before ESLint. Evaluate the real repository instead of treating vendor performance claims as a universal benchmark. [S6, S7]

**Required:** Give each concern one primary owner. Do not run ESLint, Biome, and Oxlint with overlapping rule sets without a documented reason. A gradual migration can use two linters, but duplicate checks should be disabled and differences in rule behavior reviewed.

Framework rules, dependency scanning, type checking, testing, and security review solve different problems. A passing linter does not establish that the application is correct or secure.

## 4. Runtime and module policy

**Required:** State the execution environments in the README: Node version, browser support, worker runtime, framework version, and package manager. Do not accidentally use Node APIs in browser or edge code.

For new Node applications, choose a supported LTS release compatible with the hosting platform and dependencies. Node's official release page recommends Active or Maintenance LTS for production. At the research date, Node 26 is listed as LTS. Pin the chosen major version and review its support window. [S8]

Set `"type": "module"` in a new ESM package. `.mjs` is explicitly ESM; `.cjs` is explicitly CommonJS. In Node ESM, use runtime-valid import paths, including required relative file extensions. Preserve CommonJS where an existing integration requires it and isolate the compatibility boundary. [S9]

Choose module resolution to match the actual runtime. TypeScript's `NodeNext` checking models modern Node behavior; bundler resolution is for a bundler that actually resolves the imports. Do not select bundler resolution merely to hide a Node import error. [S10]

Avoid application-wide import side effects. Explicitly create the server, register scheduled work, load configuration, and open connections from an entry point. Importing a utility should not unexpectedly start a server or change shared state.

## 5. Copyable starter: a plain Node ESM project

This starter is for a **new, plain Node application** with source in `src/`, tests in `tests/` or beside the source, and scripts in `scripts/`. It does not enable browser globals or JSX; section 6 covers those. For an existing project, adapt its configuration instead of replacing it.

**Tested:** November 25, 2026, from an empty folder on Node 26.13.1 and npm 11.20.0 with ESLint 10.15.0, `@eslint/js` 10.0.1, `globals` 17.14.0, Prettier 3.10.1, `eslint-config-prettier` 10.1.8, TypeScript 7.0.2, and `@types/node` 26.6.11. Format check, lint, advisory lint, tests, type check, and the CI steps all ran and passed. Newer major versions of these tools may need adjustments.

### Step 1: toolchain

Do the Node toolchain setup in `COMMON_STANDARDS.md` section 3.

### Step 2: install tools

```sh
npm pkg set type=module
npm install --save-dev --save-exact eslint @eslint/js globals prettier eslint-config-prettier
```

The install records exact tool versions. Commit the package file and lockfile. Check peer dependencies before accepting a new major release.

### Step 3: shared files

Copy these four files from `COMMON_STANDARDS.md` sections 4 to 6: `.gitattributes`, `.editorconfig`, `.prettierrc.json`, and `.prettierignore`.

### Step 4: `eslint.config.mjs`

```js
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import prettier from 'eslint-config-prettier/flat';

export default defineConfig([
  globalIgnores(['**/dist/**', '**/build/**', '**/coverage/**', '**/generated/**']),
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [js.configs.recommended],
    languageOptions: { ecmaVersion: 'latest' },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-throw-literal': 'error',
      'no-promise-executor-return': 'error',
      'no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    files: [
      'src/**/*.{js,mjs}',
      'tests/**/*.{js,mjs}',
      'scripts/**/*.{js,mjs}',
      '*.config.{js,mjs}',
    ],
    languageOptions: { globals: globals.nodeBuiltin },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  prettier,
  {
    files: ['**/*.{js,mjs,cjs}'],
    rules: { curly: ['error', 'all'] },
  },
]);
```

Notes on this configuration:

- Node globals are scoped to actual Node files. `globals.nodeBuiltin` does not grant CommonJS wrapper variables (`require`, `module`) to ESM files. List additional Node directories deliberately. [S11, S31]
- The final block requires braces around control-flow bodies. It restores `curly` after `eslint-config-prettier`, which otherwise disables that rule. Only the `all` option is compatible with Prettier. [S3]
- `ecmaVersion: 'latest'` tells the parser which syntax to accept. It does not guarantee the deployed runtime supports every feature.
- `node_modules` is ignored by ESLint by default and does not need listing.

### Step 5: `eslint.advisory.config.mjs` (size and complexity warnings)

The size limits in section 9 are review prompts, so the advisory configuration reports them as warnings. This is the same arrangement the TypeScript guide uses.

```js
import { defineConfig } from 'eslint/config';
import base from './eslint.config.mjs';

export default defineConfig(base, {
  files: ['src/**/*.{js,mjs,cjs}'],
  ignores: ['**/*.test.*', '**/*.spec.*'],
  rules: {
    'max-lines': ['warn', { max: 500, skipBlankLines: true, skipComments: true }],
    'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],
    'max-depth': ['warn', 3],
    'max-params': ['warn', 3],
    complexity: ['warn', { max: 14, variant: 'classic' }],
  },
});
```

### Step 6: `package.json` scripts

Merge these into the existing `package.json`:

```json
{
  "scripts": {
    "lint": "eslint . --max-warnings 0",
    "lint:fix": "eslint . --fix",
    "lint:advisory": "eslint . --config eslint.advisory.config.mjs",
    "format": "prettier . --write",
    "format:check": "prettier . --check",
    "test": "node scripts/run-tests.mjs",
    "check": "npm run format:check && npm run lint && npm test"
  }
}
```

`lint` is the blocking gate: any error or warning fails it. [S32] Size warnings alone return zero from `lint:advisory`. The command also runs the baseline rules. A baseline error or invalid configuration returns a failing status.

### `scripts/run-tests.mjs`

Create `scripts/` and save this file there. The Node runner executes matching files in separate processes. The per-file summaries count registered tests that actually ran. The final summary carries assertion and process failures. [S13]

```js
import { run } from 'node:test';
import { spec } from 'node:test/reporters';

const results = run({ globPatterns: ['tests/**/*.test.js', 'src/**/*.test.js'] });
let executed = 0;

results.on('test:summary', ({ file, counts, success }) => {
  if (file) {
    executed += counts.passed + counts.failed;
  } else if (!success) {
    process.exitCode = 1;
  } else if (executed === 0) {
    console.error('No active Node tests ran. Create a *.test.js file in tests/ or src/.');
    process.exitCode = 1;
  }
});

results.compose(spec).pipe(process.stdout);
```

### Step 7: first run

Name every test file `*.test.js` and place it under `tests/` or beside its source under `src/`. Create at least one active test, for example `tests/add.test.js`, then run:

```sh
npm run format
npm run check
```

Run the formatter once before the first check; the formatter owns the final layout of every file. A file named `tests/billing.js` falls outside the starter's discovery patterns. `npm test` fails when the suite is empty, misnamed throughout, or entirely skipped. Node tests run without a browser DOM. [S13]

## 6. Browser, JSX, and other runtime adjustments

For a plain browser project, change the `src/**/*.{js,mjs}` globals block to `globals.browser`. Keep build/configuration scripts and Node tests in a separate Node block. Do not grant both browser and Node globals to every file; doing so can hide an accidental runtime dependency.

For React JSX, add the framework's supported lint configuration and file globs for `.jsx`; the Node starter does not silently claim JSX coverage. Use React rules for component semantics, the current React Hooks recommended preset, and an accessibility rule set when building a UI. The React plugin's flat presets require explicit file scopes and do not automatically configure browser globals. [S14, S15]

**Version check (tested November 25, 2026):** `eslint-plugin-react` 7.37.5 accepts ESLint up to version 9 and refuses to install beside ESLint 10. `eslint-plugin-react-hooks` 7.1.1 accepts ESLint 10. Until the React plugin supports ESLint 10, a React project has two tested choices:

- Install `eslint@9 @eslint/js@9` instead of version 10 and use the full fragment below. ESLint 9 is past its support window, so plan to move when the plugin catches up.
- Stay on ESLint 10, use only `reactHooks.configs.flat.recommended`, and add `parserOptions: { ecmaFeatures: { jsx: true } }` to `languageOptions` so JSX parses.

Do not use `--force` or `--legacy-peer-deps` to get past the conflict.

After installing compatible versions of `eslint-plugin-react` and `eslint-plugin-react-hooks`, add their imports and a browser-scoped block **before** the `prettier` entry:

```js
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

// Add this configuration object to the existing array.
{
  files: ['src/**/*.{js,jsx}'],
  extends: [
    js.configs.recommended,
    react.configs.flat.recommended,
    react.configs.flat['jsx-runtime'],
    reactHooks.configs.flat.recommended,
  ],
  languageOptions: { globals: globals.browser },
  settings: { react: { version: 'detect' } },
},
```

This is an extension fragment, not a standalone file. Remove `src/` from the Node-globals block. Expand the common policy block's, the final brace-rule block's, and the advisory configuration's `files` patterns to include `jsx` so project rules also cover JSX. Keep `.cjs` configuration scripts as CommonJS. Projects with server rendering need separate server and client scopes.

For Vue, Svelte, Astro, or a larger framework, start with the framework's maintained parser and recommended configuration. `.vue` and `.svelte` files are not plain JavaScript files. For Cloudflare Workers or other edge runtimes, use that runtime's generated types and environment definitions; Node compatibility is a specific configuration choice, not an assumption.

## 7. Type feedback without converting to TypeScript

**Starting a new long-lived application?** This standard prefers TypeScript: direct type syntax can make growing data contracts, generics, and refactoring easier to maintain. Follow `TYPESCRIPT_STANDARDS.md` when that choice fits the runtime and team. JavaScript with JSDoc and `checkJs` also receives TypeScript compiler checking, with some different inference rules; it is a valid choice for existing codebases and projects that deliberately retain `.js`. Treat the language choice as a project decision, not a reason to rewrite working code. [S16, S17, S34]

Avoiding a separate transpilation step does not by itself require JavaScript. Supported Node versions can execute TypeScript that uses erasable syntax; compiler checking still needs its own command. Choose the execution setup that matches the actual runtime and source features. [S35]

**Recommended for maintained JavaScript code:** Use JSDoc at module boundaries and run TypeScript with `allowJs`, `checkJs`, and `noEmit`. This checks JavaScript files without generating replacement source. `checkJs` broadly enables the checks that `// @ts-check` enables for one file. [S16]

Install an exact TypeScript version and Node declarations matching the selected runtime major. For a project intentionally targeting Node 26 at the research date:

```sh
npm install --save-dev --save-exact typescript @types/node@26
```

Create `jsconfig.json` for this Node example:

```json
{
  "compilerOptions": {
    "allowJs": true,
    "checkJs": true,
    "noEmit": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "maxNodeModuleJsDepth": 0,
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "types": ["node"]
  },
  "include": ["src", "tests", "scripts"],
  "exclude": ["node_modules", "dist", "build", "coverage", "**/generated"]
}
```

**Keep `maxNodeModuleJsDepth: 0`.** A file named `jsconfig.json` makes the compiler type-check JavaScript inside `node_modules` two levels deep by default. Without this line the tested starter failed with dozens of errors from a dependency's source file (`node_modules/punycode/punycode.js`), none of them in project code. Tested with TypeScript 6.0.3 and 7.0.2.

Expand `include` for the actual directories and extensions. For browser code, use the browser's appropriate libraries and the bundler's module settings; keep Node script checking separate. Do not paste Node declarations into every client project just to silence missing-global errors.

Add `"typecheck": "tsc --project jsconfig.json"` to scripts and change `check` to `npm run format:check && npm run lint && npm run typecheck && npm test`. Type checking and linting remain separate checks.

Use descriptive JSDoc rather than annotating every obvious local value:

```js
/**
 * @typedef {object} SearchOptions
 * @property {string} query
 * @property {number} [page]
 */

/** @param {SearchOptions} options */
export function buildSearchKey({ query, page = 1 }) {
  return `${query.trim().toLowerCase()}:${page}`;
}
```

JSDoc supports reusable typedefs, parameter/return information, and imported types. It does not validate HTTP data, files, or database rows at runtime. Validate those values before relying on a documented shape. [S17]

For a small disposable script, per-file `// @ts-check` may be enough. If annotations become harder to maintain than the code, evaluate a targeted TypeScript migration; do not force one without considering the project's needs.

## 8. Naming and organization

These are repository conventions, not restrictions imposed by JavaScript.

| Item | Convention | Example |
| --- | --- | --- |
| Variables and parameters | `camelCase`, specific nouns | `activePlayers`, `retryDelayMs` |
| Functions and methods | `camelCase`, verbs describing an action or query | `calculateStandings`, `findPlayerById` |
| Boolean values | Positive predicates when practical | `isReady`, `hasPermission`, `canRetry` |
| Classes and constructor-like exported types | `PascalCase` | `MatchScheduler`, `ValidationError` |
| JSDoc typedefs | `PascalCase` | `CreateTeamOptions` |
| True shared constants | `UPPER_SNAKE_CASE` | `MAX_RETRY_ATTEMPTS` |
| Ordinary `const` bindings | `camelCase` | `const player = ...` |
| Plain source files and directories | `kebab-case` | `match-scheduler.js`, `team-management/` |
| JSX component files | `PascalCase.jsx`, if chosen by the framework/team | `TeamCard.jsx` |
| Tests | Match the source or behavior | `match-scheduler.test.js` |
| Environment variables | `UPPER_SNAKE_CASE` | `DATABASE_URL` |

Use domain language consistently. Choose `playerId` rather than alternating `pid`, `playerID`, and `memberKey` for the same concept. Include units when ambiguous: `timeoutMs`, `distanceMeters`, `amountCents`. Distinguish `createdAt` from `createdDate` when time-of-day matters.

Avoid vague names such as `data`, `manager`, `helper`, or `utils` when a precise responsibility is available. Short names are reasonable for tiny scopes and familiar conventions, such as an array index. Never change a public JSON key, database field, URL, or exported identifier solely to match a naming preference without a compatibility plan.

Prefer named exports for ordinary modules because the imported name stays explicit. Use default exports when the framework requires them or the existing API intentionally exposes one main value. Avoid deep chains of barrel files and dependency cycles.

## 9. Code size and complexity guidelines

| Measure | Normal target | Review trigger | Review question |
| --- | --- | --- | --- |
| Line width | Approximately 100 columns after formatting | Repeated manual wrapping or wide expressions | Can the expression be clearer? |
| Function/method length | Usually 40 or fewer nonblank, noncomment lines | Around 60; the advisory lint warns above 60 | Does it have multiple responsibilities or hidden phases? |
| Handwritten source file | Usually 300 or fewer nonblank, noncomment lines | Around 500; the advisory lint warns above 500 | Are unrelated concepts changing together? |
| Block nesting | Three levels or fewer | Four levels | Can a guard clause or focused helper simplify it? |
| Cyclomatic complexity | Aim for 10 or less | 15 or more | Are the independent branches understandable and tested? |
| Positional parameters | Three or fewer | Four or more | Would a named options object improve call sites? |

Line counts here mean physical source lines after formatting, excluding blank and comment-only lines. They are not counts of logical statements. The relevant ESLint rules support these measures, and its file-length documentation explicitly acknowledges that there is no objective universal maximum. [S18–S22]

Treat a warning as a prompt for review, not an order to split code. A readable 70-line transformation may be better than seven helpers that hide the flow. A large declarative schema, generated client, test fixture, or migration has different constraints from application logic. Exempt generated output; review a focused exception for a legitimate handwritten case.

Do not compress code into unreadable expressions to beat the thresholds. Do not create `part-1.js` and `part-2.js` merely to move line counts. Good extraction creates a named concept, limits dependencies, and lets the reader understand each part independently.

## 10. Architecture that can grow

**Recommended:** Start with a modular application. Group code by feature or domain, then separate pure decisions from transport and persistence where that makes changes easier. A small project does not need microservices, a dependency-injection framework, or a generic repository layer by default.

An example feature might contain `create-team.js`, `team-schema.js`, `team-repository.js`, and their tests. A route translates an HTTP request into a use case; the use case owns business decisions; persistence handles storage. These can initially be a few functions in one feature folder rather than a stack of abstract classes.

**Required:** Make ownership and dependencies explicit. Avoid circular imports and a catch-all shared module that every feature mutates. Separate client-only, server-only, and shared code so credentials or privileged operations cannot accidentally enter a browser bundle.

Pass clocks, random-number providers, storage adapters, or HTTP clients into logic when doing so makes meaningful behavior testable. Do not wrap every standard-library call behind an interface. Extract shared code after shared behavior is clear; similar-looking code can represent different business rules.

Use classes for cohesive state and invariants when they help. Use plain objects and functions for data transformations. Prefer composition to inheritance unless a stable substitution relationship is actually needed.

For games and multiuser applications, define which state is authoritative. Important actions, permissions, rewards, and transaction rules belong in trusted server logic. Plan for concurrent requests and retries; a good filename cannot prevent a race condition.

## 11. Everyday JavaScript correctness

**Required:** Prefer `const`; use `let` when reassignment is needed; avoid `var` in new code. Use strict equality and explicit conversions. Distinguish a missing value from a valid zero, empty string, or `false`; `??` is often the appropriate defaulting operator when only nullish values should fall back.

Do not mutate an input unless the function's contract deliberately allows it. Copy only the structures that need copying; JSON serialization is not a general-purpose cloning strategy. Avoid modifying built-in prototypes.

Use an array for ordered values, a `Set` for uniqueness, and a `Map` for an arbitrary-key lookup when those semantics fit. Prefer `Object.hasOwn()` for ownership checks rather than trusting an object's inherited methods. Avoid converting every conditional into a dense expression.

Represent money, time, identifiers, and measurements deliberately. Do not assume all monetary values use two decimal places or that floating-point arithmetic gives exact decimal results. Store a currency with amounts; choose integer minor units or a tested decimal approach appropriate to the domain. Use unambiguous timestamps and explicit time zones at display boundaries.

Prefer guard clauses for invalid or special cases, then a clear main path. Name non-obvious calculations. Comments should explain constraints and reasons, not paraphrase each statement.

## 12. Async work, errors, and resource ownership

**Required:** Every promise must be awaited, returned, or deliberately handled. A deliberate background operation needs an error handler and a lifecycle owner. `void somePromise()` does not, by itself, handle rejection. The basic ESLint configuration above does not detect every unhandled promise; review and tests remain necessary, and deeper analysis can be added when the project needs it.

Use sequential `await` for dependent work. Use `Promise.all` for independent work when all results are required, and `Promise.allSettled` when every outcome must be collected. `Promise.all` rejection does not cancel the other operations. Bound concurrency for large collections; creating thousands of simultaneous requests is not an acceptable default. [S23]

Do not use `forEach(async () => ...)` when the caller needs to wait for the work. Prefer `for...of` with `await`, or a deliberately bounded parallel strategy. Do not use an `async` Promise constructor executor.

Give external work timeouts and propagate cancellation where the runtime supports it. Retries need a limit, delay/backoff, and a reason they are safe. Do not retry a non-idempotent payment, award, or order operation without deduplication or a defined idempotency strategy.

Check the HTTP status before treating a `fetch` response as success; an HTTP error response is not automatically a rejected fetch promise. Validate its body separately. [S24]

Throw `Error` objects or meaningful subclasses. Preserve the original cause when adding context. Catch an error where it can be translated, recovered from, or reported usefully; do not swallow it or log it at every layer. Define expected outcomes, such as “not found,” separately from unexpected failures.

Close files, connections, subscriptions, and timers according to an explicit ownership rule. Use cleanup in `finally` when necessary. Servers and workers need a shutdown path that stops accepting work and handles in-flight operations within a defined limit.

## 13. Security and trust boundaries

**Required:** Validate untrusted input at entry points, including HTTP requests, messages, uploaded files, stored external data, and runtime configuration. Validation must cover the shape and meaningful constraints, such as allowed transitions, maximum sizes, and ownership. Authentication is not authorization: check the user's permission for the specific resource and action.

Never construct executable code from strings. Prefer safe DOM APIs and framework escaping; intentional HTML rendering needs an appropriate sanitizer. Do not merge arbitrary untrusted keys into privileged objects. Use safe key handling, bounded input, and reviewed regular expressions. [S25]

On the server, use parameterized database operations. Pass subprocess arguments through an API that avoids a shell when possible; do not build shell commands from user strings. Constrain uploaded file paths, outbound URLs, request sizes, and concurrency. Avoid exposing internal stack traces or secrets in responses. [S26]

Keep secrets out of source, browser bundles, fixtures, snapshots, logs, and example files. Commit `.env.example` with names and safe placeholders. Validate required configuration at startup and obtain production secrets from the deployment's secret mechanism.

For web applications, choose secure session/cookie settings, CSRF protection where applicable, an appropriate CSP, rate limits, and dependency controls for the real architecture. A lint rule is a useful guardrail, not a substitute for threat modeling or testing authorization failures.

## 14. Testing strategy

**Required:** Test behavior that matters and regressions that could realistically recur. Pure business decisions usually need focused unit tests. Database behavior, authorization, HTTP contracts, serialization, and concurrency often need integration tests. Critical user journeys warrant a small end-to-end suite.

Use Node's built-in runner for straightforward Node libraries/services. Consider Vitest where the project already uses Vite or benefits from its integrations. Use a browser runner for actual browser behavior. Pick one primary unit runner; a second runner needs a specific purpose. [S13, S27]

Tests should describe observable outcomes, isolate their state, and use deterministic clocks/randomness where relevant. Await asynchronous assertions. Prefer accessible roles and stable user-facing contracts in UI tests; avoid tying every assertion to private helpers or incidental DOM structure. [S28]

Cover invalid inputs, empty results, boundary values, authorization failures, timeouts, duplicate requests, and important state transitions. Mock at external boundaries when useful; do not mock away the very behavior being tested. Keep realistic integration coverage for storage and infrastructure assumptions.

Coverage is a diagnostic, not a target to game. Set a justified project baseline and protect important branches. A 100% line-coverage number can coexist with missing assertions; a lower number may include generated code that should have been excluded. Do not add trivial tests solely to increase the percentage.

## 15. CI and completion gates

Follow `COMMON_STANDARDS.md` section 7. For a project using this starter, CI installs the Node version in `.nvmrc` and runs:

```sh
npm ci
npm run check
```

Add `npm run typecheck` when type feedback is adopted (section 7), the production build when one exists, and integration or end-to-end checks appropriate to the change. Plain Node source may not need a build step; do not invent one. Run `npm run lint:advisory` as a visible, non-blocking report.

## 16. Dependencies, releases, and long-term maintenance

Before adding a package, assess its purpose, maintenance, license, compatibility, transitive dependencies, and replacement cost. Prefer a built-in capability when it meets the need clearly; do not reimplement complicated security or parsing code merely to avoid a dependency.

Commit the lockfile and pin the runtime/package-manager version. Exact development-tool versions make changes deliberate; update them regularly rather than freezing the project indefinitely. Application dependency policies and published-library compatibility ranges serve different goals and should be documented separately.

Use automated update proposals where available, then review release notes and run checks. Group routine patches appropriately; handle risky major upgrades separately. Do not blindly run `npm audit fix --force`. An audit identifies known dependency advisories, not every application vulnerability or whether every advisory is exploitable in your deployment. [S30]

**Suggested cadence:** Review routine updates monthly, runtime support and major releases quarterly, and material security advisories promptly. Record approved exceptions with an owner and revisit date. Adjust this cadence to the project's exposure and maintenance capacity.

Maintain backward compatibility for public APIs, saved data, messages, and configuration. Database migrations need a deployment order, recovery plan, and consideration for old and new application versions running concurrently. Test restore procedures for important persistent data.

## 17. Performance and operational clarity

Measure before optimizing. State the actual budget: response latency, event-loop delay, memory, startup time, bundle size, or rendering responsiveness. Keep CPU-heavy work and large synchronous I/O out of latency-sensitive request paths; move suitable work to jobs or worker facilities when the measurements justify it.

Watch for unbounded collections, repeated network calls, N+1 database access, missing pagination, duplicate subscriptions, and caches with no expiry or size limit. Prefer a clear algorithmic improvement over clever syntax.

Use structured logs with useful event names and correlation identifiers. Record enough context to diagnose failure without storing credentials or unnecessary personal data. For deployed systems, document health checks, alerts, deployment, rollback, and the expected response to failed jobs.

## 18. Documentation and collaboration

The README must explain purpose, local setup, runtime/package-manager versions, required environment variables, check commands, deployment, and where persistent data lives. Keep a short example of common use. Documentation that requires private knowledge from one contributor is incomplete.

Write short architecture decision records for decisions that would otherwise be repeatedly debated: runtime choice, database, module boundaries, authentication, and consequential dependencies. Include context, alternatives, decision, and consequences. Do not write one for every helper function.

Keep pull requests focused and explain the problem, behavior changed, and verification performed. Separate a broad mechanical formatting change from a behavioral change when that improves review. Remove obsolete code and comments instead of accumulating alternate implementations.

## 19. Instructions for an AI coding agent

The rules for coding agents are in `COMMON_STANDARDS.md` section 9, and the one-page version for this language is `rules-cards/JAVASCRIPT_RULES_CARD.md`. JavaScript-specific additions:

1. Match names and structure to the domain. Use size warnings as review prompts; do not split or compress code to beat a limit.
2. Every promise is awaited, returned, or deliberately handled.
3. Do not widen lint globals or grant Node and browser globals to the same files to silence an error.
4. Keep JSDoc types accurate when changing a function's contract.

## 20. New-project checklist and definition of done

### Before substantial implementation

- [ ] Runtime, deployment target, module system, package manager, and framework are selected and recorded.
- [ ] The project has one linter and one formatter with compatible responsibilities.
- [ ] Source, test, generated, client, and server scopes are configured correctly.
- [ ] A committed lockfile and repeatable local/CI commands exist.
- [ ] Type feedback is enabled or a reason for deferring it is recorded.
- [ ] Configuration and secrets handling are defined.
- [ ] At least one meaningful test is discovered and executed.
- [ ] Important data ownership, trust boundaries, and deployment assumptions are explicit.

### A change is complete when

The shared definition of done in `COMMON_STANDARDS.md` section 10 is met, and:

- [ ] `npm run check` passes, plus `npm run typecheck` where adopted.
- [ ] No promise is left unhandled and no background work is left without an owner.
- [ ] Lint globals still match where each file actually runs.

## Sources and further reading

**Edition verification (1.5):** See `CHANGES_AND_TEST_FINDINGS_v1.5.md` for the commands, environments, results, and coverage limits.

Official project documentation and primary maintainer references, reviewed November 24, 2026. Recommendations not prescribed by these sources are this document's policy.

- **S1:** ESLint, [Configuration files](https://eslint.org/docs/latest/use/configure/configuration-files).
- **S2:** Prettier, [Integrating with linters](https://prettier.io/docs/integrating-with-linters.html).
- **S3:** Prettier maintainers, [eslint-config-prettier](https://github.com/prettier/eslint-config-prettier).
- **S4:** Biome, [Linter](https://biomejs.dev/linter/) and [Quick start](https://biomejs.dev/installation/quick-start/).
- **S5:** Biome, [noUselessTypeConversion](https://biomejs.dev/linter/rules/no-useless-type-conversion/javascript/).
- **S6:** Oxc, [Oxlint overview](https://oxc.rs/docs/guide/usage/linter.html).
- **S7:** Oxc, [JavaScript plugins](https://oxc.rs/docs/guide/usage/linter/js-plugins.html).
- **S8:** Node.js, [Release and support schedule](https://nodejs.org/en/about/previous-releases).
- **S9:** Node.js, [Packages and module formats](https://nodejs.org/api/packages.html).
- **S10:** TypeScript, [Module resolution](https://www.typescriptlang.org/tsconfig/moduleResolution.html).
- **S11:** ESLint, [Language options and globals](https://eslint.org/docs/latest/use/configure/language-options).
- **S12:** Prettier, [Options and print width](https://prettier.io/docs/options.html).
- **S13:** Node.js, [Test runner](https://nodejs.org/api/test.html).
- **S14:** React plugin maintainers, [eslint-plugin-react flat configuration](https://github.com/jsx-eslint/eslint-plugin-react).
- **S15:** React, [eslint-plugin-react-hooks](https://react.dev/reference/eslint-plugin-react-hooks) and [maintainer configuration examples](https://github.com/react/react/blob/main/packages/eslint-plugin-react-hooks/README.md).
- **S16:** TypeScript, [TSConfig: JavaScript support](https://www.typescriptlang.org/tsconfig/).
- **S17:** TypeScript, [JSDoc reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html).
- **S18:** ESLint, [max-lines](https://eslint.org/docs/latest/rules/max-lines).
- **S19:** ESLint, [max-lines-per-function](https://eslint.org/docs/latest/rules/max-lines-per-function).
- **S20:** ESLint, [max-depth](https://eslint.org/docs/latest/rules/max-depth).
- **S21:** ESLint, [max-params](https://eslint.org/docs/latest/rules/max-params).
- **S22:** ESLint, [complexity](https://eslint.org/docs/latest/rules/complexity).
- **S23:** MDN, [Using promises](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises).
- **S24:** MDN, [How to use promises](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Promises).
- **S25:** OWASP, [JavaScript and TypeScript security](https://cheatsheetseries.owasp.org/cheatsheets/JavaScript_and_TypeScript_Security_Cheat_Sheet.html).
- **S26:** OWASP, [Node.js security](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html).
- **S27:** Vitest, [Getting started](https://vitest.dev/guide/).
- **S28:** Playwright, [Testing best practices](https://playwright.dev/docs/best-practices).
- **S29:** npm, [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- **S30:** npm, [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/).
- **S31:** globals maintainers, [Runtime global sets](https://github.com/sindresorhus/globals).
- **S32:** ESLint, [CLI warnings and exit behavior](https://eslint.org/docs/latest/use/command-line-interface).
- **S34:** TypeScript, [Type checking JavaScript files and inference differences](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html).
- **S35:** Node.js, [Running TypeScript natively](https://nodejs.org/learn/typescript/run-natively).

Toolchain, line-ending, and CI references are listed in `COMMON_STANDARDS.md`.
