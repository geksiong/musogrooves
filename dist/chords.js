export const ROOT_OFFSETS = {
    'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4,
    'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
};
export const CHORD_ROOTS_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const CHORD_ROOTS_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const ENHARMONIC_SWAP_MAP = {
    'C#': 'Db', 'Db': 'C#',
    'D#': 'Eb', 'Eb': 'D#',
    'F#': 'Gb', 'Gb': 'F#',
    'G#': 'Ab', 'Ab': 'G#',
    'A#': 'Bb', 'Bb': 'A#',
};
const LETTER_INDEX_MAP = {
    'C': 0, 'D': 1, 'E': 2, 'F': 3, 'G': 4, 'A': 5, 'B': 6
};
const BASE_PITCHES = [0, 2, 4, 5, 7, 9, 11]; // C=0, D=2, E=4, F=5, G=7, A=9, B=11
export function parseNote(noteStr) {
    if (!noteStr)
        return null;
    const match = noteStr.match(/^([A-G])(##|𝄪|x|bb|𝄫|#|♯|b|♭|♮|n)?/i);
    if (!match)
        return null;
    const letterChar = match[1].toUpperCase();
    const letter = LETTER_INDEX_MAP[letterChar];
    if (letter === undefined)
        return null;
    const accStr = match[2] || '';
    let accidental = 0;
    if (accStr === '##' || accStr === '𝄪' || accStr === 'x')
        accidental = 2;
    else if (accStr === '#' || accStr === '♯')
        accidental = 1;
    else if (accStr === 'bb' || accStr === '𝄫')
        accidental = -2;
    else if (accStr === 'b' || accStr === '♭')
        accidental = -1;
    else
        accidental = 0;
    const basePitch = BASE_PITCHES[letter];
    const pitchClass = (basePitch + accidental + 120) % 12;
    return { letterChar, letter, accidental, pitchClass };
}
export function parseKeyContext(keyContext) {
    if (!keyContext)
        return { rootLetter: 0, rootPitchClass: 0 }; // Default C Major
    const cleanKey = keyContext.trim();
    const parsed = parseNote(cleanKey);
    if (!parsed)
        return { rootLetter: 0, rootPitchClass: 0 };
    const isMinor = cleanKey.toLowerCase().includes('m') && !cleanKey.toLowerCase().includes('maj');
    if (isMinor) {
        // Relative major of minor key is +3 semitones up
        const majorPitchClass = (parsed.pitchClass + 3) % 12;
        // For letter: Am -> C (letter + 2), Em -> G (letter + 2), C#m -> E (letter + 2)
        const majorLetter = (parsed.letter + 2) % 7;
        return { rootLetter: majorLetter, rootPitchClass: majorPitchClass };
    }
    return { rootLetter: parsed.letter, rootPitchClass: parsed.pitchClass };
}
function transposeNoteInKey(noteStr, semitones, origKeyContext, forceAccidental) {
    const parsed = parseNote(noteStr);
    if (!parsed)
        return noteStr;
    // Calculate clean chromatic pitch class (0..11)
    const targetPitchClass = ((parsed.pitchClass + semitones) % 12 + 12) % 12;
    // Determine accidental preference
    let useFlats = forceAccidental === 'flat';
    if (!forceAccidental) {
        if (parsed.accidental < 0 || noteStr.includes('b') || noteStr.includes('♭')) {
            useFlats = true;
        }
        else if (parsed.accidental > 0 || noteStr.includes('#') || noteStr.includes('♯')) {
            useFlats = false;
        }
        else if (origKeyContext) {
            const k = origKeyContext.toUpperCase();
            useFlats = (k.includes('B') && !k.startsWith('B#')) || k.includes('FLAT') || k === 'F' || k.includes('♭');
        }
        else {
            useFlats = semitones < 0;
        }
    }
    return useFlats ? CHORD_ROOTS_FLAT[targetPitchClass] : CHORD_ROOTS_SHARP[targetPitchClass];
}
export function transposeChord(chordName, semitones, forceAccidental, keyContext) {
    if (!chordName || chordName.trim() === '')
        return chordName;
    if (semitones === 0)
        return chordName;
    // Check for slash bass note
    const slashIdx = chordName.indexOf('/');
    let mainPart = chordName;
    let bassPart = '';
    if (slashIdx !== -1) {
        mainPart = chordName.substring(0, slashIdx);
        const afterSlash = chordName.substring(slashIdx + 1);
        // Check if afterSlash starts with a note letter
        if (/^[A-G](?:##|𝄪|x|bb|𝄫|#|♯|b|♭|♮|n)?/i.test(afterSlash)) {
            const bassMatch = afterSlash.match(/^([A-G](?:##|𝄪|x|bb|𝄫|#|♯|b|♭|♮|n)?)(.*)$/i);
            if (bassMatch) {
                bassPart = bassMatch[1];
                const extraSuffix = bassMatch[2];
                if (extraSuffix)
                    mainPart += '/' + extraSuffix;
            }
        }
        else {
            mainPart = chordName; // e.g. 6/9
        }
    }
    // Parse root note of mainPart
    const rootMatch = mainPart.match(/^([A-G](?:##|𝄪|x|bb|𝄫|#|♯|b|♭|♮|n)?)(.*)$/i);
    if (!rootMatch)
        return chordName;
    const origRoot = rootMatch[1];
    const suffix = rootMatch[2];
    const transposedRoot = transposeNoteInKey(origRoot, semitones, keyContext, forceAccidental);
    let transposedBass = '';
    if (bassPart) {
        transposedBass = transposeNoteInKey(bassPart, semitones, keyContext, forceAccidental);
    }
    return `${transposedRoot}${suffix}${transposedBass ? '/' + transposedBass : ''}`;
}
export function formatChordName(chordName) {
    if (!chordName || chordName.trim() === '')
        return chordName;
    return chordName
        .replace(/##|𝄪|x/g, '𝄪')
        .replace(/bb|𝄫/g, '𝄫')
        .replace(/#/g, '♯')
        .replace(/([A-G])b/g, '$1♭')
        .replace(/b(\d+)/g, '♭$1');
}
export function toggleEnharmonicSpelling(chordName) {
    if (!chordName || chordName.trim() === '')
        return chordName;
    const match = chordName.match(/^([A-G][#b]?)(.*)$/);
    if (!match)
        return chordName;
    const [, root, suffix] = match;
    const swappedRoot = ENHARMONIC_SWAP_MAP[root];
    if (!swappedRoot)
        return chordName; // e.g. C, D, E don't have standard single accidentals
    return `${swappedRoot}${suffix}`;
}
//# sourceMappingURL=chords.js.map