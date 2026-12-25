export declare enum TimeSignatureType {
    Standard = "standard",
    Flamenco = "flamenco",
    TradIrish = "trad_irish",
    Polyrhythm = "polyrhythm"
}
export declare enum MetronomeSound {
    Kick = "kick",
    Snare = "snare",
    HiHat = "hihat",
    Bass = "bass",
    Clap = "clap",
    Woodblock = "woodblock",
    Cowbell = "cowbell",
    ClockTick = "clocktick",
    Bodhran = "bodhran"
}
export type SubdivisionType = 'straight' | 'double' | 'triple' | 'swing';
export interface MetronomeVoice {
    id: number;
    sound: MetronomeSound;
    volume: number;
    muted?: boolean;
    beats: number;
    active: boolean;
    pattern?: number[];
    isDoubleTime?: boolean;
    isTripleTime?: boolean;
    isSwing?: boolean;
    subdivision?: SubdivisionType;
}
export interface BeatPattern {
    id: string;
    name: string;
    bpm: number;
    timeSignature: string;
    voices: MetronomeVoice[];
    countIn: boolean;
    type: TimeSignatureType;
    isUserPreset?: boolean;
    startBeat?: number;
    displayOffset?: number;
    swingRatio?: number;
}
