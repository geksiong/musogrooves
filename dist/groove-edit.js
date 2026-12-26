import { getDrumSetInfo } from './instruments.js';
export function setGrooveStep(groove, track, step, trigger) {
    const key = `${track}Pattern`;
    const pattern = groove[key]?.length ? [...groove[key]] : Array(groove.chordPattern.length).fill('OFF');
    pattern[step] = trigger;
    return { ...groove, [key]: pattern };
}
/** `value` is 0 for silent, 1 for a hit, 2 for an accent. */
export const setPercussionStep = (groove, layerId, step, value) => mapLayer(groove, layerId, layer => ({ ...layer, pattern: layer.pattern.map((v, i) => (i === step ? value : v)) }));
export const updatePercussionLayer = (groove, layerId, props) => mapLayer(groove, layerId, layer => ({ ...layer, ...props }));
/** Also unmutes the layer when it turns solo on. */
export const togglePercussionSolo = (groove, layerId) => mapLayer(groove, layerId, layer => ({ ...layer, solo: !layer.solo, muted: layer.solo ? layer.muted : false }));
export function addPercussionLayer(groove, sound = 'snare_rimshot', name = 'Percussion Layer') {
    const layer = {
        id: `p_custom_${Math.random().toString(36).slice(2, 11)}`,
        name, sound, volume: 0.8,
        pattern: Array(groove.chordPattern.length || 8).fill(0),
    };
    return { ...groove, percussionLayers: [...groove.percussionLayers, layer] };
}
/** The last layer left is kept. */
export const removePercussionLayer = (groove, layerId) => groove.percussionLayers.length <= 1 ? groove
    : { ...groove, percussionLayers: groove.percussionLayers.filter(l => l.id !== layerId) };
/** Plays the same patterns on the pieces of another drum set. */
export function setDrumSet(groove, drumSetId) {
    const { pieces } = getDrumSetInfo(drumSetId);
    const percussionLayers = groove.percussionLayers.map((layer, i) => {
        const { name, sound } = pieces[i % pieces.length];
        return { ...layer, name, sound };
    });
    return { ...groove, drumSetId, percussionLayers };
}
const mapLayer = (groove, id, change) => ({ ...groove, percussionLayers: groove.percussionLayers.map(l => (l.id === id ? change(l) : l)) });
//# sourceMappingURL=groove-edit.js.map