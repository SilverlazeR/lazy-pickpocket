# Changelog

Dates are month-day-year.

## 1.4.0 (11-28-2026)

- **API key box:**
  - **Save key** and **No thanks** both hide the box for good.
  - Torn's required "how your key is used" table is shown next to the key field.
- **Removing the key** no longer means uninstalling. Three ways:
  - pickpocket settings → Items page nerve labels
  - the Tampermonkey or Violentmonkey menu
  - the box on the Items page
- **Torn PDA:** a **Use my Torn PDA key** button, so there's nothing to paste.
- **Rejected keys:** if Torn refuses the key, it is removed straight away (as Torn asks) and the box comes back with the reason.
- **API errors** are remembered for an hour instead of retried on every page load.
- **Docs:** a full README covering every script manager, the key, privacy, Torn's rules and troubleshooting.

## 1.3.0 (11-28-2026)

- **Items page nerve labels** for every alcohol, Cannabis and LSD, per item and for your whole stack.
  - Labels start at the wiki value and learn what you actually got from Torn's "You gain N nerve" message.
  - Optional API key adds faction, company and book alcohol boosts.

## 1.2.0 (11-28-2026)

- **Tier data:** the community data (Classy lady, Mobster, Cyclist from skill 80, always skip police and mobsters, ✓ combos).
- **Unique stars and merit modes:** unique-star highlight, plus Slim Pickings and Pig Rustler modes.
- **Stats:** skill gain on rows, and per-target stats.
- **Timers and safety:**
  - picked and lost labels
  - targets with under 3 seconds left are skipped
  - lock on "skip" targets
  - Cyclist ring
  - build filter
- **Settings box** can be minimized.
- **Button:** now Torn's own style, named **Lazy Pick** (no more pink LAZY pill).

## 1.1.0 (11-28-2026)

- Hosted at scripts.lazer.fyi with auto-update. Coding standards, tests and CI added.

## 1.0.0 (11-28-2026)

- First version: Jarvis-style colors plus a one-click LAZY button.
