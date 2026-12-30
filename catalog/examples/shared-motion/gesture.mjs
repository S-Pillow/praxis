// Dragging that follows the pointer exactly, then hands its speed to a spring.
// The release rules (speed of the last move only, a rested finger has no speed, a flick back
// wins over distance, a cancelled gesture always returns) are adapted from Emil Kowalski's
// `gestures` and `emil-design-eng` skills, MIT. See LICENSE-EMIL.txt.
const RESTED = 50, QUICKEST = 8;

/**
 * Follow a drag on `element`. Set `touch-action` in CSS so the browser keeps the other axis.
 *   grab()                        the pointer went down: freeze whatever is moving
 *   move({x, y})                  distance from where the drag began
 *   end({x, y, vx, vy, cancelled}) speeds are per second
 *   drop()                        it was only a press: let go of anything grab() froze
 * Returns a function that removes the listeners.
 */
export function track(element, {axis = 'x', slop = 5, accept = () => true, grab, move, end, drop}) {
  let id = null, start, last, dragging = false;
  const down = e => {
    if (id !== null || e.button || !accept(e)) return; // a second finger must not steal the drag
    id = e.pointerId; dragging = false; start = {x: e.clientX, y: e.clientY}; last = {...start, vx: 0, vy: 0, at: e.timeStamp};
    grab?.(e);
    addEventListener('pointermove', moved); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const moved = e => {
    if (e.pointerId !== id) return;
    const dt = Math.max(e.timeStamp - last.at, QUICKEST) / 1000;
    if (e.clientX === last.x && e.clientY === last.y) return;
    last = {x: e.clientX, y: e.clientY, vx: (e.clientX - last.x) / dt, vy: (e.clientY - last.y) / dt, at: e.timeStamp};
    const x = last.x - start.x, y = last.y - start.y;
    if (!dragging) {
      const along = axis === 'y' ? Math.abs(y) : axis === 'x' ? Math.abs(x) : Math.hypot(x, y), across = axis === 'y' ? Math.abs(x) : axis === 'x' ? Math.abs(y) : 0;
      if (Math.max(along, across) < slop) return;
      if (across > along) return finish(e, true); // this one belongs to the page
      dragging = true; start = {x: last.x, y: last.y}; element.setPointerCapture?.(id);
    }
    move?.({x: last.x - start.x, y: last.y - start.y});
  };
  const up = e => { if (e.pointerId === id) finish(e, e.type === 'pointercancel'); };
  const finish = (e, cancelled) => {
    const was = dragging; cleanup();
    if (!was) return drop?.(e);
    const still = cancelled || e.timeStamp - last.at > RESTED;
    // The press that ended a drag must not also count as a click.
    const swallow = c => { c.preventDefault(); c.stopPropagation(); };
    addEventListener('click', swallow, {capture: true, once: true}); setTimeout(() => removeEventListener('click', swallow, {capture: true}));
    end?.({x: last.x - start.x, y: last.y - start.y, vx: still ? 0 : last.vx, vy: still ? 0 : last.vy, cancelled});
  };
  const cleanup = () => { id = null; dragging = false; removeEventListener('pointermove', moved); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  element.addEventListener('pointerdown', down);
  return () => { cleanup(); element.removeEventListener('pointerdown', down); };
}

/** Past the edge, give less and less. `limit` is the furthest it can ever be pulled. */
export const rubber = (past, limit = 120) => Math.sign(past) * limit * (1 - 1 / (Math.abs(past) * .55 / limit + 1));
/** Keep a dragged value inside [min, max], with rubber at both ends. */
export const bounded = (value, min, max, limit) => value < min ? min + rubber(value - min, limit) : value > max ? max + rubber(value - max, limit) : value;
/** Where a throw would come to rest. `glide` is how many seconds of its speed it keeps. */
export const throwTo = (value, velocity, glide = .22) => value + velocity * glide;
/** The resting place nearest to where the throw was heading. */
export const nearest = (value, stops) => stops.reduce((best, s) => Math.abs(s - value) < Math.abs(best - value) ? s : best);
/** Should this swipe dismiss? Far enough or quick enough, unless it was cancelled or flicked back. */
export function dismisses({offset, velocity, cancelled}, {distance = 120, flick = 450} = {}) {
  if (cancelled || !offset) return false;
  const quick = Math.abs(velocity) > flick;
  if (quick && Math.sign(velocity) !== Math.sign(offset)) return false;
  return quick || Math.abs(offset) >= distance;
}
