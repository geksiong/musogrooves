import { GROOVE_PRESETS } from './groove-presets.js';
import { measureLength } from './metronome.js';
import { callAt } from './output.js';
import { planBeat, } from './plan.js';
import { createProgression } from './progression.js';
import { Store } from './store.js';
import { playBassSound, playPercussionSound, playRhythmChordSound, playSynthSound } from './synth.js';
import { voiceProgression } from './voicings.js';
/** Plays a sound with the built-in synth. */
export const playSound = (event, { context, destination }) => {
    const { track, accent, volume, time } = event;
    switch (track) {
        case 'percussion': return playPercussionSound(context, event.sound, accent, volume, time, destination);
        case 'rhythm': return playRhythmChordSound(context, event.instrument, event.notes, event.duration, volume, accent, time, destination);
        case 'bass': return playBassSound(context, event.instrument, event.notes[0], event.duration, volume, accent, time, destination);
        case 'synth': return playSynthSound(context, event.instrument, event.notes, event.duration, volume, accent, time, destination);
    }
};
const instrumentsOf = (groove, fallback) => ({
    rhythm: groove.rhythmInstrument || fallback.rhythm,
    bass: groove.bassInstrument || fallback.bass,
    synth: groove.synthInstrument || fallback.synth,
});
function defaultSettings(groove = GROOVE_PRESETS[0]) {
    const instruments = { rhythm: 'rhythm_piano', bass: 'bass_upright', synth: 'synth_silk_pad' };
    const track = (volume) => ({ volume, muted: false, solo: false });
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
export class GroovePlayer extends Store {
    metronome;
    #play;
    #detach;
    #timers = new Set();
    /** Metronome step on which playing started, or null while waiting for a new measure. */
    #startStep = null;
    constructor(metronome, settings = {}, play = playSound) {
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
    update(settings) {
        const old = this.getState();
        const patch = { ...settings };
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
    setTrack(name, patch) {
        const { tracks } = this.getState();
        const track = { ...tracks[name], ...(patch.solo ? { muted: false } : {}), ...patch };
        track.volume = Math.max(0, Math.min(1.5, track.volume));
        this.update({ tracks: { ...tracks, [name]: track } });
    }
    /**
     * Starts from the top of the progression. If the metronome is already going, waits for its next measure.
     * Browsers only allow sound from a click or key press, so call this from one.
     */
    start() {
        if (this.#detach)
            return;
        const { isPlaying, currentBeat, pattern } = this.metronome.getState();
        const wait = isPlaying && currentBeat % measureLength(pattern) !== 0;
        this.#startStep = wait ? null : currentBeat;
        this.setState({ isPlaying: true, isPendingStart: wait, countInBeat: !wait && this.getState().countIn ? 1 : 0 });
        this.#detach = this.metronome.onBeat((step, time, duration) => this.#onBeat(step, time, duration));
    }
    /** Sounds already scheduled, up to a beat or so, still ring out. */
    stop() {
        this.#detach?.();
        this.#detach = undefined;
        this.#timers.forEach(clearTimeout);
        this.#timers.clear();
        this.setState({ isPlaying: false, isPendingStart: false, countInBeat: 0, currentStep: 0, push: null });
    }
    #onBeat(step, time, beatDuration) {
        const state = this.getState();
        const metronome = this.metronome.getState();
        const measure = measureLength(metronome.pattern);
        if (this.#startStep === null) {
            if (step % measure !== 0)
                return;
            this.#startStep = step;
            this.setState({ isPendingStart: false, countInBeat: state.countIn ? 1 : 0 });
        }
        let beat = step - this.#startStep;
        if (beat < 0)
            return;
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
        if (state.progression.length === 0)
            return;
        const plan = planBeat(state, beat, measure, time, beatDuration);
        for (const sound of plan.sounds)
            this.#play(sound, this.metronome.output);
        for (const event of plan.steps)
            this.#at(event.time, () => this.#show(event));
    }
    #show({ beatIndex, step, push }) {
        this.setState({ countInBeat: 0, currentIndex: beatIndex, ...(step === null ? {} : { currentStep: step, push }) });
    }
    #at(time, callback) {
        const timer = callAt(this.metronome.output.context, time, () => {
            this.#timers.delete(timer);
            callback();
        });
        this.#timers.add(timer);
    }
}
//# sourceMappingURL=groove-player.js.map