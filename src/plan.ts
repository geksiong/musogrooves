import type { GroovePatternPreset } from './groove-types.js';
import { getEffectiveChord, isNoChord, type BeatChord } from './progression.js';
import { getIntervalsForChord, type PianoVoicing } from './voicings.js';

export type TrackName = 'rhythm' | 'bass' | 'synth' | 'percussion';

export interface TrackSettings {
  /** 0 to 1.5. */
  volume: number;
  muted: boolean;
  solo: boolean;
}

export interface GrooveInstruments { rhythm: string; bass: string; synth: string }

/** What is needed to work out the sounds of a beat. */
export interface PlanSettings {
  progression: readonly BeatChord[];
  /** From `voiceProgression`, one per beat. */
  voicings: readonly (PianoVoicing | null)[];
  /** Null plays the chords as `arpeggio` says instead. */
  groove: GroovePatternPreset | null;
  arpeggio: { preset: string; rate: string };
  instruments: GrooveInstruments;
  tracks: Record<TrackName, TrackSettings>;
  volume: number;
}

/** One sound to play. `time` and `duration` are in seconds; `notes` are MIDI numbers. */
export type SoundEvent =
  | { track: 'rhythm' | 'bass' | 'synth'; instrument: string; notes: number[]; duration: number; accent: boolean; volume: number; time: number }
  | { track: 'percussion'; sound: string; accent: boolean; volume: number; time: number };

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
export interface ChordPush { fromBeat: number; toBeat: number; chord: string }

export interface BeatPlan { sounds: SoundEvent[]; steps: StepEvent[] }

/** Whether a track sounds, going by mute and solo. */
export function isTrackAudible(tracks: Record<TrackName, TrackSettings>, name: TrackName): boolean {
  const anySolo = Object.values(tracks).some(t => t.solo);
  return !tracks[name].muted && (!anySolo || tracks[name].solo);
}

/**
 * Works out everything that sounds on one beat.
 * `beat` counts from the start of the progression and is not wrapped.
 */
