import { GROOVE_PRESETS } from './groove-presets.js';
import type { GroovePatternPreset } from './groove-types.js';
import { measureLength, type Metronome } from './metronome.js';
import { callAt, type AudioOutput } from './output.js';
import {
  planBeat, type ChordPush, type GrooveInstruments, type PlanSettings, type SoundEvent, type StepEvent,
  type TrackName, type TrackSettings,
} from './plan.js';
import { createProgression } from './progression.js';
import { Store } from './store.js';
import { playBassSound, playPercussionSound, playRhythmChordSound, playSynthSound } from './synth.js';
import { voiceProgression, type PianoVoicing, type PianoVoicingStyle } from './voicings.js';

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
export const playSound: PlaySound = (event, { context, destination }) => {
  const { track, accent, volume, time } = event;
  switch (track) {
    case 'percussion': return playPercussionSound(context, event.sound, accent, volume, time, destination);
    case 'rhythm': return playRhythmChordSound(context, event.instrument, event.notes, event.duration, volume, accent, time, destination);
    case 'bass': return playBassSound(context, event.instrument, event.notes[0], event.duration, volume, accent, time, destination);
    case 'synth': return playSynthSound(context, event.instrument, event.notes, event.duration, volume, accent, time, destination);
  }
};

const instrumentsOf = (groove: GroovePatternPreset, fallback: GrooveInstruments): GrooveInstruments => ({
  rhythm: groove.rhythmInstrument || fallback.rhythm,
  bass: groove.bassInstrument || fallback.bass,
  synth: groove.synthInstrument || fallback.synth,
});

function defaultSettings(groove: GroovePatternPreset | null = GROOVE_PRESETS[0]): GrooveSettings {
  const instruments = { rhythm: 'rhythm_piano', bass: 'bass_upright', synth: 'synth_silk_pad' };
  const track = (volume: number): TrackSettings => ({ volume, muted: false, solo: false });
  return {
    progression: createProgression(['C', '', '', '', 'G', '', '', '', 'Am', '', '', '', 'F', '', '', '']),
    voicingStyle: 'smooth_voice_leading',
    groove,
    arpeggio: { preset: 'Block', rate: '1x' },
    instruments: groove ? instrumentsOf(groove, instruments) : instruments,
    tracks: { rhythm: track(1), bass: track(1), synth: track(0.9), percussion: track(1) },
    volume: 0.85,
    countIn: true,
  };
}

/** Loops a chord progression with a groove, in time with a metronome. */
export class GroovePlayer extends Store<GrooveState> {
  readonly metronome: Metronome;
  #play: PlaySound;
  #detach: (() => void) | undefined;
  #timers = new Set<ReturnType<typeof setTimeout>>();
  /** Metronome step on which playing started, or null while waiting for a new measure. */
  #startStep: number | null = null;

  constructor(metronome: Metronome, settings: Partial<GrooveSettings> = {}, play: PlaySound = playSound) {
    const all = { ...defaultSettings(settings.groove), ...settings };
    super({
      ...all,
      voicings: voiceProgression(all.progression, all.voicingStyle),
      isPlaying: false, isPendingStart: false, countInBeat: 0, currentIndex: 0, currentStep: 0, push: null,
    });
    this.metronome = metronome;
    this.#play = play;
  }

  /** Changes settings, also while playing. A different groove brings its own instruments, unless you give some. */
  update(settings: Partial<GrooveSettings>): void {
    const old = this.getState();
    const patch: Partial<GrooveState> = { ...settings };
    if (settings.groove && settings.groove.id !== old.groove?.id && !settings.instruments) {
      patch.instruments = instrumentsOf(settings.groove, old.instruments);
    }
    const { progression, voicingStyle } = { ...old, ...settings };
    if (progression !== old.progression || voicingStyle !== old.voicingStyle) {
      patch.voicings = voiceProgression(progression, voicingStyle);
    }
    this.setState(patch);
  }

  /** Changes the volume, mute or solo of a track. Solo also unmutes it. */
  setTrack(name: TrackName, patch: Partial<TrackSettings>): void {
    const { tracks } = this.getState();
    const track = { ...tracks[name], ...(patch.solo ? { muted: false } : {}), ...patch };
    track.volume = Math.max(0, Math.min(1.5, track.volume));
    this.update({ tracks: { ...tracks, [name]: track } });
  }

  /**
   * Starts from the top of the progression. If the metronome is already going, waits for its next measure.
   * Browsers only allow sound from a click or key press, so call this from one.
   */
  start(): void {
    if (this.#detach) return;
    const { isPlaying, currentBeat, pattern } = this.metronome.getState();
    const wait = isPlaying && currentBeat % measureLength(pattern) !== 0;
    this.#startStep = wait ? null : currentBeat;
    this.setState({ isPlaying: true, isPendingStart: wait, countInBeat: !wait && this.getState().countIn ? 1 : 0 });
    this.#detach = this.metronome.onBeat((step, time, duration) => this.#onBeat(step, time, duration));
  }

  /** Sounds already scheduled, up to a beat or so, still ring out. */
  stop(): void {
    this.#detach?.();
    this.#detach = undefined;
    this.#timers.forEach(clearTimeout);
    this.#timers.clear();
    this.setState({ isPlaying: false, isPendingStart: false, countInBeat: 0, currentStep: 0, push: null });
  }

  #onBeat(step: number, time: number, beatDuration: number): void {
    const state = this.getState();
    const metronome = this.metronome.getState();
    const measure = measureLength(metronome.pattern);

    if (this.#startStep === null) {
      if (step % measure !== 0) return;
      this.#startStep = step;
      this.setState({ isPendingStart: false, countInBeat: state.countIn ? 1 : 0 });
    }
    let beat = step - this.#startStep;
    if (beat < 0) return;

    if (state.countIn) {
      if (beat < measure) {
        this.#at(time, () => this.setState({ countInBeat: beat + 1, currentIndex: 0 }));
        if (!metronome.isPlaying) { // otherwise its own clicks do the counting
          this.#play({
            track: 'percussion', sound: metronome.pattern.voices[0]?.sound ?? 'woodblock', accent: beat === 0,
            volume: Math.max(0.85, state.volume), time,
          }, this.metronome.output);
        }
        return;
      }
      beat -= measure;
    }

    if (state.progression.length === 0) return;
    const plan = planBeat(state, beat, measure, time, beatDuration);
    for (const sound of plan.sounds) this.#play(sound, this.metronome.output);
    for (const event of plan.steps) this.#at(event.time, () => this.#show(event));
  }

  #show({ beatIndex, step, push }: StepEvent): void {
    this.setState({ countInBeat: 0, currentIndex: beatIndex, ...(step === null ? {} : { currentStep: step, push }) });
  }

  #at(time: number, callback: () => void): void {
    const timer = callAt(this.metronome.output.context, time, () => {
      this.#timers.delete(timer);
      callback();
    });
    this.#timers.add(timer);
  }
}
