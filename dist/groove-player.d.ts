import { type Metronome } from './metronome.js';
import { type AudioOutput } from './output.js';
import { type ChordPush, type PlanSettings, type SoundEvent, type TrackName, type TrackSettings } from './plan.js';
import { Store } from './store.js';
import { type PianoVoicing, type PianoVoicingStyle } from './voicings.js';
export interface GrooveSettings extends Omit<PlanSettings, 'voicings'> {
    voicingStyle: PianoVoicingStyle;
    /** One measure of clicks before the progression starts. */
    countIn: boolean;
}
export interface GrooveState extends GrooveSettings {
    /** Worked out from the progression and the style, one per beat. */
    voicings: readonly (PianoVoicing | null)[];
    isPlaying: boolean;
    /** Waiting for the metronome to reach the next measure. */
    isPendingStart: boolean;
    /** Beat of the count-in, from 1. 0 when not counting in. */
    countInBeat: number;
    /** Beat of the progression. */
    currentIndex: number;
    /** Step of the groove pattern. */
    currentStep: number;
    /** Set while the chord of the next beat is being played early. */
    push: ChordPush | null;
}
/** Plays a sound. Give your own to `GroovePlayer` to use samples or MIDI instead of the synth. */
export type PlaySound = (event: SoundEvent, output: AudioOutput) => void;
/** Plays a sound with the built-in synth. */
export declare const playSound: PlaySound;
/** Loops a chord progression with a groove, in time with a metronome. */
export declare class GroovePlayer extends Store<GrooveState> {
    #private;
    readonly metronome: Metronome;
    constructor(metronome: Metronome, settings?: Partial<GrooveSettings>, play?: PlaySound);
    /** Changes settings, also while playing. A different groove brings its own instruments, unless you give some. */
    update(settings: Partial<GrooveSettings>): void;
    /** Changes the volume, mute or solo of a track. Solo also unmutes it. */
    setTrack(name: TrackName, patch: Partial<TrackSettings>): void;
    /**
     * Starts from the top of the progression. If the metronome is already going, waits for its next measure.
     * Browsers only allow sound from a click or key press, so call this from one.
     */
    start(): void;
    /** Sounds already scheduled, up to a beat or so, still ring out. */
    stop(): void;
}
