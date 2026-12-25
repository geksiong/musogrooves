import { type PianoVoicing, type PianoVoicingStyle } from 'musochords';
import { type BeatChord } from './progression.js';
export type { PianoVoicing, PianoVoicingStyle };
/** A keyboard voicing for each beat, led smoothly from chord to chord. Null where no chord sounds. */
export declare function voiceProgression(progression: readonly BeatChord[], style: PianoVoicingStyle): (PianoVoicing | null)[];
/** Semitones above C for each note of a chord, e.g. [2, 5, 9] for Dm. Not a chord: C major. */
export declare function getIntervalsForChord(chordName: string): number[];
