import { ROOT_OFFSETS, toggleEnharmonicSpelling, transposeChord } from './chords.js';
const newBeat = (name = '') => ({ id: Math.random().toString(36).slice(2, 11), name });
/** Makes a progression from the `chordsPerBeat` of a preset. */
export const createProgression = (chordsPerBeat) => chordsPerBeat.map(newBeat);
export function isValidChordName(name) {
    return !!name && !['', '-', '—', '–', '_'].includes(name.trim());
}
/** Whether a name means "no chord": "N.C." or "NC". Only the drums play then. */
export const isNoChord = (name) => /^n\.?c\.?$/i.test(name.trim());
/** The chord (or "N.C.") of a beat: its own, or the last one before it, going round from the end if need be. */
export function getEffectiveChord(progression, beatIndex) {
    const length = progression.length;
    if (beatIndex < 0 || beatIndex >= length)
        return null;
    for (let back = 0; back < length; back++) {
        const name = progression[(beatIndex - back + length) % length].name;
        if (isValidChordName(name))
            return { chord: name.trim(), isExplicit: back === 0 };
    }
    return null;
}
// Editing. These return a new progression.
export const setBeat = (progression, index, name) => progression.map((beat, i) => (i === index ? { ...beat, name } : beat));
export const insertBeat = (progression, index, name = '') => progression.toSpliced(index, 0, newBeat(name));
/** Deletes a beat. The last one left is emptied instead. */
export const deleteBeat = (progression, index) => progression.length <= 1 ? [newBeat()] : progression.filter((_, i) => i !== index);
/** Adds empty beats to the end, such as a measure of them. */
export const addBeats = (progression, count) => [...progression, ...Array.from({ length: count }, () => newBeat())];
export const transposeProgression = (progression, semitones, accidentals, key) => progression.map(beat => ({ ...beat, name: transposeChord(beat.name, semitones, accidentals, key) }));
export const toggleProgressionEnharmonics = (progression) => progression.map(beat => ({ ...beat, name: toggleEnharmonicSpelling(beat.name) }));
/** The shortest way from one key to another, from -5 to 6 semitones. */
export function semitonesBetweenKeys(from, to) {
    const offset = (key) => ROOT_OFFSETS[key.match(/^[A-G][#b]?/)?.[0] ?? 'C'] ?? 0;
    const up = (offset(to) - offset(from) + 12) % 12;
    return up > 6 ? up - 12 : up;
}
//# sourceMappingURL=progression.js.map