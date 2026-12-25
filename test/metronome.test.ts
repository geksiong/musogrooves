import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  METRONOME_PRESETS, Metronome, MetronomeSound, TapTempo, setVoiceSubdivision, type BeatPattern, type MetronomeVoice,
} from '../src/index.js';
import { fakeOutput } from './fake-audio.js';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

// The clock tick is a single oscillator, so there is one start for each click.
const voice = (pattern: number[], more: Partial<MetronomeVoice> = {}): MetronomeVoice =>
  ({ id: 0, sound: MetronomeSound.ClockTick, volume: 1, beats: pattern.length, active: true, pattern, ...more });
const pattern = (...voices: MetronomeVoice[]): BeatPattern => ({ ...METRONOME_PRESETS[0], voices });
const close = (actual: number[], expected: number[]) => {
  expect(actual.length).toBeGreaterThanOrEqual(expected.length);
  expected.forEach((time, i) => expect(actual[i]).toBeCloseTo(time, 6));
};

it('clicks evenly and skips silent steps', () => {
  const { output, starts } = fakeOutput();
  new Metronome(output, { bpm: 120, pattern: pattern(voice([2, 1, 0, 1])) }).start();
  vi.advanceTimersByTime(2500);
  close(starts, [0.05, 0.55, 1.55, 2.05]);
});

it('swings, and fits voices of different lengths in one measure', () => {
  const swung = fakeOutput();
  new Metronome(swung.output, { bpm: 60, pattern: { ...pattern(voice([2, 1, 1, 1], { isSwing: true })), swingRatio: 0.7 } }).start();
  vi.advanceTimersByTime(2000);
  close(swung.starts, [0.05, 0.75, 1.05, 1.75]);

  const poly = fakeOutput();
  new Metronome(poly.output, { bpm: 60, pattern: pattern(voice([1, 1, 1]), voice([1, 1])) }).start();
  vi.advanceTimersByTime(2500);
  close([...new Set(poly.starts.map(t => +t.toFixed(6)))].sort((a, b) => a - b), [0.05, 1.05, 1.55, 2.05]);
});

it('keeps the beat when the tempo and pattern change', () => {
  const { output } = fakeOutput();
  const metronome = new Metronome(output, { bpm: 60, pattern: pattern(voice([2, 1, 1, 1])) });
  const beats: [number, number][] = [];
  metronome.onBeat((step, time) => beats.push([step, time]));
  vi.advanceTimersByTime(1000); // steps 0 and 1 are scheduled
  metronome.setBpm(120);
  metronome.setPattern(pattern(voice([2, 1, 1])));
  vi.advanceTimersByTime(1500);
  expect(beats.map(b => b[0])).toEqual([0, 1, 2, 3]);
  close(beats.map(b => b[1]), [0.05, 1.05, 2.05, 2.55]);
});

it('runs silently while something follows the beat, and resets after', () => {
  const { output, starts } = fakeOutput();
  const metronome = new Metronome(output);
  const off = metronome.onBeat(() => {});
  vi.advanceTimersByTime(1200);
  expect(starts).toEqual([]);
  expect(metronome.getState()).toMatchObject({ isPlaying: false, currentBeat: 2 });
  off();
  expect(metronome.getState().currentBeat).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

it('refuses tempos that would never end', () => {
  const metronome = new Metronome(fakeOutput().output);
  for (const bpm of [0, -5, NaN, Infinity]) expect(() => metronome.setBpm(bpm)).toThrow(RangeError);
});

it('changes the subdivision of a voice and back', () => {
  const triple = setVoiceSubdivision(voice([2, 0, 1]), 'triple');
  expect(triple.pattern).toEqual([2, 1, 1, 0, 1, 1, 1, 1, 1]);
  expect(setVoiceSubdivision(triple, 'straight').pattern).toEqual([2, 0, 1]);
});

it('works out a tempo from taps', () => {
  const taps = new TapTempo();
  expect(taps.tap(1000)).toBeNull();
  expect(taps.tap(1500)).toBe(120);
});
