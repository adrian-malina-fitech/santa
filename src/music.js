const jingleBells = [
  [[76, 1], [76, 1], [76, 2]],
  [[76, 1], [76, 1], [76, 2]],
  [[76, 1], [79, 1], [72, 1], [74, 1]],
  [[76, 4]],
  [[77, 1], [77, 1], [77, 1], [77, 1]],
  [[77, 1], [76, 1], [76, 1], [76, 1]],
  [[76, 1], [74, 1], [74, 1], [76, 1]],
  [[74, 2], [79, 2]],
];
const winterBridge = [
  [[76, 0.5], [79, 0.5], [81, 1], [79, 0.5], [76, 0.5], [74, 1]],
  [[72, 1], [77, 0.5], [76, 0.5], [74, 1], [72, 1]],
  [[79, 1], [76, 0.5], [74, 0.5], [72, 1], [76, 1]],
  [[74, 1], [71, 0.5], [74, 0.5], [79, 1], [0, 1]],
  [[81, 1], [79, 0.5], [76, 0.5], [72, 1], [76, 1]],
  [[77, 1], [81, 1], [79, 0.5], [77, 0.5], [76, 1]],
  [[74, 0.5], [77, 0.5], [81, 1], [77, 1], [74, 1]],
  [[71, 1], [74, 1], [79, 1], [0, 1]],
];
const deckTheHalls = [
  [[79, 1.5], [77, 0.5], [76, 1], [74, 1]],
  [[72, 1], [74, 1], [76, 1], [72, 1]],
  [[74, 0.5], [76, 0.5], [77, 1], [74, 1], [76, 1]],
  [[74, 1], [72, 1], [71, 1], [72, 1]],
  [[79, 1.5], [77, 0.5], [76, 1], [74, 1]],
  [[72, 1], [74, 1], [76, 1], [72, 1]],
  [[74, 0.5], [76, 0.5], [77, 1], [74, 1], [71, 1]],
  [[72, 3], [0, 1]],
];
const carolSections = [
  { title: 'Jingle Bells', bars: jingleBells, bpm: 116, backing: true },
  { title: 'Winter Bug Bridge', bars: winterBridge, bpm: 116, backing: true },
  { title: 'Deck the Halls', bars: deckTheHalls, bpm: 116, backing: true },
];
const melody = carolSections.flatMap((section) => section.bars);
const barSections = carolSections.flatMap((section) => section.bars.map(() => section));
export const carolTitles = ['Broken carol medley', ...carolSections.map((section) => section.title), 'Winter Pursuit'];
const winterPursuitIndex = carolTitles.length - 1;
const carolLoops = new WeakMap();
const chords = {
  C: [48, 52, 55], F: [41, 45, 48], G: [43, 47, 50],
  Am: [45, 48, 52], Dm: [50, 53, 57],
};
const harmony = ['C', 'C', 'C', 'C', 'F', 'C', 'G', 'C', 'Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'G', 'C', 'C', 'G', 'C', 'C', 'Am', 'G', 'C'];

function tone(context, output, note, time, duration, type, volume) {
  if (!note) return;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
  const tuning = type === 'triangle' ? -65 + (Math.random() - 0.5) * 70 : 42 + (Math.random() - 0.5) * 140;
  const scoop = Math.random() < 0.3 ? -180 : 110;
  oscillator.detune.setValueAtTime(tuning + scoop, time);
  oscillator.detune.linearRampToValueAtTime(tuning, time + duration * 0.12);
  oscillator.detune.linearRampToValueAtTime(tuning + (Math.random() - 0.5) * 100, time + duration * 0.55);
  oscillator.detune.linearRampToValueAtTime(tuning + (Math.random() - 0.5) * 140, time + duration * 0.95);
  envelope.gain.setValueAtTime(0, time);
  envelope.gain.linearRampToValueAtTime(volume * (0.55 + Math.random() * 0.6), time + 0.006);
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.9);
  oscillator.connect(envelope).connect(output);
  oscillator.start(time);
  oscillator.stop(time + duration);
}

