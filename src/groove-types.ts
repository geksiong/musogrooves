import type { MetronomeSound } from './metronome-types.js';

export type ChordTriggerType =
  | 'OFF'              // Silent / sustain previous chord
  | 'CHORD'            // Play current beat chord
  | 'CHORD_ACCENT'     // Play current beat chord with accent
  | 'PUSH_NEXT_CHORD'  // Play NEXT beat's chord early (Syncopation / Anticipation!)
  | 'PUSH_NEXT_ACCENT' // Play NEXT beat's chord early with accent!
  | 'ROOT'             // Play current beat's root note
  | 'ROOT_ACCENT'      // Play current beat's root note with accent
  | 'PUSH_NEXT_ROOT'   // Play NEXT beat's root note early!
  | 'ARPEGGIO';        // Play arpeggiated note from current chord

export type BassTriggerType =
  | 'OFF'
  | 'ROOT'
  | 'ROOT_ACCENT'
  | 'FIFTH'
  | 'PUSH_NEXT_ROOT'
  | 'PUSH_NEXT_FIFTH'
  | 'WALKING';

export type SynthTriggerType =
  | 'OFF'              // Silent / sustain previous note
  | 'PAD'              // Lush chord pad
  | 'LEAD_ROOT'        // Lead melody on chord root (high octave)
  | 'LEAD_ACCENT'      // Accented lead melody hit
  | 'LEAD_FIFTH'       // Lead fifth interval
  | 'LEAD_OCTAVE'      // High octave lead chime
  | 'PUSH_NEXT_LEAD'   // Early melodic lead push to next root
  | 'ARP_FLOURISH';    // Arpeggiated melody flourish

export interface PercussionLayer {
  id: string;
  name: string;
  sound: string | MetronomeSound;
  volume: number;
  muted?: boolean;
  solo?: boolean;
  pattern: number[]; // 0: off, 1: normal, 2: accent for each step
}

export type GrooveGenre = 'Rock' | 'Pop' | 'Funk' | 'Jazz' | 'Latin' | 'World' | 'Flamenco';

export interface GroovePatternPreset {
  id: string;
  name: string;
  genre: GrooveGenre;
  timeSignature: '4/4' | '3/4' | '6/8' | '5/4';
  subdivisionsPerBeat: number; // e.g. 4 for 16th notes, 2 for 8th notes
  defaultBpm: number;
  swingRatio?: number; // e.g. 0.667 for swing
  description: string;
  hasEarlyPush?: boolean; // Highlights early chord anticipation in UI
  chordPattern: ChordTriggerType[];
  bassPattern: BassTriggerType[];
  synthPattern?: SynthTriggerType[];
  percussionLayers: PercussionLayer[];
  drumSetId?: string;
  rhythmInstrument?: string;
  bassInstrument?: string;
  synthInstrument?: string;
  isUserPreset?: boolean;
}

export function getChordTriggerLabel(trigger: ChordTriggerType): { label: string; short: string } {
  switch (trigger) {
    case 'CHORD':
      return { label: 'Chord Hit', short: 'CHORD' };
    case 'CHORD_ACCENT':
      return { label: 'Accent Chord', short: 'CHORD !' };
    case 'PUSH_NEXT_CHORD':
      return { label: 'Push Next Chord ➜', short: 'PUSH ➜' };
    case 'PUSH_NEXT_ACCENT':
      return { label: 'Accent Push Next ➜!', short: 'PUSH ➜!' };
    case 'ROOT':
      return { label: 'Root Note', short: 'ROOT' };
    case 'ROOT_ACCENT':
      return { label: 'Accent Root', short: 'ROOT !' };
    case 'PUSH_NEXT_ROOT':
      return { label: 'Push Next Root ➜', short: 'P-ROOT ➜' };
    case 'ARPEGGIO':
      return { label: 'Arpeggio Note', short: 'ARP' };
    case 'OFF':
    default:
      return { label: 'Rest / Sustain', short: '-' };
  }
}

export function getBassTriggerLabel(trigger: BassTriggerType): { label: string; short: string } {
  switch (trigger) {
    case 'ROOT':
      return { label: 'Bass Root', short: 'ROOT' };
    case 'ROOT_ACCENT':
      return { label: 'Accent Bass Root', short: 'ROOT !' };
    case 'FIFTH':
      return { label: 'Bass 5th', short: '5TH' };
    case 'PUSH_NEXT_ROOT':
      return { label: 'Push Next Bass Root ➜', short: 'P-ROOT ➜' };
    case 'PUSH_NEXT_FIFTH':
      return { label: 'Push Next Bass 5th ➜', short: 'P-5TH ➜' };
    case 'WALKING':
      return { label: 'Walking Step', short: 'WALK' };
    case 'OFF':
    default:
      return { label: 'Rest', short: '-' };
  }
}

export function getSynthTriggerLabel(trigger: SynthTriggerType): { label: string; short: string } {
  switch (trigger) {
    case 'PAD':
      return { label: 'Synth Pad', short: 'PAD' };
    case 'LEAD_ROOT':
      return { label: 'Lead Root', short: 'LEAD' };
    case 'LEAD_ACCENT':
      return { label: 'Lead Accent !', short: 'LEAD !' };
    case 'LEAD_FIFTH':
      return { label: 'Lead 5th', short: 'L-5TH' };
    case 'LEAD_OCTAVE':
      return { label: 'Lead 8va', short: 'OCT' };
    case 'PUSH_NEXT_LEAD':
      return { label: 'Push Next Lead ➜', short: 'P-LEAD ➜' };
    case 'ARP_FLOURISH':
      return { label: 'Arp Flourish', short: 'FLOURISH' };
    case 'OFF':
    default:
      return { label: 'Rest / Sustain', short: '-' };
  }
}

