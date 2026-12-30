// Runs the heavy work off the page, so the page stays usable. Original Praxis code.
import {optimize, inspect, canvasImage} from './tare.mjs';
const jobs = {
  inspect: ({bytes}) => inspect(bytes),
  optimize: ({bytes, options}) => optimize(bytes, {...options, image: canvasImage}),
};
self.onmessage = async ({data: {id, job, ...rest}}) => {
  try { self.postMessage({id, result: await jobs[job](rest)}); }
  catch (e) { self.postMessage({id, error: e.message}); }
};
self.postMessage({ready: true});
