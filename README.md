# musogrooves

A metronome and a backing band for the browser. Give it a chord progression and a groove, and it plays drums, bass, chords and synth in time. All sounds are made with Web Audio; there are no samples and no user interface. Extracted from musobuddy. It uses [musochords](https://github.com/geksiong/musochords) to voice the chords.

`examples/index.html` is a small player. Run `npm run build`, serve this folder (`npx serve .`) and open `/examples/`.

## Install

Neither package is on npm. Install both from their version tags on GitHub; the tags include the built files, `main` does not:

```sh
npm install github:geksiong/musochords#v0.3.1 github:geksiong/musogrooves#v0.1.4
```

musochords is a peer dependency: your project chooses the version, and any 0.3.x will do.

## Metronome

```ts
import { Metronome, METRONOME_PRESETS } from 'musogrooves';

const metronome = new Metronome();
button.onclick = () => metronome.start();   // browsers only allow sound after a click or key press
metronome.setBpm(96);
metronome.setPattern(METRONOME_PRESETS.find(p => p.id === '3-4')!);
metronome.stop();
```

A `BeatPattern` has one or more voices, each with a sound and a pattern of `0` (silent), `1` and `2` (accent). Voices of different lengths share one measure, which gives polyrhythms. The first voice sets the beat. `setVoiceSubdivision` switches a voice between straight, double, triple and swing, and `TapTempo` works out a tempo from taps.

`metronome.onBeat((step, time, duration) => …)` follows the beat, a little ahead of time so that sounds can be scheduled. The beat runs while anything follows it, even with the clicks off.

## Grooves

```ts
import { createProgression, GROOVE_PRESETS, GroovePlayer } from 'musogrooves';

const player = new GroovePlayer(metronome, {
  progression: createProgression(['Dm7', '', 'G7', '', 'Cmaj7', '', '', '']),  // one entry per beat; '' carries on, 'N.C.' rests
  groove: GROOVE_PRESETS.find(g => g.genre === 'Jazz')!,
});
player.start();                             // counts in for a measure, then loops
player.setTrack('bass', { volume: 0.7 });   // also muted and solo; tracks: rhythm, bass, synth, percussion
player.update({ voicingStyle: 'lush_jazz_drop2', countIn: false });
player.update({ groove: null, arpeggio: { preset: 'Up-Down', rate: '2x' } });  // arpeggio instead of a groove
```

A groove does not set the tempo or the time signature. Do that on the metronome, from its `defaultBpm` and `timeSignature`.

- On `N.C.` (no chord) only the drums play, until the next chord. Musobuddy plays it as C major. Other names that are not chords still play as C major.
- `setGrooveStep`, `setPercussionStep`, `addPercussionLayer`, `setDrumSet` and others change a groove; `insertBeat`, `deleteBeat`, `transposeProgression` and others a progression. They return a new object to give to `update`.
- `PROGRESSION_PRESETS` and `CHORD_PROGRESSIONS_LIBRARY` have progressions, `getSuggestedChords` ideas for the next chord, and `RHYTHM_INSTRUMENTS`, `BASS_INSTRUMENTS`, `SYNTH_INSTRUMENTS` and `DRUM_SETS` the sounds.
- `planBeat` works out the sounds of a beat without playing them.
- The third argument of `GroovePlayer` is a function that plays a sound, if you want samples or MIDI instead of the synth.

## Showing what is playing

`Metronome` and `GroovePlayer` both have `getState()` and `subscribe(listener)`. The state changes when a beat is heard, not when it is scheduled. In React:

```ts
const { currentIndex, countInBeat, push } = useSyncExternalStore(player.subscribe, player.getState);
```

## Sharing an audio context

By default a metronome makes its own audio context when first started. To share one, pass an output, or a function that returns one:

```ts
const output = createAudioOutput(myContext);   // with a limiter
const metronome = new Metronome({ context: myContext, destination: myMixerNode });   // or your own
```

## Known limits

These are carried over unchanged from musobuddy.

- The groove takes one step of the metronome's first voice as a beat. With a first voice in double, triple or swing time, the chords go by too fast.
- After `stop()`, sounds of the beat already scheduled still ring out.
- Browsers slow timers down in background tabs, so the beat may stutter there.
- A voice with `active: false` that is made active while playing catches up on all it missed at once. Use `muted` instead.
- Of the arpeggio presets, `Converge`, `Diverge`, `Stutter`, `Alberti Bass`, `Pedal Point`, `Double-Time Up`, `Fingerstyle Folk`, `Bossa Nova Rhythm`, `Montuno / Latin` and `16th Quad Arpeggio` play the same as `Up`.
- With the arpeggio rate `0.5x`, `currentIndex` only moves every second beat.
- The limits of musochords apply to the chords.

## Development

`npm install` gets musochords from GitHub for the tests, at the version tag under `devDependencies`. `peerDependencies` has the versions that users of the library may have.

`npm test`, `npm run typecheck`, `npm run build`

## License

MIT, see `LICENSE`.
