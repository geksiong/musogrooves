import { playClick } from './clicks.js';
import { METRONOME_PRESETS } from './metronome-presets.js';
import type { BeatPattern, MetronomeVoice, SubdivisionType } from './metronome-types.js';
import { callAt, createAudioOutput, type AudioOutput, type AudioOutputSource } from './output.js';
import { Store } from './store.js';

const LOOKAHEAD_MS = 20;
const SCHEDULE_AHEAD_SEC = 0.35;
const DEFAULT_SWING = 2 / 3;

export interface MetronomeState {
  /** Whether the clicks sound. The beat may also be running silently for a groove. */
  isPlaying: boolean;
  bpm: number;
  pattern: BeatPattern;
  /** 0 to 1. */
  volume: number;
  /** Steps of the first voice since the start, not wrapped at the measure. */
  currentBeat: number;
}

/** Called a little ahead of each step of the first voice. `time` is on the audio clock. */
export type BeatListener = (step: number, time: number, beatDuration: number) => void;

export const stepsPerBeat = (voice: MetronomeVoice): number =>
  voice.isTripleTime ? 3 : voice.isDoubleTime || voice.isSwing ? 2 : 1;

const voiceLength = (voice: MetronomeVoice | undefined): number => voice?.pattern?.length || voice?.beats || 4;

/** Steps of the first voice in a measure. */
export const measureLength = (pattern: BeatPattern): number => voiceLength(pattern.voices[0]);

/** Plays the voices of a beat pattern, and keeps time for anything else that follows the beat. */
export class Metronome extends Store<MetronomeState> {
  #source: AudioOutputSource;
  #output: AudioOutput | undefined;
  #timer: ReturnType<typeof setInterval> | undefined;
  #visualTimers = new Set<ReturnType<typeof setTimeout>>();
  #beatListeners = new Set<BeatListener>();
  #voices: { nextTime: number; step: number }[] = [];

  constructor(output: AudioOutputSource = () => createAudioOutput(), options: { bpm?: number; volume?: number; pattern?: BeatPattern } = {}) {
    super({
      isPlaying: false,
      bpm: checkBpm(options.bpm ?? 120),
      volume: options.volume ?? 0.8,
      pattern: options.pattern ?? METRONOME_PRESETS.find(p => p.id === '4-4')!,
      currentBeat: 0,
    });
    this.#source = output;
  }

  /** The audio output, created now if it was not yet. */
  get output(): AudioOutput {
    return this.#output ??= typeof this.#source === 'function' ? this.#source() : this.#source;
  }

  /** Browsers only allow sound from a click or key press, so call this from one. */
  start(): void {
    this.setState({ isPlaying: true });
    this.#run();
  }

  stop(): void {
    this.setState({ isPlaying: false });
    this.#haltIfUnused();
  }

  setBpm(bpm: number): void {
    this.setState({ bpm: checkBpm(bpm) });
  }

  setVolume(volume: number): void {
    this.setState({ volume });
  }

