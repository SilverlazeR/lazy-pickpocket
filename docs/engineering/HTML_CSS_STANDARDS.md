# HTML and CSS Project Standards

**Purpose:** Reusable project guidance for accessible, responsive interfaces that remain understandable and inexpensive to change.

**Research reviewed:** November 25, 2026. **Document version:** 1.5 (November 25, 2026). See `CHANGES_AND_TEST_FINDINGS_v1.5.md` for release verification.

**Default profile:** Authored HTML documents and ordinary CSS, with framework-specific adjustments where needed. This guide complements the TypeScript and JavaScript standards when a project also has application logic. This is the full reference guide; the one-page version to read before each task is `rules-cards/HTML_CSS_RULES_CARD.md`. Shared setup, CI, Git workflow, and agent rules are in `COMMON_STANDARDS.md`.

## 1. How to adopt this file

Follow `COMMON_STANDARDS.md` section 2, which also defines the rule labels. Choose the relevant sections for the project's actual template language, styling system, browser support, and deployment. Do not install every optional tool mentioned here.

For an existing project, inspect its conventions, build process, components, and tests first. Preserve coherent existing choices and improve them incrementally. A preference for different class names does not justify an unrelated rewrite.

Record the following project decisions in the README or `PROJECT_STANDARDS.md` when adopting this guide. Include the chosen stack and tool versions, the configuration files actually used, local/CI check commands, and approved exceptions. Update this record when those choices change.

| Decision | What to record |
| --- | --- |
| Rendering model | Static documents, server templates, a site generator, or a client framework |
| Styling model | Global CSS, CSS Modules, scoped styles, Tailwind, SCSS, or an established combination |
| Supported browsers | Browsers, embedded webviews, and devices that materially affect compatibility |
| Accessibility target | Recommended baseline: WCAG 2.2 Level AA, plus product-specific needs |
| Source and output paths | Handwritten source, reusable fragments, generated documents, and vendor assets |
| Toolchain | Runtime, package manager, formatter, validators, linters, and framework adapters |
| Verification | Actual local/CI commands and representative pages and states to test |
| Exceptions | Narrow scope, reason, owner, and review condition |

The accessibility target is an engineering goal. Passing this guide's checklist does not establish full conformance with every applicable criterion. [A01, H23]

## 2. Recommended tools and their responsibilities

| Concern | Default recommendation | What it establishes |
| --- | --- | --- |
| Authored HTML | **HTML-validate** | Configurable markup, accessibility-related, and project-convention diagnostics |
| CSS | **Stylelint + stylelint-config-standard** | CSS errors and selected maintainability conventions |
| Formatting | **Prettier**, run separately | Consistent source formatting |
| Generated HTML | **Nu Html Checker**, when output validation is needed | Document conformance issues in delivered output |
| Browser accessibility checks | **axe-core**, optionally through Playwright | Automatically detectable problems in the rendered state tested |
| Interactions and layout | Browser tests plus manual review | Evidence about actual navigation, states, reflow, and presentation |

HTML-validate's recommended preset includes opinions beyond the HTML standard. Review its rule choices; use its standard preset if narrower standards validation is the intended policy. Its Prettier preset disables conflicting formatting rules and should follow the main preset. [H01, H02]

Stylelint's official starter extends `stylelint-config-standard`, and Stylelint recommends using a formatter alongside it. Modern Stylelint removed its deprecated stylistic rules; do not add the old `stylelint-config-prettier` package automatically because an older tutorial includes it. Review existing custom rules before changing a legacy setup. [C01, C02, C04, C05]

**Alternatives:** HTMLHint can be retained where its rule coverage fits. Biome is a credible combined tooling option, including CSS capabilities; check the installed release's actual language, framework, and rule coverage. Do not assume a formatter supports every template dialect or that two linters have identical diagnostics. [H04, C06, C07]

Give each concern one primary owner. A second validator is useful when it checks a different representation, such as generated output. Running overlapping tools without an identified purpose adds maintenance without necessarily adding useful evidence.

## 3. Copyable starter configuration

This starter assumes **full authored `.html` documents and handwritten `.css` files under `src/`**. It does not understand JSX, Vue, Svelte, Astro, Razor, or other template syntax. Configure the actual framework before expanding globs to those files. [H05, C08]

**Tested:** November 25, 2026, from an empty folder on Node 26.13.1 and npm 11.20.0 with HTML-validate 11.22.1, Stylelint 18.1.0, `stylelint-config-standard` 41.1.0, and Prettier 3.10.1, using the example page in section 13. Format check, HTML lint, CSS lint, and the CI steps all ran and passed. The v1.4 release verified keyboard navigation, native form validation, and layout in Edge at 320 and 1280 CSS pixels. axe-core reported zero violations at both widths with normal and doubled root font sizes. See the findings for coverage limits.

### Step 1: toolchain

Do the Node toolchain setup in `COMMON_STANDARDS.md` section 3.

