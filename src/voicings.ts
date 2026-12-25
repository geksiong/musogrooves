// The only file that uses musochords.
import { parseChordDetails, solveProgressionVoicings, type PianoVoicing, type PianoVoicingStyle } from 'musochords';
import { getEffectiveChord, isNoChord, type BeatChord } from './progression.js';

export type { PianoVoicing, PianoVoicingStyle };

/** A keyboard voicing for each beat, led smoothly from chord to chord. Null where no chord sounds. */
export function voiceProgression(progression: readonly BeatChord[], style: PianoVoicingStyle): (PianoVoicing | null)[] {
  const chords: string[] = [];
  const chordOfBeat = progression.map((_, beat) => {
    const chord = getEffectiveChord(progression, beat)?.chord;
    if (!chord || isNoChord(chord)) return -1;
    if (chord !== chords.at(-1)) chords.push(chord);
    return chords.length - 1;
  });
  if (chords.length === 0) return progression.map(() => null);
  const voicings = solveProgressionVoicings(chords, style);
  return chordOfBeat.map(i => voicings[i] ?? null);
}

/** Semitones above C for each note of a chord, e.g. [2, 5, 9] for Dm. Not a chord: C major. */
export function getIntervalsForChord(chordName: string): number[] {
  const chord = parseChordDetails(chordName);
  return chord ? chord.intervals.map(i => i + chord.rootPitchClass) : [0, 4, 7];
}
