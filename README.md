# Lazy Pickpocket

A Torn userscript for the Pickpocketing crime. It combines:

- **Colors** (from Jarvis, with the community's tier data): every target is colored by how good it is for your skill.
- **A Lazy Pick button** (idea from Lazy Crimes, in Torn's own button style): one tap hits the best target for you.

One tap on Lazy Pick = one pickpocket. It never clicks by itself, and it never makes sounds or alerts (Torn's rules forbid scripts that "generate alerts").

Install link: **https://scripts.lazer.fyi/lazy-pickpocket** (also listed on https://lazer.fyi).

## What you see

- **After each name**, e.g. `(250 · best · ✓ · +0.05 skill)`:
  - the difficulty level
  - the verdict (best, easy, too easy, skip)
  - **✓** for a combo the community rates highly (e.g. a Walking Elderly man, or a Sex worker On Phone)
  - **★ unique** when Torn shows unique-outcome stars on the target
  - **picked** or **lost** after the target is gone
  - the **skill you gained** on that target
- **Name color** shows the tier against your skill. Dark green = your top tier (best XP), light green = easy, pale = too easy, red = too hard.
- **Body type or activity in red** marks a combination that usually fails (e.g. a Muscular Thug or a Walking Businesswoman). Police officers and Mobsters are always "skip".
- **The Pickpocket button background** shows the overall verdict.
- **A blue outline** marks the target Lazy Pick will hit next. Hover over the button on PC to see its name.
- **A purple ring** marks unique-outcome targets. **A green ring** marks Cyclists.
- **Lazy Pick fades out** when nothing is worth hitting or you're short on nerve.

## Settings (the box under the title bar)

Click its title line or ⚙ to minimize it. It remembers whether it was open.

- **Show:** colors, unique stars (Lazy Pick also prefers starred targets), Cyclist ring, skill gain on rows.
- **Lazy picks:**
  - Min/Max level dims targets outside the range.
  - Most profit first needs another script that writes values onto the page.
  - Lock "skip" targets blocks Torn's Pickpocket button on those rows until you tap 🔒.
  - Big Lazy Pick button at bottom is easier to tap on a phone.
- **Merit hunt:**
  - Slim Pickings: only Skinny targets, with a streak counter.
  - Pig Rustler: Lazy Pick goes for a running police officer first.
- **Dim these builds:** pick body types to skip.
- **Stats (this browser only):** tries, success rate, cash, average skill gain per target and per target + activity, items found, and merit counters. Stats has its own minimize line and a two-tap reset.

Settings, stats and nerve labels are saved separately in each browser (PC and PDA each keep their own). Nothing is sent anywhere, except your own API key to api.torn.com if you choose to add one.

## How Lazy Pick chooses

1. It skips:
   - targets whose Pickpocket button is greyed out, picked or lost
   - dimmed targets
   - "skip" targets
   - targets with under 3 seconds left
2. It takes the best target left, in this order:
   1. merit target (Pig Rustler mode)
   2. verdict (best, then easy, then too easy)
   3. unique star (if that setting is on)
   4. ✓ combo
   5. most profit (if that setting is on)
   6. highest on Torn's list

## Items page: nerve labels

On your Items page, every alcohol plus Cannabis and LSD shows how much nerve it gives, and how much your whole stack gives:

- `Bottle of Beer x907 +1 N each · 907 N total`
- `Cannabis x58 +8–12 N each · 464–696 N total`

How the numbers work:

- Each label starts at the base value from the official Torn wiki.
- After you drink or smoke one, the script reads Torn's "You gain N nerve" message. From then on that item's label shows what **you** actually got, which includes all your boosts. Hover over a label to see where its number came from.
- **No API key is needed.** If you want first-time labels to include your faction (Voracity), company and book alcohol boosts, open "Nerve labels" above the item list and add a Torn API key. Minimal access is enough. The key stays in your browser and is only sent to api.torn.com, at most once an hour. Remove it any time.

If TornTools' "Alcohol Nerve" is on, turn it off, or you get two labels.

## Install on PC (Tampermonkey)

1. Open https://scripts.lazer.fyi/lazy-pickpocket.user.js. Tampermonkey shows an Install page. Click **Install**.
2. Go to Crimes → Pickpocketing.

Tampermonkey checks the same link for updates.

## Install on Torn PDA

1. PDA → Settings → Advanced Browser Settings → User scripts → Manage scripts.
2. Add a new script and paste the code from the install link. Set injection time to End and save.
3. Open Crimes → Pickpocketing.

## Don't run alongside

Turn off other pickpocket scripts (**Pickpocket J.A.R.V.I.S.**, Lazy Crimes' pickpocket button, the TornTools pickpocketing filter). Otherwise you get two sets of colors and two one-click buttons.

## Where the data comes from

The tiers, avoid rules and ✓ combos follow what the community scripts and guides agree on (checked 11-28-2026):

- TornTools' pickpocketing filter
- Korbrm's and Galaaz86's pickpocketing color scripts
- the Faction Training Playbook pickpocketing chart

## For developers

- Source lives in `src/`:
  - `pickpocket-rules.js` and `pickpocket-stats.js` are pure and tested.
  - `page-*.js` and `page.js` handle the page.
- `dist/` is generated by `npm run build`, so never edit it by hand. Commit the rebuilt `dist/` with each change, because CI fails if it is stale.
- scripts.lazer.fyi serves `dist/lazy-pickpocket.user.js` from this repo's `main` branch, so merging to `main` releases it. Bump `version` in `package.json` with each release so Tampermonkey sees the update.
- `npm run check`: format check, lint (zero warnings), tests, build.
- Standards: `docs/engineering/` (see `PROJECT_STANDARDS.md`).
