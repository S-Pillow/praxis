# PRESSING: a song leaves a print

Play a built-in groove, your own file or the microphone, and the sound prints itself as a spiral: bass, body, bright edge and hits. The finished sheet can be saved as a PNG.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/pressing-audio-print/index.html`. Opening the file directly will not work.

**Reuse:**
- `listen.mjs` turns sound into steady numbers for any picture. `createTap(audioContext)` gives a node to connect a source to and `hear(dt)`, which returns `level`, four `bands`, `bright`, `hit` and `pulse`, all 0 to 1 except `hit`. `createEar()` is the same arithmetic without a browser.
- `deck.mjs` opens a song from a file or any Blob. It streams when it can, and decodes the whole song when a viewer's security policy blocks streaming or the file will not stream.
- `print.mjs` draws the spiral on its own canvas.

**Why the numbers are steady:** loudness adapts to each recording, so a quiet song still fills the range. Rise and fall are timed in seconds, not frames. A hit needs clearly more new energy than the last second had. `pulse` fires at most 2.8 times a second, below the three flashes a second that can trigger seizures, so use it, not `hit`, for anything bright.

**Privacy:** files are read on the device. The microphone starts only from its button, is never played back or recorded, and its track ends on Stop. Nothing is uploaded.

**Motion:** the print grows only while sound plays. With reduced motion the centre label stays still.

**Limits:** this detects hits, not tempo, beats, notes or instruments. It listens in real time, so a print takes as long as the song and pauses in a hidden tab. Which files open depends on the browser; copy-protected songs do not. Songs that must be decoded whole are limited to 60 MB. The microphone needs https or localhost. The person using it needs the right to use the song; the page grants none.

Original Praxis code and an original generated groove, no libraries or recordings.
