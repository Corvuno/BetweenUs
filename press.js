/* What is being pressed carries .down, from the touch itself: a browser holds its own :active back until the finger lifts.
   In a list that scrolls a finger first gets a moment to turn out to be scrolling. How it looks is in styles.css, "A press". */
// The outline round a button is for finding the way with the Tab key. A browser also draws it after any other key,
// so Escape or an arrow would leave a box round what the mouse pressed last.
document.addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('by-tab'); }, true);
document.addEventListener('pointerdown', () => document.documentElement.classList.remove('by-tab'), true);
(() => {
  const SCROLL_WAIT = 70;  // ms before a finger in a scrolling list counts as a press
  const SHORTEST = 90;     // ms a press stays lit, however quick the tap
  let button = null, since = 0, timer = 0;

  function light() {
    clearTimeout(timer);
    timer = 0;
    since = performance.now();
    button.classList.add('down');
  }

  function release() {
    if (!button) return;
    const was = button;
    button = null;
    setTimeout(() => was.classList.remove('down'), Math.max(0, SHORTEST - (performance.now() - since)));
  }

  function scrolls(el) {
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return true;
    }
    return false;
  }

  document.addEventListener('pointerdown', (e) => {
    const next = e.isPrimary && e.button === 0 && e.target.closest('button:not(:disabled)');
    if (!next) return;
    release();
    button = next;
    if (e.pointerType !== 'mouse' && scrolls(next)) timer = setTimeout(light, SCROLL_WAIT);
    else light();
  }, true);

  document.addEventListener('pointerup', () => {
    if (timer) light();
    release();
  }, true);

  document.addEventListener('pointercancel', () => {
    clearTimeout(timer);
    timer = 0;
    release();
  }, true);
})();
