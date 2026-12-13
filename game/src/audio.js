// audio.js — small synthesized WebAudio cues, no audio files, no network.
// A soft lantern chime for selection, a thud for hits, a wash for Surge.
// Everything is created on first user gesture and can be muted with M.

let context = null;
let muted = false;
let gestured = false;
if (typeof window !== 'undefined') {
  const markGesture = () => { gestured = true; };
  window.addEventListener('pointerdown', markGesture);
  window.addEventListener('keydown', markGesture);
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, seconds, type, gainValue, slideTo) {
  if (muted || !gestured) return;
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, context.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + seconds);
    osc.connect(gain).connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + seconds);
  } catch (err) { /* audio is decoration; never break the game for it */ }
}

export function playCue(name) {
  if (name === 'select') tone(880, 0.08, 'sine', 0.05);
  else if (name === 'move') tone(440, 0.12, 'triangle', 0.05, 660);
  else if (name === 'hit') tone(160, 0.18, 'square', 0.08, 70);
  else if (name === 'miss') tone(700, 0.14, 'sine', 0.04, 1100);
  else if (name === 'heal') { tone(660, 0.15, 'sine', 0.05); setTimeout(() => tone(990, 0.2, 'sine', 0.05), 90); }
  else if (name === 'surge') tone(300, 0.4, 'sawtooth', 0.04, 90);
  else if (name === 'turn') tone(523, 0.15, 'triangle', 0.06);
  else if (name === 'victory') { tone(523, 0.2, 'triangle', 0.07); setTimeout(() => tone(659, 0.2, 'triangle', 0.07), 140); setTimeout(() => tone(784, 0.35, 'triangle', 0.07), 280); }
  else if (name === 'defeat') tone(330, 0.5, 'triangle', 0.07, 110);
}
