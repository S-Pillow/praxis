// Plays one song from a Blob and gives a node to listen to. No page code.
// It streams through an <audio> element first, which copes with long songs. Some viewers block
// media from memory with a security policy, and some files stream badly, so if that fails the
// song is decoded whole and played directly. Decoding needs memory, so very large files are refused.
const LARGEST = 60e6; // bytes; about an hour of ordinary MP3

export async function openSong(context, blob, {onEnd = () => {}, onPause = () => {}} = {}) {
  try { return await stream(context, blob, onEnd, onPause); } catch { return decode(context, blob, onEnd, onPause); }
}

async function stream(context, blob, onEnd, onPause) {
  const player = new Audio(), address = URL.createObjectURL(blob);
  try {
    await new Promise((yes, no) => { player.onloadedmetadata = yes; player.onerror = () => no(new Error('not streamable')); setTimeout(no, 8000, new Error('too slow')); player.src = address; });
    if (!(player.duration > 0)) throw new Error('empty');
  } catch (error) { player.onerror = null; player.removeAttribute('src'); URL.revokeObjectURL(address); throw error; }
  const node = context.createMediaElementSource(player); let closed = false;
  player.onended = () => { if (!closed) onEnd(); }; player.onpause = () => { if (!closed && !player.ended) onPause(); };
  return {
    way: 'stream', node, get duration() { return Number.isFinite(player.duration) ? player.duration : 0; }, get time() { return player.currentTime; }, get playing() { return !player.paused && !player.ended; }, get ended() { return player.ended; },
    play: () => player.play(), pause: () => player.pause(),
    close() { if (closed) return; closed = true; player.pause(); node.disconnect(); player.removeAttribute('src'); URL.revokeObjectURL(address); },
  };
}

async function decode(context, blob, onEnd, onPause) {
  if (blob.size > LARGEST) throw new Error('That file is too large to open here. Try one under 60 MB.');
  let buffer;
  try { buffer = await context.decodeAudioData(await blob.arrayBuffer()); }
  catch { throw new Error('This browser could not read that file as sound. Songs with copy protection and some formats cannot be opened. Try an MP3, M4A or WAV file.'); }
  const node = context.createGain(); let source = null, from = 0, since = 0, ended = false;
  const time = () => Math.min(buffer.duration, source ? from + context.currentTime - since : from);
  const drop = () => { if (!source) return; from = time(); source.onended = null; source.stop(); source.disconnect(); source = null; };
  return {
    way: 'decode', node, duration: buffer.duration, get time() { return time(); }, get playing() { return !!source; }, get ended() { return ended; },
    async play() { if (source) return; if (ended) { ended = false; from = 0; } source = context.createBufferSource(); source.buffer = buffer; source.connect(node); since = context.currentTime; source.onended = () => { source.disconnect(); source = null; from = buffer.duration; ended = true; onEnd(); }; source.start(0, from); },
    pause() { if (source) { drop(); onPause(); } },
    close() { drop(); node.disconnect(); },
  };
}
