// The whole piece on one page: what every part is doing at every moment, from 0 to 100.
// Read it like a musical score. Camera, sun, building and lamps share the same bar lines.
import {Timeline} from '../shared-motion/timeline.mjs';

export const score = new Timeline({
  duration: 100,
  // `at` is where a chapter begins, `rest` is the moment that sums it up (used for jumps and for stills).
  cues: [
    {at: 0, rest: 0, id: 'plan'}, {at: 9, rest: 27, id: 'walls'}, {at: 32, rest: 48, id: 'roof'}, {at: 53, rest: 70, id: 'light'}, {at: 77, rest: 100, id: 'dusk'},
  ],
  tracks: {
    //          time value                       way in
    camera:   [[0, [0, 46, .1]], [6, [0, 46, .1]], [28, [15, 13, 21]], [34, [15, 13, 21]], [50, [-13, 6.5, 19]], [54, [-13, 6.5, 19]], [70, [-3.05, 1.7, 3.6]], [77, [-2.71, 1.7, 3.4]], [100, [11.5, 2.6, 20], 'inOut']],
    look:     [[0, [0, 0, 0]], [28, [0, 1.2, 0]], [50, [0, 1.8, 0]], [70, [1.8, 1.9, -1.6]], [77, [1.8, 1.9, -1.6]], [100, [.6, 2.3, 0]]],
    lens:     [[0, 24], [28, 30], [54, 32], [70, 62], [77, 62], [100, 34]],
    sunTurn:  [[0, -62], [28, -48], [50, 8], [77, 38], [100, 82]],                    // degrees round the building
    sunHeight:[[0, 58], [28, 40], [50, 62], [70, 56], [77, 48], [94, 5], [100, 3]],   // degrees above the ground
    sunColour:[[0, [1, .96, .88]], [50, [1, .97, .9]], [77, [1, .86, .66]], [92, [1, .48, .26]], [100, [.9, .34, .26]]],
    sunPower: [[0, 3], [50, 3.6], [77, 3.4], [94, 1.6], [100, .5]],
    sky:      [[0, [.93, .89, .80]], [6, [.93, .89, .80]], [28, [.55, .73, .84]], [50, [.42, .67, .85]], [77, [.60, .68, .78]], [92, [.86, .50, .42]], [100, [.27, .22, .40]]],
    fill:     [[0, 1.5], [50, 1.25], [70, .8], [77, .8], [100, .55]],
    walls:    [[0, .02], [9, .02], [22, 1, 'out']],
    fins:     [[0, 0], [12, 0], [30, 1, 'linear']],     // a wave: each fin takes its own slice of this
    roof:     [[0, 0], [32, 0], [48, 1, 'linear']],     // slats arrive in the same way, from one side
    slats:    [[0, 0], [54, 0], [70, 1], [82, 1], [94, .25]], // 0 shut, 1 open
    tree:     [[0, .25], [9, .25], [32, 1, 'out']],
    lamps:    [[0, 0], [84, 0], [95, 1]],
  },
});
/** A wave across `count` parts: what part `i` should be at when the whole is at `p`. `overlap` is how many move at once. */
export function wave(p, i, count, overlap = 5) {
  const t = Math.min(1, Math.max(0, (p * (count + overlap - 1) - i) / overlap));
  return 1 - (1 - t) ** 3;
}
