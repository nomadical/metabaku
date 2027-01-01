// Footprints OSM lacks, from GlobalBuildingAtlas (data/buildings_gba.json, built by scripts/build_detail.mjs):
// ~180k low-rise houses with satellite-derived heights. Too many for an ExtrudeGeometry or even a [x, z]
// array per vertex, so everything stays in flat typed arrays: the decoded, projected footprints, then
// indexed walls (4 vertices per edge) and an earcut roof, uploaded once and dropped from the CPU.
import * as THREE from 'three'
import { uLit } from './windowHours.mjs?v=1'
export { decodeGba, gbaColliders, gbaHouse, buildGbaArrays, gbaTiler, GBA_TILE } from './gbaCore.mjs?v=9'

// The far houses' material: each roof stands in for the whole house. Its corners on the camera's side
// drop to the ground, so the roof covers the house's silhouette (top and the walls facing the viewer),
// coloured roof-to-wall by how much of that silhouette the walls take at this viewing angle; at night
// a scatter of lit windows in the walls' share, at the density the near houses show.
// A lit window is a soft-edged patch in its cell (the edge spread over the pixel it falls in), not the whole
// cell with its hard borders; and where a cell is smaller than a pixel the houses carry the windows' average
// light instead of one cell's a pixel, which twinkled as the view moved.
export function gbaFarMaterial(params, uNight) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, ...params })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.uniforms.uLit = uLit
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', `#include <common>
attribute vec3 aB; attribute vec3 aW; attribute vec2 aC; attribute float aS;
varying vec3 vW; varying float vK; varying vec3 vWPos; varying float vSeed;`)
			.replace('#include <begin_vertex>', `#include <begin_vertex>
{
	vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
	vec3 toCam = cameraPosition - wp;
	if (dot(aC, toCam.xz) > 0.0) transformed.y = aB.x; // the near side: down to the walls' foot (below the floor on a slope)
	vec3 vd = normalize(toCam);
	float sinE = max(vd.y, 0.02), cosE = sqrt(1.0 - sinE * sinE);
	float walls = 1.27 * aS * (aB.y - aB.x) * cosE, roof = aS * aS * sinE; // screen share of two walls vs the roof
	vK = 0.8 * walls / (walls + roof);
	vW = aW; vSeed = aB.z;
	vWPos = wp;
}`)
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>
uniform float uNight; uniform vec2 uLit; varying vec3 vW; varying float vK; varying vec3 vWPos; varying float vSeed;`)
			.replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, vW, vK);`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
	vec2 wc = vWPos.xz / 3.4 + vWPos.y / 2.8, cell = floor(wc);
	vec2 wpx = max(fwidth(wc), vec2(1e-4)); // a pixel, in cells
	float rr = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
	float awake = step(0.22, fract(vSeed * 7.31 + 0.13));
	float share = 0.07 * vK * uLit.x; // of the cells, lit at this hour (windowHours.mjs)
	float lit = step(1.0 - 0.07 * vK, fract(rr * 91.7)) * awake * step(fract(rr * 57.3), uLit.x);
	vec3 lampC = fract(rr * 13.7) < 0.04 ? vec3(0.6, 0.78, 1.0) : mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.72, 0.34), fract(rr * 31.3));
	// the window: the middle 0.8 of the cell each way (0.64 of it, made up in brightness)
	vec2 wb = clamp((0.4 - abs(fract(wc) - 0.5)) / wpx + 0.5, 0.0, 1.0);
	vec3 near = lit * wb.x * wb.y * lampC * (0.7 + 1.1 * rr) / 0.64;
	vec3 mean = share * awake * vec3(0.98, 0.62, 0.28) * 1.25; // the same light, averaged over cells
	totalEmissiveRadiance += mix(near, mean, smoothstep(0.5, 1.5, max(wpx.x, wpx.y))) * uNight;
}`)
	}
	return mat
}
