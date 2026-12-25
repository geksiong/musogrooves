import { ROOT_OFFSETS, toggleEnharmonicSpelling, transposeChord } from './chords.js';

/** What sounds on one beat. An empty name carries on the chord before it, and "N.C." is a rest. */
export interface BeatChord { name: string }

/** A beat with an id, for use as a key in lists. */
export interface ProgressionChord extends BeatChord { id: string }

const newBeat = (name = ''): ProgressionChord => ({ id: Math.random().toString(36).slice(2, 11), name });

/** Makes a progression from the `chordsPerBeat` of a preset. */
export const createProgression = (chordsPerBeat: readonly string[]): ProgressionChord[] => chordsPerBeat.map(newBeat);

export function isValidChordName(name?: string | null): boolean {
  return !!name && !['', '-', '—', '–', '_'].includes(name.trim());
}

/** Whether a name means "no chord": "N.C." or "NC". Only the drums play then. */
export const isNoChord = (name: string): boolean => /^n\.?c\.?$/i.test(name.trim());

/** The chord (or "N.C.") of a beat: its own, or the last one before it, going round from the end if need be. */
export function getEffectiveChord(
  progression: readonly BeatChord[], beatIndex: number,
): { chord: string; isExplicit: boolean } | null {
  const length = progression.length;
  if (beatIndex < 0 || beatIndex >= length) return null;
  for (let back = 0; back < length; back++) {
    const name = progression[(beatIndex - back + length) % length].name;
    if (isValidChordName(name)) return { chord: name.trim(), isExplicit: back === 0 };
  }
  return null;
}

// Editing. These return a new progression.

export const setBeat = (progression: readonly ProgressionChord[], index: number, name: string): ProgressionChord[] =>
  progression.map((beat, i) => (i === index ? { ...beat, name } : beat));

export const insertBeat = (progression: readonly ProgressionChord[], index: number, name = ''): ProgressionChord[] =>
  progression.toSpliced(index, 0, newBeat(name));

/** Deletes a beat. The last one left is emptied instead. */
export const deleteBeat = (progression: readonly ProgressionChord[], index: number): ProgressionChord[] =>
  progression.length <= 1 ? [newBeat()] : progression.filter((_, i) => i !== index);

/** Adds empty beats to the end, such as a measure of them. */
export const addBeats = (progression: readonly ProgressionChord[], count: number): ProgressionChord[] =>
  [...progression, ...Array.from({ length: count }, () => newBeat())];

export const transposeProgression = <T extends BeatChord>(
  progression: readonly T[], semitones: number, accidentals?: 'sharp' | 'flat', key?: string,
): T[] => progression.map(beat => ({ ...beat, name: transposeChord(beat.name, semitones, accidentals, key) }));

export const toggleProgressionEnharmonics = <T extends BeatChord>(progression: readonly T[]): T[] =>
  progression.map(beat => ({ ...beat, name: toggleEnharmonicSpelling(beat.name) }));

/** The shortest way from one key to another, from -5 to 6 semitones. */
export function semitonesBetweenKeys(from: string, to: string): number {
  const offset = (key: string) => ROOT_OFFSETS[key.match(/^[A-G][#b]?/)?.[0] ?? 'C'] ?? 0;
  const up = (offset(to) - offset(from) + 12) % 12;
  return up > 6 ? up - 12 : up;
}
