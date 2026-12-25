/** What sounds on one beat. An empty name carries on the chord before it, and "N.C." is a rest. */
export interface BeatChord {
    name: string;
}
/** A beat with an id, for use as a key in lists. */
export interface ProgressionChord extends BeatChord {
    id: string;
}
/** Makes a progression from the `chordsPerBeat` of a preset. */
export declare const createProgression: (chordsPerBeat: readonly string[]) => ProgressionChord[];
export declare function isValidChordName(name?: string | null): boolean;
/** Whether a name means "no chord": "N.C." or "NC". Only the drums play then. */
export declare const isNoChord: (name: string) => boolean;
/** The chord (or "N.C.") of a beat: its own, or the last one before it, going round from the end if need be. */
export declare function getEffectiveChord(progression: readonly BeatChord[], beatIndex: number): {
    chord: string;
    isExplicit: boolean;
} | null;
export declare const setBeat: (progression: readonly ProgressionChord[], index: number, name: string) => ProgressionChord[];
export declare const insertBeat: (progression: readonly ProgressionChord[], index: number, name?: string) => ProgressionChord[];
/** Deletes a beat. The last one left is emptied instead. */
export declare const deleteBeat: (progression: readonly ProgressionChord[], index: number) => ProgressionChord[];
/** Adds empty beats to the end, such as a measure of them. */
export declare const addBeats: (progression: readonly ProgressionChord[], count: number) => ProgressionChord[];
export declare const transposeProgression: <T extends BeatChord>(progression: readonly T[], semitones: number, accidentals?: 'sharp' | 'flat', key?: string) => T[];
export declare const toggleProgressionEnharmonics: <T extends BeatChord>(progression: readonly T[]) => T[];
/** The shortest way from one key to another, from -5 to 6 semitones. */
export declare function semitonesBetweenKeys(from: string, to: string): number;
