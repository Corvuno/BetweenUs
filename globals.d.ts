// Profile flags config.js copies onto `window` (add more as they are fixed properly).
interface Window {
  SHOW_CARD_ID?: boolean;
  DEFAULT_SELECTION?: { mode: string; preset?: string; chapters?: string[]; lean?: number };
}
