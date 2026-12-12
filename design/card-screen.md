# The card screen

Everything on the main screen sits in one grid (`.app`) placed by named areas, on one sheet drawn by
`.app::before`: `--surface`, rounded on every corner (`--plane-r`), `--sheet-in` in from the screen's
edges, with a hairline outline (`--border`). Its top edge runs through the middle of the title, so the
title stands on the edge, and the outline opens round the title, 14px clear each side. `placeSheet` in
`ui.js` measures the title's place and width into `--sheet-top` and `--title-gap` (on resize, when the
fonts load and when the grid changes size).
No control has a box or an outline: each is a word, as `look.md` says. The card (`--card-bg`, its own
border and shadow) stands out from the sheet. Every control keeps its own type style.

## Phone upright
- Areas, top to bottom: logo; Selected deck (`#tokLine`, left) with Menu (`#btn-menu`, right) on one
  row; the card; the hand ticker (`#ticker`, bars and count, 170px wide, centred); Spotlight (left) and
  Next card (right) on one row. Menu lives inside `#tokLine` so the two stay a pair on every layout.
- The sheet is 10px in from the sides and from the bottom edge (above the safe area). The app is at least the screen's height; the spare height is shared
  by the logo's row and the card's row (2 : 3), and the card is centred in its row, so the sheet has no
  empty strip at the bottom on a short or a tall phone. The bottom row sits `--app-pb` (30px) above the edge.
- The card keeps the phone's card scale (`--u`, 1/376 of its width) and its proportions.
- Selected deck keeps its type and underline, left-aligned; its two hairlines are not drawn.
- The word in Spotlight's place (Ways to play, Spotlight, Save) shows its hint until it has been used once, as every
  hint does: in its italic, in the room under the bottom row, so it takes no room and nothing moves when it fades.
  Spotlight, Menu and Next card are at least 44px tall.
- Next card `#btn-next`: the word in gold, Federo `--fs-2` with `--track-2` (the gold button's type), no
  bar, no fill, no hairlines. Its colour is `--bd-a` (gold, `#ddb85c` on hover with a mouse), so the
  end-of-hand colour change (`.hold-mode`, the pause colour) eases the word over `.6s` and back to gold in
  `.2s`; instant under reduced motion. Its label changes with the moment (Draw Card, Next Card, End of
  hand, Next hand, Three others); it is right-aligned to the card's edge, so only its left end moves.
- Spotlight and Menu: `.quiet-word`: Jost 500, `--fs-1`, `--track-3`, uppercase, `--stone`, `--gold` on
  hover (mouse only), press and keyboard focus (gold word with a thin gold underline, never a box).

## Phone sideways
`@media (orientation:landscape) and (max-height:500px)`, phone layout only. Three columns: a left strip,
the card, a right strip, all on one sheet 6px in from the screen's edges (the notch's safe area where it
is larger), 20px corners. The title stands inside the sheet here, so its outline stays whole.
- The card is as tall as the screen allows less 14px each side (`--card-gap`), with its real proportions,
  and never leaves a strip narrower than 160px (`--strip-min`): `--cardW` is the smaller of the two.
- Left strip: logo (the title is sized to the strip width so it stays on one line, then divider and tagline, which wraps balanced), then Selected deck (its "tap to change" on its own line, no dot) and Menu at the foot. Right
  strip: the ticker at the top, Next card in the middle, Spotlight at the foot, its hint (until used) above it, centred in the strip. Strips take the notch's
  safe area on the outer side.
- Built on the `100dvh` height, so it holds with the browser's bars shown (844x340) or hidden (844x390).
- The card uses the phone's `--u` scale here too, so every question breaks as on an upright phone and a
  long one scrolls inside the card.

## Wide screens
The computer layout (`html.pc`: see the script at the top of `between-us.html`).
- Areas: logo across the top; below, on the sheet, Selected deck with Menu under it (left), the card,
  Three / Spotlight / Twist (right); under the card one row: Back at the card's left edge, the ticker
  centred, Next card at its right edge. The sheet spans the width less `--plane-in` on
  each side, with `--plane-r` corners (`clamp(48px,5.5vw,96px)`), stops `--sheet-in` (the smaller of
  `--plane-in` and 16px) above the bottom edge and starts at the title's middle. Stacks sit `--plane-x` in from the sheet's edge, level with the card's top.
