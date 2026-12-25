import type { AudioOutput } from '../src/index.js';

/** An output whose clock follows the (fake) timers. `starts` has the time of each oscillator or noise started. */
export function fakeOutput(): { output: AudioOutput; starts: number[] } {
  const starts: number[] = [];
  const param = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} };
  const node = () => ({
    gain: param, frequency: param, detune: param, Q: param,
    connect: (next: unknown) => next, disconnect() {}, stop() {}, start: (time: number) => { starts.push(time); },
  });
  const begin = performance.now();
  const context = {
    get currentTime() { return (performance.now() - begin) / 1000; },
    sampleRate: 8000, state: 'running', destination: node(), resume: async () => {},
    createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createStereoPanner: node,
    createBuffer: (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
  };
  return { output: { context, destination: context.destination } as unknown as AudioOutput, starts };
}
