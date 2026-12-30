// Scroll position to camera, for any Three.js scene. Original Praxis code; needs only Three.js.
//
// Each section of the page owns one stop: where the camera stands and what it looks at. Between two
// sections the camera is between their two stops. The page scrolls normally; nothing takes over the wheel.
import * as T from 'three';

// Where the reader is, as a number of stops: 1.5 is halfway from the second section to the third.
// `marks` are the scroll positions at which each section is centered. Must be in rising order.
export function place(scroll, marks) {
  if (scroll <= marks[0]) return 0;
  for (let i = 1; i < marks.length; i++) if (scroll < marks[i]) return i - 1 + (scroll - marks[i - 1]) / (marks[i] - marks[i - 1]);
  return marks.length - 1;
}
// Lingers near each stop, so a section is read while the view is nearly still.
export const linger = (at, hold = .6) => { const i = Math.floor(at), t = at - i, s = t * t * t * (t * (6 * t - 15) + 10); return i + t + (s - t) * hold; };

export function createJourney(stops) {
  // `via` on a stop lists points to pass through on the way to the next one, such as a doorway.
  const points = stops.flatMap(s => [s, ...s.via || []]), at = stops.map(s => points.indexOf(s)), last = points.length - 1, a = new T.Vector3(), b = new T.Vector3();
  const line = key => new T.CatmullRomCurve3(points.map(s => new T.Vector3(...s[key])), false, 'centripetal'), eye = line('eye'), look = line('look');
  let now = null, aim = 0;
  return {
    get at() { return now ?? aim; },
    aim(value) { aim = value; now ??= value; },
    jump() { now = aim; },
    // Catches up with the reader the same way at any frame rate. Returns false once it has arrived.
    tick(seconds, quick = 5) { now += (aim - now) * (1 - Math.exp(-seconds * quick)); if (Math.abs(aim - now) < .0005) now = aim; return now !== aim; },
    // `sway` is a small look-around in radians, for the pointer.
    pose(camera, sway = {x: 0, y: 0}) { const i = Math.min(Math.floor(this.at), stops.length - 2), t = (at[i] + (at[i + 1] - at[i]) * (this.at - i)) / last; eye.getPoint(t, a); look.getPoint(t, b); camera.position.copy(a); camera.lookAt(b); camera.rotateY(-sway.x); camera.rotateX(-sway.y); },
  };
}
