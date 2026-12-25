export interface ProgressionPreset {
    id: string;
    name: string;
    genre: string;
    timeSignature: '4/4' | '3/4' | '6/8' | '5/4';
    description: string;
    bpm?: number;
    chordsPerBeat: string[];
    isCustom?: boolean;
}
export declare const PROGRESSION_PRESETS: ProgressionPreset[];
