# Lazy Pickpocket

A Torn userscript for the Pickpocketing crime, plus nerve labels on the Items page.

- **Colors** (from Jarvis, with the community's tier data): every pickpocket target is colored by how good it is for your skill.
- **A Lazy Pick button** (idea from Lazy Crimes, in Torn's own button style): one tap hits the best target for you.
- **Nerve labels** on the Items page: how much nerve each alcohol, Cannabis and LSD gives.

One tap on Lazy Pick = one pickpocket. It never clicks by itself, and it never makes sounds or alerts (Torn's rules forbid scripts that "generate alerts").

Install page: **https://scripts.lazer.fyi/lazy-pickpocket** (also listed on https://lazer.fyi). What changed in each version: [CHANGELOG.md](CHANGELOG.md).

## Install

The script file is **https://scripts.lazer.fyi/lazy-pickpocket.user.js**.

### PC: Tampermonkey, Violentmonkey or Greasemonkey

1. Open the script link. Your script manager shows an Install page. Click **Install**.
2. Go to Crimes → Pickpocketing.

Your manager checks the same link for updates. To update right away, use its "check for updates" button.

### Torn PDA (phone)

1. PDA → Settings → Advanced Browser Settings → User scripts → Manage scripts.
2. Add a new script and paste the code from the script link. Set injection time to End and save.
3. Open Crimes → Pickpocketing.

To update on PDA, paste the new code over the old script.

### Don't run alongside

Turn these off, or you get two sets of labels:

- **Pickpocket J.A.R.V.I.S.**
- Lazy Crimes' pickpocket button
- TornTools' pickpocketing filter
- TornTools' "Alcohol Nerve" (TornTools settings → Items)

## Pickpocket page

### What you see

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

### Settings (the box under the title bar)

Click its title line or ⚙ to minimize it. It remembers whether it was open.

- **Show:** colors, unique stars (Lazy Pick also prefers starred targets), Cyclist ring, skill gain on rows.
- **Lazy Pick:**
  - Min/Max level dims targets outside the range.
  - Most profit first needs another script that writes values onto the page.
  - Lock "skip" targets blocks Torn's Pickpocket button on those rows until you tap 🔒.
  - Big Lazy Pick button at bottom is easier to tap on a phone.
- **Merit hunt:**
  - Slim Pickings: only Skinny targets, with a streak counter.
  - Pig Rustler: Lazy Pick goes for a running police officer first.
- **Dim these builds:** pick body types to skip.
- **Items page nerve labels:** shows whether an API key is saved, with **Remove API key** and **Show key box on Items page** buttons.
- **Stats (this browser only):** tries, success rate, cash, average skill gain per target and per target + activity, items found, and merit counters. Stats has its own minimize line and a two-tap reset.

### How Lazy Pick chooses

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

Every alcohol, plus Cannabis and LSD, shows how much nerve it gives, and how much your whole stack gives:

- `Bottle of Beer x907 +1 N each · 907 N total`
- `Cannabis x58 +8–12 N each · 464–696 N total`

How the numbers work:

1. Each label starts at the base value from the official Torn wiki.
2. After you drink or smoke one, the script reads Torn's "You gain N nerve" message. From then on that item's label shows what **you** actually got, which includes all your boosts.
3. Hover over a label to see which of these it is using.

## Optional API key

**You never need a key.** The labels and everything on the pickpocket page work without one.

A key adds one thing: first-time alcohol labels include your faction (Voracity), company and book boosts, before you have used that drink.

### Adding a key

On the Items page, a box above your items asks for an optional key. It has two buttons:

- **Save key:** paste a key with **Minimal** access and save. The box disappears.
- **No thanks:** the box disappears and doesn't come back.

**Torn PDA:** the box also has **Use my Torn PDA key**, which uses the key you already gave PDA. You don't have to paste anything. PDA only fills in its key if you press that button.

### How your key is used

Torn asks every tool to show this wherever you enter a key:

| Data storage | Data sharing | Purpose of use                                   | Key storage & sharing                        | Key access level                             |
| ------------ | ------------ | ------------------------------------------------ | -------------------------------------------- | -------------------------------------------- |
| Only locally | Nobody       | Show your alcohol nerve boosts on the Items page | Stored locally in this browser, never shared | Minimal (only the "perks" selection is read) |

Details:

- **What it sends:** the key goes only to Torn's own API (`api.torn.com/v2/user/perks`). It travels in the request header, never in a web address.
- **How often:** at most once an hour. Errors are also remembered for an hour, so a broken API isn't asked again and again.
- **If Torn rejects the key** (incorrect, paused, disabled, owner inactive or in federal jail, or access too low), the script removes it straight away, as Torn asks tools to, and shows the box again with Torn's reason.

### Removing your key or bringing the box back

You don't have to uninstall anything. Any of these work:

- **Pickpocket page:** settings → **Items page nerve labels** → **Remove API key** or **Show key box on Items page**.
- **Script manager menu** (Tampermonkey or Violentmonkey): click the manager's icon while on Torn, then **Remove my API key** or **Show the API key box on the Items page**. Greasemonkey and Torn PDA don't have this menu, so use the settings buttons instead.
- **Items page:** when the box is shown and a key is saved, it has a **Remove key** button.

## Privacy and Torn's rules

- **Stored in your browser only, per browser** (PC and PDA each keep their own): settings, stats, learned nerve values and the optional key. Nothing is sent anywhere except the optional key to Torn's API.
- **Clicking:** one click = one action. It never clicks on its own, never loads other pages, and never runs while the page is in the background.
- **No sounds, pop-ups or notifications.**
- The full source is public in this repository.

## Troubleshooting

- **Nothing shows on the pickpocket page:**
  1. Check the script is turned on in your manager.
  2. Check you are on `page.php?sid=crimes#/pickpocketing` and have reloaded.
  3. Turn off other pickpocket scripts.
- **Two labels on each target or drink:** another script is doing the same job. See [Don't run alongside](#dont-run-alongside).
- **A nerve label looks wrong:** use one of that item. The label switches to what you actually got. Hover over the label to see where its number comes from.
- **The key box keeps coming back:** Torn rejected the key, and the box shows the reason. Add a new Minimal key or press No thanks.
- **Stats are empty:** stats record attempts made with the script running, in that browser only. Check "Record attempts" is ticked in Stats.

## Where the data comes from (checked 11-28-2026)

- **Pickpocket tiers, avoid rules and ✓ combos:** what these community sources agree on:
  - TornTools' pickpocketing filter
  - Korbrm's and Galaaz86's pickpocketing color scripts
  - the Faction Training Playbook pickpocketing chart
- **Nerve values:** the official Torn wiki (Alcohol and Drug pages). Cannabis was raised to 8–12 nerve in 2023.

## For developers

- Source lives in `src/`:
  - `pickpocket-rules.js`, `pickpocket-stats.js` and `nerve-items.js` are pure and tested.
  - `api-key-store.js` handles the optional key.
  - `page-*.js`, `items-page.js` and `page.js` handle the pages.
- `dist/` is generated by `npm run build`, so never edit it by hand. Commit the rebuilt `dist/` with each change, because CI fails if it is stale.
- scripts.lazer.fyi serves `dist/lazy-pickpocket.user.js` from this repo's `main` branch, so merging to `main` releases it within about 5 minutes. Bump `version` in `package.json` and add a CHANGELOG entry with each release.
- The built file must keep the exact text `'###PDA-APIKEY###'`, because Torn PDA swaps it for the player's key. A test checks this.
- `npm run check`: format check, lint (zero warnings), tests, build.
- Standards: `docs/engineering/` (see `PROJECT_STANDARDS.md`).
