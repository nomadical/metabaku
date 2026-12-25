// The music in the Maiden Tower's hall, made in the browser like the rest of the sound (sound.mjs): a kick on every
// beat, hats, a clap, a bass off the beat and a line in a mugham-like scale (A, B flat, C sharp, D, E, F, G) through
// an echo. Sixteen bars go round: drums and bass, then the clap, the line opening up, a bar without the kick, again.
// From the street only the thump comes through the wall (a low-pass that opens on the way in). The notes are set
// on the page's clock, the one the lights in the hall follow (maidenInside.mjs), so they pulse on the kick.
import { BPM } from './maidenCore.mjs?v=1'

const STEP = 60 / BPM / 4 // a sixteenth, seconds
const SCALE = [0, 1, 4, 5, 7, 8, 10, 12], LINE = [0, 4, 2, 4, 7, 4, 2, 4, 0, 5, 3, 5, 7, 5, 3, 1]
const ROOTS = [55, 55, 43.65, 49] // the bass, a bar each: A, A, F, G

export function createRaveSound(ctx, dest) {
	const bus = ctx.createGain(), low = ctx.createBiquadFilter(), out = ctx.createGain()
	low.type = 'lowpass'; low.frequency.value = 130; low.Q.value = 0.5; out.gain.value = 0
	bus.connect(low); low.connect(out); out.connect(dest)
	const lead = ctx.createGain(), echo = ctx.createDelay(1), back = ctx.createGain()
	echo.delayTime.value = STEP * 3; back.gain.value = 0.35
	lead.connect(bus); lead.connect(echo); echo.connect(back); back.connect(echo); echo.connect(bus)
	const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
	{ const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }

	const env = (t, gain, secs, to = bus) => { const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); g.connect(to); return g }
	function tone(t, type, f0, f1, gain, secs, cutoff = 0, to = bus) {
		const o = ctx.createOscillator(), g = env(t, gain, secs, to)
		o.type = type; o.frequency.setValueAtTime(f0, t)
		if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + secs * 0.35)
		if (cutoff) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(cutoff * 0.3, t + secs); f.Q.value = 5; o.connect(f); f.connect(g) } else o.connect(g)
		o.start(t); o.stop(t + secs + 0.02)
	}
	function hiss(t, type, freq, gain, secs) {
		const s = ctx.createBufferSource(), f = ctx.createBiquadFilter()
		s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = 0.8
		s.connect(f); f.connect(env(t, gain, secs)); s.start(t, Math.random() * 0.8, secs + 0.02)
	}
	function play(i, t) {
		const s = i & 15, bar = Math.floor(i / 16), part = bar & 15, fill = part === 15
		if (s % 4 === 0 && !fill) tone(t, 'sine', 150, 46, 0.95, 0.32)
		if (fill) hiss(t, 'bandpass', 1900, 0.06 + 0.02 * s, 0.07) // a roll into the next round
		else {
			if (s % 4 === 2) hiss(t, 'highpass', 7500, 0.17, 0.11)
			else if (s % 2 === 1) hiss(t, 'highpass', 9000, 0.05, 0.03)
			if (part >= 4 && (s === 4 || s === 12)) hiss(t, 'bandpass', 1500, 0.4, 0.13)
		}
		const root = ROOTS[bar & 3]
		if (s % 4 === 2 || s === 15) tone(t, 'sawtooth', root, root, 0.5, 0.2, 420)
		if (part >= 4) {
			const open = (part - 4) / 11
			const f = 220 * 2 ** (SCALE[LINE[(s + (bar & 1) * 8) & 15]] / 12)
			tone(t, 'sawtooth', f, f, 0.05 + 0.05 * open, 0.16, 700 + 3200 * open, lead)
		}
	}

	let next = -1
	// level 0…1: how loud; open 0…1: how much of it gets through (maidenCore.mjs' heard)
	function update({ level, open }) {
		const t = ctx.currentTime
		out.gain.setTargetAtTime(level * (0.3 + 0.7 * open), t, 0.15)
		low.frequency.setTargetAtTime(130 * 140 ** open, t, 0.15)
		if (level < 0.002) { next = -1; return }
		const off = t - performance.now() / 1000, now = (t - off) / STEP // the page's clock in sixteenths
		if (next < now) next = Math.ceil(now)
		for (; next * STEP + off < t + 0.35; next++) play(next, next * STEP + off)
	}
	return { update }
}
