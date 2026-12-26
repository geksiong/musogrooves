export interface AudioOutput {
    context: AudioContext;
    /** What to connect sounds to. */
    destination: AudioNode;
}
/** An output, or a function that gets one when sound is first needed. */
export type AudioOutputSource = AudioOutput | (() => AudioOutput);
/** Makes an audio context, unless given one, and a gentle limiter to keep many sounds at once from distorting. */
export declare function createAudioOutput(context?: AudioContext): AudioOutput;
/** Runs `callback` when the audio clock reaches `time`. Returns the timer. */
export declare function callAt(context: AudioContext, time: number, callback: () => void): ReturnType<typeof setTimeout>;
