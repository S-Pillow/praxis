// Runs the browser suites in Firefox instead of Chromium, without changing them:
//   NODE_OPTIONS="--require ./tests/creative-toolbox/firefox.cjs" node --test tests/creative-toolbox/<suite>.test.mjs
// Playwright's Firefox has no phone emulation, so `isMobile` is dropped; the phone size and touch stay.
// Without a display Firefox runs headless, where it may have no WebGL.
// Checks that read Chromium's own debugging protocol cannot pass here.
const path = require('node:path'), {createRequire} = require('node:module');
let pw; try { pw = createRequire(path.join(process.env.PLAYWRIGHT_DIR || path.resolve(__dirname, '../..'), 'x.js'))('playwright'); } catch { /* the suite reports it */ }
if (pw) {
  const {firefox} = pw;
  const plain = ({isMobile, permissions, ...rest} = {}) => rest;
  // Only what a machine without a graphics card or microphone needs. Autoplay keeps Firefox's own default.
  const firefoxUserPrefs = {'webgl.force-enabled': true, 'webgl.disabled': false, 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true};
  Object.defineProperty(pw, 'chromium', {value: {launch: async () => {
    const browser = await firefox.launch({headless: !process.env.DISPLAY, firefoxUserPrefs}), context = browser.newContext.bind(browser), page = browser.newPage.bind(browser);
    browser.newContext = options => context(plain(options)); browser.newPage = options => page(plain(options));
    return browser;
  }}});
}
