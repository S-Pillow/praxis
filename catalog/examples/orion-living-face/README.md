# ORION: a living face for an assistant

A dark sculpted head with glowing eyes, standing in an open observatory under the real stars of Orion. He looks around, blinks, listens, thinks, reads a note, talks, waits for your permission and sleeps. The eyes move first and the head follows, which is most of why he seems alive.

The head is calculated for every pixel by one WebGL shader. There is no 3D model file, no picture and no library.

**Run:** open `index.html` directly, or run `python catalog/examples/start.py orion` from the repository root. It needs no other folder.

**Reuse:** `face.js` is the face and has no page code. Load it as an ordinary script.

```js
const face = LivingFace.create(canvas);          // a canvas with a CSS size, about 640 by 740 in shape
face.mood('hear');                               // rest, hear, think, work, talk, wait or sleep
face.lookAt(.8, -.3, 2);                         // right and down a little, for two seconds
face.voice = .6;                                 // mouth: 0 to 1 from your own sound, or true to mumble
face.greet();                                    // brows up and a smile
face.advance(seconds); face.draw();              // once per picture
```

Directions run from -1 to 1, and `[0, 0]` is the viewer. `face.finish = 1` swaps the glass helmet for one made of points of light. Tie a mood to something the assistant is really doing: a face that "thinks" while nothing happens is a lie.

To make a different character, pass your own `moods`: each is a short list of numbers for eyelids, brows, smile, tilt and glow, and where he likes to look. The head's shape and colors are in the shader at the top of the file. `sky.js` draws the stars and the dome. `page.js` holds the chats, the ring and the buttons.

**When to choose it:** a voice assistant, companion, kiosk or game character that needs one expressive face. For a product that only needs a loading sign, a face is too much.

**Limits:** the menu, the chats and the ring's day are made up, and no assistant is connected. The mouth opens and closes but does not form sounds. The shader works hard for every pixel, so it draws about 30 pictures a second at no more than 1.5 times screen density, stops when out of sight, and softens the picture on a device that can't keep up. Checked in Chromium and Firefox with software rendering, not on a physical phone or in Safari.

**Access:** with reduced motion, or after "Hold still", each mood is a still picture and answers appear at once. The state is also written under the face and announced. Everything works from the keyboard. Without WebGL the chat and states still work; without JavaScript the text remains.

**Source:** designed as a one-file study for S-Pillow, who chose it as a sample. For this folder it was split into parts, the font was bundled, the phone layout and the streaks in the sky were fixed, and typed messages now appear in the chat. Original Praxis code, Apache-2.0. The Atkinson Hyperlegible Next font has its own license, in [fonts/LICENSE-ATKINSON.txt](fonts/LICENSE-ATKINSON.txt).
