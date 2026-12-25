import type {
  BassTriggerType, ChordTriggerType, GroovePatternPreset, PercussionLayer, SynthTriggerType,
} from './groove-types.js';
import { getDrumSetInfo } from './instruments.js';

// Changes to a groove. These return a new one.

type Groove = GroovePatternPreset;
interface Patterns { chord: ChordTriggerType; bass: BassTriggerType; synth: SynthTriggerType }

export function setGrooveStep<K extends keyof Patterns>(groove: Groove, track: K, step: number, trigger: Patterns[K]): Groove {
  const key = `${track}Pattern` as const;
  const pattern: string[] = groove[key]?.length ? [...groove[key]!] : Array(groove.chordPattern.length).fill('OFF');
  pattern[step] = trigger;
  return { ...groove, [key]: pattern };
}

/** `value` is 0 for silent, 1 for a hit, 2 for an accent. */
export const setPercussionStep = (groove: Groove, layerId: string, step: number, value: number): Groove =>
  mapLayer(groove, layerId, layer => ({ ...layer, pattern: layer.pattern.map((v, i) => (i === step ? value : v)) }));

export const updatePercussionLayer = (groove: Groove, layerId: string, props: Partial<PercussionLayer>): Groove =>
  mapLayer(groove, layerId, layer => ({ ...layer, ...props }));

/** Also unmutes the layer when it turns solo on. */
export const togglePercussionSolo = (groove: Groove, layerId: string): Groove =>
  mapLayer(groove, layerId, layer => ({ ...layer, solo: !layer.solo, muted: layer.solo ? layer.muted : false }));

export function addPercussionLayer(groove: Groove, sound = 'snare_rimshot', name = 'Percussion Layer'): Groove {
  const layer: PercussionLayer = {
    id: `p_custom_${Math.random().toString(36).slice(2, 11)}`,
    name, sound, volume: 0.8,
    pattern: Array(groove.chordPattern.length || 8).fill(0),
  };
  return { ...groove, percussionLayers: [...groove.percussionLayers, layer] };
}

/** The last layer left is kept. */
export const removePercussionLayer = (groove: Groove, layerId: string): Groove =>
  groove.percussionLayers.length <= 1 ? groove
    : { ...groove, percussionLayers: groove.percussionLayers.filter(l => l.id !== layerId) };

/** Plays the same patterns on the pieces of another drum set. */
export function setDrumSet(groove: Groove, drumSetId: string): Groove {
  const { pieces } = getDrumSetInfo(drumSetId);
  const percussionLayers = groove.percussionLayers.map((layer, i) => {
    const { name, sound } = pieces[i % pieces.length];
    return { ...layer, name, sound };
  });
  return { ...groove, drumSetId, percussionLayers };
}

const mapLayer = (groove: Groove, id: string, change: (layer: PercussionLayer) => PercussionLayer): Groove =>
  ({ ...groove, percussionLayers: groove.percussionLayers.map(l => (l.id === id ? change(l) : l)) });
