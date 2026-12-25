// The çayxana trio's music (streetScenes.mjs): a tar wandering up and down a mode by steps, a kamança holding
// long notes under it, a qaval keeping six in a bar. Made up as it goes, no tune in particular.
const ROOT = 293.66, MODE = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16], STEP = 0.27, AHEAD = 0.4

export function createTrioSound(ctx, dest) {
	const out = ctx.createGain(); out.gain.value = 0; out.connect(dest)
	const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = noise.getChannelData(0)
	for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
	const hz = k => ROOT * 2 ** (MODE[Math.max(0, Math.min(MODE.length - 1, k))] / 12)
	function pluck(t, f, gain) {
		const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter()
		o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.25)
		g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5)
		o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 0.55)
	}
	function bow(t, f, secs) {
		const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), vib = ctx.createOscillator(), vg = ctx.createGain()
		o.type = 'sawtooth'; o.frequency.value = f / 2; lp.type = 'lowpass'; lp.frequency.value = 1100; vib.frequency.value = 5.5; vg.gain.value = f * 0.006
		vib.connect(vg); vg.connect(o.frequency)
		g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.3); g.gain.setValueAtTime(0.09, t + secs - 0.4); g.gain.linearRampToValueAtTime(0, t + secs)
		o.connect(lp); lp.connect(g); g.connect(out); o.start(t); vib.start(t); o.stop(t + secs + 0.05); vib.stop(t + secs + 0.05)
	}
	function tap(t, low) {
		const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter()
		s.buffer = noise; f.type = 'bandpass'; f.frequency.value = low ? 130 : 900; f.Q.value = low ? 3 : 1.5
		g.gain.setValueAtTime(low ? 0.5 : 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + (low ? 0.22 : 0.07))
		s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5, 0.25)
	}
	let next = 0, beat = 0, at = 3, dir = 1
	// level 0–1: how near the listener is
	function update(level) {
		out.gain.setTargetAtTime(level * 0.8, ctx.currentTime, 0.3)
		if (level < 0.002) { next = 0; return }
		if (next < ctx.currentTime) next = ctx.currentTime + 0.05
		while (next < ctx.currentTime + AHEAD) {
			const b = beat % 6
			tap(next, b === 0 || b === 3)
			if (beat % 12 === 0) bow(next, hz(at > 4 ? 4 : 0), STEP * 12)
			if (Math.random() < 0.78) { // the tar: mostly by step, now and then a turn back or a leap, a quick repeat on a held note
				if (Math.random() < 0.2 || at <= 0 || at >= MODE.length - 1) dir = at <= 0 ? 1 : at >= MODE.length - 1 ? -1 : -dir
				at += Math.random() < 0.12 ? dir * 2 : dir
				pluck(next, hz(at), 0.22)
				if (Math.random() < 0.25) pluck(next + STEP / 2, hz(at), 0.14)
			}
			next += STEP; beat++
		}
	}
	return { update }
}
