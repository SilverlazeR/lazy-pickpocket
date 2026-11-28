# HTML and CSS Rules Card

Read with `SHARED_RULES_CARD.md`. Full detail: `HTML_CSS_STANDARDS.md` (section numbers in brackets).

## Check command

```sh
npm run check
```

Runs the format check, HTML lint, and CSS lint. Then look at the rendered page: linting the source does not prove the page works. [3, 17]

## HTML

- Every page has a doctype, `lang`, UTF-8 charset, a viewport meta that allows zoom, and a meaningful `<title>`. [4]
- Use elements for what they mean: `main`, `nav`, `header`, `footer`, headings in order, lists, tables for tabular data. `div` only when nothing else fits. [4]
- Links navigate (`<a href>`); buttons act (`<button type="button">` or `type="submit"`). No click handlers on `div` or `span`. [5]
- Every control has an accessible name, works from the keyboard, and shows visible focus. [5]
- Prefer native elements (`button`, `details`, `dialog`) over ARIA. An ARIA role does not add keyboard behavior. [5]
- Every input has a visible `<label>`. A placeholder is not a label. Connect help and error text to the control. [6]
- Images have `alt` text that fits their purpose (`alt=""` when decorative) and `width`/`height`. [8]
- Never build HTML from strings containing user input; use text insertion or the framework's escaping. [14]

## CSS

- Class names are kebab-case with BEM-style parts: `.team-card`, `.team-card__title`, `.team-card--featured`. [9]
- Style with classes, not IDs. Keep specificity low; fix the cause of a conflict instead of adding specificity or `!important`. [11]
- Use the project's design tokens (custom properties) for colors, spacing, and type. Do not add one-off values that bypass the scale. [11]
- Nest at most two levels. Native nesting does not join names: write `.card__title`, not `&__title`. [11]
- Layout with flexbox, grid, and `gap`; avoid fixed heights on text containers; let content wrap. [12]
- Use `rem`/`em` for sizes that should follow text, logical properties (`margin-inline`, `padding-block`) for spacing. [12]
- Animate specific properties, never `transition: all`. Respect `prefers-reduced-motion`. [7, 16]
- If the product has light and dark themes, switch token values, not component rules, and check both. [11]

## Accessibility baseline (WCAG 2.2 AA)

- Text contrast at least 4.5:1 (3:1 for large text); controls and meaningful graphics 3:1. [7]
- Pointer targets at least 24 by 24 CSS pixels. [7]
- Works at 320 CSS pixels wide and with text enlarged to 200%. [7]
- Never remove a focus outline without a tested replacement. Do not rely on color alone. [7]

## Do not

- Remove labels, focus indicators, or error states to match a screenshot.
- Hide overflow on the whole page to cover a layout bug.
- Rename a class or ID other code depends on without checking its users. [9]
