export declare function midiToFreq(midi: number): number;
export declare function playPercussionSound(ctx: AudioContext, soundId: string, isAccent: boolean, volume: number, time: number, outputTarget: AudioNode): void;
export declare function playBassSound(ctx: AudioContext, bassId: string, midiNote: number, duration: number, volume: number, isAccent: boolean, time: number, outputTarget: AudioNode): void;
export declare function playRhythmChordSound(ctx: AudioContext, rhythmId: string, midiNotes: number[], duration: number, volume: number, isAccent: boolean, time: number, outputTarget: AudioNode, options?: {
    isStrummed?: boolean;
}): void;
export declare function playSynthSound(ctx: AudioContext, synthId: string, midiNotes: number[], duration: number, volume: number, isAccent: boolean, time: number, outputTarget: AudioNode): void;
