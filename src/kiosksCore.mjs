// A kiosk's size and what of it stops a walker, for kiosks.mjs and the Node scripts. No three.js here.
export const KIOSK = { w: 2.8, d: 2, h: 2.62 } // m: its box; the counter and the awning stand out in front and stop nobody

// its box as a walk collider at x, z (m), its front turned `turn` from +z towards +x; heights over the ground at `on`
export function kioskSolid(x, z, turn) {
	const s = Math.sin(turn), c = Math.cos(turn), { w, d, h } = KIOSK
	return { P: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + c * a * w / 2 + s * b * d / 2, z - s * a * w / 2 + c * b * d / 2]), on: [x, z], bottom: -1, top: h, holes: [] }
}
