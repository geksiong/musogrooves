import type { GroovePatternPreset } from './groove-types.js';
import { type BeatChord } from './progression.js';
import { type PianoVoicing } from './voicings.js';
export type TrackName = 'rhythm' | 'bass' | 'synth' | 'percussion';
export interface TrackSettings {
    /** 0 to 1.5. */
    volume: number;
    muted: boolean;
    solo: boolean;
}
export interface GrooveInstruments {
    rhythm: string;
    bass: string;
    synth: string;
}
/** What is needed to work out the sounds of a beat. */
export interface PlanSettings {
    progression: readonly BeatChord[];
    /** From `voiceProgression`, one per beat. */
    voicings: readonly (PianoVoicing | null)[];
    /** Null plays the chords as `arpeggio` says instead. */
    groove: GroovePatternPreset | null;
    arpeggio: {
        preset: string;
        rate: string;
    };
    instruments: GrooveInstruments;
    tracks: Record<TrackName, TrackSettings>;
    volume: number;
}
/** One sound to play. `time` and `duration` are in seconds; `notes` are MIDI numbers. */
export type SoundEvent = {
    track: 'rhythm' | 'bass' | 'synth';
    instrument: string;
    notes: number[];
    duration: number;
    accent: boolean;
    volume: number;
    time: number;
} | {
    track: 'percussion';
    sound: string;
    accent: boolean;
    volume: number;
    time: number;
};
/** When a display should move on, and to what. */
export interface StepEvent {
    time: number;
    /** Beat of the progression. */
    beatIndex: number;
    /** Step of the groove pattern, or null without a groove. */
    step: number | null;
    /** Set if the chord of the next beat is played early. */
    push: ChordPush | null;
}
/** Beats count from 0. */
export interface ChordPush {
    fromBeat: number;
    toBeat: number;
    chord: string;
}
export interface BeatPlan {
    sounds: SoundEvent[];
    steps: StepEvent[];
}
/** Whether a track sounds, going by mute and solo. */
export declare function isTrackAudible(tracks: Record<TrackName, TrackSettings>, name: TrackName): boolean;
/**
 * Works out everything that sounds on one beat.
 * `beat` counts from the start of the progression and is not wrapped.
 */
export declare function planBeat(settings: PlanSettings, beat: number, beatsPerMeasure: number, time: number, beatDuration: number): BeatPlan;
