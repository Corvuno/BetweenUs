# Kept drawings and code

What the app does and why is in its live files: the code and tests, `design/`, the files in
`.claude/keeper/`, and the backlog. A finished round leaves nothing here; what it settled goes into
those files, and its mockups stay in git history and on the branch `archive/keeper-mockups`.

This folder holds only material a live file or a backlog item still builds from:

- `2026-10-31-category-lines-r1/`: The Deck with each category as a small card face, two across on
  a phone. It works but takes too much room for The Deck as it is; the parked backlog item for that
  look builds from these pages.
- `2026-11-05-margin-corners/corner-mechanism.patch`: code that pulls the card's corner marks into
  the margin. `design/card-question-width.md` says when it helps and when it doesn't.
- `2026-11-14-card-back-r8/`: the source drawings of the card back used on the end-of-hand list and
  message (`design/card-face.md`).
- `title-bar-r1/`, `title-bar-r2/`: drawings of a bolder bar under the name (`design/title-bar.md`).

To bring a finished round back: `git fetch origin archive/keeper-mockups` and then
`git checkout origin/archive/keeper-mockups -- .claude/keeper/agreements/<folder>`, or take it from
git history.
