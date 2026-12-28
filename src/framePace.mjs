// Light mode's frame rate: at most 30 a second, and a way out of a state where an iPhone gets stuck at 19.
// Measured on an iPhone 15 Pro (iOS 27): a frame takes the GPU 20 ms, with a rest before the next one. After a hiccup
// (the page busy for a few hundred ms) the same frame takes 60 ms, and goes on doing so for minutes, at any
// resolution and with any part of the city hidden. Leaving out a frame now and then does not end it; drawing nothing for 250 ms does.

const MIN = 30 // ms between frames: every other refresh of a 60 Hz screen
const SLOW = 42, RUN = 12 // stuck: this many frames in a row, each over SLOW ms. Low Power Mode's 33 ms is not
const REST = 250, AGAIN = 10000, MOST = 160000 // ms: the rest, and how long until another may be taken, doubled each time it did not last

// draw(now, workMs): is this refresh to be drawn? workMs: the page's own share of a frame; when that is what takes the
// time (a slow processor), a rest would not help
export function framePace() {
	let last = -1e9, row = 0, until = -1e9, rested = -1e9, wait = AGAIN
	return {
		get resting() { return until },
		draw(now, workMs = 0) {
			if (now < until || now - last < MIN) return false
			const dt = now - last
			last = now
			row = dt > SLOW && dt < REST && workMs < dt / 2 ? row + 1 : 0
			if (row >= RUN && now - rested >= wait) {
				wait = now - rested < wait * 2 ? Math.min(wait * 2, MOST) : AGAIN
				rested = now; until = now + REST; row = 0
				return false
			}
			return true
		},
	}
}
