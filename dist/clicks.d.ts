import { MetronomeSound } from './metronome-types.js';
/** One metronome click. `time` is on the clock of the audio context. */
export declare function playClick(ctx: BaseAudioContext, sound: MetronomeSound, isAccent: boolean, volume: number, time: number, output: AudioNode): void;
