export interface AccompanimentInstrument {
    id: string;
    name: string;
    category: string;
    description: string;
    badge?: string;
    iconName?: string;
}
export interface DrumSetPiece {
    id: string;
    name: string;
    sound: string;
    defaultVolume: number;
    role: 'kick' | 'snare' | 'hihat' | 'cymbal' | 'percussion';
}
export interface DrumSet {
    id: string;
    name: string;
    category: string;
    description: string;
    badge: string;
    pieces: DrumSetPiece[];
}
export declare const DRUM_SETS: DrumSet[];
export declare const PERCUSSION_SOUNDS: {
    id: string;
    name: string;
    category: string;
    description: string;
}[];
export declare const BASS_INSTRUMENTS: AccompanimentInstrument[];
export declare const RHYTHM_INSTRUMENTS: AccompanimentInstrument[];
export declare const SYNTH_INSTRUMENTS: AccompanimentInstrument[];
export declare function getPercussionInfo(id: string): {
    id: string;
    name: string;
    category: string;
    description: string;
};
export declare function getDrumSetInfo(id: string): DrumSet;
export declare function getBassInfo(id: string): AccompanimentInstrument;
export declare function getRhythmInfo(id: string): AccompanimentInstrument;
export declare function getSynthInfo(id: string): AccompanimentInstrument;
