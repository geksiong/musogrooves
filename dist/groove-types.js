export function getChordTriggerLabel(trigger) {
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
export function getBassTriggerLabel(trigger) {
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
export function getSynthTriggerLabel(trigger) {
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
//# sourceMappingURL=groove-types.js.map