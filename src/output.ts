export interface AudioOutput {
  context: AudioContext;
  /** What to connect sounds to. */
  destination: AudioNode;
}

/** An output, or a function that gets one when sound is first needed. */
export type AudioOutputSource = AudioOutput | (() => AudioOutput);

/** Makes an audio context, unless given one, and a gentle limiter to keep many sounds at once from distorting. */
export function createAudioOutput(context: AudioContext = new AudioContext({ latencyHint: 'interactive' })): AudioOutput {
  const destination = context.createGain();
  destination.gain.value = 0.85;
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 18;
  limiter.ratio.value = 3.5;
  limiter.attack.value = 0.005;
  limiter.release.value = 0.2;
  destination.connect(limiter).connect(context.destination);
  return { context, destination };
}

/** Runs `callback` when the audio clock reaches `time`. Returns the timer. */
export function callAt(context: AudioContext, time: number, callback: () => void): ReturnType<typeof setTimeout> {
  return setTimeout(callback, Math.max(0, (time - context.currentTime) * 1000));
}
