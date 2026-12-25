export declare const ROOT_OFFSETS: Record<string, number>;
export declare const CHORD_ROOTS_SHARP: string[];
export declare const CHORD_ROOTS_FLAT: string[];
export declare const ENHARMONIC_SWAP_MAP: Record<string, string>;
export interface ParsedNote {
    letterChar: string;
    letter: number;
    accidental: number;
    pitchClass: number;
}
export declare function parseNote(noteStr: string): ParsedNote | null;
export declare function parseKeyContext(keyContext?: string): {
    rootLetter: number;
    rootPitchClass: number;
};
export declare function transposeChord(chordName: string, semitones: number, forceAccidental?: 'sharp' | 'flat', keyContext?: string): string;
export declare function formatChordName(chordName: string): string;
export declare function toggleEnharmonicSpelling(chordName: string): string;
