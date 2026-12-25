import type { BassTriggerType, ChordTriggerType, GroovePatternPreset, PercussionLayer, SynthTriggerType } from './groove-types.js';
type Groove = GroovePatternPreset;
interface Patterns {
    chord: ChordTriggerType;
    bass: BassTriggerType;
    synth: SynthTriggerType;
}
export declare function setGrooveStep<K extends keyof Patterns>(groove: Groove, track: K, step: number, trigger: Patterns[K]): Groove;
/** `value` is 0 for silent, 1 for a hit, 2 for an accent. */
export declare const setPercussionStep: (groove: Groove, layerId: string, step: number, value: number) => Groove;
export declare const updatePercussionLayer: (groove: Groove, layerId: string, props: Partial<PercussionLayer>) => Groove;
/** Also unmutes the layer when it turns solo on. */
export declare const togglePercussionSolo: (groove: Groove, layerId: string) => Groove;
export declare function addPercussionLayer(groove: Groove, sound?: string, name?: string): Groove;
/** The last layer left is kept. */
export declare const removePercussionLayer: (groove: Groove, layerId: string) => Groove;
/** Plays the same patterns on the pieces of another drum set. */
export declare function setDrumSet(groove: Groove, drumSetId: string): Groove;
export {};