### Step 2: install tools

```sh
npm install --save-dev --save-exact html-validate stylelint stylelint-config-standard prettier
```

Review runtime engines and peer dependencies when selecting newer releases. Commit the package file and lockfile.

### Step 3: shared files

Copy these four files from `COMMON_STANDARDS.md` sections 4 to 6: `.gitattributes`, `.editorconfig`, `.prettierrc.json`, and `.prettierignore`. Prettier's default HTML whitespace handling (`css`) is the right one; do not globally declare whitespace meaningless, and check rendered inline text after formatting changes. [P01]

### Step 4: `.htmlvalidate.json`

```json
{
  "$schema": "https://html-validate.org/schemas/config.json",
  "root": true,
  "extends": ["html-validate:recommended", "html-validate:document", "html-validate:prettier"],
  "rules": {
    "require-sri": ["error", { "target": "crossorigin" }]
  }
}
```

- The document preset adds checks that need a complete document. Give partial templates a separate configuration without full-document assumptions, then validate the composed output. [H01, H02]
- The Prettier preset turns off rules that conflict with Prettier's output, such as the style of self-closing tags. It must come last.
- **The `require-sri` setting matters.** The recommended preset demands an `integrity` hash on every stylesheet and script, including the site's own local files. In the test, this guide's own example page failed lint on its `styles/main.css` link until the rule was limited to cross-origin resources, where integrity hashes are meaningful.

### Step 5: `stylelint.config.mjs`

```js
/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  ignoreFiles: [
    '**/node_modules/**',
    '**/dist/**',
    '**/build/**',
    '**/coverage/**',
    '**/vendor/**',
    '**/generated/**',
  ],
  reportDescriptionlessDisables: true,
  reportInvalidScopeDisables: true,
  reportNeedlessDisables: true,
  reportUnscopedDisables: true,
  rules: {
    'selector-class-pattern':
      '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:__[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?(?:--[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?$',
    'custom-property-pattern': '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$',
    'selector-max-id': [0, { severity: 'warning' }],
    'selector-max-specificity': ['0,3,0', { severity: 'warning' }],
    'max-nesting-depth': [2, { ignore: ['blockless-at-rules'], severity: 'warning' }],
    'declaration-no-important': [true, { severity: 'warning' }],
  },
};
```

- The class pattern permits kebab-case and the BEM-style names used in this guide, including `team-card__title` and `team-card--featured`. Scoped component systems may need a different pattern. [C11, C12]
- The suppression-reporting options flag unexplained, overly broad, invalid, or obsolete disable comments. [C13]
- The selector, nesting, and `!important` budgets are **warnings**. They print but do not fail the check. Do not add `--max-warnings 0` while they are meant to be advisory. [C14]

### Step 6: `package.json` scripts

Merge these into the existing `package.json`; do not replace unrelated scripts:

```json
{
  "scripts": {
    "lint:html": "html-validate \"src/**/*.html\"",
    "lint:css": "stylelint \"src/**/*.css\"",
    "lint:css:fix": "stylelint \"src/**/*.css\" --fix",
    "format": "prettier . --write",
    "format:check": "prettier . --check",
    "check:markup": "npm run format:check && npm run lint:html && npm run lint:css",
    "check": "npm run check:markup"
  }
}
```

`check` is the one command CI runs in every guide. In a project that also has the JavaScript or TypeScript starter, keep that guide's `check` script and add `npm run lint:html && npm run lint:css` to it instead of running two format checks.

Quote globs so every shell passes them to the tool unchanged, and confirm the expected files are actually checked. Do not use an empty-input allowance to hide a wrong file pattern. Generated and vendor files should not sit inside a source glob. [H06, C15]

### Step 7: first run

```sh
npm run format
npm run check
```

Run the formatter once before the first check; the formatter owns the final layout of every file.

### Optional: validating generated output

For generated sites, a separate Nu Html Checker run can validate built documents after the real build. Its Java form currently requires Java 17 or later, for example `java -jar /path/to/vnu.jar --skip-non-html dist/` with the real path. This was not run for this edition. [H03]

## 4. Semantic HTML and document structure

**Required:** Supply a doctype, an accurate document language, a meaningful title, and an intentional head/body structure. Declare UTF-8 early. Use a responsive viewport declaration without disabling user zoom. Generated pages need the same checks as handwritten pages; component composition can accidentally duplicate metadata. Explicit structural tags are our readability preference even where the HTML syntax permits omission. [H07]

Use heading levels to express hierarchy and CSS to control their appearance. Prefer one clear page-level `h1` as a project convention, then logically nested subsections. Multiple `h1` elements are not automatically proof of invalid HTML. Returning from a subsection to a higher-level heading is normal. [H08]

Use `main`, `nav`, `header`, `footer`, `article`, `section`, lists, and paragraphs according to meaning. A `section` represents a meaningful section, not every box in a layout. A `div` is appropriate when no semantic element fits. Label repeated navigation landmarks when users need to distinguish them, and provide a working way to bypass repeated navigation. [H09]

