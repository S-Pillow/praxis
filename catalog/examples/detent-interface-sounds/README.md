# DETENT: interface sounds with manners

A kitchen timer whose dial clicks at every half minute, with three complete sound sets: wood, glass and relay.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/detent-interface-sounds/index.html`. Opening the file directly will not work.

**Reuse:** copy `ui-sound.mjs`. It has no dependencies, files or page code.

```js
const sounds = createSounds({voice: 'wood', volume: .6});
button.addEventListener('click', () => sounds.play('press'));
slider.addEventListener('input', () => sounds.play('tick', {pitch: .85 + .4 * share}));
```

Six meanings per voice: `tick`, `press`, `on`, `off`, `done`, `refuse`. Add a voice by passing your own `voices`; each sound is a short list of tones and noise bursts. `render()` returns a sound's samples without playing it, which is how the page draws the waveforms.

**What the module takes care of:** no audio exists before the first action. One switch silences everything, including what is ringing. A tick or press that would arrive late is dropped; the other sounds wait up to 2.5 seconds for the audio to wake, and only the latest one plays. Fast repeats are thinned and overlapping sounds are capped. The audio hardware rests after ten quiet seconds. `play()` never throws, so a missing sound cannot break the action.

**What the page must do:** say the same thing on screen. Here every sound has a visible partner: the hand moves, the switch slides, a message appears. Remember the person's sound choice if your product has settings; this module does not store it.

**Limits:** waking the audio can take over a second in Firefox, so the first tick or press after opening the page or after a rest may be silent there. a phone's silent switch may or may not apply, depending on the browser. A timer in a hidden tab can finish up to a second or more late.

Original Praxis code, no libraries.
