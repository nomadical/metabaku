// How a pigeon flies: height traded for speed, a bank that turns it, wings that pay for climbing. No three.js: tested by
// scripts/test_play.mjs. The idea (one path angle, one speed, v/r = g tan(bank)) is Volta's src/pigeon/flight.js; the numbers and
// the landing are ours. Metres, seconds, radians; yaw is a compass bearing.
export const G = 9.81, EASY = 10, FAST = 17, DIVE = 30, STALL = 5
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// b: { x, y, z, yaw, gamma: the path's angle, up is positive, roll, v }; hands: { turn: -1..1, climb: -1..1, flap: 0..1, tuck: 0..1 }
export function flyStep(b, dt, { turn = 0, climb = 0, flap = 0, tuck = 0 }) {
	const rollTo = turn * (0.95 - 0.25 * tuck)
	b.roll += (rollTo - b.roll) * (1 - Math.exp(-dt * 5))
	// slow, it can't hold its nose up; tucked, it falls
	const weak = clamp((STALL + 2.5 - b.v) / 3.5, 0, 1), want = clamp(climb * (climb > 0 ? 0.62 : 0.95) - tuck * 0.55 - (flap ? 0 : 0.07), -1.25, 0.75) * (1 - weak) - weak * 0.5 * (1 - flap)
	b.gamma += (want - b.gamma) * (1 - Math.exp(-dt * 3.2))
	const cruise = flap ? (climb < 0 ? FAST : EASY + 3 * (1 - Math.max(0, climb))) : 0
	const drag = (0.0085 - 0.0045 * tuck) * b.v * b.v * (1 + 0.5 * b.roll * b.roll), push = flap * clamp((cruise - b.v) * 1.6, 0, 9) + (flap ? drag + G * Math.sin(Math.max(0, b.gamma)) * 0.93 : 0)
	b.v = clamp(b.v + (push - drag - G * Math.sin(b.gamma)) * dt, 2.5, DIVE + 6)
	b.yaw += G * Math.tan(b.roll) / Math.max(b.v, 4) * 1.15 * dt
	const c = Math.cos(b.gamma) * b.v * dt
	b.x += Math.sin(b.yaw) * c; b.z -= Math.cos(b.yaw) * c; b.y += Math.sin(b.gamma) * b.v * dt
	return b
}
