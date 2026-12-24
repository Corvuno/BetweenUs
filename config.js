// ── CONFIG ───────────────────────────────────────────────────────────────────
// Build profile (?profile=), presets, helpers and the other app settings. The
// categories, chapters, buckets and their lookups (colors/depth/labels) moved
// to categories.js. No mutable state, no DOM. Loads right after it.

(function () {
  // ╔══════════════════════════════════════════════════════════════════════╗
  // ║  BUILD PROFILE                                                         ║
  // ║  There's one shell (between-us.html) for every version — which one      ║
  // ║  this is comes from ?profile= in the URL (public/work/editor), so       ║
  // ║  the URL you hand out still always opens exactly that version with      ║
  // ║  nobody picking anything. window.BUILD_PROFILE is a fallback for the    ║
  // ║  offline single-file build (scripts/build-single-file.mjs), which has   ║
  // ║  no URL to read and bakes the profile in as a script tag instead.       ║
  // ║  Everything else below is derived from the profile.                     ║
  // ╚══════════════════════════════════════════════════════════════════════╝
  //
  // NOTE: the work profile's adult-content lock relies on the profile being
  // trusted input. Anyone can edit ?profile= in the address bar to switch
  // away from it — this is a courtesy default, not a security boundary.

  const BUILD_PROFILE = new URLSearchParams(location.search).get('profile') || window.BUILD_PROFILE || "public";   // "public" · "work" · "editor"

  // ── PROFILE DEFINITIONS ──────────────────────────────────────────────────
  // Shared, identical in every build. Fine-tune a version by editing its block.
  const PROFILES = {

    // PUBLIC — the copy you hand someone by default.
    public: {
      MASTER_SAFE:      false,   // true → no adult content anywhere, ever (hard lock)
      WORKPLACE_MODE:   false,   // true → hard lock + starts in Work mode
      DEFAULT_SHUFFLE:  "arc",   // wild · deep · breadth · arc
      DEFAULT_LIMIT:    5,       // cards per hand: 5 · 10 · 20 · 0 (= All)
      SPICE_MODE:       false,   // true → adult categories pre-activated
      SHOW_BACKUP:      true,    // true → shows the hidden Backup overflow category
      SHOW_CARD_ID:     false,   // true → the card screen names the card's place and question number
      LOG_PERSIST:      true,    // true → the session log survives a page reload
      COLBERT_STRICT:   true,    // true → Colbert plays its canonical 15, in order
      // what "Draw" plays, and what the app opens on. mode 'chapters' unions the
      // listed chapters; mode 'all' mirrors the All button (everything except
      // the opt-in-only lists). lean (optional): the You–Us lean to open on,
      // -1 … 1; a deck otherwise brings its own (`lean` in PRESETS), and
      // a chapter set or 'all' starts in the middle.
      // "Into the Deep" starts deselected — playtesters found it too daring
      // to be on by default; people can switch it on themselves once they
      // know what they're choosing. mode:'preset' routes through the same
      // applyPreset() that picking a deck uses.
      DEFAULT_SELECTION: { mode:'preset', preset:'balanced' },
    },

    // WORK — workplace-safe: adult content hard-locked, opens in Work mode.
    work: {
      MASTER_SAFE:      false,
      WORKPLACE_MODE:   true,
      DEFAULT_SHUFFLE:  "arc",
      DEFAULT_LIMIT:    5,
      SPICE_MODE:       false,
      SHOW_BACKUP:      false,
      SHOW_CARD_ID:     false,
      LOG_PERSIST:      true,
      COLBERT_STRICT:   true,
      // narrower room, and a touch softer than balanced — still a real conversation,
      // just not one that needs Between Us, leaning towards You like Coworkers.
      // 'surface' carries the light everyday categories, giving Work an easy
      // on-ramp before the personal/reflective chapters.
      DEFAULT_SELECTION: { mode:'chapters', chapters:['surface','findout','deeper'], lean:-0.5 },
    },

    // EDITOR — development build: spice pre-activated, dev conveniences on.
    editor: {
      MASTER_SAFE:      false,
      WORKPLACE_MODE:   false,
      DEFAULT_SHUFFLE:  "wild",
      DEFAULT_LIMIT:    5,
      SPICE_MODE:       true,
      SHOW_BACKUP:      true,
      SHOW_CARD_ID:     true,
      LOG_PERSIST:      true,
      COLBERT_STRICT:   true,
      DEFAULT_SELECTION: { mode:'all' },
    },

  };

  // ── APPLY (do not edit) ──────────────────────────────────────────────────
  const _p = PROFILES[BUILD_PROFILE] || PROFILES.public;
  for (const _k in _p) window[_k] = _p[_k];
  window.BUILD_PROFILE     = BUILD_PROFILE;

  // ── NO INTRO — this is intentional ───────────────────────────────────────
  // Between Us has no onboarding screen. Users hand it to each other and they
  // get it immediately. The simplicity is the point. Do not add one.
})();
const WORKPLACE_MODE    = window.WORKPLACE_MODE;
const MASTER_SAFE       = window.MASTER_SAFE;
const SPICE_MODE        = window.SPICE_MODE || false;


