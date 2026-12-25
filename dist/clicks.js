import { MetronomeSound } from './metronome-types.js';
const noiseBuffers = new WeakMap();
function getNoiseBuffer(ctx, type, durationSec) {
    let cache = noiseBuffers.get(ctx);
    if (!cache)
        noiseBuffers.set(ctx, cache = {});
    let buffer = cache[type];
    if (!buffer) {
        const length = Math.max(256, Math.floor(ctx.sampleRate * durationSec));
        buffer = cache[type] = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++)
            data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}
/** One metronome click. `time` is on the clock of the audio context. */
export function playClick(ctx, sound, isAccent, volume, time, output) {
    // Accents are full volume (1.0), non-accented beats are softer (0.30 amplitude)
    const amplitude = isAccent ? 1.0 : 0.30;
    const startVol = Math.max(0.0001, volume * amplitude * 0.7);
    const masterGain = ctx.createGain();
    masterGain.connect(output);
    // Keep duration uniform for a sound type so decay is clean
    let clickDuration = 0.08;
    if (sound === MetronomeSound.Kick || sound === MetronomeSound.Bass || sound === MetronomeSound.Bodhran) {
        clickDuration = 0.15;
    }
    else if (sound === MetronomeSound.Cowbell || sound === MetronomeSound.Snare || sound === MetronomeSound.Clap) {
        clickDuration = 0.12;
    }
    else if (sound === MetronomeSound.ClockTick) {
        clickDuration = 0.03;
    }
    masterGain.gain.setValueAtTime(startVol, time);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, time + clickDuration);
    const nodesToCleanup = [masterGain];
    switch (sound) {
        case MetronomeSound.Woodblock: {
            const osc = ctx.createOscillator();
            const crack = ctx.createOscillator();
            const crackGain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isAccent ? 1200 : 750, time);
            osc.frequency.exponentialRampToValueAtTime(isAccent ? 800 : 500, time + 0.015);
            crack.type = 'square';
            crack.frequency.setValueAtTime(isAccent ? 2600 : 1700, time);
            crackGain.gain.setValueAtTime(isAccent ? 0.06 : 0.02, time);
            crackGain.gain.exponentialRampToValueAtTime(0.001, time + 0.012);
            osc.connect(masterGain);
            crack.connect(crackGain);
            crackGain.connect(masterGain);
            osc.start(time);
            osc.stop(time + clickDuration);
            crack.start(time);
            crack.stop(time + 0.012);
            nodesToCleanup.push(osc, crack, crackGain);
            break;
        }
        case MetronomeSound.Cowbell: {
            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            osc1.type = 'square';
            osc2.type = 'square';
            osc1.frequency.setValueAtTime(isAccent ? 880 : 580, time);
            osc2.frequency.setValueAtTime(isAccent ? 580 : 380, time);
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(isAccent ? 880 : 580, time);
            filter.Q.setValueAtTime(2, time);
            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(masterGain);
            osc1.start(time);
            osc1.stop(time + clickDuration);
            osc2.start(time);
            osc2.stop(time + clickDuration);
            nodesToCleanup.push(osc1, osc2, filter);
            break;
        }
        case MetronomeSound.Kick: {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isAccent ? 160 : 100, time);
            osc.frequency.exponentialRampToValueAtTime(40, time + 0.08);
            osc.connect(masterGain);
            osc.start(time);
            osc.stop(time + clickDuration);
            nodesToCleanup.push(osc);
            break;
        }
        case MetronomeSound.HiHat: {
            const noise = ctx.createBufferSource();
            noise.buffer = getNoiseBuffer(ctx, 'hiHat', clickDuration);
            const filter = ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(isAccent ? 8500 : 5500, time);
            noise.connect(filter);
            filter.connect(masterGain);
            noise.start(time);
            noise.stop(time + clickDuration);
            nodesToCleanup.push(noise, filter);
            break;
        }
        case MetronomeSound.Clap: {
            const noise = ctx.createBufferSource();
            noise.buffer = getNoiseBuffer(ctx, 'clap', clickDuration);
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(isAccent ? 1200 : 800, time);
            filter.Q.setValueAtTime(1.2, time);
            noise.connect(filter);
            filter.connect(masterGain);
            noise.start(time);
            noise.stop(time + clickDuration);
            nodesToCleanup.push(noise, filter);
            break;
        }
        case MetronomeSound.Snare: {
            const osc = ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(isAccent ? 220 : 150, time);
            osc.frequency.exponentialRampToValueAtTime(70, time + 0.06);
            const noise = ctx.createBufferSource();
            noise.buffer = getNoiseBuffer(ctx, 'snare', clickDuration);
            const noiseFilter = ctx.createBiquadFilter();
            noiseFilter.type = 'highpass';
            noiseFilter.frequency.setValueAtTime(isAccent ? 1800 : 1100, time);
            osc.connect(masterGain);
            noise.connect(noiseFilter);
            noiseFilter.connect(masterGain);
            osc.start(time);
            osc.stop(time + clickDuration);
            noise.start(time);
            noise.stop(time + clickDuration);
            nodesToCleanup.push(osc, noise, noiseFilter);
            break;
        }
        case MetronomeSound.ClockTick: {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isAccent ? 1800 : 1100, time);
            osc.frequency.exponentialRampToValueAtTime(isAccent ? 1200 : 750, time + 0.015);
            osc.connect(masterGain);
            osc.start(time);
            osc.stop(time + clickDuration);
            nodesToCleanup.push(osc);
            break;
        }
        case MetronomeSound.Bodhran:
        case MetronomeSound.Bass: {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isAccent ? 140 : 90, time);
            osc.frequency.exponentialRampToValueAtTime(45, time + 0.1);
            osc.connect(masterGain);
            osc.start(time);
            osc.stop(time + clickDuration);
            nodesToCleanup.push(osc);
            break;
        }
        default: {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isAccent ? 1200 : 750, time);
            osc.connect(masterGain);
            osc.start(time);
            osc.stop(time + clickDuration);
            nodesToCleanup.push(osc);
        }
    }
    const cleanupDelayMs = Math.max(100, Math.ceil((time - ctx.currentTime + clickDuration + 0.05) * 1000));
    setTimeout(() => nodesToCleanup.forEach(n => n.disconnect()), cleanupDelayMs);
}
//# sourceMappingURL=clicks.js.map