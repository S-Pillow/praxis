// Keep things recognisably the same object when their place or size changes.
import {animate, calm, clock} from './loop.mjs';
import {Spring} from './spring.mjs';

/**
 * Items glide to their new places after any layout change, from wherever they are now.
 *   const glide = new Glide();  glide.change(items, () => list.append(first));
 * `hold(item)` leaves one item alone, for example the one being dragged.
 */
export class Glide {
  constructor({response = .38, bounce = 0} = {}) { this.feel = {response, bounce, rest: .2}; this.items = new Map(); this.held = null; }
  spot(item) { const s = this.items.get(item); if (!s) return {x: 0, y: 0}; const now = clock(); return {x: s.x.read(now).value, y: s.y.read(now).value}; }
  hold(item) { this.held = item; if (item) this.items.delete(item); }
  /** Start an item away from its place, with speed: used when a dragged item is let go. */
  release(item, {x, y, vx = 0, vy = 0}) {
    this.held = null; const s = {x: new Spring(x, this.feel), y: new Spring(y, this.feel)};
    if (calm()) { item.style.translate = ''; return; }
    s.x.to(0, {velocity: vx}); s.y.to(0, {velocity: vy}); this.items.set(item, s); this.go();
  }
  change(items, act) {
    const now = clock(), before = new Map([...items].filter(i => i.isConnected).map(i => [i, {left: i.offsetLeft, top: i.offsetTop, ...this.spot(i)}]));
    act();
    for (const [item, old] of before) {
      if (!item.isConnected || item === this.held) continue;
      const dx = old.left + old.x - item.offsetLeft, dy = old.top + old.y - item.offsetTop;
      if (calm() || (Math.abs(dx) < .5 && Math.abs(dy) < .5)) { this.items.delete(item); item.style.translate = ''; continue; }
      const s = this.items.get(item) || {x: new Spring(0, this.feel), y: new Spring(0, this.feel)};
      const vx = s.x.read(now).velocity, vy = s.y.read(now).velocity;
      s.x.set(dx).to(0, {velocity: vx, now}); s.y.set(dy).to(0, {velocity: vy, now});
      this.items.set(item, s); item.style.translate = `${dx}px ${dy}px`;
    }
    this.go();
  }
  go() { animate(this.step); }
  step = now => {
    for (const [item, s] of this.items) {
      const x = s.x.tick(now), y = s.y.tick(now), done = s.x.resting && s.y.resting;
      item.style.translate = done ? '' : `${x}px ${y}px`;
      if (done) this.items.delete(item);
    }
    return this.items.size > 0;
  };
}

/**
 * Show an element of size `to` as if it were part way between two boxes, without stretching it.
 * p = 0 is exactly the `from` box, p = 1 the `to` box. One number drives everything, so it can be
 * reversed at any instant. `radius` is [from, to] in screen pixels.
 */
export function between(from, to, p, radius = [0, 0]) {
  const mix = (a, b) => a + (b - a) * p, width = Math.max(1, mix(from.width, to.width)), height = Math.max(1, mix(from.height, to.height));
  const scale = Math.max(width / to.width, height / to.height), cropX = (to.width - width / scale) / 2, cropY = (to.height - height / scale) / 2;
  const x = mix(from.left + from.width / 2, to.left + to.width / 2) - (to.left + to.width / 2), y = mix(from.top + from.height / 2, to.top + to.height / 2) - (to.top + to.height / 2);
  return {transform: `translate(${x}px,${y}px) scale(${scale})`, clipPath: `inset(${cropY}px ${cropX}px round ${Math.max(0, mix(...radius)) / scale}px)`, x, y, scale};
}

/** Take an item out of the flow where it stands, so the others can close the gap while it fades. */
export function lift(item) {
  const {offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height} = item;
  Object.assign(item.style, {position: 'absolute', margin: 0, left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px', pointerEvents: 'none'});
}
