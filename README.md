# Between Us


**Why it exists:** most evenings stay on the surface. Even people who like each other talk about work and plans, and never find out what the other person really thinks or remembers. Between Us gives them permission to ask. The question comes from the card, so nobody has to be brave and nobody is prying. It's an invitation, not a game to win.

A deck-of-questions card game, played in the browser. No build step — the source is a
handful of plain HTML/CSS/JS files, opened directly.

## Play online

| Play | File | Build profile | Purpose |
|---|---|---|---|
| [▶ Play](https://corvuno.github.io/BetweenUs/between-us.html) | `between-us.html` | `public` | **Main version.** What you hand someone by default. |
| [▶ Play](https://corvuno.github.io/BetweenUs/between-us.html?profile=work) | `between-us-work.html` | `work` | Workplace-safe version — no adult content reachable. Redirects to `between-us.html?profile=work`. |
| [▶ Play](https://corvuno.github.io/BetweenUs/between-us.html?profile=editor) | `between-us-dev.html` | `editor` | Development build — everything on by default, dev conveniences on. Redirects to `between-us.html?profile=editor`. |
| [▶ Play](https://corvuno.github.io/BetweenUs/between-us-classic.html) | `between-us-classic.html` | — | **Classic edition** (v5.2.2, 668 cards) — the old app and its original questions, from before the restart. Kept as-is for showing how it used to be; it keeps its own saved favourites/session, separate from the main version. |
| [▶ Play](https://corvuno.github.io/BetweenUs/between-us-first.html) | `between-us-first.html` | — | **First version** — the very first Between Us: 60 dating questions in five levels (Warm, Deep, Raw, Edge, Playful). Kept as-is, to show where it started. |

The **Play** links open the live game on GitHub Pages. (Clicking a filename on GitHub shows
the source instead — that's why plain filename links don't launch it.)

[**▶ Open Between Us**](https://corvuno.github.io/BetweenUs/) — the site root redirects to the main version.

The main, work and dev versions each pick up their own last game. Saved games are shared between main
and dev; the work version keeps its own. Favourites are shared by all three, but the work
version doesn't show the After Dark ones.

Hand out whichever URL you want — each one still always opens the same version, nobody has
to pick anything. `between-us-work.html`/`between-us-dev.html` are only kept around as
one-line redirects, for anyone with the old link bookmarked.

### Install it as an app

Open the **Play** link of the version you want in Chrome/Edge (Android or PC) and choose **Install** (or **Add to
Home screen**); on iPhone use Safari's Share → **Add to Home Screen**. It then opens full-window,
with no browser around it, and works offline. Whenever there's a connection it loads the newest
version from the site, so a change that lands on `main` shows up on the next open — no release
needed. The pieces: `manifest.webmanifest` (name, colours, icons; the work and dev versions have
their own, so an icon made from one opens that version), `sw.js` (the offline copy and
the always-fresh loading), `icons/` ("The spark, kept" — a standing card with the spark in it).
The downloadable single-file builds skip all of this; they're plain offline files.

**A note on the work profile's safety lock:** it's a courtesy default, not a security
boundary. Since the profile now comes from `?profile=` in the URL, anyone who edits the
address bar can switch away from the workplace-safe version themselves. If that matters for
where you're handing this out, say so — this can be revisited.

## File layout

```
between-us.html    the one real shell — head/body markup, picks its profile from ?profile=
between-us-work.html   1-line redirect to between-us.html?profile=work, for old links
between-us-dev.html     1-line redirect to between-us.html?profile=editor, for old links
styles.css          all CSS
fonts/              the app's letters, so they are there offline and from the first moment
questions.js          the question deck (content only, no app logic)
categories.js         the deck's structure: categories, chapters and their lookups (colors, depth, labels)
config.js             build profile, presets, helpers and other app settings
frame.js              the drawings: the card's frame, the logo, the signs, the counter's stones
state.js              the app's mutable, cross-cutting state
deck.js               filtering, shuffling, building and advancing through the deck
card.js               what lies on the table now, and why; Twist
library.js            favourites: loading and keeping them
session.js            the session log and save/restore
selection.js          category/preset selection
files.js              a game as a file, and Start over
motion.js             how things move on the table
press.js              marks what is being pressed, so it lights at the touch
screen.js             the card screen: sizes, faces, the words round the card, the note
spotlight.js          Spotlight, and what turning a phone does
sheet.js              the sheet that slides up, and the way between its pages
deck-sheet.js         The Deck
menu-sheet.js         the Menu, Played, Saved games, Favourites, Ways to play
ui.js                 presses, swipes, keys, the back button, and how the app starts; loads last
```

`between-us.html` and `styles.css` are each a single real file — there is no generated copy
to keep in sync, and no body markup duplicated between profiles. `questions.js` and the other
`*.js` files load as separate `<script>` tags, in the dependency order listed above
(each one relies on globals the ones before it declare); edit any of them once and every
profile picks it up immediately.

`config.js` reads the profile from the URL (`new URLSearchParams(location.search).get('profile')`,
falling back to `"public"`) and applies the matching block from the `PROFILES` object defined
at its top (shuffle, adult-content locking, spice, backup category, etc.). To
fine-tune a version, edit its block in `PROFILES`; to change what every version shares, edit
whichever file owns that behavior.

Note: because the app is split across files, `between-us.html` is no longer a single file
you can hand someone to double-click and play offline — you'd need the whole folder, or the
hosted GitHub Pages link. The **Play** links above are unaffected — see below for producing
an offline single file when you need one.

### Building a single-file copy

When you do want one file to hand someone directly:

```
node scripts/build-single-file.mjs public   # -> dist/between-us.html
node scripts/build-single-file.mjs work      # -> dist/between-us-work.html
node scripts/build-single-file.mjs dev        # -> dist/between-us-dev.html
node scripts/build-single-file.mjs all         # all three
```

It inlines `styles.css`, `questions.js`, and the app's other scripts into `between-us.html`, baking
in the chosen profile as a script tag (there's no URL to read `?profile=` from once it's a
local file). `dist/` is untracked (see `.gitignore`) — the build is disposable, rebuilt on
demand, never a copy you keep in sync by hand.

Or build it on GitHub without a local checkout: **Actions → "Build single-file version" →
Run workflow**, pick a profile, then download the `between-us-single-file` artifact from
the finished run.

## Questions

The card text lives in [`questions.js`](questions.js). The editorial record around it —
bench, house style, change log — is in [`questions/`](questions/); see
[`questions/between-us-deck.md`](questions/between-us-deck.md).

### What makes a card a Between Us card

Plenty of decks ask about sex, family and regret — the subject matter isn't what makes one
recognisable. What this deck does, at its best, is **reveal a pattern or expose a
contradiction**: the gap between who someone thinks they are and what they actually do.
*"You tell yourself you have a type. Who do you actually keep ending up with?"* is the
house voice. You answer it and find something out about yourself on the way.

The rules that follow from that:

- **Story cards anchor on the pivot, not the topic** — name the moment something turned,
  and you get the anecdote *and* the reason it stuck.
- **One question per card.** A second question doesn't deepen the first, it replaces it.
- **A second clause earns its place only if it changes the answer.**
- **Don't hand the player the category** — listing the kind of answer you expect narrows
  the answer to that list.
- **Every card is answerable by someone who has no story to tell.**
- **Twelve cards per category, always** — 35 categories, 420 cards. Cards are swapped, not
  added; a new category comes in whole, with its twelve.

The full version, with the lens list used to audit a category, is in
[`questions/between-us-deck.md`](questions/between-us-deck.md#house-style--how-a-card-is-built).

## Updating

App and settings changes go in the `*.js` files, `styles.css`, or `questions.js`
once — every profile picks them up automatically, since there's only one shell and one copy
of each file.
`between-us-work.html` and `between-us-dev.html` should never need touching; they're
redirects, not copies.


What that means for the design: the phone is the host. It sets the mood and then steps back, and the question is the guest of honour. It should feel like a beautiful object you're glad to bring out, never like an app with settings. It should be calm and warm, because attention belongs to the people at the table.
