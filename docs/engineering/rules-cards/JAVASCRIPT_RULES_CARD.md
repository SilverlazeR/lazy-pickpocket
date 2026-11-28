# JavaScript Rules Card

Read with `SHARED_RULES_CARD.md`. Full detail: `JAVASCRIPT_STANDARDS.md` (section numbers in brackets).

## Check command

```sh
npm run check
```

Runs the format check, lint (zero warnings allowed), type check where adopted, and tests. Size warnings alone pass `lint:advisory`. Baseline lint errors still fail it. [5, 7]

## Language rules

- `const` by default, `let` when reassigned, never `var`. Strict equality (`===`). Braces on every `if`, `else`, and loop body. [11]
- Use `??` when only `null`/`undefined` should fall back; `||` also replaces `0`, `''`, and `false`. [11]
- Do not mutate a function's inputs unless its contract says so. Do not modify built-in prototypes. [11]
- No `eval`, `new Function`, or code built from strings. [13]
- ES modules with named exports. Relative imports include the file extension. No import side effects: importing a file must not start a server or open a connection. [4, 8]
- Node globals only in files that run in Node; browser globals only in browser files. [5, 6]

## Async and errors

- Every promise is awaited, returned, or deliberately handled. No `forEach(async ...)` when the caller must wait. [12]
- Check `response.ok` (or the status) before using a `fetch` result. [12]
- External calls get a timeout. Retries have a limit and a delay, and are only used when repeating the operation is safe. [12]
- Throw `Error` objects. Catch only where you can recover, translate, or report. Never swallow an error. [12]
- Close what you open (files, connections, timers, subscriptions). [12]

## Data and security

- Validate all outside input at the entry point: shape, size, and allowed values. [13]
- Authentication is not authorization: check permission for the specific record and action. [13]
- Parameterized database queries only. No shell commands built from user strings. [13]
- Money is integer minor units plus a currency, never a float. Timestamps are unambiguous (UTC); convert for display. [11]

## Naming

- `camelCase` variables and functions; `PascalCase` classes and typedefs; `UPPER_SNAKE_CASE` true constants and environment variables; `kebab-case` file names. [8]
- Names say what the thing is in the domain, with units when ambiguous (`timeoutMs`, `amountCents`). Avoid `data`, `helper`, `utils`, `manager`. [8]
- Never rename a public JSON key, database field, URL, or export to match a naming preference. [8]

## Types

- JSDoc types at module boundaries; keep them accurate when a contract changes. JSDoc does not validate data at runtime. [7]

## Tests

- Use `*.test.js` for every test file under `tests/` or `src/`. The check requires at least one active test. Cover invalid input, boundaries, authorization failures, and the regression being fixed. [14]
