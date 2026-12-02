// Tiny WebAudio blips, no files: a click on a pick, a chime on a scored word, a low buzz
// on a rejected word and on an overflow. Silent until the first user gesture.
let audioContext = null;

function context() {
  if (audioContext === null) {
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      audioContext = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioContext !== null && audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function blip(frequency, duration, type, gainValue) {
  const audio = context();
  if (audio === null) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(gainValue, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

export const sfx = {
  pick() { blip(660, 0.06, 'sine', 0.08); },
  scored() { blip(523, 0.09, 'sine', 0.1); setTimeout(() => blip(784, 0.12, 'sine', 0.1), 70); },
  bad() { blip(180, 0.16, 'square', 0.06); },
  overflow() { blip(120, 0.3, 'sawtooth', 0.08); },
  level() { blip(880, 0.1, 'sine', 0.1); setTimeout(() => blip(1174, 0.14, 'sine', 0.1), 90); },
};
