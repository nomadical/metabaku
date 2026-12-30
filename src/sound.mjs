// The city's sound, made in the browser from noise and oscillators: no recordings. The traffic's hum and the nearest
// cars and buses one by one (left or right of the view, their pitch bending as they pass), rain, wind, waves on the
// shore, gulls by day, fountains, footsteps, and the metro car from inside. What is how loud: soundCore.mjs.
// And the music from the Maiden Tower's hall, near it and in it (raveSound.mjs).
// Off until asked for; browsers allow sound only after a click or a key anyway. The choice is remembered.
import { levels, trafficEnergy, fountainLevel, loudest, shoreDistance, carriages } from './soundCore.mjs?v=2'
import { createRaveSound } from './raveSound.mjs?v=1'
import { createTrioSound } from './trioSound.mjs?v=1'

const VOICES = 8, KEY = 'metabaku.sound', RAIL = 12.5 // m between rail joints

// shores: rings of [x, z]; jets: [{ x, z }]; button: its switch on the page; onChange(on)
export function createSound({ shores, jets, ground, button, onChange }) {
	let A = null // the audio graph, built the first time it is switched on
	let rave = null // the hall's music, built the first time it is in earshot
	let trio = null // the çayxana trio (trioSound.mjs), built the first time it is in earshot
	let putt = null // the tır-tır's engine (tirtir.mjs), built the first time it is in earshot
	let on = false, since = 0, shoreAge = 1, shore = Infinity, railRun = 0, stepRun = 0, sleep = 0
	const heard = new Map() // vehicle -> voice
	const went = new Map() // carriage -> metres gone (soundCore.mjs' carriages)
	let wheels = null // iron tyres on the setts, the nearest four carriages, built the first time there are any

	function build() {
		const ctx = new AudioContext({ latencyHint: 'playback' }), rate = ctx.sampleRate
		const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), outside = ctx.createGain()
		master.gain.value = 0
		limit.threshold.value = -14; limit.ratio.value = 8
		outside.connect(master); master.connect(limit); limit.connect(ctx.destination)
		// 5 s of noise that loops without a seam: white, and brown (each sample leaning on the last; run round
		// twice so that its end meets its start)
		const buffer = fill => { const b = ctx.createBuffer(1, rate * 5, rate); fill(b.getChannelData(0)); return b }
		const white = buffer(d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 })
		const brown = buffer(d => { const w = white.getChannelData(0); let y = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < d.length; i++) { y = y * 0.985 + w[i] * 0.1; d[i] = y } })
		const loop = (buf, to) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(0, Math.random() * 5); return s }
		const filter = (type, f, Q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; return n }
		// noise through filters into a gain that starts at 0
		const layer = (buf, filters, to = outside) => {
			const g = ctx.createGain(); g.gain.value = 0
			filters.forEach((f, i) => f.connect(filters[i + 1] || g))
			loop(buf, filters[0]); g.connect(to)
			return { gain: g.gain, freq: filters[0].frequency }
		}
		const voices = Array.from({ length: VOICES }, () => {
			const pan = ctx.createStereoPanner(); pan.connect(outside)
			const tyre = layer(white, [filter('bandpass', 700, 0.6)], pan)
			const low = filter('lowpass', 260), eg = ctx.createGain(), osc = ctx.createOscillator()
			eg.gain.value = 0; osc.type = 'sawtooth'; osc.frequency.value = 50
			osc.connect(low); low.connect(eg); eg.connect(pan); osc.start()
			return { pan: pan.pan, tyre, engine: eg.gain, pitch: osc.frequency, who: null, d: 0, quietTill: 0 }
		})
		return {
			ctx, master, outside, white, brown, filter, layer, voices,
			hum: layer(brown, [filter('lowpass', 420)]),
			rain: layer(white, [filter('highpass', 900), filter('lowpass', 7500)]),
			wind: layer(brown, [filter('bandpass', 350, 0.9)]),
			waves: layer(white, [filter('lowpass', 900)]),
			fountain: layer(white, [filter('bandpass', 2600, 0.5)]),
			train: layer(brown, [filter('lowpass', 240)], master),
			whine: layer(white, [filter('bandpass', 620, 9)], master),
		}
	}
	const to = (param, v, secs = 0.12) => param.setTargetAtTime(v, A.ctx.currentTime, secs)

	// a short burst of filtered noise: footsteps, rail joints
	function knock(freq, gain, secs, dest, delay = 0) {
		const t = A.ctx.currentTime + delay, s = A.ctx.createBufferSource(), g = A.ctx.createGain(), f = A.filter('bandpass', freq, 1.2)
		s.buffer = A.white; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + secs)
		s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 4, secs)
	}
	function gull(gain) {
		const n = 2 + Math.floor(Math.random() * 4), f0 = 1500 + Math.random() * 500, pan = A.ctx.createStereoPanner()
		pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(A.outside)
		for (let i = 0; i < n; i++) {
			const t = A.ctx.currentTime + i * 0.33, o = A.ctx.createOscillator(), g = A.ctx.createGain()
			o.type = 'triangle'
			o.frequency.setValueAtTime(f0 * 0.75, t); o.frequency.linearRampToValueAtTime(f0, t + 0.06); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.28)
			g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.05); g.gain.linearRampToValueAtTime(0, t + 0.28)
			o.connect(g); g.connect(pan); o.start(t); o.stop(t + 0.3)
		}
	}

	function set(want) {
		if (want === on) return
		on = want
		if (on) A ||= build()
		clearTimeout(sleep)
		if (on) { if (!document.hidden) A.ctx.resume(); to(A.master.gain, 0.8, 0.3) }
		else { to(A.master.gain, 0, 0.08); sleep = setTimeout(() => A.ctx.suspend(), 500) }
		try { localStorage.setItem(KEY, on ? '1' : '0') } catch { /* private window */ }
		onChange?.(on)
	}
	document.addEventListener('visibilitychange', () => { if (A && on) document.hidden ? A.ctx.suspend() : A.ctx.resume() })
	// left on last time: from the first click or key (unless that one is for the switch itself)
	let saved = null
	try { saved = localStorage.getItem(KEY) } catch { /* private window */ }
	if (saved === '1') {
		const events = ['pointerup', 'keyup'], start = ev => { for (const e of events) removeEventListener(e, start); if (saved === '1' && !button?.contains(ev.target)) set(true) }
		for (const e of events) addEventListener(e, start)
	}

	// every frame; s: cam (position), fwd (view direction), cars, buses, weather (weather.mjs' state), rain 0..1, night 0..1, hour,
	// past (in 1898: { shores, carriages: [{ x, z, v, went }] }, else null),
	// tirtir, trio (0–1, how near the moped and the musicians are); inside, trainSpeed, walkSpeed (0 off the ground), airSpeed, rave ({ level, open } from maidenCore.mjs' heard, or null)
	function update(dt, s) {
		if (!on || (since += dt) < 1 / 15) return
		const step = Math.min(since, 0.5), { x, y, z } = s.cam, h = Math.max(0, y - ground(x, z)), sf = s.weather.surface
		since = 0
		if ((shoreAge += step) > 0.5) { shoreAge = 0; shore = shoreDistance(s.past?.shores ?? shores, x, z) }
		const L = levels({
			h, shore, rain: s.rain, wet: sf.wet, snow: sf.snow, windSpeed: s.weather.windSpeed, inside: s.inside, trainSpeed: s.trainSpeed, airSpeed: s.airSpeed,
			traffic: s.inside ? 0 : trafficEnergy(s.cars, x, z, h), fountain: s.inside || s.past ? 0 : fountainLevel(jets, x, z, h),
		})
		const t = A.ctx.currentTime
		const hall = s.inside ? null : s.rave
		const band = s.inside ? 0 : s.trio || 0
		if (trio || band > 0.002) (trio ||= createTrioSound(A.ctx, A.outside)).update(band)
		// the tır-tır: a small two-stroke, a dry rattle chopped some twenty times a second
		const moped = s.inside ? 0 : s.tirtir || 0
		if (!putt && moped > 0.002) {
			const g = A.ctx.createGain(), chop = A.ctx.createGain(), lfo = A.ctx.createOscillator(), depth = A.ctx.createGain(), f = A.filter('bandpass', 420, 1.4), src = A.ctx.createBufferSource()
			g.gain.value = 0; chop.gain.value = 0.5; depth.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.value = 21
			src.buffer = A.white; src.loop = true; src.connect(f); f.connect(chop); chop.connect(g); g.connect(A.outside)
			lfo.connect(depth); depth.connect(chop.gain); src.start(); lfo.start()
			putt = { gain: g.gain, rate: lfo.frequency }
		}
		if (putt) { to(putt.gain, moped * 0.5, 0.15); to(putt.rate, 19 + moped * 5, 0.3) }
		if (rave || hall?.level > 0.002) (rave ||= createRaveSound(A.ctx, A.master)).update(hall || { level: 0, open: 0 })
		to(A.outside.gain, L.outside * (1 - 0.85 * (hall?.open ?? 0)), 0.2) // the city stays outside the wall
		to(A.hum.gain, L.hum, 0.7)
		to(A.rain.gain, L.rain, 0.5)
		const gust = 1 + 0.35 * Math.sin(t * 0.5) * Math.sin(t * 0.23 + 1)
		to(A.wind.gain, L.wind * gust, 0.5); to(A.wind.freq, 300 * gust + 4 * Math.min(s.airSpeed, 150), 0.5)
		const swell = Math.max(Math.sin(t * 0.72) ** 3, 0.8 * Math.sin(t * 0.55 + 2) ** 3, 0) // one breaking wave after another
		to(A.waves.gain, L.waves * (s.past ? 0.5 : 1) * (0.25 + 0.75 * swell), 0.25); to(A.waves.freq, 500 + 1300 * swell, 0.3)
		to(A.fountain.gain, L.fountain, 0.7)
		to(A.train.gain, L.train, 0.3); to(A.whine.gain, s.inside ? 0.25 * Math.min(1, s.trainSpeed / 15) : 0, 0.3); to(A.whine.freq, 200 + 38 * s.trainSpeed, 0.2)

		if (s.inside) {
			railRun += s.trainSpeed * step
			if (railRun > RAIL) { railRun %= RAIL; for (const k of [0, 2.1 / Math.max(s.trainSpeed, 3)]) knock(190, 0.5, 0.09, A.master, k) } // the bogie's two axles
		} else {
			if (s.night < 0.3 && s.rain < 0.2 && h < 300 && shore < 400 && Math.random() < 0.09 * step) gull(0.05 * (1 - shore / 500))
			stepRun += s.walkSpeed * step
			if (s.walkSpeed < 0.5) stepRun = 0
			else if (stepRun > 1.1 + 0.16 * s.walkSpeed) { stepRun = 0; knock(sf.snow > 0.4 ? 1700 : sf.wet > 0.4 ? 1100 : 420, 0.16 + 0.05 * Math.random(), sf.snow > 0.4 ? 0.16 : 0.07, A.outside) }
		}

		// carriages: hooves one by one, and the wheels' rattle under them
		const right = Math.hypot(s.fwd.x, s.fwd.z) || 1, side = n => 0.85 * (n.dz * s.fwd.x - n.dx * s.fwd.z) / right / (n.d + 3), drawn = s.past ? carriages(s.past.carriages, x, y, z, ground, went) : []
		if (drawn.length) wheels ||= Array.from({ length: 4 }, () => { const pan = A.ctx.createStereoPanner(); pan.connect(A.outside); return { pan: pan.pan, dest: pan, roll: A.layer(A.brown, [A.filter('bandpass', 210, 0.7)], pan), rattle: A.layer(A.white, [A.filter('bandpass', 1500, 0.9)], pan) } })
		wheels?.forEach((w, i) => {
			const n = drawn[i], run = n ? n.level * Math.min(1, n.v / 3) : 0
			if (n) to(w.pan, side(n), 0.08)
			to(w.roll.gain, run * 0.8, 0.12); to(w.rattle.gain, run * 0.05 * (0.7 + 0.3 * Math.sin(t * 23 + i)), 0.05)
			for (const b of n?.beats ?? []) { // a hollow clop and the shoe's click
				const f = 620 + Math.random() * 260, g = n.level * (0.75 + Math.random() * 0.35)
				knock(f, 3.4 * g, 0.075, w.dest, b * step); knock(f * 1.9, 1.5 * g, 0.045, w.dest, b * step + 0.004); knock(3100, 0.3 * g, 0.02, w.dest, b * step)
			}
		})

		// the nearest vehicles, each on a voice of its own
		const near = s.inside ? [] : loudest(s.cars, s.buses, x, y, z, ground, heard, VOICES), stay = new Set(near.map(n => n.who))
		for (const [who, v] of heard) if (!stay.has(who)) { heard.delete(who); v.who = null; v.quietTill = t + 0.25; to(v.tyre.gain, 0, 0.05); to(v.engine, 0, 0.05) }
		const rl = Math.hypot(s.fwd.x, s.fwd.z) || 1, rx = -s.fwd.z / rl, rz = s.fwd.x / rl // to the right of the view
		for (const n of near) {
			let v = heard.get(n.who)
			const fresh = !v
			if (fresh) {
				v = A.voices.find(o => !o.who && o.quietTill <= t) // a voice just let go fades out first
				if (!v) continue
				v.who = n.who; heard.set(n.who, v)
			}
			const away = fresh ? 0 : (n.d - v.d) / step, bend = 1 - Math.max(-0.12, Math.min(0.12, away / 343))
			v.d = n.d
			const roll = Math.min(n.v / 12, 1), wet = 1 + 1.3 * sf.wet * (1 - sf.snow) // tyres hiss on a wet road
			to(v.pan, 0.85 * (n.dx * rx + n.dz * rz) / (n.d + 4), fresh ? 0.001 : 0.1)
			to(v.tyre.gain, n.level * roll * 1.6 * wet, 0.12); to(v.tyre.freq, (450 + 45 * n.v) * wet * bend, 0.12)
			to(v.engine, n.level * (n.bus ? 0.8 : 0.45), 0.12); to(v.pitch, (n.bus ? 38 + 3.4 * n.v : 55 + 4.5 * n.v) * bend, 0.12)
		}
	}
	// someone landed on the pavement (walk.mjs' slip): the slide, then the thud
	function thud() { if (!on) return; knock(2400, 0.12, 0.22, A.master); knock(110, 0.9, 0.2, A.master, 0.26); knock(320, 0.35, 0.08, A.master, 0.27) }
	// dice thrown on a wooden board (mehelle.mjs): a few dry clicks, running down
	function dice() { if (!on) return; [0, 0.07, 0.12, 0.2, 0.25, 0.36].forEach((t, i) => knock(2600 + Math.random() * 1400, 0.5 - i * 0.06, 0.035, A.master, t)) }
	// one note from an oscillator (the whistle, the horns)
	function note(type, f0, f1, t0, secs, gain) {
		const t = A.ctx.currentTime + t0, o = A.ctx.createOscillator(), g = A.ctx.createGain()
		o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + secs)
		g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.setValueAtTime(gain, t + secs - 0.03); g.gain.linearRampToValueAtTime(0, t + secs)
		o.connect(g); g.connect(A.master); o.start(t); o.stop(t + secs + 0.02)
	}
	// the pigeon keeper calls his flock home (streetLife.mjs): two rising whistles
	function whistle() { if (!on) return; note('sine', 1700, 2700, 0, 0.28, 0.16); note('sine', 1900, 3000, 0.36, 0.4, 0.16) }
	// a wedding convoy's horns (streetLife.mjs): two cars, short short long, twice
	function horns() { if (!on) return; [0, 0.22, 0.44, 1.3, 1.52, 1.74].forEach((t, i) => { const long = i % 3 === 2 ? 0.5 : 0.14; for (const f of i < 3 ? [392, 494] : [440, 554]) note('square', f, f, t, long, 0.07) }) }
	// the player's horn (drive.mjs), and a pigeon's wings and voice (bird.mjs)
	function beep() { if (!on) return; for (const f of [415, 522]) note('square', f, f, 0, 0.32, 0.09) }
	function flap() { if (!on) return; knock(620, 0.22, 0.07, A.master); knock(1900, 0.07, 0.05, A.master, 0.02) }
	function coo() { if (!on) return; note('sine', 330, 395, 0, 0.22, 0.12); note('sine', 400, 350, 0.24, 0.5, 0.14) }
	// a job done, or missed (jobs.mjs)
	function done() { if (!on) return; [523, 659, 784].forEach((f, i) => note('triangle', f, f, i * 0.11, 0.24, 0.16)) }
	function missed() { if (!on) return; note('triangle', 330, 247, 0, 0.5, 0.16) }
	// a cat (cats.mjs): a rising, falling cry with a waver in it
	function miaow() {
		if (!on) return
		const t = A.ctx.currentTime, o = A.ctx.createOscillator(), g = A.ctx.createGain(), f = A.filter('bandpass', 1500, 2.5), f0 = 560 + Math.random() * 120
		o.type = 'sawtooth'
		o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.45, t + 0.16); o.frequency.linearRampToValueAtTime(f0 * 0.9, t + 0.5)
		f.frequency.setValueAtTime(1100, t); f.frequency.linearRampToValueAtTime(2300, t + 0.18); f.frequency.linearRampToValueAtTime(900, t + 0.5)
		g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.07); g.gain.setValueAtTime(0.5, t + 0.25); g.gain.linearRampToValueAtTime(0, t + 0.52)
		o.connect(f); f.connect(g); g.connect(A.master); o.start(t); o.stop(t + 0.55)
	}
	// the ghost tram's bell (ghostTram.mjs): two strikes, each ringing off
	function bell() {
		if (!on) return
		for (const t0 of [0, 0.42]) for (const [f, g] of [[1760, 0.12], [2637, 0.05], [3520, 0.03]]) {
			const t = A.ctx.currentTime + t0, o = A.ctx.createOscillator(), v = A.ctx.createGain()
			o.type = 'sine'; o.frequency.value = f
			v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.005); v.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
			o.connect(v); v.connect(A.master); o.start(t); o.stop(t + 1.15)
		}
	}
	// something the size of a seal going into the water, or coming out (seal.mjs)
	function splash() { if (!on) return; knock(1400, 0.35, 0.45, A.master); knock(420, 0.4, 0.6, A.master, 0.04) }
	// a foot on a football (football.mjs)
	function kick() { if (!on) return; knock(190, 0.7, 0.1, A.master); knock(900, 0.2, 0.04, A.master) }
	// a tea glass set down on its saucer (glasses.mjs)
	function clink() { if (!on) return; note('sine', 2350, 2350, 0, 0.16, 0.1); note('sine', 3520, 3520, 0.01, 0.12, 0.05) }
	return { beep, flap, coo, done, missed, update, set, thud, miaow, dice, whistle, horns, bell, splash, kick, clink, toggle() { saved = null; set(!on) }, get on() { return on }, get graph() { return A }, get heard() { return heard.size } }
}