  /** Changes the pattern, without losing the beat if it is running. Leaves the tempo alone. */
  setPattern(pattern: BeatPattern): void {
    if (this.#timer !== undefined) {
      const old = this.#voices;
      const first = old[0];
      this.#voices = pattern.voices.map((_, i) => ({
        nextTime: old[i]?.nextTime || first?.nextTime || this.output.context.currentTime + 0.05,
        step: old[i]?.step || first?.step || 0,
      }));
    }
    this.setState({ pattern });
  }

  /** Follows the beat, which runs while anything follows it even if the clicks are off. Returns a function that stops it. */
  onBeat(listener: BeatListener): () => void {
    this.#beatListeners.add(listener);
    this.#run();
    return () => {
      if (this.#beatListeners.delete(listener)) this.#haltIfUnused();
    };
  }

  #run(): void {
    const { context } = this.output;
    if (context.state === 'suspended') void context.resume();
    if (this.#timer !== undefined) return;
    const nextTime = context.currentTime + 0.05;
    this.#voices = this.getState().pattern.voices.map(() => ({ nextTime, step: 0 }));
    this.#timer = setInterval(() => this.#schedule(), LOOKAHEAD_MS);
  }

  #haltIfUnused(): void {
    if (this.getState().isPlaying || this.#beatListeners.size > 0) return;
    clearInterval(this.#timer);
    this.#timer = undefined;
    this.#visualTimers.forEach(clearTimeout);
    this.#visualTimers.clear();
    this.setState({ currentBeat: 0 });
  }

  #schedule(): void {
    const { context, destination } = this.output;
    const { pattern, bpm, volume, isPlaying } = this.getState();
    const master = pattern.voices[0];
    if (!master) return;
    const measureDuration = (60 / bpm) * (voiceLength(master) / stepsPerBeat(master));
    const swing = pattern.swingRatio ?? DEFAULT_SWING;

    pattern.voices.forEach((voice, i) => {
      if (!voice.active) return;
      const state = this.#voices[i] ??= { nextTime: context.currentTime + 0.05, step: 0 };
      const length = voiceLength(voice);
      const beatDuration = measureDuration / (length / stepsPerBeat(voice));

      while (state.nextTime < context.currentTime + SCHEDULE_AHEAD_SEC) {
        const { nextTime: time, step } = state;
        const inMeasure = step % length;
        const value = voice.pattern?.length ? voice.pattern[inMeasure] : inMeasure === 0 ? 2 : 1;
        if (isPlaying && value > 0 && !voice.muted) {
          playClick(context, voice.sound, value === 2, voice.volume * volume, time, destination);
        }

        let interval = measureDuration / length;
        if (voice.isSwing && length % 2 === 0) interval = beatDuration * (inMeasure % 2 === 0 ? swing : 1 - swing);
        state.nextTime += interval;
        state.step++;

        if (i === 0) this.#announce(step, time, beatDuration);
      }
    });
  }

  #announce(step: number, time: number, beatDuration: number): void {
    for (const listener of [...this.#beatListeners]) {
      try {
        listener(step, time, beatDuration);
      } catch (error) {
        console.error('Error in a beat listener:', error); // the beat goes on
      }
    }
    const timer = callAt(this.output.context, time, () => {
      this.#visualTimers.delete(timer);
      this.setState({ currentBeat: step });
    });
    this.#visualTimers.add(timer);
  }
}

function checkBpm(bpm: number): number {
  if (!(bpm > 0 && Number.isFinite(bpm))) throw new RangeError(`Invalid tempo: ${bpm}`);
  return bpm;
}

/** Changes how the beats of a voice are divided, keeping the accents on the beats. */
export function setVoiceSubdivision(voice: MetronomeVoice, subdivision: SubdivisionType): MetronomeVoice {
  const next = {
    ...voice,
    subdivision,
    isDoubleTime: subdivision === 'double',
    isTripleTime: subdivision === 'triple',
    isSwing: subdivision === 'swing',
  };
  const from = stepsPerBeat(voice);
  const to = stepsPerBeat(next);
  if (from === to) return next;
  const old = voice.pattern ?? Array<number>(voice.beats || 4).fill(1);
  const beats = Math.max(1, Math.round(old.length / from));
  const pattern = Array.from({ length: beats * to }, (_, i) => (i % to === 0 ? old[(i / to) * from] ?? 1 : 1));
  return { ...next, pattern, beats: pattern.length };
}

/** Works out a tempo from the last four taps. */
export class TapTempo {
  #taps: number[] = [];

  /** Returns the tempo, or null until there are two taps. */
  tap(nowMs: number = performance.now()): number | null {
    this.#taps = [...this.#taps, nowMs].slice(-4);
    const span = nowMs - this.#taps[0];
    return span > 0 ? Math.round((60000 * (this.#taps.length - 1)) / span) : null;
  }

  reset(): void {
    this.#taps = [];
  }
}
