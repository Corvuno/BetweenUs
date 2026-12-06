# Category lines in The Deck

Every category on an open chapter's face carries its own line (`.cat-line`, the category's `desc` from
`categories.js`, word for word), under its name. Always shown, phone sheet and docked panel alike: there is no hold,
no switch and no hint.
- **A category** (`.toggle-btn`): a line along its top in its own colour (a faint 1px line while it is off; a lit 2px line,
  dark-colour-light-colour-dark, while it is on, eased over `--pick-ease` .2s), then its name (Jost 500, caps, `--fs-1`,
  `--track-1`; `--stone` off; its word colour `--tc` and 600 on), then its line (Bodoni Moda italic, `--fs-3`, firmed
  with a .22px stroke; `--stone` off, `--sand` on). The lit line stops 12px short of the column's edge. Never smaller than the
  chapter line next to it. Colbert and The 36 under Fixed Sets are built the same way.
- **Two equal columns** (`.chapter-panel`, `gap:16px 18px`) on every width, the card's own width on the panel. A
  category is a name over its line, two lines at most on a phone.
- **No hover `title`** on a category. A long press picks like any press; the browser's own menu is held back on a
  category (`contextmenu` in `selection.js`).
- **An open chapter is never cut off:** `.chapter-group.open{max-height:none}` (the closed cap of 30rem stays for the
  fade-out of a hidden chapter).
- Instant under `prefers-reduced-motion`.
