# Where Between Us stands

The overview every conversation starts from: facts and decisions as they are now. One screen;
what is no longer true is removed. Backlog items are named by number and title.

## Strong

- The line under the title and the logo: the owner calls them awesome. They are the source of the
  look.
- The card backs, the richest objects in the app: the start card shows one of the start backs at
  random, never the same twice in a row (turn by turn, bookmatched, the purple cut-areas back, the
  owner's screenshot back, threshold, setback, four lamps, winged door), each drawing in; the
  Intermezzo shows the amethyst circles ("the Eye"). A card back is drawn for the rectangle:
  border, designed corners and ends, one centrepiece; lines end on something; one colour per kind
  of area.
- The card face: the category named at the top with its stripes, in a double frame with the
  category's colour in the inner line. The start card, the Intermezzo and Spotlight wear it too.
- The deck: every card has a number and a slot, categories sit in pairs. The owner's ear for cards
  is in `taste.md`.
- The Deck: a box (#206): presets on a framed leaf, chapters as cards with a lit top line that open
  to show every category with its description, settings on a plate in the same frame. The owner
  loves it ("It's cards!"). People handed the app pick presets, chapters and categories there
  without explanation. Shuffle, Cards and Three are all
  used; Three mostly from the menu.
- Weight: the middle step is live (small words one step firmer, metal lines on The Deck and the
  menu, the card's coloured line at four fifths).
- The layout follows the device, not the window: a computer keeps its layout unless the window is
  phone-shaped or too small, a tablet held wide gets it.

## Weak

- Design overall takes many rounds to reach a result the owner is happy with; controls and the
  computer layout are the hardest.
- The app looks incohesive: the owner likes most elements, but they don't yet speak one language
  (#196 One design language for the whole app).
- The title reads thin; the font stays (#169 The look gets weight).

## What the owner wants next, in their order

1. A style for the boxes of the card screen (#196): the grey-box layout is live and liked; what the
   boxes look like is the next design round. The preview looks A, B and C behind `?look=` (#200)
   were turned down and are still in the code.
2. The title firmer (#169).
Deck: the audit of how cards ask (#184) continues: heavier versions of Roots' five lightest cards,
then a rewording round toward six question-word cards in twelve per category. Past to depth 5 in
Beneath the Surface is agreed and held: Roots would be alone at depth 6, and Arc then repeats it.
Attempts, the trial light category in Beneath the Surface, is live; next for #198 is the owner's verdict after playing it, then lighter cards for the heaviest middle categories (Values, Mind, Romance, Self). Around these: plain words for The Deck's
settings (#157), the faint names (#168), a design mood board for controls and the computer layout
(#147), accessibility fixes in `Next`. The website (#71) is parked.

## Open with the owner

- The card screen layout is live on one plane (phone upright, phone sideways, computer), Next card a
  gold word (`design/card-screen.md`). The owner judges it on their own phone.
- The You–Us lean (#192) is live as About, the fourth row of The Deck's plate ("the stops"):
  presets set it, the middle plays plain random, and the Arc alone decides depth.
- The Deck as a box (#206) is live; the owner judges it on their own phone. Two fallbacks the owner
  kept, should it prove too much: project files `deck-hybrids/round1/` options 1 and 3.
- New start card backs (#195) are parked; the open question (title card or card back) is in
  `design/start-back.md`.
- The app's accent colour in the vision is open.
- Whether to keep the name "Between Us", used by a near-identical iOS app, is open.

## Noticed, not yet raised or settled

- On the phone, Spotlight carries a line of explanation and Menu carries none.
- "After Dark categories you had on carry over to the next preset" fails when run with the other
  preset and lean checks (`--only=preset,lean`) and passes on its own.
- The three swipe-back tests fail when run on their own (`--only=swipe`) and pass in the full run.
- "Spotlight's place (computer)" sometimes fails in an `--only=computer` run and passes on a rerun.
- "Menu on a computer" fails now and then: it looks at the panel 120 ms after the click.
- Whether very long questions still run off the card on a phone was closed without a test.
- Seven design connectors fail at the start of every session, and the five design-skill plugins
  named in the settings do not load in cloud sessions.
