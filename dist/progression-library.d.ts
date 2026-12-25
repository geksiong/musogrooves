export interface ProgressionVariation {
    id: string;
    name: string;
    description?: string;
    chordsPerBeat: string[];
}
export interface DetailedProgression {
    id: string;
    name: string;
    genre: 'J-Pop / Anime' | 'Pop' | 'Jazz' | 'Rock' | 'Blues' | 'R&B / Soul' | 'Bossa Nova' | 'Flamenco' | 'Country / Folk';
    timeSignature: '4/4' | '3/4' | '6/8' | '5/4';
    bpm?: number;
    description: string;
    popularSongs: string[];
    variations: ProgressionVariation[];
}
export declare const CHORD_PROGRESSIONS_LIBRARY: DetailedProgression[];
