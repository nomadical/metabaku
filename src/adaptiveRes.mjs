// Keeping up on any computer, with nothing for the visitor to set. When frames run long (a slow GPU, a big retina
// screen, the overview at night), the city is drawn at fewer pixels and scaled up; when they run short again, back up
// towards the full pixel ratio. The steps are a fifth of the ratio at a time (a fixed ladder from the full ratio down to
// the floor), at most one every 2 s down and 6 s up; a ratio that was too slow is not tried again for 30 s, so the
// picture doesn't pump between two levels.
// Only when the time goes to the GPU: a frame long because of the page's own work (the simulation, draw calls) isn't
// helped by fewer pixels, so then the ratio goes back up. The page's share is the time from update() to end() (the
// render call included); the rest of the frame is waiting, mostly on the GPU.
// Slow is over 18 ms: a 60 Hz screen's 16.7 with a frame missed now and then. A 48 or 50 Hz screen's frames are that
// long too, but even; those are left alone up to 22 ms. Only the first step down, hardly visible, is taken that early:
// the further ones, softer, wait for 22 ms.
// Where fewer pixels don't do and frames are over `reachMs`, the view is cut shorter too (`reaches`, metres; the page
// draws haze there): that saves the page's work and the vertices as well.
// Crawling (three frames running over 250 ms, the page in view) skips all the waiting: down at once, two steps of each.
// Still crawling with nothing left to cut: onHopeless, once.
// Off with ?bench (fixed numbers) and with ?dpr=<ratio> (pinned).

const CRAWL = 250

export function adaptiveResolution(renderer, composer, { max, min, slowMs = 18, verySlowMs = 22, fastMs = 17.5, reaches = [Infinity], reachMs = 50, low = false, onHopeless = () => {}, search = location.search, hidden = () => document.hidden }) {
	const pinned = Number(new URLSearchParams(search).get('dpr')) || 0
	const off = /[?&]bench\b/.test(search) || pinned > 0
	const levels = [max]
	while (levels.at(-1) * 0.8 > min * 1.15) levels.push(+(levels.at(-1) * 0.8).toFixed(3))
	if (levels.at(-1) > min) levels.push(min)
	let level = 0, reach = 0, ratio = pinned || max, first = 0, ema = 0, dev = 0, work = 0, prev = 0, start = 0, lastChange = 0, crawl = 0, crawled = false, told = false
	const failed = new Map(), failedReach = new Map() // level -> when it was too slow
	const apply = (i, now, r = reach) => {
		lastChange = now; ema = dev = work = 0; crawl = 0
		reach = r
		if (i === level) return
		level = i; ratio = levels[i]
		renderer.setPixelRatio(ratio)
		composer.setPixelRatio(ratio)
	}
	if (pinned) { renderer.setPixelRatio(pinned); composer.setPixelRatio(pinned) }
	else if (low && !off) { apply(levels.length - 1, 0, reaches.length - 1); crawled = true }
	return {
		get ratio() { return ratio },
		get reach() { return reaches[reach] },
		get stats() { return { frameMs: ema, workMs: work, ratio, reach: reaches[reach] } },
		max, levels,
		end() { // after the frame's render
			if (!start) return
			const w = performance.now() - start
			work = work ? work * 0.93 + w * 0.07 : w
			start = 0
		},
		update(now) {
			const dt = now - prev
			prev = now
			start = performance.now()
			if (!first) { first = now; return }
			if (off || dt <= 0) return
			if (dt > CRAWL) { // one alone is a hidden tab or a stall while loading
				if (hidden() || dt > 20000) { crawl = 0; return }
				if (++crawl < 3 || now - first < 1500) return
				crawled = true
				const l = Math.min(level + 2, levels.length - 1), r = Math.min(reach + 2, reaches.length - 1)
				if (l !== level || r !== reach) { failed.set(level, now); failedReach.set(reach, now); apply(l, now, r) }
				else if (!told && crawl > 8) { told = true; onHopeless() }
				return
			}
			crawl = 0
			if (now - first < 15000) { lastChange = now; return } // loading: uploads and shader compiles, not the steady load
			ema = ema ? ema * 0.93 + dt * 0.07 : dt
			dev = dev * 0.93 + Math.abs(dt - ema) * 0.07 // how uneven the frames are
			const since = now - lastChange
			if (since < 2000 || !work) return
			const gpuBound = ema - work > 0.35 * ema, ago = (m, i) => now - (m.get(i) ?? -1e9)
			if ((ema > verySlowMs || (level === 0 && ema > slowMs && dev > 1.5)) && level < levels.length - 1 && gpuBound) {
				failed.set(level, now)
				apply(level + 1, now)
			} else if (ema > reachMs && reach < reaches.length - 1) {
				failedReach.set(reach, now)
				apply(level, now, reach + 1)
			} else if (ema < fastMs && reach > 0) {
				if (since > 6000 && ago(failedReach, reach - 1) > 30000) apply(level, now, reach - 1)
			} else if ((ema < fastMs || (!gpuBound && !crawled)) && level > 0 && since > 6000) {
				if (ago(failed, level - 1) > 30000) apply(level - 1, now)
			}
		},
	}
}
