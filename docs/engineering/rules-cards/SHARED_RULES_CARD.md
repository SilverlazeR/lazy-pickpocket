# Shared Rules Card

Read this card plus the card for the language you are working in before every task. Full detail: `COMMON_STANDARDS.md`.

## Before editing

- Read the repository instructions, the project's scripts, and the existing code around the change.
- Keep conventions that are already coherent. Do not rewrite working code to match a preference.

## While working

1. Make the smallest complete change that does what was asked. Preserve public behavior, data contracts, and unrelated work.
2. Do not add a framework, dependency, service, or abstraction without a concrete need.
3. Handle failure cases, validation, authorization, and cleanup together with the main path.
4. Add or update tests for changed behavior. No tests that only repeat the implementation.
5. Never disable a rule, weaken a type check, skip or delete a test, widen an ignore pattern, or add a broad suppression to get a passing result. A narrow exception names the rule and says why it is safe.
6. Do not invent a package, API, setting, or command. Check version-sensitive details against the installed tool or official documentation.
7. Never put secrets, credentials, or production data in source, tests, logs, or commits.

## Git

- Work on a short-lived branch from the default branch. One purpose per branch and pull request.
- Checks pass before merging. If a check failed, stop and fix it.
- Delete the branch after it is merged or abandoned.
- Commit only your own files; check `git status` first.

## Before saying it is done

- Run the project's `check` command (format, lint, type check, tests, build).
- Review the diff for secrets, generated noise, unrelated edits, and accidental contract changes.
- Report what changed, why, which checks actually ran and their results, and anything left unresolved. Never imply an unrun check passed.
- Update documentation when a workflow or contract changed.

## Size limits are review prompts, not targets

| Measure | Normal | Look closer at |
| --- | --- | --- |
| Function length | 40 lines or fewer | about 60 |
| File length | 300 lines or fewer | about 500 |
| Nesting depth | 3 levels | 4 |
| Complexity | 10 or less | 15 |
| Positional parameters | 3 | 4 |

Do not split, compress, or rename code only to get under a number.
