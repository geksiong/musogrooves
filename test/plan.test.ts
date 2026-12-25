import { describe, expect, it } from 'vitest';
import {
  BASS_INSTRUMENTS, CHORD_PROGRESSIONS_LIBRARY, DRUM_SETS, GROOVE_PRESETS, PROGRESSION_PRESETS, RHYTHM_INSTRUMENTS,
  SYNTH_INSTRUMENTS, addPercussionLayer, createProgression, deleteBeat, getEffectiveChord, insertBeat, isNoChord, planBeat,
  removePercussionLayer, semitonesBetweenKeys, setDrumSet, setGrooveStep, setPercussionStep, togglePercussionSolo,
  transposeProgression, voiceProgression, type GroovePatternPreset, type PlanSettings, type TrackSettings,
} from '../src/index.js';

const on: TrackSettings = { volume: 1, muted: false, solo: false };
const groove: GroovePatternPreset = {
  ...GROOVE_PRESETS[0], subdivisionsPerBeat: 2, swingRatio: 0.6,
  chordPattern: ['CHORD', 'PUSH_NEXT_ACCENT'], bassPattern: ['ROOT', 'WALKING'], synthPattern: ['OFF', 'OFF'],
  percussionLayers: [{ id: 'k', name: 'Kick', sound: 'kick', volume: 0.5, pattern: [2, 0] }],
};
// Without voicings the notes are plain triads from middle C.
const settings = (more: Partial<PlanSettings> = {}): PlanSettings => ({
  progression: createProgression(['C', 'F']), voicings: [], groove, volume: 1,
  arpeggio: { preset: 'Block', rate: '1x' }, instruments: { rhythm: 'r', bass: 'b', synth: 's' },
  tracks: { rhythm: on, bass: on, synth: on, percussion: on }, ...more,
});

describe('planBeat', () => {
  it('plays the groove, swung, with the next chord pushed early', () => {
    const { sounds, steps } = planBeat(settings(), 0, 4, 10, 1);
    expect(sounds).toMatchObject([
      { track: 'rhythm', notes: [60, 64, 67], accent: false, time: 10 },
      { track: 'bass', notes: [36], time: 10 },
      { track: 'percussion', sound: 'kick', accent: true, volume: 0.5, time: 10 },
      { track: 'rhythm', notes: [65, 69, 72], accent: true, time: 10.6 },
      { track: 'bass', notes: [35], time: 10.6 },
    ]);
    expect(steps[1]).toEqual({ time: 10.6, beatIndex: 0, step: 1, push: { fromBeat: 0, toBeat: 1, chord: 'F' } });
  });

  it('obeys mute and solo', () => {
    const tracks = { rhythm: on, bass: { ...on, solo: true }, synth: on, percussion: { ...on, solo: true, muted: true } };
    expect(planBeat(settings({ tracks }), 0, 4, 0, 1).sounds.map(s => s.track)).toEqual(['bass', 'bass']);
  });

  it('plays arpeggios without a groove', () => {
    const more = { groove: null, arpeggio: { preset: 'Up-Down', rate: '4x' }, progression: createProgression(['C']) };
    const { sounds } = planBeat(settings(more), 1, 4, 0, 1);
    expect(sounds.flatMap(s => ('notes' in s ? s.notes : []))).toEqual([60, 64, 67, 64]);
  });

  it('plays only the drums on N.C.', () => {
    const synthGroove = { ...groove, synthPattern: ['PAD', 'PUSH_NEXT_LEAD'] } as GroovePatternPreset;
    const more = { groove: synthGroove, progression: createProgression(['C', 'N.C.', '', 'F']) };
    const beat = (i: number, extra: Partial<PlanSettings> = {}) => {
      const { sounds, steps } = planBeat(settings({ ...more, ...extra }), i, 4, 0, 1);
      return { tracks: sounds.map(s => `${s.track}@${s.time}`), push: steps.at(-1)?.push };
    };
    // the N.C. is not pushed early, but the chord after it is
    expect(beat(0)).toEqual({ tracks: ['rhythm@0', 'bass@0', 'synth@0', 'percussion@0', 'bass@0.6'], push: null });
    expect(beat(1)).toEqual({ tracks: ['percussion@0'], push: null });
    expect(beat(2)).toEqual({ tracks: ['percussion@0', 'rhythm@0.6', 'synth@0.6'], push: { fromBeat: 2, toBeat: 3, chord: 'F' } });
    const rest = { groove: null, progression: createProgression(['N.C.', 'C']) };
    for (const preset of ['Block', 'Up', 'Double-Time Strum']) {
      expect(beat(0, { ...rest, arpeggio: { preset, rate: '2x' } }).tracks).toEqual([]);
    }
  });

  it('is silent without chords', () => {
    expect(planBeat(settings({ progression: createProgression(['', '-']) }), 0, 4, 0, 1)).toEqual({ sounds: [], steps: [] });
  });
});