// After Dark is switched on as a safety gate, not to customise a deck, so
// adding or removing an After Dark category keeps the preset. `customisedBy`
// lists the After Dark categories that still make a preset Custom.
// `name` and `color` are the deck's own, wherever it is named; `lean` is where picking it sets About.
const PRESETS = {
  open: {
    name: "Everything", color: "#6f8fd8", lean: 0,
    on:        ["warm","quick","connect","deep","self","culture","life","values","wish","attempts","home","roots","past","unwind","body","mind","spirit","friends","date","attract","world","work","raw","grief","family","us","usfriend","uslove","uscolleague","usintimate","shadow","bare"],
    available: ["colbert","aron","magic","flesh","carnal","kinks","backup"],
    customisedBy: ["usintimate"],
    subtitle:  "Everything on the table"
  },
  // The public build's actual opening selection — Beneath the Surface +
  // Between Us, deliberately short of Into the Deep and After Dark (see the
  // "Into the Deep starts deselected" note on DEFAULT_SELECTION above). It
  // matches neither "Everything" (broader) nor any narrower preset, so it has
  // its own preset and button.
  balanced: {
    name: "Balanced", color: "#4a95b8", lean: 0,
    on:        ["culture","life","home","work","unwind","world","self","mind","body","values","wish","attempts",
                "family","spirit","past","connect","friends","date","attract","us","usfriend","uslove"],
    // Arrive (warm/quick) and Into the Deep are listed
    // as available, not left out: unlisted categories are hidden entirely, and
    // a chapter with only some of its categories on shows "part" on load, so
    // a first click would complete it instead of clearing it.
    available: ["uscolleague","warm","quick","roots","deep","raw","shadow","grief","usintimate","flesh","carnal","bare","kinks","colbert","aron","magic","backup"],
    customisedBy: ["usintimate"],
    subtitle:  "Just enough edge."
  },
  // Every preset below is banded: "on" respects the depth ceiling the
  // subtitle promises, "available" is the honest stretch beyond it.
  newpeople: {
    name: "Strangers", color: "#8fd14f", lean: -.5,
    on:        ["quick","warm","culture","life","home","work","unwind","world","attempts"],
    available: [],
    subtitle:  "No history required."
  },
  work: {
    name: "Coworkers", color: "#4dbebe", lean: -.5,
    on:        ["quick","warm","culture","life","home","work","unwind","world","mind","wish","attempts","uscolleague"],
    available: ["attract","friends","aron","magic"],
    subtitle:  "Professional, mostly."
  },
  friends: {
    name: "Friends", color: "#6bb36e", lean: 0,
    on:        ["warm","culture","life","unwind","connect","friends","attract","attempts","usfriend"],
    available: ["self","values","family","flesh","bare","past","deep","aron","magic"],
    subtitle:  "Getting to know another side."
  },
  family_p: {
    name: "Family", color: "#ee7a35", lean: 0,
    on:        ["warm","quick","culture","life","home","family","past","attempts"],
    available: ["connect","usfriend","roots","magic"],
    subtitle:  "The people who knew you first."
  },
  dating: {
    name: "Date", color: "#e35c82", lean: .25,
    on:        ["warm","culture","life","connect","date","attract","attempts","wish","values","spirit"],
    available: ["self","flesh","bare","carnal","aron","magic"],
    subtitle:  "Humble beginnings with potential."
  },
  partner: {
    name: "Partner", color: "#e35c5c", lean: .5,
    on:        ["us","uslove","connect","wish","attempts","family","body","spirit","self","values","date"],
    available: ["past","roots","deep","raw","shadow","grief","usintimate","flesh","carnal","bare","kinks","aron","magic"],
    subtitle:  "Just the two of you."
  },
  latenight: {
    name: "Close friends", color: "#8875aa", lean: .25,
    on:        ["connect","self","values","wish","deep","unwind"],
    available: ["attempts","raw","shadow","grief","past","roots","usintimate","flesh","carnal","bare","kinks"],
    subtitle:  "When it doesn't need softening."
  },
  solo: {
    name: "Yourself", color: "#669bbb", lean: -1,
    on:        ["self","wish","attempts","mind","values","spirit"],
    available: ["past","roots","deep","magic"],
    subtitle:  "The one conversation you don't perform."
  },
  colbertmode: {
    name: "Colbert", color: "#c07ad8", lean: 0,
    on:        ["colbert"],
    available: [],
    subtitle:  "The questionnaire — fifteen, in order"
  },
  aronmode: {
    name: "The 36", color: "#e75783", lean: 0,
    on:        ["aron"],
    available: [],
    subtitle:  "The closeness study — thirty-six, in order"
  }
};


// ── HELPERS ───────────────────────────────────────────────────────────────────
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }


// COLBERT_OPTIONAL: question numbers of the Colbert cards present in the deck but not in the canonical 15
// ("Window or aisle?", "Earliest memory?", "Cats or dogs?").
// When COLBERT_STRICT = true (profile setting), these are filtered out during Colbert-solo play.
const COLBERT_OPTIONAL = [416, 422, 423];
const COLBERT_STRICT = window.COLBERT_STRICT || false;

// deck.js treats any saved session whose randomMode isn't 'arc' as plain
// random order; these are the two it knows.
const SHUFFLE_MODES = ['wild','arc'];


