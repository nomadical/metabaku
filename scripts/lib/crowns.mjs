// The canopy map's crowns (data/trees.bin, build_trees.mjs) in scene metres: [{ x, z, h, r }]
import fs from 'node:fs'
export const LON0 = 49.85, LAT0 = 40.375, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KY = 110540 // as index.html's proj
export function crownsOf(file = 'data/trees.bin') {
	const b = fs.readFileSync(file), n = b.readUInt32LE(4), x0 = b.readFloatLE(8), z0 = b.readFloatLE(12)
	return Array.from({ length: n }, (_, i) => ({ x: x0 + b.readUInt16LE(16 + i * 4) / 2, z: z0 + b.readUInt16LE(18 + i * 4) / 2, h: b[16 + n * 4 + i] / 4, r: b[16 + n * 5 + i] / 10 }))
}