describe('progressions', () => {
  it('carries a chord on, also round the end', () => {
    const p = createProgression(['', 'C', '']);
    expect([0, 1, 2, 3].map(i => getEffectiveChord(p, i))).toEqual([
      { chord: 'C', isExplicit: false }, { chord: 'C', isExplicit: true }, { chord: 'C', isExplicit: false }, null,
    ]);
  });

  it('voices each beat, the same while a chord lasts', () => {
    const [a, b, c] = voiceProgression(createProgression(['C', '', 'F']), 'smooth_voice_leading');
    expect(a).not.toBeNull();
    expect(b).toBe(a);
    expect(c).not.toBe(a);
  });

  it('gives N.C. no voicing, and leads past it', () => {
    const [a, b, c, d] = voiceProgression(createProgression(['C', 'N.C.', '', 'F']), 'smooth_voice_leading');
    expect([b, c]).toEqual([null, null]);
    expect([a, d]).toEqual(voiceProgression(createProgression(['C', 'F']), 'smooth_voice_leading'));
    expect(['N.C.', 'NC', 'n.c.', 'C', 'Nc7', ''].map(isNoChord)).toEqual([true, true, true, false, false, false]);
    expect(transposeProgression([{ name: 'N.C.' }], 3)).toEqual([{ name: 'N.C.' }]);
  });

  it('edits and transposes', () => {
    const p = createProgression(['C', 'G/B']);
    const names = (q: { name: string }[]) => q.map(b => b.name);
    expect(names(insertBeat(p, 1, 'F'))).toEqual(['C', 'F', 'G/B']);
    expect(names(deleteBeat(deleteBeat(p, 0), 0))).toEqual(['']);
    expect(names(transposeProgression(p, 3, 'flat'))).toEqual(['Eb', 'Bb/D']);
    expect([semitonesBetweenKeys('C', 'Bb'), semitonesBetweenKeys('A', 'Eb')]).toEqual([-2, 6]);
  });
});

it('edits grooves without changing the original', () => {
  const before = structuredClone(groove);
  expect(setGrooveStep(groove, 'bass', 1, 'FIFTH').bassPattern).toEqual(['ROOT', 'FIFTH']);
  expect(setPercussionStep(groove, 'k', 1, 1).percussionLayers[0].pattern).toEqual([2, 1]);
  expect(togglePercussionSolo(groove, 'k').percussionLayers[0].solo).toBe(true);
  expect(setDrumSet(groove, DRUM_SETS[2].id).percussionLayers[0].sound).toBe(DRUM_SETS[2].pieces[0].sound);
  const two = addPercussionLayer(groove);
  expect(two.percussionLayers).toHaveLength(2);
  expect(removePercussionLayer(removePercussionLayer(two, 'k'), two.percussionLayers[1].id).percussionLayers).toHaveLength(1);
  expect(groove).toEqual(before);
});

it('has presets that fit together', () => {
  const ids = (list: { id: string }[]) => new Set(list.map(x => x.id));
  const [rhythm, bass, synth, drums] = [RHYTHM_INSTRUMENTS, BASS_INSTRUMENTS, SYNTH_INSTRUMENTS, DRUM_SETS].map(ids);
  expect(ids(GROOVE_PRESETS).size).toBe(GROOVE_PRESETS.length);
  for (const g of GROOVE_PRESETS) {
    const steps = g.chordPattern.length;
    expect([g.bassPattern, g.synthPattern ?? g.bassPattern, ...g.percussionLayers.map(l => l.pattern)].map(p => p.length), g.id)
      .toEqual(Array(2 + g.percussionLayers.length).fill(steps));
    expect([rhythm.has(g.rhythmInstrument!), bass.has(g.bassInstrument!), synth.has(g.synthInstrument!), drums.has(g.drumSetId!)], g.id)
      .toEqual([true, true, true, true]);
  }
  expect(PROGRESSION_PRESETS.length * CHORD_PROGRESSIONS_LIBRARY.length).toBeGreaterThan(0);
});
