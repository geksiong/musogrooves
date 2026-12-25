export interface ChordSuggestion {
    chord: string;
    label: string;
    reason: string;
    type?: 'extension' | 'substitute' | 'cadence' | 'passing' | 'modal';
}
/**
 * Parses a chord string into root and suffix
 */
export declare function parseChordParts(chordName: string): {
    root: string;
    suffix: string;
} | null;
/**
 * Deterministic music theory chord suggestion engine.
 * Generates alternative chords or context-aware suggestions without AI.
 */
export declare function getSuggestedChords(currentChordName: string | null | undefined, prevChordName?: string | null | undefined, nextChordName?: string | null | undefined, useFlats?: boolean): ChordSuggestion[];
