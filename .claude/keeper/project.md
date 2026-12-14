# The Keeper — Between Us

What is particular to this product. What the Keeper is and how it works is generic and lives in
`.claude/skills/keeper/`.

## The areas

**A) The deck**: questions, categories and chapters. The user approves the exact words of every
card. Notes: `cards.md`, `taste.md`; `panel.md` for the card panel.

**B) Looks**: colours, lines, type, layout, card faces, animation. How the app is designed,
where every design starts, is `DESIGN.md`, with `PRODUCT.md` beside it for Impeccable. Every design brief opens with
`vision.md`, "Why it exists", and walks through a night with the game moment by moment.
Notes: `look.md`,
the pictures in `.claude/keeper/references/` (start with `way-of-seeing.html`, each picture shown beside what is seen in it; open it in a browser, since the text alone loses what it is for), `DESIGN-SYSTEM.md` for the named values and the
file in `design/` for the screen being changed. Every design job goes to the `designer` agent; the
product's style skill, which it always loads, is `art-deco` (`.claude/skills/art-deco/`: Deco craft in general; what Between Us wants from it is `DESIGN.md`). Placement, form, size and colour are yours to
decide and show; the builder builds only from the design the user chose.

**C) How the app works**: behaviour, screens, flows, settings, profiles, saving, offline. Options
in plain language with what each costs; the user decides.

They pull on each other: a new or changed category or chapter (A) changes the selection screens
(C) and what "Draw" plays by default, and needs a colour and a place (B). A looks change (B) can
move or hide a control (C).

## What else to read, and when

- Every session: `baseline.md`, how card, design and animation work runs on this product.

- Any design or wording work: `DESIGN.md`, `look.md`, and `vision.md` ("The screen, on every
  device").
- Any card work: `cards.md` and `taste.md`.
- Any build: `build-rules.md`, which has a part for each area, and `CHECKS.md`.
- What is already settled about a part of the app: its file in `design/`, the code and tests, and
  its backlog item. `.claude/keeper/agreements/` holds only drawings and code a live file still
  builds from; finished rounds are in git history and on the branch `archive/keeper-mockups`.

## The backlog

GitHub Issues: https://github.com/Corvuno/BetweenUs/issues. One issue is one item. Use the
GitHub tools; search with `gh api -X GET search/issues` (the query needs `is:issue`).

- **Status** is one label per open issue: `Refine`, `Next`, `Building now`, `Parked`. Done is
  closed as completed; dropped is closed as not planned.
- **Order of Next**: `Top` items first, then oldest number first; `Fill` items (scheduled jobs)
  last, and only when there is free room.
- **The board** is the user's GitHub project. Sessions never touch it: they change labels and
  open or closed, and `.github/workflows/backlog-board.yml` moves the cards within about fifteen
  minutes (it needs the repo secret `BOARD_TOKEN`).
- **The user's own items**: an open issue with no status label is a new wish. Give it a label,
  keep the user's words at the top and write your take and what is open under them. An issue
  the user closed is never reopened without asking.
- **The user's comments** get the label `Owner comment` automatically. Read each as a chat
  message, act on it, answer on the item in a line or two, remove the label.
- **Moved to Ready by the user**: write the answers from the comments into the item; anything
  still open sends it back to `Refine` with the question.
- **Commits** name their item: `Backlog: #12`, `Fixes #12` in the commit that finishes it, or
  `No issue: <why>` (`.githooks/commit-msg`; never `--no-verify`). The `?v=` values and the
  release-notes file don't count as shared files between builds.
