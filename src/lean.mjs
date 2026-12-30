// Lets go of the page's own copy of shapes that stand still, once the graphics card has them: the city would otherwise
// sit in memory twice. After Volta's lean.js (github.com/jcllobet/volta, MIT, lib/volta-LICENSE.txt).
// Not for shapes that change later or that something still reads: moving ones are left alone, and those that
// closeShade.mjs shades (attribute aSky), which are written to when they first come near.
import * as THREE from 'three'

// marks what the card has, so that shapes drawn before shed() was called are let go at once
THREE.BufferAttribute.prototype.onUploadCallback = function () { this.sent = true }
const gone = function () { this.sent = true; this.array = null }

export const still = g => !!g?.attributes?.position && !g.attributes.aSky && !Object.keys(g.morphAttributes || {}).length &&
	[...Object.values(g.attributes), g.index].every(a => !a || (a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage))

// root: an object and all in it; returns how many bytes will be let go
export function shed(root) {
	const seen = new Set(); let bytes = 0
	root.traverse(o => {
		const g = o.geometry
		if (!g || seen.has(g) || o.isSkinnedMesh || o.isBatchedMesh || o.userData.keep || !still(g)) return
		seen.add(g)
		const all = [...Object.values(g.attributes), g.index].filter(Boolean)
		if (all.some(a => !a.array)) return
		if (!g.boundingSphere) g.computeBoundingSphere() // measured while the numbers are here
		if (!g.boundingBox) g.computeBoundingBox()
		for (const a of all) { bytes += a.array.byteLength; if (a.sent) a.array = null; else a.onUpload(gone) }
	})
	return bytes
}