Keep DOM order meaningful for reading and interaction. CSS positioning or ordering must not create a confusing mismatch with keyboard navigation. Remove unnecessary wrapper chains, but preserve the structure needed by controls and content.

Use tables for tabular relationships. Provide meaningful headers, a useful caption, and correct header associations. A complex table can legitimately need an accessible contained scrolling region; converting every cell into unrelated blocks can destroy useful relationships. [H10]

## 5. Links, buttons, and interaction contracts

Use real links with meaningful destinations for navigation and buttons for actions. Avoid click handlers on generic elements when a native control fits. Specify `type="button"` for non-submitting buttons and `type="submit"` for submission, making intent explicit as markup moves. [H11]

**Required:** Every interactive control needs a useful accessible name, correct state, keyboard behavior, and visible focus. Do not nest interactive controls. Do not hide a focusable control from assistive technology while leaving it keyboard reachable.

Prefer native semantics before recreating a widget. ARIA roles do not implement keyboard behavior: a `role="button"` declaration alone does not make a generic element behave like a button. Use ARIA where it supplies a necessary name, relationship, or state, and avoid redundant declarations that replace useful native semantics. For custom composite widgets, follow a suitable APG pattern and test actual interoperability. [H12]

Native `details`/`summary`, `dialog`, and popover features can reduce custom code when they match the interaction and supported browsers. A disclosure is not automatically a tab system or menu. Dialogs still need an intentional focus destination, close behavior, and focus restoration. [H13]

Treat states as part of the component's public contract: default, hover, focus, active, selected, disabled, loading, empty, success, and error where relevant. Native attributes or appropriate ARIA state should describe behavior; a visual class alone does not disable a button or announce an expanded panel.

## 6. Forms, validation, and error recovery

Associate inputs with clear labels, preferably visible ones. An explicit label's `for` must match the control's unique `id`; a wrapping label is another valid association. Use `fieldset` and `legend` for related groups when appropriate. Placeholder text may show an example but should not replace the persistent label. [H14]

Choose input types, `autocomplete`, and `inputmode` for the information being collected. A postal code or account identifier is not necessarily a mathematical number; leading zeros may matter. Give submitted controls meaningful names and generate unique IDs when rendering repeated components.

Explain requirements before users encounter them. Connect help and error text to the relevant control, and identify required fields through understandable text and appropriate attributes. Do not rely on color alone. [H15]

Use native constraints where helpful, then validate and authorize again on the server. Avoid restrictive patterns that reject legitimate international names or formats. Hidden fields, disabled controls, and client-side validation are not trust boundaries. [H16]

Preserve input after a failed submission. Explain what failed and how to correct it. Associate inline errors with their controls, reflect invalid state, and use an error summary or deliberate focus movement where useful. Announce asynchronous outcomes without repeatedly interrupting typing. A spinner is not a sufficient explanation of a permanent failure. [H17]

## 7. Accessibility acceptance criteria

Use WCAG 2.2 Level AA as the recommended baseline, then define any additional product requirements. The following are useful checkpoints, not an exhaustive conformance checklist. [A01]

| Area | Baseline to verify |
| --- | --- |
| Text contrast | At least 4.5:1 for ordinary text; 3:1 for qualifying large text, with the criterion's stated exceptions |
| Controls and meaningful graphics | Necessary visual information generally needs 3:1 against adjacent colors, subject to the criterion's scope and exceptions |
| Pointer targets | WCAG 2.2 AA uses a 24-by-24 CSS-pixel minimum with spacing and other exceptions; aim for larger comfortable controls when practical |
| Text enlargement | Text can reach 200% without losing content or functionality, subject to the criterion's exceptions |
| Reflow | Typical vertical content works at 320 CSS pixels or an equivalent zoom condition; genuinely two-dimensional content has an exception |
| Keyboard focus | The focus indicator is visible; author-created content does not entirely obscure the focused component |

The numeric requirements come from the relevant criteria, not from a linter's default settings. Qualifying large text is at least 18 points, or 14 points bold; do not assume any heading automatically qualifies. A 44-by-44 CSS-pixel target is a useful comfort preference, not the blanket AA minimum. [A02–A06, H25]

**Required project practice:** Test important flows with keyboard input, including entering and leaving dialogs, navigating menus, submitting forms, and recovering from errors. Avoid positive `tabindex` values as a general ordering strategy; fix the underlying reading and interaction order. Check important flows with representative assistive technology.

Do not remove focus outlines without a tested replacement. Check sticky headers, footers, banners, and overlays at zoom. Ensure hover-only content or controls also have a usable keyboard and touch path. Color should reinforce meaning alongside text, icons, or other cues.

Honor reduced-motion preferences for nonessential animation. Prefer selectively enabling decorative motion under `prefers-reduced-motion: no-preference` to globally shortening every animation and hoping behavior survives. Test forced-colors mode; preserve usable borders/outlines and do not broadly disable the user's color adjustments. [C24, C25]

