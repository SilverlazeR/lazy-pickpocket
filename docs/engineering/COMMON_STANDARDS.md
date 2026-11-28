# Common Project Standards

**Purpose:** The parts every language guide in this pack shares: how to adopt the pack, the Node toolchain setup, line endings, formatter settings, CI, Git workflow, rules for coding agents, and the definition of done. The language guides point here instead of repeating these sections.

**Document version:** 1.5 (November 25, 2026). See `CHANGES_AND_TEST_FINDINGS_v1.5.md` for release verification.

## 1. What is in the pack

| File | Use |
| --- | --- |
| `COMMON_STANDARDS.md` | This file. Shared setup and rules. |
| `JAVASCRIPT_STANDARDS.md` | Plain JavaScript projects. |
| `TYPESCRIPT_STANDARDS.md` | TypeScript projects. |
| `HTML_CSS_STANDARDS.md` | Markup, styling, and accessibility. |
| `CSHARP_STANDARDS.md` | C# / .NET projects. |
| `rules-cards/` | `SHARED_RULES_CARD.md` plus a one-page card per guide. **This is what a contributor or coding agent reads before every task.** |

The full guides are reference material: read the relevant section when setting up a project or when a rules card points to it. Do not ask an agent to read every full guide before each task.

## 2. How to adopt the pack

1. Copy the files that apply to the project into the repository, for example under `docs/engineering/`.
2. Reference `rules-cards/SHARED_RULES_CARD.md` and the matching language card(s) from the project's contributor or agent instructions (`CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`).
3. Fill in the project record below and commit it as `PROJECT_STANDARDS.md` or a README section.
4. Apply the starter configuration from the language guide, run the checks, and fix what they report.

For an existing project, read its commands, architecture, and tests first. Keep conventions that are already coherent. Improve incrementally; a formatting preference does not justify a rewrite.

### Rule labels

- **Required:** Enforced once adopted. An exception needs a specific reason recorded near the code or in the project record.
- **Recommended:** The default. Deviate when a concrete project constraint supports another choice.
- **Context dependent:** Applies only to the relevant runtime, framework, or risk.

Size limits, naming choices, and maintenance cadence in this pack are team policy, not language requirements.

### Project record

| Decision | What to record |
| --- | --- |
| What the project is | Application type and where it runs (browser, Node, .NET, several) |
| Runtime versions | Development version and the versions the deployment supports |
| Toolchain | Package manager, linter, formatter, type checker, test runner, framework |
| Check commands | The exact local and CI commands |
| Data and contracts | Database, migration tool, external APIs, who is authorized to do what |
| Exceptions | Rule, narrow scope, reason, owner, review date |

**Reusable project-start instruction:** “Read `rules-cards/SHARED_RULES_CARD.md` and the rules card for this project's language. Inspect the runtime, framework, repository instructions, and existing conventions before editing. Implement the requested work, run the project's checks, and report exactly which checks ran. Make routine reversible decisions yourself, record meaningful exceptions, and never weaken a check to get a passing result.”

## 3. Node toolchain setup

Shared by the JavaScript, TypeScript, and HTML/CSS guides. For a browser project, this Node version is the development tooling, not the deployed runtime.

