// What of a crowd of small things (cars, people, copies of a block) is worth sending to the graphics card: what the camera
// can see, and what stands so near that its shadow may fall into the picture. An instanced mesh is otherwise drawn whole,
// with everyone behind the camera; and the frame's time here goes to triangles, not to pixels.
// The view is taken as a round cone about the picture's corners, a little wider than the picture. No three.js here.
export function viewSieve() {
	let x = 0, y = 0, z = 0, fx = 0, fy = 0, fz = -1, cos = 0, sin = 1
	return {
		// the camera: where, which way (unit), its lens (vertical, degrees) and the picture's width over its height
		look(p, f, fov, aspect) { x = p.x; y = p.y; z = p.z; fx = f.x; fy = f.y; fz = f.z; const a = Math.atan(Math.tan(fov * Math.PI / 360) * Math.hypot(1, aspect)); cos = Math.cos(a); sin = Math.sin(a) },
		// a ball of r metres; near: within so many metres it always counts
		sees(px, py, pz, r, near = 90) {
			const dx = px - x, dy = py - y, dz = pz - z, d2 = dx * dx + dy * dy + dz * dz
			if (d2 < (near + r) ** 2) return true
			const along = dx * fx + dy * fy + dz * fz
			return Math.sqrt(Math.max(d2 - along * along, 0)) * cos - along * sin < r
		},
	}
}
export const inView = viewSieve() // the page's own camera, set once a frame (index.html)