Automated accessibility tools identify only part of the problem space. They cannot establish whether the entire experience is accessible, and scanning one initial page state does not test a dialog or validation error that was never opened. [H23, H24]

## 8. Images, media, and metadata

Choose text alternatives according to purpose. Informative images need the useful information; a functional image needs the control's purpose; decorative images normally use `alt=""`. Complex diagrams may need a nearby explanation or data equivalent. Avoid filenames and repetitive descriptions that add no meaning. [H18]

Include intrinsic image dimensions so the browser can reserve space. Use `srcset`, `sizes`, or `picture` when they solve a real resource-selection need, and preserve the intended aspect ratio with CSS. Do not automatically lazy-load the main visible image or likely Largest Contentful Paint image; defer suitable offscreen resources instead. [H19, H20]

Provide captions, transcripts, descriptions, and playback controls appropriate to the media. Avoid disruptive autoplay. Essential information must not exist only inside a decorative background image or CSS-generated content.

For public pages, use meaningful titles, relevant descriptions, crawlable links, and accurate visible content. Canonical URLs and indexing settings must match the actual publication environment. Structured data should describe the page honestly. Metadata does not guarantee rankings or indexing. [H22]

## 9. Naming and file organization

These are team conventions; preserve a coherent framework's established equivalent.

| Item | Recommended convention | Example |
| --- | --- | --- |
| Plain HTML/CSS filenames | Lowercase kebab-case | `team-card.html`, `team-card.css` |
| Global component class | Role-based kebab-case | `.team-card`, `.search-form` |
| Component part | BEM-inspired `__element` | `.team-card__title` |
| Component variant | BEM-inspired `--modifier` | `.team-card--featured` |
| Scoped/CSS Modules class | Short meaningful local name | `.title` in `TeamCard.module.css` |
| Custom property | Kebab-case, often semantic | `--color-surface`, `--space-4` |
| HTML ID | Unique, meaningful relationship/fragment name | `contact-email`, `main-content` |
| Custom data attribute | Kebab-case | `data-team-id` |

The BEM-inspired global policy makes ownership visible; the double-hyphen modifier is our chosen variant. CSS Modules already supply local class/animation scope, so long global namespaces may be unnecessary there. Avoid vague names such as `.box2` or names tied to a temporary color when the component has a stable purpose. [C16, C17]

Keep styles near their component when that makes ownership clearer. Shared tokens, reset/base rules, layout primitives, and genuinely shared utilities need deliberate homes. Do not build a universal component with dozens of flags or a catch-all stylesheet containing every page's overrides.

Use stable behavior/test hooks where needed instead of making JavaScript depend on a class that exists only for appearance. A public selector can become an integration contract; inspect its consumers before renaming it.

## 10. Code size and complexity guidelines

| Measure | Normal target | Review trigger |
| --- | --- | --- |
| Formatted line width | About 100 columns | Repeated unreadable attributes, selectors, or expressions |
| Handwritten HTML document or CSS file | Usually 300 source lines or fewer | Around 500 lines |
| Reusable component template | Usually about 150 source lines or fewer | Around 250 lines |
| Native CSS nesting | Usually at most two nested levels | Three or more |
| Selector specificity | Prefer one class plus necessary state | Repeated ancestor chains, IDs, or exceeding the chosen budget |
| Declaration block | One coherent visual responsibility | Repeated overrides or unrelated modes mixed in one block |

Count nonblank, noncomment physical lines after formatting. These are review signals. A content-heavy article, generated stylesheet, token catalog, or table may appropriately be larger. There is no useful direct translation of JavaScript's function-length or cyclomatic-complexity limits to plain HTML/CSS.

Do not impose a universal three-level DOM limit. Semantic forms, tables, and component composition often need more depth. Review unnecessary wrappers and measure real rendering cost instead of treating source line counts as a performance score.

Do not minify authored code or split it into arbitrary numbered files to pass a counter. Extract a coherent component or responsibility. The starter automates selected CSS warnings; it does not automatically enforce the manual file/template size targets. [C14, C26]

## 11. Cascade, specificity, and design tokens

**Required:** Be able to explain why a declaration wins. Fix ownership and priority before escalating selector specificity. IDs are useful for HTML relationships, but avoid using them as the routine styling mechanism. Use narrow classes and purposeful state selectors. `:where()` can group selectors without adding specificity. [C18]

Cascade layers can express architecture, such as `@layer tokens, base, layout, components, utilities;`. Establish the order deliberately. For normal declarations within the same origin, unlayered styles outrank layered styles; important declarations reverse layer order. Adding an unlayered vendor sheet can change the intended priority. A tiny page does not require layers merely to appear sophisticated. [C19]

Use custom properties for recurring decisions: colors, spacing scales, type roles, control radii, and content width. Prefer semantic values at the point of use. Keep component-specific tokens local and document public theme hooks. Do not create a token for every one-off number or allow arbitrary values to erode a useful shared scale.