function kick(context, output, time) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.frequency.setValueAtTime(110 + Math.random() * 60, time);
  oscillator.frequency.exponentialRampToValueAtTime(34 + Math.random() * 20, time + 0.12);
  envelope.gain.setValueAtTime(0.16, time);
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
  oscillator.connect(envelope).connect(output);
  oscillator.start(time);
  oscillator.stop(time + 0.17);
}

function percussion(context, output, buffer, time, snare) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  const duration = snare ? 0.12 : 0.035;
  source.buffer = buffer;
  source.playbackRate.value = 0.75 + Math.random() * 0.55;
  filter.type = 'highpass';
  filter.frequency.value = snare ? 1200 : 6500;
  envelope.gain.setValueAtTime(snare ? 0.075 : 0.035, time);
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  source.connect(filter).connect(envelope).connect(output);
  source.start(time, 0, duration);
}

const gorgeBeat = 60 / 164;
const gorgeDuration = gorgeBeat * 64;

function chaseString(context, output, note, time, duration, volume, bass = false) {
  const envelope = context.createGain();
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = bass ? 650 : 3200;
  envelope.gain.setValueAtTime(0, time);
  envelope.gain.linearRampToValueAtTime(volume, time + 0.015);
  envelope.gain.exponentialRampToValueAtTime(volume * 0.65, time + duration * 0.45);
  envelope.gain.linearRampToValueAtTime(0, time + duration);
  filter.connect(envelope).connect(output);
  for (const detune of [-6, 6]) {
    const voice = context.createOscillator();
    voice.type = bass ? 'triangle' : 'sawtooth';
    voice.frequency.value = 440 * 2 ** ((note - 69) / 12);
    voice.detune.value = detune;
    voice.connect(filter);
    voice.start(time);
    voice.stop(time + duration);
  }
}

function chaseBacking(context, output, noise, chord, start) {
  for (let beat = 0; beat < 4; beat += 1) {
    const time = start + beat * gorgeBeat;
    chaseString(context, output, chord[0] - 12 + (beat === 2 ? 7 : 0), time, gorgeBeat * 0.8, 0.065, true);
    if (beat % 2 === 0) kick(context, output, time);
    else percussion(context, output, noise, time, true);
    if (beat !== 0 && beat !== 3) continue;
    const bell = context.createOscillator();
    const envelope = context.createGain();
    bell.frequency.value = 440 * 2 ** ((chord[beat === 0 ? 2 : 1] + 36 - 69) / 12);
    envelope.gain.setValueAtTime(0.055, time);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + gorgeBeat * 0.9);
    bell.connect(envelope).connect(output);
    bell.start(time);
    bell.stop(time + gorgeBeat);
  }
}

function renderGorgeChase(context, output, noise, start) {
  const progression = [[52, 55, 59], [48, 52, 55], [50, 54, 57], [47, 51, 54]];
  const figures = [[0, 2, 1, 2, 0, 1, 2, 1], [2, 1, 0, 1, 2, 0, 1, 2]];
  output.frequency.setValueAtTime(6000, start);
  for (let bar = 0; bar < 16; bar += 1) {
    const chord = progression[bar % progression.length];
    const figure = figures[Math.floor(bar / 4) % figures.length];
    const intensity = 0.7 + Math.floor(bar / 4) * 0.1;
    for (let tick = 0; tick < 8; tick += 1) {
      const time = start + (bar * 4 + tick * 0.5) * gorgeBeat;
      const note = chord[figure[tick]] + 24 + (bar >= 8 && tick % 4 === 3 ? 12 : 0);
      chaseString(context, output, note, time, gorgeBeat * 0.44, 0.045 * intensity);
      percussion(context, output, noise, time, false);
    }
    chaseBacking(context, output, noise, chord, start + bar * 4 * gorgeBeat);
  }
}