This profile uses **Node 26 (LTS at the test date) and npm 11**. Recheck the [Node release schedule](https://nodejs.org/en/about/previous-releases) when starting a project and use the current LTS line your host supports.

Install and activate Node 26 with your version manager first. Run from the project root. **Only if `package.json` does not exist:**

```sh
npm init -y
```

Then record the toolchain. These commands are written to run unchanged in bash, Git Bash, and Windows PowerShell. Run them one line at a time, or as a script that stops on the first error.

```sh
node -e "if (process.versions.node.split('.')[0] !== '26') throw new Error('Activate Node 26 first')"
node -e "require('fs').writeFileSync('.nvmrc', '26\n')"
npm pkg set private=true --json
npm pkg set engines.node=26.x
npm pkg set devEngines.runtime.name=node devEngines.runtime.version=26.x devEngines.runtime.onFail=warn
npm pkg set devEngines.packageManager.name=npm devEngines.packageManager.version=11.x devEngines.packageManager.onFail=warn
```

What this does:

- `.nvmrc` records the Node major version for version managers and CI.
- `engines` states which Node versions the project supports.
- `devEngines` makes npm print a warning when a contributor's Node or npm major version differs.
- `private: true` stops an application being published to npm by accident. Omit that line for a package you intend to publish.

**Why major-version pinning:** The committed lockfile already fixes every dependency version. Pinning Node and npm to an exact patch release blocks contributors after every security update for little gain. Pin the major version, take patch updates freely, and change the major version deliberately in its own change.

**Stricter option (Context dependent):** If a project needs an identical toolchain everywhere, put full versions in `.nvmrc` and `devEngines` and set both `onFail` values to `error`. npm then refuses `install`, `ci`, and `run` on a mismatch (tested). Expect to update the pins with every Node patch release.

Commit `.nvmrc`, `package.json`, and the lockfile.

## 4. Line endings: `.gitattributes`

Editors and Prettier write LF line endings, but Git on Windows can convert them on checkout (`core.autocrlf=true`), which produces whole-file diffs and failed format checks. Set the policy in the repository:

```text
* text=auto eol=lf

*.cmd text eol=crlf
*.bat text eol=crlf

*.png binary
*.jpg binary
*.gif binary
*.webp binary
*.avif binary
*.ico binary
*.woff binary
*.woff2 binary
*.zip binary
*.pdf binary
```

For an existing repository, start from a clean working tree so unrelated edits cannot enter the commit. Then:

```sh
git add .gitattributes
git add --renormalize .
git diff --cached --stat
```

Check that the staged changes are only line-ending changes, and commit them on their own.

## 5. Editor settings: `.editorconfig`

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
indent_style = space
indent_size = 2
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false

[*.{cmd,bat}]
end_of_line = crlf
```

The C# guide extends this file with four-space indentation and .NET style rules.

## 6. Formatter settings

Prettier is the formatter for JavaScript, TypeScript, HTML, CSS, JSON, and Markdown. Run it on its own, not as a lint rule.

### `.prettierrc.json`

```json
{
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "endOfLine": "lf"
}
```

`printWidth` is a wrapping target, not a hard limit. Prettier's own default is 80; 100 is this pack's choice. Do not add a separate hard line-length lint rule.

### `.prettierignore`

```text
dist/
build/
coverage/
**/generated/
**/vendor/
package-lock.json
```

Add the generated paths your framework produces. Do not ignore ordinary source because it fails a check.

**After copying any configuration from these guides, run the formatter once** (`npm run format`) and commit the result before turning on the format check. The formatter owns the final layout of every file, including the configuration files.

## 7. CI

**Required:** A clean checkout must be enough to run every documented check. CI must not depend on a contributor's global packages, uncommitted files, or production credentials.

Install the Node version from `.nvmrc`. With GitHub Actions, `actions/setup-node` accepts `node-version-file: .nvmrc`. Then:

```sh
npm ci
npm run check
```

`npm ci` installs exactly what the lockfile records and fails if the lockfile and `package.json` disagree. Each language guide defines what `check` runs. Add the production build and integration or end-to-end tests where they exist.

- Checks report problems; they do not rewrite source. Run fix commands locally and review the diff.
- Any failed step fails the job. Do not chain commands in a way that hides an earlier failure.
- Fix flaky tests. Do not rerun until green.
- Local hooks are a convenience. CI is the shared enforcement point.

## 8. Git workflow

**Required:**

- Work on a short-lived branch created from the default branch. Do not commit directly to the default branch.
- One purpose per branch and per pull request. Keep broad formatting or dependency changes separate from behavior changes.
- CI checks pass before merging. If a check failed, stop and fix it; do not merge around it.
- Delete a branch when its pull request is merged or the work is abandoned. Turn on the host's automatic deletion of merged branches.
- Never commit secrets, credentials, `.env` files, or production data. If a secret is committed, rotate it; removing it from the latest commit is not enough.

**Recommended:**

- Branch names: `type/short-description`, for example `fix/login-timeout` or `feature/team-search`.
- Commit messages: a short imperative summary line (“Fix retry delay on failed login”), then a body that says why when the reason is not obvious.
- A pull request description states the problem, what changed, and how it was verified.
- Do not force-push a branch other people are working on.
- With stacked pull requests, retarget the dependent pull request to the default branch before deleting its base branch. Deleting the base first closes the dependent pull request.
- Before committing in a shared working folder, check `git status` and commit only your own files.
- Review the list of open branches on a schedule and delete the stale ones.

## 9. Rules for coding agents

These apply in every language. `rules-cards/SHARED_RULES_CARD.md` is the short form; each language card adds its own rules.

1. Read the repository instructions, the rules card, the project's scripts, and the relevant existing code before editing.
2. Make the smallest complete change that does what was asked. Preserve public behavior, data contracts, established structure, and unrelated work.
3. Do not add a framework, dependency, service, or abstraction without a concrete need.
4. Handle failure cases, validation, authorization, and cleanup together with the main path.
5. Add or update tests for changed behavior. Do not write tests that only repeat the implementation.
6. Never disable a rule, weaken a type check, skip or delete a test, widen an ignore pattern, or add a broad suppression to get a passing result. A necessary narrow exception names the rule and says why it is safe.
7. Do not invent a package, API, setting, or command. Check unfamiliar or version-sensitive details against the installed tool or current official documentation.
8. Run the project's checks. Report which checks actually ran, which could not run, and why. Never imply that an unrun check passed.
9. Review the final diff for secrets, generated noise, unrelated edits, and accidental contract changes.
10. Report what changed, why, the verification results, and any real unresolved limitation. Update documentation when a workflow or contract changes.

## 10. Definition of done

A change is complete when:

- [ ] The requested behavior works, including the relevant failure and boundary cases.
- [ ] Formatting, lint, type checks, tests, and the build pass using the recorded toolchain.
- [ ] Size and complexity advisories were reviewed. Any exception has a concrete reason.
- [ ] No secret exposure, authorization bypass, unsafe input handling, or unowned background work was introduced.
- [ ] Changes to contracts, data, migrations, and configuration have a compatible rollout path.
- [ ] Documentation matches the new behavior, and verification claims describe what was actually run.

Each language guide adds its own items.

## 11. Maintenance

- Review routine dependency updates monthly, and runtime support and major releases quarterly. Respond to material security advisories promptly.
- Use automated update proposals where available. Read the release notes and run the checks before merging.
- Do not run forced dependency fixes blindly, and do not delete the lockfile to make an install succeed.
- Update a runtime before its support ends.
- Remove unused packages, dead code, stale flags, and old workarounds.
- Record an approved exception with an owner and a review date.

## Sources

- npm, [package.json: engines and devEngines](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- npm, [npm pkg](https://docs.npmjs.com/cli/v11/commands/npm-pkg/) and [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- Node.js, [Release and support schedule](https://nodejs.org/en/about/previous-releases).
- nvm maintainers, [.nvmrc](https://github.com/nvm-sh/nvm#nvmrc).
- GitHub, [setup-node](https://github.com/actions/setup-node).
- Git, [gitattributes](https://git-scm.com/docs/gitattributes) and [git add --renormalize](https://git-scm.com/docs/git-add).
- Prettier, [Options](https://prettier.io/docs/options) and [Integrating with linters](https://prettier.io/docs/integrating-with-linters).
- EditorConfig, [Specification](https://editorconfig.org/).
