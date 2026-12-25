import type { BeatPattern, MetronomeVoice, SubdivisionType } from './metronome-types.js';
import { type AudioOutput, type AudioOutputSource } from './output.js';
import { Store } from './store.js';
export interface MetronomeState {
    /** Whether the clicks sound. The beat may also be running silently for a groove. */
    isPlaying: boolean;
    bpm: number;
    pattern: BeatPattern;
    /** 0 to 1. */
    volume: number;
    /** Steps of the first voice since the start, not wrapped at the measure. */
    currentBeat: number;
}
/** Called a little ahead of each step of the first voice. `time` is on the audio clock. */
export type BeatListener = (step: number, time: number, beatDuration: number) => void;
export declare const stepsPerBeat: (voice: MetronomeVoice) => number;
/** Steps of the first voice in a measure. */
export declare const measureLength: (pattern: BeatPattern) => number;
/** Plays the voices of a beat pattern, and keeps time for anything else that follows the beat. */
export declare class Metronome extends Store<MetronomeState> {
    #private;
    constructor(output?: AudioOutputSource, options?: {
        bpm?: number;
        volume?: number;
        pattern?: BeatPattern;
    });
    /** The audio output, created now if it was not yet. */
    get output(): AudioOutput;
    /** Browsers only allow sound from a click or key press, so call this from one. */
    start(): void;
    stop(): void;
    setBpm(bpm: number): void;
    setVolume(volume: number): void;
    /** Changes the pattern, without losing the beat if it is running. Leaves the tempo alone. */
    setPattern(pattern: BeatPattern): void;
    /** Follows the beat, which runs while anything follows it even if the clicks are off. Returns a function that stops it. */
    onBeat(listener: BeatListener): () => void;
}
/** Changes how the beats of a voice are divided, keeping the accents on the beats. */
export declare function setVoiceSubdivision(voice: MetronomeVoice, subdivision: SubdivisionType): MetronomeVoice;
/** Works out a tempo from the last four taps. */
export declare class TapTempo {
    #private;
    /** Returns the tempo, or null until there are two taps. */
    tap(nowMs?: number): number | null;
    reset(): void;
}
