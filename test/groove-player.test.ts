import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  GROOVE_PRESETS, GroovePlayer, METRONOME_PRESETS, Metronome, createProgression, type GrooveSettings, type SoundEvent,
} from '../src/index.js';
import { fakeOutput } from './fake-audio.js';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function setup(settings: Partial<GrooveSettings> = {}) {
  const { output, starts } = fakeOutput();
  const metronome = new Metronome(output, { bpm: 60, pattern: METRONOME_PRESETS.find(p => p.id === '4-4')! });
  const sounds: SoundEvent[] = [];
  const player = new GroovePlayer(metronome, { countIn: false, ...settings }, sound => sounds.push(sound));
  return { metronome, player, sounds, starts };
}

it('counts in for a measure, then loops the progression', () => {
  const { player, sounds } = setup({ countIn: true, progression: createProgression(['C', 'F']) });
  player.start();
  vi.advanceTimersByTime(2500);
  expect(player.getState()).toMatchObject({ countInBeat: 3, currentIndex: 0 });
  expect(sounds.every(s => s.track === 'percussion' && s.sound === 'woodblock')).toBe(true);
  vi.advanceTimersByTime(2700);
  expect(player.getState()).toMatchObject({ countInBeat: 0, currentIndex: 1 });
  vi.advanceTimersByTime(1000);
  expect(player.getState().currentIndex).toBe(0);
});

it('waits for the next measure of a metronome already going', () => {
  const { metronome, player, sounds } = setup();
  metronome.start();
  vi.advanceTimersByTime(1500);
  player.start();
  expect(player.getState().isPendingStart).toBe(true);
  vi.advanceTimersByTime(3000);
  expect(player.getState().isPendingStart).toBe(false);
  expect(sounds[0].time).toBeCloseTo(4.05, 6);
});

it('reports a chord played early', () => {
  const groove = GROOVE_PRESETS.find(g => g.id === 'rock-driving-push')!; // pushes on the "and" of 2
  const { player } = setup({ groove, progression: createProgression(['C', '', 'G', '']) });
  player.start();
  vi.advanceTimersByTime(1600);
  expect(player.getState().push).toEqual({ fromBeat: 1, toBeat: 2, chord: 'G' });
  vi.advanceTimersByTime(500);
  expect(player.getState().push).toBeNull();
});

it('stops the beat only if the metronome is not clicking', () => {
  const { metronome, player } = setup();
  metronome.start();
  player.start();
  metronome.stop();
  vi.advanceTimersByTime(1500);
  expect(metronome.getState().currentBeat).toBe(1);
  player.stop();
  expect(metronome.getState().currentBeat).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

it('takes the instruments of a new groove, but keeps yours when it is only edited', () => {
  const { player } = setup();
  const groove = GROOVE_PRESETS[3];
  player.update({ groove });
  expect(player.getState().instruments.rhythm).toBe(groove.rhythmInstrument);
  player.update({ instruments: { ...player.getState().instruments, rhythm: 'rhythm_marimba' } });
  player.update({ groove: { ...groove, swingRatio: 0.6 } });
  expect(player.getState().instruments.rhythm).toBe('rhythm_marimba');
});

it('unmutes a track made solo, and tells subscribers', () => {
  const { player } = setup();
  const listener = vi.fn();
  player.subscribe(listener);
  player.setTrack('bass', { muted: true });
  player.setTrack('bass', { solo: true, volume: 9 });
  expect(player.getState().tracks.bass).toEqual({ solo: true, muted: false, volume: 1.5 });
  expect(listener).toHaveBeenCalledTimes(2);
});

it('makes sound with the built-in synth', () => {
  const { output, starts } = fakeOutput();
  new GroovePlayer(new Metronome(output), { countIn: false }).start();
  vi.advanceTimersByTime(1000);
  expect(starts.length).toBeGreaterThan(5);
});
