// Physical press for every `.btn` (styles in index.css, issue #5).
// CSS :active only lasts while the mouse is held down, so a quick tap showed no movement. Here a
// pressed button gets `.is-pressed` for at least PRESS_MIN_MS, then springs back. Screen changes
// started by a button wait for that (afterRelease, useButtonNavigate), so the spring-back is seen.
import { useCallback } from 'react';
import { useNavigate, type NavigateOptions, type To } from 'react-router-dom';

/** Shortest time a button stays down, so a tap is visible. */
const PRESS_MIN_MS = 110;
/** Length of the spring-back; keep in step with --btn-release in index.css. */
const RELEASE_MS = 220;
/** What follows a press (pop-up, screen change) starts this much before the spring-back ends,
    during its last, barely visible overshoot, so it does not feel slow. */
const FOLLOW_EARLY_MS = 50;

let current: { el: HTMLElement; downAt: number } | null = null;
let followAt = 0; // when what follows the last press may start

const pressable = (target: EventTarget | null): HTMLElement | null => {
  const el = target instanceof Element ? target.closest<HTMLElement>('.btn') : null;
  return el && !el.matches(':disabled, [aria-disabled="true"]') ? el : null;
};

function press(el: HTMLElement) {
  release();
  el.classList.add('is-pressed');
  current = { el, downAt: performance.now() };
}

function release() {
  if (!current) return;
  const { el, downAt } = current;
  current = null;
  const hold = Math.max(0, PRESS_MIN_MS - (performance.now() - downAt));
  followAt = performance.now() + hold + RELEASE_MS - FOLLOW_EARLY_MS;
  setTimeout(() => el.classList.remove('is-pressed'), hold);
}

let installed = false;

/** Installs the listeners once for the whole app (main.tsx). */
export function installButtonPress() {
  if (installed) return;
  installed = true;
  addEventListener('pointerdown', (e) => {
    const el = e.button === 0 ? pressable(e.target) : null;
    if (el) press(el);
  }, true);
  addEventListener('pointerup', release, true);
  addEventListener('pointercancel', release, true);
  addEventListener('keydown', (e) => {
    const el = !e.repeat && (e.key === 'Enter' || e.key === ' ') ? pressable(e.target) : null;
    if (!el) return;
    press(el);
    if (e.key === 'Enter') release(); // Enter clicks on keydown, so it is a tap
  }, true);
  addEventListener('keyup', (e) => { if (e.key === ' ') release(); }, true);
}

/** Resolves once the last pressed button has (nearly) sprung back; at once if none is moving. */
export function afterRelease(): Promise<void> {
  const wait = followAt - performance.now();
  return wait > 0 ? new Promise((resolve) => setTimeout(resolve, wait)) : Promise.resolve();
}

/** Like useNavigate, but waits for the pressed button to spring back before changing the screen. */
export function useButtonNavigate() {
  const navigate = useNavigate();
  return useCallback(async (to: To, options?: NavigateOptions) => {
    await afterRelease();
    await navigate(to, options);
  }, [navigate]);
}
