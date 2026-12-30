// One animation loop for the whole page. It runs only while something is moving.
const jobs = new Set();
let frame = 0, shown = 0;
function run(now) {
  frame = 0; shown = now;
  for (const job of [...jobs]) if (jobs.has(job) && job(now) !== true) jobs.delete(job);
  if (jobs.size && !frame) frame = requestAnimationFrame(run);
}
/** Calls job(now) every frame for as long as it returns true. Adding it twice is harmless. */
export function animate(job) { if (!jobs.size) shown = performance.now(); jobs.add(job); if (!frame) frame = requestAnimationFrame(run); }
export function stop(job) { jobs.delete(job); }
export const moving = () => jobs.size;
/**
 * The time to start or read motion from. While things are moving it is the time of the frame on screen,
 * so a change of mind starts from the picture people are looking at, not from one they have not seen yet.
 * That holds after a long pause too: the picture has not moved, however late it is.
 */
export const clock = () => jobs.size ? shown : performance.now();

const query = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
/** True while the system asks for reduced motion. Read it each time: people change it mid-session. */
export const calm = () => !!query?.matches;
export const onCalmChange = f => { query?.addEventListener('change', f); return () => query?.removeEventListener('change', f); };
