import type { MetronomeSound } from './metronome-types.js';
export type ChordTriggerType = 'OFF' | 'CHORD' | 'CHORD_ACCENT' | 'PUSH_NEXT_CHORD' | 'PUSH_NEXT_ACCENT' | 'ROOT' | 'ROOT_ACCENT' | 'PUSH_NEXT_ROOT' | 'ARPEGGIO';
export type BassTriggerType = 'OFF' | 'ROOT' | 'ROOT_ACCENT' | 'FIFTH' | 'PUSH_NEXT_ROOT' | 'PUSH_NEXT_FIFTH' | 'WALKING';
export type SynthTriggerType = 'OFF' | 'PAD' | 'LEAD_ROOT' | 'LEAD_ACCENT' | 'LEAD_FIFTH' | 'LEAD_OCTAVE' | 'PUSH_NEXT_LEAD' | 'ARP_FLOURISH';
export interface PercussionLayer {
    id: string;
    name: string;
    sound: string | MetronomeSound;
    volume: number;
    muted?: boolean;
    solo?: boolean;
    pattern: number[];
}
export type GrooveGenre = 'Rock' | 'Pop' | 'Funk' | 'Jazz' | 'Latin' | 'World' | 'Flamenco';
export interface GroovePatternPreset {
    id: string;
    name: string;
    genre: GrooveGenre;
    timeSignature: '4/4' | '3/4' | '6/8' | '5/4';
    subdivisionsPerBeat: number;
    defaultBpm: number;
    swingRatio?: number;
    description: string;
    hasEarlyPush?: boolean;
    chordPattern: ChordTriggerType[];
    bassPattern: BassTriggerType[];
    synthPattern?: SynthTriggerType[];
    percussionLayers: PercussionLayer[];
    drumSetId?: string;
    rhythmInstrument?: string;
    bassInstrument?: string;
    synthInstrument?: string;
    isUserPreset?: boolean;
}
export declare function getChordTriggerLabel(trigger: ChordTriggerType): {
    label: string;
    short: string;
};
export declare function getBassTriggerLabel(trigger: BassTriggerType): {
    label: string;
    short: string;
};
export declare function getSynthTriggerLabel(trigger: SynthTriggerType): {
    label: string;
    short: string;
};