Keep native nesting shallow and inspect the resulting selector. Native CSS is not Sass: `.card { &__title { ... } }` does not concatenate a BEM name. Write `.card__title` explicitly. Parent selector lists can also affect specificity in surprising ways; nesting indentation does not make a selector cheap or isolated. [C20]

**Light and dark themes (Context dependent):** If the product supports both, define the theme through the same semantic color tokens rather than per-component overrides. Declare `color-scheme: light dark` so native controls and scrollbars follow the theme, switch token values under `@media (prefers-color-scheme: dark)` or an explicit theme attribute, and give `body` an explicit background and text color. Check contrast, focus indicators, borders, and images in both themes; a pair of colors that passes in light mode says nothing about dark mode. If the product has only one theme, say so in the project record.

Use `!important` only for a concrete, documented reason, such as a deliberately designed utility or an unavoidable integration. Preserve user preferences. Avoid appending an override at the bottom of a growing file whenever a component changes.

## 12. Responsive layout and content resilience

Choose supported browsers first. Use a usable baseline and progressive enhancement for features outside that baseline; `@supports` can help when the fallback is intentional. Browser parsing of a stylesheet is not proof that every feature affects the page as intended.

Start with a workable narrow layout and add breakpoints when the content needs them. Grid suits two-dimensional layouts and Flexbox suits one-dimensional alignment where those models fit. Prefer wrapping, intrinsic sizing, and `gap` to absolute positioning as the main page-layout mechanism. Breakpoints should follow the content rather than a list of device brands. [C21]

Container size queries are useful for components whose available width changes independently of the viewport. Viewport queries remain useful for page layout and user/environment preferences. Check the exact query feature; newer style or scroll-state queries do not necessarily share size-query support. [C22]

Prefer logical properties such as `padding-inline`, `margin-block`, and `max-inline-size` for flow-relative layout. Physical coordinates remain appropriate for genuinely physical positioning or artwork. Check right-to-left content where the product supports it. [C23]

Avoid fixed heights on text-heavy cards and controls. Test long names, translations, validation messages, empty states, and increased text size. Let grid/flex children shrink with `min-inline-size: 0` where needed. Handle long unbroken values deliberately; do not hide the whole document's horizontal overflow to conceal a clipped control.

Use `rem`/`em` and flexible lengths where dimensions should follow text or available space. Pixels remain useful for borders and other appropriate details. Prefer unitless line-height. With `clamp()` typography, use sensible relative bounds and test enlargement; viewport-only font sizing is not a complete accessibility strategy.

## 13. Small semantic and responsive example

The following example demonstrates a complete document, a skip link, meaningful headings, visible form labels, semantic class names, tokens, and resilient layout. The `/contact` endpoint is illustrative: implement its server validation, error response, and any required anti-forgery protection before using the form in a product. This example is not a complete application.

### `src/index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="A small example of maintainable page structure." />
    <title>Project overview</title>
    <link rel="stylesheet" href="styles/main.css" />
  </head>
  <body>
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <header class="page-shell site-header">
      <p>Example project</p>
      <nav aria-label="Primary">
        <a href="#contact">Contact the team</a>
      </nav>
    </header>
    <main id="main-content" class="page-shell" tabindex="-1">
      <h1>Project overview</h1>
      <div class="content-grid">
        <article class="project-card">
          <h2 class="project-card__title">A clear starting point</h2>
          <p>Keep the content useful, the layout flexible, and the controls understandable.</p>
        </article>
        <section id="contact" class="project-card" aria-labelledby="contact-title">
          <h2 id="contact-title" class="project-card__title">Contact the team</h2>
          <form class="contact-form" action="/contact" method="post">
            <label for="contact-email">Email address (required)</label>
            <input
              id="contact-email"
              class="form-control"
              name="email"
              type="email"
              autocomplete="email"
              aria-describedby="contact-help"
              required
            />
            <p id="contact-help" class="contact-form__help">
              We will use this address to reply to your request.
            </p>
            <button class="button" type="submit">Send request</button>
          </form>
        </section>
      </div>
    </main>
    <footer class="page-shell site-footer">
      <p>Example project standards</p>
    </footer>
  </body>
</html>
```

### `src/styles/main.css`

```css
@layer tokens, base, layout, components;

@layer tokens {
  :root {
    --color-text: #1f2937;
    --color-muted: #475569;
    --color-surface: #fff;
    --color-canvas: #f8fafc;
    --color-accent: #1d4ed8;
    --color-border: #64748b;
    --space-4: 1rem;
    --radius-control: 0.5rem;
    --content-max: 70rem;
  }
}

@layer base {
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    background: var(--color-canvas);
    color: var(--color-text);
    font-family: system-ui, sans-serif;
    line-height: 1.5;
  }

  button,
  input {
    font: inherit;
  }

  a {
    color: var(--color-accent);
    text-underline-offset: 0.15em;
  }

  :focus-visible {
    outline: 3px solid var(--color-accent);
    outline-offset: 3px;
  }
}