export function renderChristmasTheme(sampleRate = 44100) {
  const beatTimes = [0];
  for (let beat = 0; beat < melody.length * 4; beat += 1) {
    const beatLength = 60 / barSections[Math.floor(beat / 4)].bpm;
    const sway = Math.sin(beat * 0.63) * 0.17;
    const stumble = beat % 13 === 12 ? 0.4 : 0;
    beatTimes.push(beatTimes.at(-1) + beatLength * (0.75 + Math.random() * 0.5 + sway + stumble));
  }
  const timeAtBeat = (position) => {
    const whole = Math.floor(position);
    const following = Math.min(whole + 1, beatTimes.length - 1);
    return beatTimes[whole] + (beatTimes[following] - beatTimes[whole]) * (position - whole);
  };
  const duration = beatTimes.at(-1);
  const context = new OfflineAudioContext(1, Math.ceil((duration + gorgeDuration) * sampleRate), sampleRate);
  const output = context.createBiquadFilter();
  output.type = 'lowpass';
  output.frequency.value = 8000;
  output.connect(context.destination);
  const noise = context.createBuffer(1, Math.ceil(sampleRate * 0.2), sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  melody.forEach((bar, barIndex) => {
    const start = timeAtBeat(barIndex * 4);
    output.frequency.setValueAtTime(1800 + Math.random() * 4800, start);
    output.frequency.linearRampToValueAtTime(1200 + Math.random() * 4800, timeAtBeat((barIndex + 1) * 4) - 0.01);
    let position = barIndex * 4;
    bar.forEach(([note, beats]) => {
      const length = timeAtBeat(position + beats) - timeAtBeat(position);
      tone(context, output, note, timeAtBeat(position) + Math.random() * 0.025, length * 0.85, 'square', 0.13);
      position += beats;
    });
    if (!barSections[barIndex].backing) return;
    const chord = chords[harmony[barIndex]];
    for (let tick = 0; tick < 16; tick += 1) {
      if (Math.random() < 0.12) continue;
      const position = barIndex * 4 + tick / 4;
      const time = timeAtBeat(position) + Math.random() * 0.04;
      const length = timeAtBeat(position + 0.25) - timeAtBeat(position);
      const note = chord[[0, 1, 2, 1][tick % 4]] + 24;
      tone(context, output, note, time, Math.min(length * 0.65, duration - time - 0.006), 'square', 0.025);
    }
    for (let beat = 0; beat < 4; beat += 1) {
      const position = barIndex * 4 + beat;
      const length = timeAtBeat(position + 1) - timeAtBeat(position);
      const time = timeAtBeat(position) + Math.random() * 0.025;
      tone(context, output, chord[0] - 12 + (beat === 2 ? 7 : 0), time, length * 0.65, 'triangle', 0.18);
      if (beat % 2 === 0) kick(context, output, time);
      else percussion(context, output, noise, time, true);
      percussion(context, output, noise, time, false);
      percussion(context, output, noise, timeAtBeat(position + 0.5) + Math.random() * 0.025, false);
    }
  });
  renderGorgeChase(context, output, noise, duration);
  return context.startRendering().then((buffer) => {
    let firstBeat = 0;
    const sections = carolSections.map((section) => {
      const start = timeAtBeat(firstBeat);
      firstBeat += section.bars.length * 4;
      return [start, timeAtBeat(firstBeat)];
    });
    carolLoops.set(buffer, [[0, sections[2][1]], ...sections, [duration, duration + gorgeDuration]]);
    return buffer;
  });
}

export class ChristmasMusic {
  constructor(context) {
    this.context = context;
    this.master = context?.createGain();
    this.master?.gain.setValueAtTime(0, context.currentTime);
    this.master?.connect(context.destination);
    this.effects = context?.createGain();
    this.effects?.gain.setValueAtTime(0, context.currentTime);
    this.effects?.connect(context.destination);
    this.beeps = new Set();
    this.resourceActive = false;
    this.volume = 1;
    this.muted = false;
    this.paused = false;
    this.hidden = false;
    this.source = null;
    this.bufferPromise = null;
    this.carolIndex = 0;
    this.gorgeActive = false;
    this.disposed = false;
    this.unavailable = !context || typeof OfflineAudioContext === 'undefined';
  }

  async start() {
    if (this.unavailable || this.disposed || this.muted || this.resourceActive) return;
    try {
      const resumed = this.context.resume();
      this.bufferPromise ||= renderChristmasTheme(this.context.sampleRate);
      const [buffer] = await Promise.all([this.bufferPromise, resumed]);
      if (this.disposed || this.source || this.resourceActive) return;
      this.playBuffer(buffer);
    } catch {
      this.unavailable = true;
      this.onUnavailable?.();
    }
  }

  playBuffer(buffer) {
    const [start, end] = carolLoops.get(buffer)[this.gorgeActive ? winterPursuitIndex : this.carolIndex];
    this.source = this.context.createBufferSource();
    this.source.buffer = buffer;
    this.source.loop = true;
    this.source.loopStart = start;
    this.source.loopEnd = end;
    this.source.connect(this.master);
    this.source.start(0, start);
    this.updateVolume();
  }

  setCarol(index) {
    if (this.disposed || this.unavailable || !Number.isInteger(index) || index < 0 || index >= carolTitles.length) return;
    this.carolIndex = index;
    if (this.gorgeActive) return;
    this.restartTrack();
  }

  setGorgeActive(active) {
    if (this.disposed || this.gorgeActive === active) return;
    this.gorgeActive = active;
    this.restartTrack();
  }

  restartTrack() {
    if (this.disposed || this.unavailable) return;
    if (!this.source) { void this.start(); return; }
    const buffer = this.source.buffer;
    this.source.stop();
    this.source.disconnect();
    this.playBuffer(buffer);
  }

  setVolume(volume) {
    if (!Number.isFinite(volume)) return;
    this.volume = Math.min(1, Math.max(0, volume));
    this.updateVolume();
  }

  setResourceActive(active) {
    if (this.disposed || this.resourceActive === active) return;
    this.resourceActive = active;
    this.stopBeeps();
    if (active) {
      this.source?.stop();
      this.source?.disconnect();
      this.source = null;
      void this.context?.resume().catch(() => {});
    } else this.restartTrack();
    this.updateVolume();
    this.onResourceChange?.();
  }

  beep(kind) {
    if (!this.resourceActive || this.disposed || this.muted || this.paused || this.hidden || this.context?.state !== 'running') return;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    const time = this.context.currentTime;
    const [frequency, duration] = { step: [880, 0.035], catch: [1760, 0.07], miss: [440, 0.14] }[kind];
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(frequency, time);
    if (kind === 'miss') oscillator.frequency.exponentialRampToValueAtTime(110, time + duration);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(0.2, time + 0.003);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(envelope).connect(this.effects);
    const voice = { oscillator, envelope };
    this.beeps.add(voice);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      this.beeps.delete(voice);
    };
    oscillator.start(time);
    oscillator.stop(time + duration);
  }

  stopBeeps() {
    this.beeps.forEach(({ oscillator, envelope }) => {
      oscillator.stop();
      oscillator.disconnect();
      envelope.disconnect();
    });
    this.beeps.clear();
  }

  setMuted(muted) {
    this.muted = muted;
    this.updateVolume();
    if (!muted) void this.start();
  }

  setPaused(paused) {
    this.paused = paused;
    this.updateVolume();
    if (!paused && this.bufferPromise) void this.start();
  }

  setHidden(hidden) {
    this.hidden = hidden;
    this.updateVolume();
    if (!hidden && this.bufferPromise) void this.start();
  }

  updateVolume() {
    if (!this.master || this.disposed) return;
    const volume = this.muted || this.paused || this.hidden ? 0 : 0.3 * this.volume;
    if (!volume) this.stopBeeps();
    this.effects.gain.cancelScheduledValues(this.context.currentTime);
    this.effects.gain.setTargetAtTime(volume, this.context.currentTime, 0.005);
    this.master.gain.cancelScheduledValues(this.context.currentTime);
    this.master.gain.setTargetAtTime(this.resourceActive ? 0 : volume, this.context.currentTime, 0.025);
  }

  dispose() {
    this.disposed = true;
    this.stopBeeps();
    this.source?.stop();
    this.source?.disconnect();
    this.master?.disconnect();
    this.effects?.disconnect();
  }
}