- Three, Spotlight and Twist are `.quiet-word`s at the 31px * `--k` pitch of Spotlight's own Close: icon at
  the outer edge, hint beside the word on hover and keyboard focus only, until the word has been used once (Three's goes with The Deck's Three hint, `HINTS.three`; Twist's is `HINTS.twist`). Three and Twist switch the same
  settings as The Deck and the menu (`syncSpotlightSettings`) and show "on" with an underline. Back
  (`#btn-prev`) does what a swipe right and the left arrow key do and is dimmed when there is no earlier
  card. On the phone Back, Three and Twist are hidden; in the fixed sets the stack hides with Spotlight.
- `--pcW` (the card's width) is the smaller of the window's height less everything that isn't the card
  (`--pc-chrome`: `--pc-head`, `--pc-bar` and the air and bottom edge) and the width less two stacks
  (`--pc-side`). The card's height follows its width (`aspect-ratio`), so the rows add up to the
  window; spare height is shared above and below the card's block (two `1fr` rows), and the card is the
  largest thing on it. `--k` (from `setWideScale`) scales the logo's room and the bottom row.
- The two stacks stand beside the card, on its edges: Selected deck against its left edge, Three / Ways to play / Twist against its right edge, `--ctl-gap` from it, so stacks, card and bottom row are one block. A word's hint on the right stack shows under the stack, since the card is right beside it. The stacks go on the sheet above the card (`html.pc-stack`, set beside `html.pc` at the top of `between-us.html`) only when the room beside it is too tight: under 820px across, or when keeping them beside would take more than a tenth off the card the height allows and above gives the larger card (square and tall windows). Above, they stand on the card's left and right edges the same gap above it, and the card keeps some sheet either side (`--pc-side`). Either way the spare height is shared above and below the block, so it sits in the middle of the sheet.
- The menu's panel, Played, Favourites and Ways to play open from the right, The Deck from the left: a menu
  panel on the left would open behind The Deck when it is docked. Docked (`deck-docked.md`) the app is the
  room that is left, so the plane and card ease with the body's padding.

## Before the first card
The start screen, and after Start over until a card is drawn: Ways to play (`#btnWays`, no icon)
takes Spotlight's place, same slot and style, so nothing moves when the word changes
(`body.before-first-card` swaps it with Spotlight; the icon-less word keeps Spotlight's box height
on a computer). It opens the Menu's Ways to play sheet. Its hint is the Menu's "seven ways round
the table", retired after the first tap (`HINTS.waysWord`, `hint-ways-word-taught`), on a computer
on hover. Spotlight has no ways-to-play view.

## End of a hand (phone and computer)
Save (`#btnSave`, the evening's file, the same function as Played > Download the list) takes
Spotlight's place: same slot, size and style, so nothing moves between a card and the pause. On
the phone it is the left word of the bottom row; on a computer it takes Spotlight's slot top right and shows the hint "take this evening with you" (time of
day follows the device, `renderHandSide`) on hover. The
hint retires after the first tap (`HINTS.save`, `hint-save-taught`) and returns with "Show hints
again". Change and the icon row (`#handActionsRow`) are gone; The Deck stays in the Menu and under
Selected deck. Colbert and The 36 hide Spotlight but keep Save.

## Menu
- Three groups, each under its heading, in this order: "How you play" (The Deck, Three, Twist, Intermezzo),
  "Tonight" (Start over, Save), "Yours" (Played, Favourites). Ways to play and Show hints again
  stay at the foot. On the phone a metal divider (`.menu-rule`) sits between the groups, two in all;
  the computer's panel separates them by their headings.
- Three (`#d-three` phone drawer, `#s-three` computer panel) is built like Twist's line: Three's own
  icon (the one of `#btnPick`), "Three", "pick one of three", On / Off at the right. A tap flips
  `#pickToggle` (The Deck's own setting, so The Deck, the top-right button and Spotlight follow),
  then closes the menu; `fillMenu` reads On / Off from `pickMode` each time the menu opens. It is
  hidden in the fixed sets, with Twist.
- Intermezzo (`#d-intermezzo` phone drawer, `#s-intermezzo` computer panel) is built the same way: the
  pause mark as its icon (two arches over a diamond), "Intermezzo", "a pause after each hand", On / Off
  at the right. A tap flips `state.intermezzo` (remembered on the device, `bu.intermezzo`), then closes
  the menu. Off by default; it stays in the fixed sets, where the hand is the whole set.
- Save (`#d-save` phone drawer, `#s-save` computer panel), line "take this evening with you", action
  word "Save", in the existing row style; hidden until the first card is drawn (`state.sessionLog` is
  empty before), so before it "Tonight" holds Start over alone.
- On a computer: a panel from the right edge (under its button); Played, Favourites and Ways to
  play open in its place on the same side; The Deck from the left. Close buttons stay at the top
  right of each panel.
- The phone's menu shows all of itself without scrolling. Every gap in it is a share of `--m` on
  `#menuDrawer` (10px; 7px on screens up to 760px high; 5px up to 680px), and the sheet may take 92% of
  the screen's height. A line stays at least 44px tall. Adding a line means checking it still fits
  (the test "menu on a phone: every line and the foot are on screen").