@layer layout {
  .page-shell {
    inline-size: min(100%, var(--content-max));
    margin-inline: auto;
    padding-inline: var(--space-4);
  }

  .site-header,
  .site-footer {
    padding-block: var(--space-4);
  }

  .content-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: var(--space-4);
  }
}

@layer components {
  .project-card {
    min-inline-size: 0;
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-control);
    background: var(--color-surface);
    overflow-wrap: anywhere;
  }

  .project-card__title {
    margin-block-start: 0;
  }

  .contact-form {
    display: grid;
    gap: 0.5rem;
  }

  .contact-form__help {
    margin: 0;
    color: var(--color-muted);
  }

  .form-control {
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: 2.75rem;
    padding: 0.5rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-control);
    background: var(--color-surface);
    color: var(--color-text);
  }

  .button {
    min-block-size: 2.75rem;
    padding: 0.5rem 1rem;
    border: 1px solid currentcolor;
    border-radius: var(--radius-control);
    background: var(--color-accent);
    color: var(--color-surface);
  }

  .skip-link {
    position: absolute;
    z-index: 10;
    inset-block-start: 0.5rem;
    inset-inline-start: 0.5rem;
    padding: 0.75rem;
    background: var(--color-surface);
  }

  .skip-link:not(:focus) {
    inline-size: 1px;
    block-size: 1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
```

Both files are shown exactly as Prettier formats them and pass the starter checks in section 3 unchanged (tested). Use real content and branding when adapting it, then inspect the rendered result. These examples intentionally avoid adding a framework, animation system, or web-font dependency for a small page.

## 14. Security and progressive enhancement

Preserve framework escaping and use context-appropriate encoding. Prefer safe text insertion to HTML string construction. If user-authored HTML is genuinely required, use a maintained sanitizer with a defined content policy. Regex replacements are not a complete HTML sanitizer. Validate untrusted URL schemes and destinations; CSP is an additional defense rather than a replacement for safe handling. [H21]

Do not put credentials or privileged decisions in markup or styles. Hidden controls and CSS visibility are presentation, not authorization. Review third-party embeds and scripts as dependencies with a purpose and an owner. Avoid adding tracking or remote font services without considering the project's actual requirements.

Keep important navigation as real links and use native form behavior where the product permits it. A client application may require JavaScript, but loading, failed resources, and unavailable services still need understandable states. Test degraded conditions instead of assuming every request succeeds instantly.

## 15. Framework and styling-system adjustments

| Project style | Apply this guidance |
| --- | --- |
| Plain HTML/CSS | Use the starter, with source/output scopes matching the actual project |
| React/JSX | Use framework and accessibility lint rules on JSX; inspect rendered HTML and relevant browser states |
| Vue/Svelte/Astro/server templates | Use the maintained parser/transformer for that syntax; validate composed output where appropriate |
| CSS Modules or scoped styles | Preserve local naming conventions and deliberately scoped global exceptions |
| SCSS | Use a compatible SCSS configuration such as Stylelint's documented `stylelint-config-standard-scss` route |
| Tailwind | Use its documented build workflow and browser baseline; ensure production class detection sees the classes you need |
| CSS-in-JS or embedded styles | Verify that the selected adapter checks the actual embedded source rather than only standalone `.css` files |

A plain `.css` glob does not inspect every embedded style block. A raw-HTML parser does not become JSX-aware merely because a file extension is added. Configure the representation correctly instead of disabling meaningful rules globally. [H05, C08]

Tailwind v4 is not designed to be combined with Sass, Less, or Stylus. Its source detection also needs discoverable complete class tokens; constructing utility names from arbitrary fragments can leave styles absent from production output. Use documented mappings/integration rather than suppressing all unknown CSS directives. [C09, C10]

## 16. Performance, fonts, and delivery

Measure the actual page with realistic content and slower devices or networks. Define budgets for the project's needs: useful rendering, interaction latency, layout stability, and asset sizes. A tiny source file can still download a huge image or trigger expensive rendering.

Review unused CSS, duplicated component rules, blocking resources, oversized images, and unnecessary framework output. Bundle/minify when the deployment benefits; retain readable source and appropriate debugging information. Avoid a large chain of production stylesheet imports simply to mirror an elaborate source tree.

Animate intended properties instead of `transition: all`. Transform and opacity often avoid layout work, but actual cost depends on surfaces and effects. Profile expensive shadows, filters, and layer promotion. Avoid global `will-change` or promises that every transform is free. [C27]

Choose fonts, weights, and character coverage deliberately. Use suitable fallbacks and an intentional `font-display` policy. `swap` favors early text but can cause a visible swap or layout shift; `optional` can leave the fallback in use when loading is late. Preload genuinely critical resources and measure whether the choice helps. [C28]

## 17. Testing and CI

Follow `COMMON_STANDARDS.md` section 7. For the plain-source starter, CI installs the Node version in `.nvmrc` and runs:

```sh
npm ci
npm run check
```

Also run the project's actual production build when one exists. Static source may not need a build; do not invent one. Framework projects need their existing JavaScript/TypeScript checks too.

Test the following in representative rendered pages:

| Check | Useful evidence |
| --- | --- |
| Source validity | Expected HTML/CSS files were checked by the appropriate tools |
| Generated output | Template composition produces valid documents and correct asset references |
| Responsive layout | Narrow, intermediate, and wide layouts remain usable, including long content |
| Keyboard behavior | Controls, menus, forms, and dialogs work with visible and logical focus |
| Accessibility automation | Scan relevant loaded and interactive states, not only the first page |
| Manual accessibility | Review zoom/text enlargement, semantics, errors, preferences, and important assistive-technology flows |
| Visual regression | Meaningful screenshots catch unintended component/layout changes |
| Production behavior | Optimized CSS, detected utility classes, fonts, and assets actually load |

Use Playwright with axe-core where it fits the existing test stack. Exercise the relevant state before scanning, and retain the failures for investigation. Do not exclude entire page regions or accept new screenshots merely to turn a check green. [H24]

For reflow, test a 320 CSS-pixel layout or equivalent zoom, alongside the product's target screen sizes. Also test enlarged text independently: a narrow viewport alone does not prove text resizing works. A real two-dimensional table or visualization may need its own scrolling region. [H25, A06]

Use controlled visual-test environments for repeatability, but make real content the subject of the check. Stabilize fonts, dates, and animation where necessary; review changes at the component states users actually encounter. A passing screenshot comparison does not prove keyboard or screen-reader behavior.

## 18. Maintenance and documentation

Keep a short README with setup, source/output paths, actual check commands, browser support, design tokens, component ownership, and deployment. Record consequential decisions: global naming versus scoped styles, cascade order, framework choice, accessibility target, and meaningful third-party dependencies.

Update tools regularly through reviewable changes. Recheck browser support before using a newer feature and review migration notes before major tool upgrades. Remove obsolete overrides and unused styles after checking dynamic consumers and generated class usage; a text search alone may miss them.

Keep component examples for important states and content extremes. Comments should explain intentional fallbacks, browser workarounds, specificity exceptions, or interaction constraints. Give temporary workarounds a removal condition. Avoid stale commented-out alternatives and repeated final-override sections.

## 19. Working rules for a coding agent

The rules for coding agents are in `COMMON_STANDARDS.md` section 9, and the one-page version for this guide is `rules-cards/HTML_CSS_RULES_CARD.md`. HTML/CSS-specific additions:

1. Identify the actual rendering and styling environment before editing configuration.
2. Reuse established components and tokens when they fit.
3. Keep semantics, accessible names, keyboard behavior, and state intact when changing appearance.
4. Do not resolve a styling conflict by escalating specificity, hiding overflow, or adding `!important` without understanding the cause.
5. Do not remove labels, focus indicators, error states, or accessibility assertions to match a screenshot.
6. Test the rendered interface at the relevant sizes and states, in light and dark themes where the project has both, not only the source syntax.

## 20. Definition of done

The shared definition of done in `COMMON_STANDARDS.md` section 10 is met, and:

- [ ] The correct source files, generated output, and framework syntax are covered by the chosen checks.
- [ ] Markup expresses useful structure, controls, names, and relationships.
- [ ] Layout works with narrow screens, enlarged text, long content, and relevant states.
- [ ] Keyboard focus, contrast, input labels, error recovery, and user preferences were checked.
- [ ] CSS ownership, naming, tokens, and cascade remain understandable.
- [ ] Specificity and nesting warnings were reviewed without gaming the metrics.
- [ ] Production assets and dynamic/utility classes behave as intended.

## Sources and research notes

Primary standards, official project documentation, browser-vendor documentation, and maintainer references were reviewed for this edition. Numerical source-size targets and architectural recommendations are this guide's editorial policy. Recheck tool compatibility and browser support when adopting it.

**Edition verification (1.5):** See `CHANGES_AND_TEST_FINDINGS_v1.5.md` for the commands, environments, results, and coverage limits.

### HTML, semantics, and rendered behavior

- **H01:** HTML-validate, [Getting started](https://html-validate.org/usage/).
- **H02:** HTML-validate, [Configuration presets](https://html-validate.org/rules/presets.html).
- **H03:** Nu Html Checker, [Command-line manual](https://validator.github.io/validator/docs/vnu.1.html).
- **H04:** HTMLHint maintainers, [Getting started](https://www.htmlhint.com/getting-started/).
- **H05:** HTML-validate, [Vue integration and transformer example](https://html-validate.org/frameworks/vue.html).
- **H06:** HTML-validate, [CLI](https://html-validate.org/usage/cli.html).
- **H07:** WHATWG, [Document element and metadata](https://html.spec.whatwg.org/dev/semantics.html).
- **H08:** W3C WAI, [Headings](https://www.w3.org/WAI/tutorials/page-structure/headings/).
- **H09:** W3C WAI, [Page structure](https://www.w3.org/WAI/tutorials/page-structure/).
- **H10:** W3C WAI, [Tables](https://www.w3.org/WAI/tutorials/tables/).
- **H11:** WHATWG, [Form elements](https://html.spec.whatwg.org/dev/form-elements.html).
- **H12:** W3C WAI APG, [Read me first](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/).
- **H13:** WHATWG, [Interactive elements](https://html.spec.whatwg.org/dev/interactive-elements.html).
- **H14:** W3C WAI, [Labeling controls](https://www.w3.org/WAI/tutorials/forms/labels/).
- **H15:** W3C WAI, [Form instructions](https://www.w3.org/WAI/tutorials/forms/instructions/).
- **H16:** W3C WAI, [Validating input](https://www.w3.org/WAI/tutorials/forms/validation/).
- **H17:** W3C WAI, [User notifications](https://www.w3.org/WAI/tutorials/forms/notifications/).
- **H18:** W3C WAI, [Images](https://www.w3.org/WAI/tutorials/images/).
- **H19:** WHATWG, [Images](https://html.spec.whatwg.org/dev/images.html).
- **H20:** Google web.dev, [Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading).
- **H21:** OWASP, [Cross-site scripting prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).
- **H22:** Google Search Central, [SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
- **H23:** W3C WAI, [Evaluating accessibility](https://www.w3.org/WAI/test-evaluate/).
- **H24:** Playwright, [Accessibility testing](https://playwright.dev/docs/accessibility-testing).
- **H25:** W3C WAI, [Understanding reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

### CSS and tooling

- **C01:** Stylelint, [Getting started](https://stylelint.io/user-guide/get-started/).
- **C02:** Stylelint, [Tool responsibilities](https://stylelint.io/).
- **C03:** Number not used.
- **C04:** Stylelint, [Migration to 15](https://stylelint.io/migration-guide/to-15/).
- **C05:** Stylelint, [Migration to 16](https://stylelint.io/migration-guide/to-16/).
- **C06:** Biome, [Configuration reference](https://biomejs.dev/reference/configuration/).
- **C07:** Biome, [Language support](https://biomejs.dev/introduction/language-support/).
- **C08:** Stylelint, [Custom syntax](https://stylelint.io/user-guide/options/#customsyntax).
- **C09:** Tailwind CSS, [Compatibility](https://tailwindcss.com/docs/compatibility).
- **C10:** Tailwind CSS, [Detecting classes](https://tailwindcss.com/docs/detecting-classes-in-source-files).
- **C11:** Stylelint maintainers, [Standard configuration](https://github.com/stylelint/stylelint-config-standard).
- **C12:** Stylelint, [Class-name patterns](https://stylelint.io/user-guide/rules/selector-class-pattern/).
- **C13:** Stylelint, [Configuration and suppression reporting](https://stylelint.io/user-guide/configure/).
- **C14:** Stylelint, [Nesting-depth rule](https://stylelint.io/user-guide/rules/max-nesting-depth/).
- **C15:** Stylelint, [CLI](https://stylelint.io/user-guide/cli/).
- **C16:** BEM, [Naming conventions](https://en.bem.info/methodology/naming-convention/).
- **C17:** CSS Modules maintainers, [Documentation](https://github.com/css-modules/css-modules).
- **C18:** MDN, [Specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity).
- **C19:** MDN, [Cascade layers](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Cascade_layers).
- **C20:** MDN, [Native nesting](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Nesting/Using).
- **C21:** Google web.dev, [Responsive design basics](https://web.dev/articles/responsive-web-design-basics).
- **C22:** MDN, [Container size and style queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_size_and_style_queries).
- **C23:** MDN, [Logical properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Logical_properties_and_values).
- **C24:** MDN, [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion).
- **C25:** MDN, [Forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/forced-colors).
- **C26:** Stylelint, [Selector specificity budget](https://stylelint.io/user-guide/rules/selector-max-specificity/).
- **C27:** Google web.dev, [CSS animation performance](https://web.dev/articles/animations-guide).
- **C28:** Google web.dev, [Web-font optimization](https://web.dev/learn/performance/optimize-web-fonts).
- **P01:** Prettier, [Options and HTML whitespace sensitivity](https://prettier.io/docs/options.html).

### Accessibility criteria

- **A01:** W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- **A02:** W3C WAI, [Text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum).
- **A03:** W3C WAI, [Non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast).
- **A04:** W3C WAI, [Target size minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum).
- **A05:** W3C WAI, [Focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).
- **A06:** W3C WAI, [Resize text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html).

Toolchain, line-ending, and CI references are listed in `COMMON_STANDARDS.md`.