export function planBeat(
  settings: PlanSettings, beat: number, beatsPerMeasure: number, time: number, beatDuration: number,
): BeatPlan {
  const { progression, voicings, groove, instruments, tracks } = settings;
  const plan: BeatPlan = { sounds: [], steps: [] };
  const beatIndex = beat % progression.length;
  const nextIndex = (beatIndex + 1) % progression.length;
  const current = getEffectiveChord(progression, beatIndex);
  const following = getEffectiveChord(progression, nextIndex);
  if (!current || !following) return plan;

  const audible = {
    rhythm: isTrackAudible(tracks, 'rhythm'),
    bass: isTrackAudible(tracks, 'bass'),
    synth: isTrackAudible(tracks, 'synth'),
    percussion: isTrackAudible(tracks, 'percussion'),
  };
  const trackVolume = (name: TrackName) => settings.volume * tracks[name].volume;

  // The chord track leaves the lowest note to the bass, if there is one.
  const chordAt = (index: number, name: string) => {
    const voicing = voicings[index] ?? null;
    const intervals = getIntervalsForChord(name);
    const notes = !voicing ? intervals.map(i => i + 60) : audible.bass ? voicing.upperNotes : voicing.allNotes;
    return {
      notes,
      root: voicing?.bassNote ?? notes[0],
      bass: voicing?.bassNote ?? intervals[0] + 36,
      lead: voicing?.bassNote ? voicing.bassNote + 36 : intervals[0] + 72,
      voicing,
    };
  };
  const now = chordAt(beatIndex, current.chord);
  const next = chordAt(nextIndex, following.chord);
  const nowRests = isNoChord(current.chord);
  const nextRests = isNoChord(following.chord);
  const rests = (trigger = '') => (trigger.startsWith('PUSH_NEXT') ? nextRests : nowRests);

  const play = (track: 'rhythm' | 'bass' | 'synth', at: number, notes: number[], duration: number, gain: number, accent = false) => {
    plan.sounds.push({ track, instrument: instruments[track], notes, duration, accent, volume: trackVolume(track) * gain, time: at });
  };

  if (groove) {
    const perBeat = groove.subdivisionsPerBeat || 2;
    const patternLength = groove.chordPattern.length || beatsPerMeasure * perBeat;
    const anyLayerSolo = groove.percussionLayers.some(l => l.solo);

    for (let s = 0; s < perBeat; s++) {
      const swung = groove.swingRatio && perBeat === 2 && s === 1;
      const at = time + (swung ? beatDuration * groove.swingRatio! : (s * beatDuration) / perBeat);
      const step = ((beat % beatsPerMeasure) * perBeat + s) % patternLength;

      const chordTrigger = groove.chordPattern[step] ?? 'OFF';
      if (audible.rhythm && !rests(chordTrigger)) {
        switch (chordTrigger) {
          case 'CHORD': play('rhythm', at, now.notes, 1.1, 0.95); break;
          case 'CHORD_ACCENT': play('rhythm', at, now.notes, 1.1, 1.15, true); break;
          case 'PUSH_NEXT_CHORD': play('rhythm', at, next.notes, 1.1, 0.95); break;
          case 'PUSH_NEXT_ACCENT': play('rhythm', at, next.notes, 1.1, 1.15, true); break;
          case 'ROOT': play('rhythm', at, [now.root], 0.75, 0.95); break;
          case 'ROOT_ACCENT': play('rhythm', at, [now.root], 0.75, 1.15, true); break;
          case 'PUSH_NEXT_ROOT': play('rhythm', at, [next.root], 0.75, 0.95); break;
          case 'ARPEGGIO': play('rhythm', at, [now.notes[s % now.notes.length]], 0.6, 0.9); break;
        }
      }

      if (audible.bass && !rests(groove.bassPattern[step])) {
        switch (groove.bassPattern[step]) {
          case 'ROOT': play('bass', at, [now.bass], 1, 0.95); break;
          case 'ROOT_ACCENT': play('bass', at, [now.bass], 1, 1.15, true); break;
          case 'FIFTH': play('bass', at, [now.bass + 7], 1, 0.95); break;
          case 'PUSH_NEXT_ROOT': play('bass', at, [next.bass], 1, 1.05, true); break;
          case 'PUSH_NEXT_FIFTH': play('bass', at, [next.bass + 7], 1, 1.05, true); break;
          // a semitone below where the bass goes next
          case 'WALKING': play('bass', at, [(next.voicing?.bassNote ?? now.bass) - 1], 0.75, 0.9); break;
        }
      }

      if (audible.synth && !rests(groove.synthPattern?.[step])) {
        switch (groove.synthPattern?.[step]) {
          case 'PAD': {
            const duration = Math.min(1.1, beatDuration * (perBeat > 2 ? 0.9 : 1.15));
            play('synth', at, now.notes.map(n => (n < 60 ? n + 12 : n)), duration, 0.65);
            break;
          }
          case 'LEAD_ROOT': play('synth', at, [now.lead], 0.75, 0.95); break;
          case 'LEAD_ACCENT': play('synth', at, [now.lead], 0.75, 1.2, true); break;
          case 'LEAD_FIFTH': play('synth', at, [now.lead + 7], 0.75, 0.95); break;
          case 'LEAD_OCTAVE': play('synth', at, [now.lead + 12], 0.75, 1, true); break;
          case 'PUSH_NEXT_LEAD': play('synth', at, [next.lead], 0.8, 1.1, true); break;
          case 'ARP_FLOURISH': play('synth', at, [now.lead + [0, 4, 7, 12][s % 4]], 0.4, 0.85); break;
        }
      }

      if (audible.percussion) {
        for (const layer of groove.percussionLayers) {
          const hit = layer.pattern[step] || 0;
          if (hit === 0 || layer.muted || (anyLayerSolo && !layer.solo)) continue;
          plan.sounds.push({
            track: 'percussion', sound: layer.sound, accent: hit === 2,
            volume: layer.volume * trackVolume('percussion'), time: at,
          });
        }
      }

      const push = chordTrigger.startsWith('PUSH_NEXT') && !nextRests ? { fromBeat: beatIndex, toBeat: nextIndex, chord: following.chord } : null;
      plan.steps.push({ time: at, beatIndex, step, push });
    }
    return plan;
  }

  // Without a groove: block chords or an arpeggio, and the bass on the first beat of the measure.
  const firstOfMeasure = beat % beatsPerMeasure === 0;
  if (audible.bass && firstOfMeasure && !nowRests) play('bass', time, [now.bass], 2, 1, true);

  const { preset, rate } = settings.arpeggio;
  const halfTime = rate === '0.5x';
  if (halfTime && beat % 2 !== 0) return plan;
  const perBeat = ({ '2x': 2, '3x': 3, '4x': 4 } as Record<string, number>)[rate] ?? 1;
  const stepDuration = beatDuration / perBeat;
  const notes = preset.includes('2 Octaves') ? [...now.notes, ...now.notes.map(n => n + 12)] : now.notes;

  plan.steps.push({ time, beatIndex, step: null, push: null });
  if (!audible.rhythm || nowRests) return plan;
  for (let s = 0; s < perBeat; s++) {
    const at = time + s * stepDuration;
    if (preset === 'Block') {
      if (s === 0 && (current.isExplicit || firstOfMeasure)) play('rhythm', at, now.notes, 1.2, 1);
    } else if (preset === 'Double-Time Strum') {
      play('rhythm', at, now.notes, 0.75, s === 0 ? 1 : 0.8);
    } else {
      play('rhythm', at, [notes[arpeggioIndex(preset, beat * perBeat + s, notes.length)]], stepDuration * 1.2, 1);
    }
  }
  return plan;
}

function arpeggioIndex(preset: string, position: number, length: number): number {
  switch (preset) {
    case 'Down':
    case 'Down (2 Octaves)':
      return length - 1 - (position % length);
    case 'Up-Down':
    case 'Up-Down (2 Octaves)':
    case 'Double-Time Up-Down': {
      const cycle = length > 1 ? length * 2 - 2 : 1;
      const phase = position % cycle;
      return phase < length ? phase : cycle - phase;
    }
    case 'Random':
      return Math.floor(Math.random() * length);
    default:
      return position % length;
  }
}
