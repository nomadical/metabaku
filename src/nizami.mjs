// Draws the crossing of Nizami and Rəsul Rza (layout and sources: nizamiCore.mjs): stone ground floors with shop windows
// and signs, the rooms behind the glass, the arcade with its bakery one can walk into, and the street's furniture.
// The rooms are not built: each window's shader follows the line of sight into a box of its own (interior mapping), with
// shelves on its walls and goods in the window. Signs are the places' names in plain lettering, no one's logo.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import earcut from '../lib/earcut-2.2.4.mjs'
import { terrainMode } from './terrain.mjs?v=18'
import { surfaceKind } from './surfaceWeather.mjs?v=4'
import { paint, lathe, ball, box, tube, paving } from './fountainsSquare.mjs?v=5'
import { ORIGIN } from './fountainsSquareCore.mjs?v=1'
import * as N from './nizamiCore.mjs?v=6'
import { drawRooms } from './mallRooms.mjs?v=8'
import { buildEast } from './nizamiEast.mjs?v=8'
import { buildGogol } from './nizamiGogol.mjs?v=8'
import { buildShopPeople } from './shopPeople.mjs?v=10'
import { MALL, MINISO, URFA } from './shopPeopleCore.mjs?v=6'
import { bend, MID, WING_AT, D as WING_END } from './nizami50Core.mjs?v=3'
import { buildNizami50 } from './nizami50.mjs?v=6'
import { buildArcadeHouses } from './arcadeHouses.mjs?v=6'
import { buildTallArches } from './tallArches.mjs?v=5'
import { WALLS as CUT } from './cutCornerCore.mjs?v=2'
import { buildCutCorner } from './cutCorner.mjs?v=5'
import { WALLS as XAQANI, NAMES as XAQANI_NAMES } from './xaqaniCore.mjs?v=2'
import { buildXaqani } from './xaqani.mjs?v=5'
import { buildWingedHall, FRONT as ENTREE } from './wingedHall.mjs?v=5'
import { buildStairwell } from './stairwell.mjs?v=1'
import { WALLS as WINGED, KIOSK, kioskAt, STAIRS, LEN as WINGED_LEN } from './wingedHouseCore.mjs?v=3'
import { buildWingedHouse } from './wingedHouse.mjs?v=5'
import { WALLS as LANE, STAIRS as LANE_STAIRS } from './laneHousesCore.mjs?v=3'
import { buildLaneHouses } from './laneHouses.mjs?v=5'
import { WALLS as SCROLL } from './scrollHouseCore.mjs?v=2'
import { buildScrollHouse } from './scrollHouse.mjs?v=5'
import { WALLS as OVER } from './passageHouseCore.mjs?v=2'
import { buildPassageHouse } from './passageHouse.mjs?v=5'
import { buildPassageHall, HALL_NAMES } from './passageHall.mjs?v=5'
import { WALLS as MADO, LINE as MADO_LINE } from './madoHouseCore.mjs?v=2'
import { buildMadoHouse } from './madoHouse.mjs?v=5'
import { buildMadoHall, MADO_NAMES } from './madoHall.mjs?v=5'
import { WALLS as CAFE } from './cornerCafeCore.mjs?v=2'
import { buildCornerCafe, CORNER_NAMES } from './cornerCafe.mjs?v=5'
import { HOTEL, TWIN, LINK } from './sapphireHousesCore.mjs?v=2'
import { buildSapphire, buildAbrau, buildOzsut, SAPPHIRE_NAMES } from './sapphireHouses.mjs?v=4'
import { buildScrollHall, BACK } from './scrollHall.mjs?v=5'
import { buildPressKiosk, FRONT as KIOSK_FRONT } from './pressKiosk.mjs?v=5'
import { buildArcadeInside } from './arcadeInside.mjs?v=7'
import { grain } from './reliefKit.mjs?v=6'
import { inCells } from './farCells.mjs?v=1'
import { buildShopWindows } from './shopWindows.mjs?v=1'

const STONE = 0xc9b48c, STONE2 = 0xd3c09a, TRIM = 0xdccba6, PLINTH = 0x9b8b70, IRON = 0x1d1d1e, WOOD = 0x5a3a22, UP = 0.2
const LOOKS = { ink: [null, '#2b2a28'], dark: ['#1c1c1f', '#f4f1e8'], grey: ['#4b4d52', '#ffffff'], white: ['#f3f0e8', '#22201d'], green: ['#1f6b43', '#ffffff'], red: ['#a5231f', '#ffffff'], wood: ['#4a2d1a', '#f0d9a6'], urfa: ['#2a1d17', '#ff3a2a'], rozel: ['#a3174f', '#ffffff'], mini: ['#c8202f', '#ffffff'], blue: ['#f3f0e8', '#1b4f9c'], street: ['#1d3a66', '#ffffff'], mado: [null, '#1f3fd6'], khan: [null, '#f2b31b'], bare: [null, '#ffffff'], brass: [null, '#d3b06a'], erno: ['#bdbdc2', '#2b3f9c'], board: ['#a8794a', '#ffffff'], navy: ['#1f3f8a', '#ffffff'], orange: [null, '#e2571c'], gilt: ['#8a6d2c', '#f7ecd0'], gilded: [null, '#f7ecd0'], market: ['#e9e4e4', '#b5202c'], marketv: [null, '#c5203c'], plaque: [null, '#7d6240'], press: ['#15695c', '#eef2ec'] } // bare: letters straight on the wall

function lettering(list) { // every sign once, in one picture: cells of 512 x 96
	const c = document.createElement('canvas'); c.width = 1024; c.height = 2 ** Math.ceil(Math.log2(Math.ceil(list.length / 2) * 96))
	const g = c.getContext('2d'), cells = {}; g.textAlign = 'center'; g.textBaseline = 'middle'
	list.forEach(([text, look], i) => {
		const x = (i % 2) * 512, y = Math.floor(i / 2) * 96, [back, ink] = LOOKS[look]
		if (back) { g.fillStyle = back; g.fillRect(x, y, 512, 96) } g.fillStyle = ink
		let px = look === 'mado' || look === 'khan' ? 118 : 58; do g.font = look === 'press' ? `italic ${px + 14}px "Snell Roundhand", "Segoe Script", cursive` : look === 'brass' ? `500 ${px}px Georgia, serif` : look.startsWith('gil') ? `italic 500 ${px}px Georgia, serif` : `600 ${px}px "Helvetica Neue", Arial, sans-serif`; while (g.measureText(text).width > 460 && px-- > 12)
		g.fillText(text, x + 256, y + 50)
		cells[text + look] = [(x + 1) / 1024, 1 - (y + 95) / c.height, (x + 511) / 1024, 1 - (y + 1) / c.height]
	})
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
	return { t, cells }
}

// the glass: what is seen through it is worked out per pixel, in metres of the room behind
export function glassMaterial(uGlow, uUp, uNear) { // uNear: how near windows have real goods (shopWindows.mjs)
	const m = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.06, metalness: 0, envMapIntensity: 0.55 })
	m.onBeforeCompile = sh => {
		sh.uniforms.uGlow = uGlow; sh.uniforms.uUp = uUp; sh.uniforms.uNear = uNear
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aO; attribute vec4 aD; attribute vec2 aK; varying vec3 vO, vW; varying vec4 vD; varying vec2 vK;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = aO; vD = aD; vK = aK; vW = (modelMatrix * vec4(position, 1.0)).xyz;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			varying vec3 vO, vW; varying vec4 vD; varying vec2 vK; uniform float uGlow, uUp; uniform vec2 uNear;
			float nzH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1)) + vK.y * 17.0) * 43758.5453); }
			float nzIn(vec2 p, vec2 a, vec2 b, float e) { vec2 q = smoothstep(a - e, a + e, p) * (1.0 - smoothstep(b - e, b + e, p)); return q.x * q.y; }
			vec3 nzHue(float h, int k) { // the goods' colours, by kind of shop
				if (k == 3) return mix(vec3(0.95), h < 0.3 ? vec3(0.2, 0.62, 0.4) : h < 0.5 ? vec3(0.25, 0.5, 0.85) : vec3(0.92, 0.9, 0.85), 0.7);
				if (k == 2) return h < 0.5 ? vec3(1.0, 0.86, 0.5) : vec3(0.92, 0.95, 1.0);
				if (k == 6) return mix(vec3(0.35, 0.16, 0.06), vec3(0.85, 0.6, 0.25), h);
				if (k == 8) return h < 0.35 ? vec3(0.85, 0.12, 0.2) : h < 0.6 ? vec3(0.95, 0.75, 0.8) : h < 0.8 ? vec3(0.95, 0.8, 0.2) : vec3(0.95);
				if (k == 0) return h < 0.3 ? vec3(0.08, 0.09, 0.13) : h < 0.5 ? vec3(0.2, 0.3, 0.5) : h < 0.65 ? vec3(0.6, 0.12, 0.12) : h < 0.85 ? vec3(0.75, 0.7, 0.62) : vec3(0.9);
				if (k == 4) return h < 0.45 ? vec3(0.1) : h < 0.7 ? vec3(0.36, 0.2, 0.1) : h < 0.85 ? vec3(0.72, 0.6, 0.35) : vec3(0.18, 0.26, 0.42);
				if (k == 1) return h < 0.4 ? vec3(0.1, 0.07, 0.06) : h < 0.7 ? vec3(0.42, 0.22, 0.11) : h < 0.85 ? vec3(0.7, 0.62, 0.5) : vec3(0.6, 0.1, 0.12);
				if (k == 5) return h < 0.18 ? vec3(0.5, 0.14, 0.14) : h < 0.36 ? vec3(0.14, 0.3, 0.42) : h < 0.5 ? vec3(0.9, 0.87, 0.8) : h < 0.62 ? vec3(0.82, 0.66, 0.24) : h < 0.76 ? vec3(0.18, 0.35, 0.26) : h < 0.9 ? vec3(0.18, 0.17, 0.22) : vec3(0.75, 0.38, 0.18);
				if (k == 7) return h < 0.35 ? vec3(0.86, 0.84, 0.78) : h < 0.5 ? vec3(0.4, 0.52, 0.55) : h < 0.64 ? vec3(0.7, 0.36, 0.22) : h < 0.78 ? vec3(0.8, 0.68, 0.45) : h < 0.9 ? vec3(0.2, 0.26, 0.34) : vec3(0.55, 0.6, 0.48);
				return mix(vec3(0.8, 0.77, 0.7), 0.5 + 0.42 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67))), 0.45);
			}
			// a wall of shelves (rails, for clothes): p metres along and up
			vec3 nzShelf(vec2 p, vec3 wall, int k, float e) {
				vec2 cell = k == 5 ? vec2(0.05, 0.36) : k == 0 ? vec2(0.09, 1.15) : k == 1 ? vec2(0.32, 0.36) : k == 4 ? vec2(0.2, 0.2) : k == 2 ? vec2(0.12, 0.34) : k == 3 ? vec2(0.13, 0.33) : k == 6 ? vec2(0.13, 0.42) : k == 8 ? vec2(0.3, 0.5) : vec2(0.28, 0.42);
				float lo = k == 6 ? 1.35 : 0.25, hi = k == 0 ? 2.5 : 2.45;
				if (p.y < lo || p.y > hi) return wall;
				vec2 i = floor(vec2(p.x, p.y - lo) / cell), f = fract(vec2(p.x, p.y - lo) / cell); float h = nzH(i), tall = k == 0 ? 0.55 + 0.3 * h : k == 1 ? 0.42 : k == 2 ? 0.16 + 0.22 * h : k == 4 ? 0.62 : 0.5 + 0.38 * h, gap = k == 5 || k == 0 ? 0.04 : k == 6 ? 0.24 : 0.14;
				vec3 c = mix(wall * 0.72, k == 6 || k == 5 || k == 7 ? vec3(0.42, 0.27, 0.16) : wall * 0.9, 0.6);
				vec2 a = vec2(gap, k == 0 ? 0.94 - tall : k == 4 ? 0.4 : 0.08), b = vec2(1.0 - gap, k == 0 ? 0.94 : k == 4 ? 0.62 : 0.08 + tall);
				vec2 ee = e / cell; float in_ = smoothstep(a.x - ee.x, a.x + ee.x, f.x) * (1.0 - smoothstep(b.x - ee.x, b.x + ee.x, f.x)) * smoothstep(a.y - ee.y, a.y + ee.y, f.y) * (1.0 - smoothstep(b.y - ee.y, b.y + ee.y, f.y));
				float round_ = (f.x - a.x) / (b.x - a.x) * 2.0 - 1.0, near = 1.0 - smoothstep(0.1, 0.35, ee.x); c *= mix(1.0, 0.55 + 0.45 * smoothstep(1.0, 0.45, f.y), near); // the board above keeps the light off
				if (h > 0.08) c = mix(c, nzHue(fract(h * 7.3), k) * mix(1.0, 0.62 + 0.42 * sqrt(max(0.0, 1.0 - round_ * round_)), near), in_ * (1.0 - smoothstep(0.3, 0.9, ee.x)));
				c = mix(c, k == 5 ? vec3(0.4, 0.34, 0.3) : mix(wall, nzHue(0.4, k), 0.5) * 0.8, 0.8 * smoothstep(0.3, 0.9, ee.x));
				return mix(c, k == 0 ? vec3(0.3) : wall, step(f.y, 0.06)); // the boards
			}
			// what stands in the window itself: alpha in w
			vec4 nzShow(vec2 p, float w, int k, float e) {
				vec4 o = vec4(0.0);
				if (k == 0) { // dummies
					float n = max(1.0, floor(w / 0.95)), i = clamp(floor(p.x / w * n), 0.0, n - 1.0), x = p.x - (i + 0.5) * w / n, h = nzH(vec2(i, 3.0)), y = p.y - 0.5;
					float torso = nzIn(vec2(abs(x), y), vec2(-1.0, 0.75), vec2(0.17 + 0.05 * smoothstep(1.15, 1.35, y), 1.42), e), skirt = h > 0.5 ? nzIn(vec2(abs(x), y), vec2(-1.0, 0.35), vec2(0.17 + 0.16 * (0.8 - y), 0.8), e) : nzIn(vec2(abs(abs(x) - 0.08), y), vec2(-1.0, 0.0), vec2(0.065, 0.8), e);
					float arm = nzIn(vec2(abs(abs(x) - 0.25), y), vec2(-1.0, 0.72), vec2(0.045, 1.38), e), head = 1.0 - smoothstep(0.1 - e, 0.1 + e, length(vec2(x, (y - 1.6) * 0.8))), leg = h > 0.5 ? nzIn(vec2(abs(abs(x) - 0.07), y), vec2(-1.0, 0.0), vec2(0.045, 0.4), e) : 0.0;
					o = mix(o, vec4(0.85, 0.8, 0.74, 1.0), max(head, leg)); o = mix(o, vec4(nzHue(nzH(vec2(i, 8.0)), 0), 1.0), skirt); o = mix(o, vec4(nzHue(nzH(vec2(i, 5.0)), 0), 1.0), max(torso, arm));
				} else if (k == 4) { float s = nzIn(p, vec2(0.25, 0.9), vec2(w - 0.25, 1.0), e); o = vec4(vec3(0.9), s); vec2 q = vec2(mod(p.x, 0.34) - 0.17, p.y - 1.08); float r = abs(length(vec2(abs(q.x) - 0.06, q.y)) - 0.045); o = mix(o, vec4(vec3(0.06), 1.0), (1.0 - smoothstep(0.008, 0.008 + e, r)) * step(0.25, p.x) * step(p.x, w - 0.25)); }
				else if (k == 6) { // tables, a lamp over each
					float n = max(1.0, floor(w / 1.5)), x = p.x - (floor(p.x / w * n) + 0.5) * w / n;
					o = vec4(0.32, 0.19, 0.1, max(nzIn(vec2(x, p.y), vec2(-0.42, 0.72), vec2(0.42, 0.78), e), nzIn(vec2(x, p.y), vec2(-0.03, 0.0), vec2(0.03, 0.75), e)));
					o = mix(o, vec4(0.93, 0.9, 0.85, 1.0), nzIn(vec2(abs(x) - 0.2, p.y), vec2(-0.045, 0.78), vec2(0.045, 0.87), e)); o = mix(o, vec4(0.1, 0.1, 0.1, 1.0), nzIn(vec2(x, p.y), vec2(-0.008, 2.2), vec2(0.008, 3.6), e)); o = mix(o, vec4(2.4, 1.8, 1.0, 1.0), 1.0 - smoothstep(0.12 - e, 0.12 + e, length(vec2(x, p.y - 2.12))));
				} else { // a stepped stand with goods on it
					float s = floor(clamp((p.y - 0.45) / 0.3, 0.0, 2.0)); vec2 g = vec2(k == 2 ? 0.16 : 0.34, 0.3), i = vec2(floor(p.x / g.x), s), f = vec2(fract(p.x / g.x), fract((p.y - 0.45) / 0.3)); float h = nzH(i + 11.0);
					float in_ = nzIn(p, vec2(0.2, 0.45), vec2(w - 0.2, 1.3), e); o = vec4(vec3(k == 2 ? 0.1 : 0.82), in_ * step(f.y, 0.12)); vec2 q = (f - vec2(0.5, 0.42)) * vec2(1.0, 1.1);
					o = mix(o, vec4(nzHue(h, k) * (k == 2 ? 1.5 : 1.0), 1.0), in_ * (1.0 - smoothstep(0.3 - 0.08 * h - e * 2.0, 0.3 - 0.08 * h + e * 2.0, k == 7 || k == 5 || k == 3 ? max(abs(q.x), abs(q.y)) : length(q * vec2(k == 1 ? 0.75 : 1.0, k == 1 ? 1.7 : 1.0)))));
					if (p.y < 0.45) o = vec4(vec3(k == 2 ? 0.12 : 0.55), nzIn(p, vec2(0.2, -1.0), vec2(w - 0.2, 0.46), e));
				}
				return o;
			}`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
			{
				vec3 V = normalize(vW - cameraPosition), P = vW - vO; vec3 r = vec3(vD.x, 0.0, vD.y), n = vec3(-vD.y, 0.0, vD.x); int k = int(mod(vK.x, 20.0) + 0.5); float up = step(10.0, vK.x); float w = vD.z, d = vD.w, e = max(length(fwidth(P)) * 0.7, 0.001);
				vec3 p = vec3(dot(P, r), P.y, 0.0), v = vec3(dot(V, r), V.y, max(-dot(V, n), 1e-3)); v.xy += step(abs(v.xy), vec2(1e-4)) * 1e-4;
				const float H = 3.7; float x0 = -0.35, x1 = w + 0.35;
				float tx = ((v.x > 0.0 ? x1 : x0) - p.x) / v.x, ty = ((v.y > 0.0 ? H : 0.0) - p.y) / v.y, tz = d / v.z, t = min(tz, min(tx, ty)); vec3 q = p + v * t; float far = e * (1.0 + t * 0.5);
				vec3 wall = k == 0 ? mix(vec3(0.86, 0.84, 0.8), vec3(0.3, 0.29, 0.3), step(0.6, vK.y)) : k == 2 ? vec3(0.2, 0.17, 0.2) : k == 6 ? vec3(0.62, 0.42, 0.26) : k == 8 ? vec3(0.5, 0.62, 0.48) : vec3(0.88, 0.87, 0.84), c;
				if (t == tz) c = nzShelf(q.xy, wall, k, far);
				else if (t == tx) c = nzShelf(q.zy + vec2(9.0, 0.0), wall, k, far) * 0.82;
				else if (v.y > 0.0) { vec2 l = abs(mod(q.xz, vec2(1.2)) - 0.6); c = vec3(0.8) + 5.0 * (1.0 - smoothstep(0.07, 0.07 + far, length(l))); }
				else c = (k == 3 || k == 4 || k == 2 ? vec3(0.7) : vec3(0.45, 0.31, 0.2) * (0.85 + 0.3 * nzH(floor(q.xz * vec2(7.0, 0.9)))));
				c *= mix(1.0, 0.62, q.z / d) * (0.75 + 0.25 * smoothstep(0.0, 1.0, q.y));
				float ts = 0.7 / v.z; if (ts < t && (up > 0.5 || distance(cameraPosition, vO) >= (k == 0 ? uNear.y : uNear.x))) { vec4 s = nzShow((p + v * ts).xy, w, k, e * (1.0 + ts * 0.5)); c = mix(c, s.rgb * (0.8 + 0.25 * smoothstep(0.3, 1.6, p.y + v.y * ts)), s.a); }
				c = mix(c, min(c, vec3(1.7)), up); // no glare from the ceilings one looks up at
				totalEmissiveRadiance += c * c * uGlow * mix(1.0, uUp, up) * (k == 6 ? vec3(1.0, 0.85, 0.66) : vec3(1.0, 0.96, 0.9)); // squared: the colours above are as seen, not linear
			}`)
	}
	m.customProgramCacheKey = () => 'nizami-glass'
	return m
}

// -> { group, flat (to be draped), solids, lamps, update(seconds, night 0..1, hour 0..24) }
export function buildNizami(proj, ground, { small = false } = {}) {
	const at = p => proj(...N.toLonLat(p)), group = new THREE.Group(), flat = new THREE.Group(), level = new THREE.Group(); group.name = 'nizami'
	const parts = [], inner = [], panes = [], signs = [], heads = [], clear = [], pools = [], spray = [], lines = [], solids = [], lamps = []
	const M = new THREE.Matrix4(), uGlow = { value: 0.6 }, uUp = { value: 0.12 }
	// a wall's own axes: x along it to the right as one faces it, y up from the paving, z out into the street
	const frame = (a, b) => { const [p, q] = [at(a), at(b)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), r = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], y = ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) + UP; return { L, r, p, y, m: new THREE.Matrix4().set(r[0], 0, -r[1], p[0], 0, 1, 0, y, r[1], 0, r[0], p[1], 0, 0, 0, 1) } }
	const put = (list, F, g) => list.push(g.applyMatrix4(F.m))
	const block = (F, x0, x1, y0, y1, z0, z1, hex, vary = 0.04, list = parts) => put(list, F, paint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, vary))
	// a stone panel with an arched opening of width w up to height top, z0..z1 thick
	const arched = (F, x0, x1, h, w, top, z0, z1, hex) => {
		const s = new THREE.Shape(), c = (x0 + x1) / 2, r = w / 2, rise = Math.min(r, 0.85), y = top - rise
		s.moveTo(x0, -0.6); s.lineTo(c - r, -0.6); s.lineTo(c - r, y); for (let i = 1; i <= 14; i++) { const a = Math.PI * (1 - i / 14); s.lineTo(c + Math.cos(a) * r, y + Math.sin(a) * rise) } s.lineTo(c + r, -0.6); s.lineTo(x1, -0.6); s.lineTo(x1, h); s.lineTo(x0, h)
		put(parts, F, paint(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0), hex, 0.03))
		put(parts, F, paint(new THREE.BoxGeometry(0.34, 0.5, 0.12).translate(c, top + 0.16, z1 + 0.04), TRIM)) // the keystone
	}
	const pier = (F, x0, x1, h, z = 0.28) => { block(F, x0, x1, -0.6, 0.42, 0, z + 0.06, PLINTH); if (x1 - x0 < 0.12) return; for (let y = 0.42; y < h - 0.05; y += 0.52) { const t = Math.min(h, y + 0.52); block(F, x0, x1, y, t - 0.05, 0, z, (y * 7 | 0) % 2 ? STONE : STONE2, 0.05); block(F, x0 + 0.02, x1 - 0.02, t - 0.05, t, 0, z - 0.04, PLINTH) } }
	const names = new Map(); for (const H of N.HOUSES) for (const w of H.walls) for (const b of w.bays) if (b.name) { const look = b.look || 'dark'; names.set(b.name + look, [b.name, look]) }
	for (const t of N.TERRACES) if (t.name) names.set(t.name + 'white', [t.name, 'white'])
	for (const w of N.MALL.walls) for (const b of w.bays) for (const [n, l] of [[b.name, b.look], [b.up, 'bare'], [b.top, 'red']]) if (n) names.set(n + l, [n, l])
	for (const H of N.HOUSES) if (H.relief) for (const w of ['cut', 'scroll'].includes(H.relief) ? H.walls : H.walls.slice(0, 1)) for (const b of w.bays) if (b.name && b.t === 'shop') names.set(b.name + 'bare', [b.name, 'bare'])
	for (const H of N.HOUSES) if (H.roofSign) names.set(H.roofSign + 'wood', [H.roofSign, 'wood'])
	names.set('Rəsul Rza küçəsistreet', ['Rəsul Rza küçəsi', 'street']); names.set('COSTA COFFEEbare', ['COSTA COFFEE', 'bare']); names.set('Bershkabare', ['Bershka', 'bare']); names.set('McCafédark', ['McCafé', 'dark']); names.set('Çörək · Qəhvəwood', ['Çörək · Qəhvə', 'wood']); names.set('Fast fudred', ['Fast fud', 'red'])
	for (const [n, l] of [...XAQANI_NAMES, ...HALL_NAMES, ...MADO_NAMES, ...CORNER_NAMES, ...SAPPHIRE_NAMES, ['Entrée', 'gilt'], ['Entrée', 'gilded'], ['MARKET', 'market'], ...[...'MARKET'].map(c => [c, 'marketv']), ['N. Rəfibəyli 24', 'plaque'], ['Kiosk Press', 'press']]) names.set(n + l, [n, l])
	for (const [, n] of N.LONG.shops) if (n) names.set(n + 'dark', [n, 'dark'])
	const type = lettering([...names.values()])
	const sign = (F, x0, x1, y0, y1, z, name, look) => { // lettering keeps its shape: 512 x 96
		if (LOOKS[look][0]) block(F, x0, x1, y0, y1, 0.05, z, new THREE.Color(LOOKS[look][0]).getHex(), 0); if (!name) return
		const w = Math.min(x1 - x0, (y1 - y0) * 512 / 96), c = (x0 + x1) / 2, g = new THREE.PlaneGeometry(w, w * 96 / 512).translate(c, (y0 + y1) / 2, z + 0.012), [u0, v0, u1, v1] = type.cells[name + look], uv = g.attributes.uv
		for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i))
		put(signs, F, g)
	}
	let seed = 0; const shown = []
	const pane = (F, x0, x1, y0, y1, z, kind, depth, shape = null, up = 0) => // up: an upper floor, dark behind its reflections by day
		 {
		const g = (shape || new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0)).translate(0, 0, z).toNonIndexed(), n = g.attributes.position.count, fill = (k, v) => g.setAttribute(k, new THREE.Float32BufferAttribute(Array.from({ length: n }, () => v).flat(), v.length))
		g.deleteAttribute('uv'); const o = new THREE.Vector3(x0, 0, z).applyMatrix4(F.m)
		fill('aO', [o.x, o.y, o.z]); fill('aD', [F.r[0], F.r[1], x1 - x0, depth]); fill('aK', [N.KINDS.indexOf(kind) + 20 * up, (++seed * 0.618) % 1]); put(panes, F, g); if (!up && !shape) shown.push({ F, x0, x1, y0, y1, z, kind, own: seed * 0.618 % 1 })
	}
	const bars = (F, x0, x1, y0, y1, z, hex = IRON) => { for (const [a, b, c, d] of [[x0, x1, y0, y0 + 0.07], [x0, x1, y1 - 0.07, y1], [x0, x0 + 0.06, y0, y1], [x1 - 0.06, x1, y0, y1]]) block(F, a, b, c, d, z, z + 0.07, hex, 0) }
	const shopfront = (F, x0, x1, b, h, z, depth = 5) => { // glass set back between the piers, its sign over it
		const W = x1 - x0, side = Math.min(0.5, W * 0.12), a = x0 + side, c = x1 - side, top = 3.05
		pier(F, x0, a, h, z); pier(F, c, x1, h, z); block(F, a, c, 3.8, h, 0, z, STONE2)
		const dw = b.door ? Math.min(1.25, (c - a) * 0.42) : 0, m = c - dw
		if (m - a > 0.5) { block(F, a, m, -0.6, 0.42, 0, z - 0.02, PLINTH); pane(F, a, m, 0.42, top, 0.09, b.kind, depth); bars(F, a, m, 0.42, top, 0.05) }
		if (dw) { block(F, m, c, -0.6, 0.06, 0, z, PLINTH); pane(F, m, c, 0.06, top, 0.09, b.kind, depth); bars(F, m, c, 0.06, 2.45, 0.05); bars(F, m, c, 2.4, top, 0.05); block(F, m + 0.14, m + 0.18, 0.95, 1.45, 0.12, 0.18, 0xb8b8b8, 0) }
		sign(F, a, c, top, 3.8, z + 0.05, b.name, b.look)
	}
	const archfront = (F, x0, x1, b, h, z, i, bare = false) => { // glass under an arch, the name across its head; bare: the wall is arcadeInside.mjs'
		const o = x1 - x0 - 1.3, c = (x0 + x1) / 2; if (!bare) arched(F, x0, x1, h, o, 3.75, 0, z, i % 2 ? STONE2 : STONE); if (!b.door) block(F, c - o / 2, c + o / 2, -0.6, 0.5, 0, Math.min(0.2, z), PLINTH)
		pane(F, c - o / 2, c + o / 2, b.door ? 0.06 : 0.5, 3.75, 0.05, b.kind, 5); for (const x of [c - o / 6, c + o / 6]) block(F, x - 0.03, x + 0.03, 0, 3.7, 0.05, 0.12, IRON, 0); block(F, c - o / 2, c + o / 2, 2.52, 2.6, 0.05, 0.12, IRON, 0)
		if (b.name) sign(F, c - o / 2 + 0.25, c + o / 2 - 0.25, 2.62, 3.12, 0.16, b.name, b.look)
	}
	const cornice = (F, x0, x1, h, z) => { block(F, x0, x1, h - 0.3, h - 0.12, 0, z + 0.08, TRIM); block(F, x0, x1, h - 0.12, h, 0, z + 0.2, TRIM) }

	for (const H of N.HOUSES) for (const w of H.walls) {
		if (w.relief && !small) continue // cornerCafe.mjs
		if ((H.relief === 'n50' || H.relief === 'wing') && !small) continue // nizami50.mjs
		const F = frame(w.a, w.b), D = F.L / w.bays.length, h = N.GH
		w.bays.forEach((b, i) => {
			const x0 = i * D, x1 = x0 + D, c = (x0 + x1) / 2
			if (H.relief && !small && b.t !== 'void') return // arcadeHouses.mjs
			if (b.t === 'shop') shopfront(F, x0, x1, b, h - 0.3, 0.28)
			else if (b.t === 'real') return // Miniso and Urfa Sofrası (nizamiEast.mjs, nizamiGogol.mjs)
			else if (b.t === 'gate') return // nizamiGogol.mjs
			else if (b.t === 'arch') archfront(F, x0, x1, b, h - 0.3, 0.28, i)
			else if (b.t === 'portal') { // a carved doorway, dark wood within
				const o = Math.min(1.9, D - 0.9); arched(F, x0, x1, h - 0.3, o, 3.35, 0, 0.28, STONE2); block(F, x0 + 0.1, c - o / 2 - 0.15, -0.6, 0.42, 0.28, 0.36, PLINTH); block(F, c + o / 2 + 0.15, x1 - 0.1, -0.6, 0.42, 0.28, 0.36, PLINTH)
				block(F, c - o / 2, c + o / 2, 0.02, 3.35, 0, 0.06, WOOD, 0); for (const s of [-1, 1]) for (const [y0, y1] of [[0.25, 1.05], [1.2, 2.3]]) block(F, c + s * o / 4 - o / 6, c + s * o / 4 + o / 6, y0, y1, 0.05, 0.1, 0x6d4729, 0)
				if (b.name) sign(F, c - o / 2 - 0.3, c + o / 2 + 0.3, 3.5, 3.95, 0.36, b.name, 'dark')
				for (const s of [-1, 1]) block(F, c + s * (o / 2 + 0.18) - 0.13, c + s * (o / 2 + 0.18) + 0.13, 0.42, 3.0, 0.28, 0.38, TRIM)
			} else if (b.t === 'blank') { // a barred window in rusticated stone
				const o = 1.25; pier(F, x0, c - o / 2, h - 0.3); pier(F, c + o / 2, x1, h - 0.3); block(F, c - o / 2, c + o / 2, -0.6, 1.0, 0, 0.26, STONE); block(F, c - o / 2, c + o / 2, 3.05, h - 0.3, 0, 0.26, STONE2)
				block(F, c - o / 2, c + o / 2, 1, 3.05, 0, 0.05, 0x20262b, 0); for (let k = 1; k < 6; k++) block(F, c - o / 2 + k * o / 6 - 0.012, c - o / 2 + k * o / 6 + 0.012, 1, 3.05, 0.14, 0.17, IRON, 0); block(F, c - o / 2 - 0.12, c + o / 2 + 0.12, 0.92, 1.02, 0, 0.36, TRIM)
			} else { // the bakery's window: clear glass, a real room behind
				const a = x0 + 0.5, e = x1 - 0.5; pier(F, x0, a, h - 0.3); pier(F, e, x1, h - 0.3); block(F, a, e, 3.8, h - 0.3, 0, 0.28, STONE2); block(F, a, e, -0.6, 0.6, 0, 0.26, PLINTH)
				bars(F, a, e, 0.6, 3.05, 0.05); block(F, c - 0.03, c + 0.03, 0.6, 3.05, 0.05, 0.12, IRON, 0); put(clear, F, new THREE.PlaneGeometry(e - a, 2.45).translate(c, 1.825, 0.08)); sign(F, a, e, 3.05, 3.8, 0.33, 'Çörək · Qəhvə', 'wood')
			}
			if (b.rail) { for (const z of [1.25]) { for (const y of [0.12, 0.95]) block(F, x0 + 0.3, x1 - 0.3, y, y + 0.05, z, z + 0.05, IRON, 0); for (let x = x0 + 0.3; x <= x1 - 0.28; x += 0.16) block(F, x, x + 0.025, 0, 0.98, z + 0.01, z + 0.035, IRON, 0) } for (const x of [x0 + 0.3, x1 - 0.35]) block(F, x, x + 0.05, 0.9, 0.95, 0.3, 1.25, IRON, 0) }
		})
		if (!H.relief || small) cornice(F, 0, F.L, h, 0.28)
	}
	// a glazed storey on a roof: set in a little, black mullions, a flat top
	for (const H of N.HOUSES) if (H.roof) for (const [k, w] of H.walls.entries()) {
		if (w.relief && !small) continue
		const F = frame(w.a, w.b), y = H.h, n = Math.max(2, Math.round(F.L / 2.2)), G = { ...F, m: F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)) }
		pane(G, 0.4, F.L - 0.4, 0.05, H.roof, -0.6, 'food', 6, null, 1); block(G, 0.1, F.L - 0.1, H.roof, H.roof + 0.25, -5, -0.35, 0x3a3a3c, 0)
		for (let i = 0; i <= n; i++) { const x = 0.4 + (F.L - 0.8) * i / n; block(G, x - 0.04, x + 0.04, 0, H.roof, -0.62, -0.5, IRON, 0) }
		if (H.roofSign && !k) sign(G, F.L - 7, F.L - 1, H.roof - 1, H.roof, -0.4, H.roofSign, 'wood')
	}
	// ---- the café terraces: an awning on posts, a row of planters, tables and chairs ----
	const row = (F, x0, x1, z, hex, seedy) => { const n = Math.max(1, Math.round((x1 - x0) / 1.5)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n + 0.04, b = x0 + (x1 - x0) * (i + 1) / n - 0.04; block(F, a, b, -0.1, 0.55, z, z + 0.55, hex, 0.05); for (let k = 0; k < 5; k++) put(parts, F, paint(ball(0.24, a + (b - a) * (k + 0.5) / 5, 0.62 + 0.08 * ((k * 3 + i) % 3), z + 0.28, 1, 0.9, 1, 6), 0x4c7a34, 0.25)); if ((i + seedy) % 2) for (let k = 0; k < 7; k++) put(parts, F, paint(ball(0.07, a + (b - a) * (k + 0.5) / 7, 0.84 + 0.05 * (k % 3), z + 0.42 - 0.1 * (k % 2), 1, 1, 1, 5), [0xd8b12e, 0xc22a34, 0xe9e4da][k % 3])) } }
	N.TERRACES.forEach((t, ti) => {
		const F = frame(t.a, t.b), { from: x0, to: x1, depth: d } = t; const open = small || !t.own; if (open) row(F, x0, x1, d, t.box, ti)
		if (open) { const A = new THREE.BoxGeometry(x1 - x0, 0.05, Math.hypot(d - 0.4, 0.55)).rotateX(Math.atan2(0.55, d - 0.4)).translate((x0 + x1) / 2, 2.82, (d + 0.4) / 2); put(parts, F, paint(A, t.awning, 0.03)); block(F, x0, x1, 2.28, 2.56, d - 0.02, d + 0.02, t.awning, 0.02) }
		if (t.name && open) sign(F, (x0 + x1) / 2 - 1.6, (x0 + x1) / 2 + 1.6, 2.26, 2.58, d + 0.03, t.name, 'white')
		if (open) for (let x = x0 + 0.05; x <= x1; x += (x1 - x0 - 0.1) / Math.max(1, Math.round((x1 - x0) / 5))) block(F, x - 0.04, x + 0.04, 0, 2.55, d - 0.1, d - 0.02, 0xe6e2d8, 0)
		const nx = Math.floor((x1 - x0) / 2.1); for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) {
			const x = x0 + (x1 - x0) * (i + 0.5) / nx, z = 1.15 + j * (d - 2), g = [paint(box(0.75, 0.04, 0.75, 0, 0.72), 0xe4ded0), paint(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6).translate(0, 0.36, 0), IRON), paint(box(0.4, 0.03, 0.4), IRON), ...[-1, 1].flatMap(s => [paint(box(0.44, 0.05, 0.44, s * 0.68, 0.42), t.chair), paint(box(0.05, 0.42, 0.44, s * 0.9, 0.46), t.chair), ...[[0.5, -0.18], [0.5, 0.18], [0.86, -0.18], [0.86, 0.18]].map(([a, b]) => paint(box(0.03, 0.42, 0.03, s * a, 0, b), IRON))])]
			for (const q of g) put(parts, F, q.rotateY(0.15 * Math.sin(i * 5 + j * 3)).translate(x, 0, z))
		}
	})
	{ // the lion fountain
		const [x, z] = at(N.LIONS.at), y = ground(x, z) + UP, R = N.LIONS.r, OCHRE = 0xc09a5e, DARK = 0x8d7a5c, L = (g, hex, v = 0.06) => parts.push(paint(g, hex, v).translate(x, y, z))
		L(lathe([[R - 0.95, -0.3], [R - 0.95, 0.72], [R - 0.9, 0.8], [R, 0.8], [R + 0.05, 0.72], [R - 0.08, 0.62], [R - 0.2, 0.55], [R - 0.2, 0.2], [R - 0.05, 0.12], [R, 0.02], [R, -0.5]].reverse(), 72), OCHRE)
		for (let i = 0; i < 60; i++) L(ball(0.17, 0, 0.37, R - 0.16, 0.75, 1.1, 0.7, 7).rotateY(i / 60 * Math.PI * 2), OCHRE, 0.12)
		L(new THREE.CylinderGeometry(1.15, 1.15, 0.6, 8).translate(0, 0.7, 0), 0x4a5058); L(new THREE.CylinderGeometry(1.25, 1.25, 0.16, 8).translate(0, 1.08, 0), DARK)
		L(lathe([[0.62, 1.1], [0.55, 1.3], [0.5, 1.8], [0.6, 2.15], [1.0, 2.3], [1.5, 2.55], [1.7, 2.8], [1.85, 2.88], [1.88, 3.25], [2.0, 3.34], [2.02, 3.46], [1.85, 3.5], [1.7, 3.4], [0.3, 3.35]], 48), DARK)
		for (let i = 0; i < 24; i++) L(ball(0.2, 0, 2.5, 1.3, 0.8, 1.3, 0.7, 7).rotateY(i / 24 * Math.PI * 2), DARK)
		for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (const g of [ball(0.2, 0, 3.08, 1.95, 1, 1.1, 0.8, 9), ball(0.09, 0, 2.99, 2.13), ball(0.06, 0.14, 3.24, 1.95), ball(0.06, -0.14, 3.24, 1.95)]) L(g.rotateY(a), OCHRE); L(tube([[-0.55, 3.2, 1.8], [-0.3, 3, 1.92], [0, 2.92, 1.97], [0.3, 3, 1.92], [0.55, 3.2, 1.8]], 0.07, 10, 5).rotateY(a + Math.PI / 8), OCHRE, 0.12) }
		for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * Math.PI * 2; L(tube([[0, 1.3, 1.12], [0, 1.28, 0.85], [0, 1.55, 0.7], [0, 1.9, 0.85], [0, 2.12, 1.05], [0, 2.3, 0.85], [0, 2.2, 0.68]], 0.13, 16, 7).rotateY(a), OCHRE); L(ball(0.2, 0, 1.32, 1.1, 0.9, 0.85, 1.2).rotateY(a), OCHRE) }
		L(lathe([[0.32, 3.35], [0.26, 3.6], [0.26, 4], [0.36, 4.12], [0.75, 4.3], [0.86, 4.42], [0.8, 4.5], [0.95, 4.56], [0.93, 4.64], [0.4, 4.72], [0.2, 4.85], [0.28, 4.98], [0.2, 5.1], [0.12, 5.16], [0.17, 5.28], [0.02, 5.32]], 32), DARK)
		const disc = (r, h) => pools.push(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2).translate(x, y + h, z)); disc(R - 0.95, 0.6); disc(1.75, 3.42)
		for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, P = []; for (let k = 0; k <= 6; k++) { const u = k / 6, r = R - 1.05 - 1.5 * u; P.push([Math.cos(a) * r, 0.62 + 3.4 * u * (1 - u), Math.sin(a) * r]) } spray.push(tube(P, 0.014, 8, 3).translate(x, y, z)) }
		for (let i = 0; i < 8; i++) spray.push(tube([[0, 2.98, 2.18], [0, 2.8, 2.5], [0, 2, 2.8], [0, 0.62, 2.95]], 0.025, 8, 4).rotateY(i / 8 * Math.PI * 2).translate(x, y, z))
	}
	{ // Nərgiz Mall
		const Q = N.MALL, CREAM = 0xd3c5a8, CREAM2 = 0xddd1b7, AWN = 0xb5342c, E = N.ENTRY, g0 = Q.ground, hc = Q.cornice, h = Q.h
		for (const w of Q.walls) {
			const F = frame(w.a, w.b), D = F.L / w.bays.length, over = y => ({ ...F, m: F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)) }), F1 = over(g0 + 0.3), F2 = over(g0 + 4.2), F3 = over(hc + 0.7)
			w.bays.forEach((b, i) => {
				const x0 = i * D, x1 = x0 + D, c = (x0 + x1) / 2, a = x0 + 0.5, e = x1 - 0.5
				// on the terrace the ground floor starts higher
				const S = N.TERRACE.shop, up = w !== Q.walls[0] ? 0 : c > S.u[0] && c < S.u[1] ? S.top : N.TERRACE.top, F0 = over(up)
				const real = w === Q.walls[0] ? (i < 6 ? 'shop' : i > 7 ? 'porch' : i === 7 ? 'kiosk' : 'entry') : w === Q.walls[1] && i < 2 ? 'side' : '' // a real room behind (mallRooms.mjs)
				if (real === 'entry') return // set back: drawn below
				const see = (x0, x1, y0, y1) => put(clear, F, new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0.05))
				if (!real) { pane(F0, a, e, b.door ? 0.05 : 0.35, 3.75 - up, 0.05, b.kind, 7); if (!b.door) block(F, a, e, -0.6, up + 0.35, 0, 0.3, PLINTH) }
				else if (real === 'shop') { const d0 = a + (e - a) / 3, d1 = e - (e - a) / 3; if (b.door) { see(a, d0, up, 3.75); see(d1, e, up, 3.75); see(d0, d1, up + 2.35, 3.75); block(F, d0, d1, up + 2.28, up + 2.35, 0.05, 0.13, IRON, 0) } else { see(a, e, up + 0.1, 3.75); block(F, a, e, -0.6, up + 0.1, 0, 0.3, PLINTH) } }
				else if (real === 'side') { const s = i ? a : 2.3; see(s, e, 0.95, 3.75); block(F, s, e, -0.6, 0.95, 0, 0.3, PLINTH); if (!i) block(F, a, s, -0.6, 0.6, 0, 0.3, PLINTH) }
				if (real !== 'porch' && real !== 'kiosk') for (const x of [a + (e - a) / 3, a + (e - a) * 2 / 3]) if (real !== 'side' || i || x > 2.3) block(F, x - 0.03, x + 0.03, 0, 3.75, 0.05, 0.13, IRON, 0)
				if (b.name) sign(F, c - 2.2, c + 2.2, 3.8, 4.6, 0.35, b.name, b.look); 
				if (b.name === "McDonald's") for (let k = 0; k < 6; k++) block(F, a, e, 3.75 + k * 0.142, 3.87 + k * 0.142, 0, 0.3, k % 2 ? 0x6b3f24 : 0x5d351d, 0.04) // brown slats
				else if (!b.name || b.look === 'bare') block(F, a, e, 3.75, 4.6, 0, 0.3, 0x2a2b2e, 0)
				// two dark storeys of glass in one frame
				pane(F1, a, e, 0, 3.7, 0.05, b.up ? 'food' : b.kind, 7, null, 1); pane(F2, a, e, 0, hc - g0 - 4.5, 0.05, b.up ? 'food' : b.kind, 7, null, 1); block(F, a, e, g0 + 3.95, g0 + 4.2, 0, 0.14, 0x1d2024, 0)
				for (let k = 1; k < 4; k++) block(F, a + (e - a) * k / 4 - 0.025, a + (e - a) * k / 4 + 0.025, g0 + 0.3, hc - 0.3, 0.05, 0.12, 0x1d2024, 0)
				if (b.ped) { const o = 1.5, y1 = g0 + 5.6; for (const s of [-1, 1]) block(F, c + s * (o + 0.18) - 0.2, c + s * (o + 0.18) + 0.2, g0, y1, 0.1, 0.42, CREAM2); block(F, c - o - 0.5, c + o + 0.5, y1, y1 + 0.35, 0.1, 0.5, CREAM2); const s = new THREE.Shape(); s.moveTo(c - o - 0.6, y1 + 0.35); s.lineTo(c + o + 0.6, y1 + 0.35); s.lineTo(c, y1 + 1.35); put(parts, F, paint(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }).translate(0, 0, 0.12), CREAM2)) }
				if (b.awn) for (const y of [g0 + 3.9, hc - 0.5]) for (let k = 0; k < 10; k++) put(parts, F, paint(new THREE.BoxGeometry((e - a) / 10, 0.04, 0.95).rotateX(0.55).translate(a + (e - a) * (k + 0.5) / 10, y, 0.55), k % 2 ? AWN : 0xece4d8, 0))
				if (b.up && (i === w.bays.length - 1 || w.bays[i + 1]?.up !== b.up)) sign(F, c - D - 5, c - D + 5, hc - 0.2, hc + 0.85, 1, b.up, 'bare')
				if (b.top) sign(F, c - 2, c + 2, h - 1.2, h - 0.45, 0.4, b.top, 'red')
				pane(F3, a, e, 0, h - hc - 1.6, 0.12, 'food', 7, null, 1); for (const [y0, y1] of [[g0, g0 + 0.32], [hc - 0.32, hc], [h - 0.92, h - 0.8]]) block(F, a, e, y0, y1, 0, 0.2, CREAM2, 0); for (let k = 1; k < 4; k++) block(F, a + (e - a) * k / 4 - 0.03, a + (e - a) * k / 4 + 0.03, hc + 0.7, h - 0.8, 0.12, 0.2, 0x6f7a7c, 0)
			})
			for (let i = 0; i <= w.bays.length; i++) { const x = i * D, a = Math.max(0, x - 0.5), e = Math.min(F.L, x + 0.5); block(F, a, e, -0.6, 0.7, 0, 0.75, PLINTH); block(F, a, e, 0.7, hc, 0, 0.62, CREAM); block(F, a, e, hc - 0.7, hc - 0.35, 0, 0.75, CREAM2); block(F, a, e, hc + 0.7, h + 0.5, 0, 0.3, CREAM); if (i % 3 === 0) block(F, a, e, h + 0.5, h + 1.1, 0, 0.42, CREAM2) }
			for (const [p, q] of w === Q.walls[0] ? [[0, E.u[0]], [E.u[1], F.L]] : [[0, F.L]]) { block(F, p, q, g0 - 0.3, g0, 0, 0.8, CREAM2); block(F, p, q, hc, hc + 0.45, 0, 0.8, CREAM2); block(F, p, q, hc + 0.45, hc + 0.7, 0, 0.98, CREAM2); block(F, p, q, h - 0.8, h - 0.4, 0, 0.45, CREAM2) }
		}
		{ // the entrance, set back: glass, a revolving door, columns under a pediment
			const F = frame(Q.walls[0].a, Q.walls[0].b), [r0, r1] = E.u, c = (r0 + r1) / 2, y = E.floor, z = -E.deep, B = { ...F, m: F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, z)) }, DK = 0x1d2024
			const [dc, dz, dr] = E.drum; const at = y => ({ ...B, m: B.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)) }), lobby = at(y); pane(lobby, r0, r1, 0, 4.7 - y, 0.05, 'houseware', 7) // each storey from its own floor
			pane(at(4.9), r0, r1, 0, 4, 0.05, 'clothes', 7, null, 1); pane(at(9.1), r0, r1, 0, hc - 9.4, 0.05, 'food', 7, null, 1); pane(at(hc + 0.7), r0, r1, 0, h - hc - 1.6, 0.12, 'food', 7, null, 1); for (const [p, q] of [[4.7, 4.9], [8.9, 9.1], [hc - 0.3, hc]]) block(B, r0, r1, p, q, 0, 0.14, DK, 0)
			for (let k = 0; k <= 4; k++) { const x = r0 + (r1 - r0) * k / 4; if (k !== 2) block(B, x - 0.04, x + 0.04, y, 4.7, 0.05, 0.13, DK, 0); block(B, x - 0.03, x + 0.03, 4.9, h - 0.8, 0.12, 0.2, DK, 0) }
			block(B, r0, r1, hc, hc + 0.45, 0, 0.8, CREAM2); block(B, r0, r1, hc + 0.45, hc + 0.7, 0, 0.98, CREAM2); block(B, r0, r1, h - 0.8, h - 0.4, 0, 0.45, CREAM2)
			for (const [x, s] of [[r0, 1], [r1, -1]]) { const bx = (w, y0, y1, z0, z1, hex, v) => block(F, Math.min(x, x + s * w), Math.max(x, x + s * w), y0, y1, z0, z1, hex, v); bx(0.06, 0.9, h, z, 0, CREAM, 0.03); if (s > 0) for (const [p, q] of [[1.8, 4.5], [5, 8.8], [9.2, hc - 0.4], [hc + 0.8, h - 0.9]]) bx(0.08, p, q, z + 0.5, -0.5, 0x26373a, 0); bx(0.3, hc, hc + 0.45, z + 0.8, 0, CREAM2); bx(0.42, hc + 0.45, hc + 0.7, z + 0.98, 0, CREAM2); bx(0.2, h - 0.8, h - 0.4, z + 0.45, 0, CREAM2) }
			block(F, r0, r1, -0.5, N.COSTA.top, E.steps[0], 0, 0x8b8780); E.steps.forEach((d, i) => block(F, r0, r1, -0.5, N.COSTA.top + 0.17 * (i + 1), i < 2 ? E.steps[i + 1] : z, d, i % 2 ? 0x9a968e : 0x86827b))
			for (const [u, d] of E.columns) { put(parts, F, paint(new THREE.CylinderGeometry(0.31, 0.36, 5.1, 24).translate(u, y + 2.95, d), CREAM2, 0.02)); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; put(parts, F, paint(new THREE.CylinderGeometry(0.03, 0.035, 4.8, 5).translate(u + Math.cos(a) * 0.335, y + 2.95, d + Math.sin(a) * 0.335), CREAM, 0.02)) } for (const [s, p, q] of [[0.44, y, y + 0.25], [0.4, y + 0.25, y + 0.4], [0.4, 6.95, 7.05], [0.46, 7.05, 7.2]]) block(F, u - s, u + s, p, q, d - s, d + s, CREAM2) }
			block(F, r0 + 0.06, r1 - 0.06, 7.2, 8.1, z, -0.85, CREAM); block(F, r0 + 0.06, r1 - 0.06, 8.1, 8.28, z, -0.62, CREAM2); sign(F, c - 2.5, c + 2.5, 7.2, 8.1, -0.85, 'NARGIZ MALL', 'ink')
			{ const w = (r1 - r0) / 2 - 0.08, tri = (k, y0) => { const s = new THREE.Shape(); s.moveTo(c - w * k, y0); s.lineTo(c + w * k, y0); s.lineTo(c, y0 + 1.35 * k); return s }; put(parts, F, paint(new THREE.ExtrudeGeometry(tri(1, 8.28), { depth: 2.4, bevelEnabled: false }).translate(0, 0, -3.1), CREAM2)); put(parts, F, paint(new THREE.ExtrudeGeometry(tri(0.78, 8.4), { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.7), CREAM)) }
			for (const x of [c - 1.9, c, c + 1.9]) put(heads, F, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12).translate(x, 7.17, -2.2))
			// the revolving door: a glazed drum under a dark cap, four leaves
			put(parts, F, paint(new THREE.CylinderGeometry(dr + 0.04, dr + 0.04, 0.35, 32).translate(dc, y + 2.55, dz), DK, 0)); put(parts, F, paint(new THREE.CylinderGeometry(dr + 0.03, dr + 0.03, 0.06, 32).translate(dc, y + 0.03, dz), DK, 0))
			for (const a of [-1.45, -0.62, 0.62, 1.45]) put(parts, F, paint(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6).translate(dc + Math.sin(a) * dr, y + 1.2, dz + Math.cos(a) * dr), DK, 0)); for (const s of [-1, 1]) put(clear, F, new THREE.CylinderGeometry(dr, dr, 2.35, 10, 1, true, s > 0 ? 0.62 : -1.45, 0.83).translate(dc, y + 1.2, dz))
			for (let k = 0; k < 4; k++) { const a = 0.5 + k * Math.PI / 2; put(clear, F, new THREE.PlaneGeometry(dr - 0.08, 2.25).translate(dr / 2, 0, 0).rotateY(a).translate(dc, y + 1.2, dz)); put(parts, F, paint(new THREE.BoxGeometry(0.05, 2.3, 0.05).translate(dr - 0.1, 0, 0).rotateY(a).translate(dc, y + 1.2, dz), DK, 0)) } put(parts, F, paint(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8).translate(dc, y + 1.2, dz), DK, 0))
		}
		// the terrace before it: stone sides and steps, the square's own paving on top, hedges
		const F = frame(Q.walls[0].a, Q.walls[0].b), T = N.TERRACE, GREY = 0xb3aea2, PALE = 0xcfcabd, tops = []
		for (const [u0, u1, d0, d1, t, k] of N.terrace()) {
			if (k === 'ramp' || k === 'lawn') continue
			block(F, u0, u1, -1.5, t - (k === 'floor' ? 0.06 : 0), d0, d1, k === 'step' ? (Math.round((T.top - t) / T.riser) % 2 ? 0x8f897c : GREY) : k === 'floor' ? 0x9d978a : k === 'deck' ? 0x86827b : 0xa9a498, 0.05)
			if (k === 'step') continue
			if (k === 'deck') { for (let d = d0 + 0.3; d < d1; d += 0.3) block(F, u0, u1, t, t + 0.006, d - 0.006, d + 0.006, 0x5f5c57, 0); continue } // granite boards
			if (k === 'floor') { const g = new THREE.PlaneGeometry(u1 - u0, d1 - d0).rotateX(-Math.PI / 2).translate((u0 + u1) / 2, t, (d0 + d1) / 2); put(tops, F, g); continue }
			block(F, u0 - 0.05, u1 + 0.05, t, t + 0.07, d0 - 0.05, d1 + 0.05, PALE, 0.06) // a marble cap
		}
		const edge = (u0, u1, d0, d1, t) => block(F, u0, u1, t - 0.07, t + 0.012, d0, d1, PALE, 0.04); edge(T.east - 0.4, T.east + 0.02, ...T.d, T.top); edge(T.west - 0.02, T.west + 0.4, 0, T.edge - 0.5, T.top); edge(T.east, T.food.u[0], T.d[0] - 0.35, T.d[0] + 0.02, T.top); edge(...T.food.u, T.food.d - 0.35, T.food.d + 0.02, T.top); edge(...T.shop.u, T.shop.d - 0.35, T.shop.d + 0.02, T.shop.top)
		{ const s = new THREE.Shape(); s.moveTo(T.east, -1.5); s.lineTo(T.east + 6, -1.5); s.lineTo(T.east + 6, T.top - 0.9); s.lineTo(T.east, T.top); put(parts, F, paint(new THREE.ExtrudeGeometry(s, { depth: T.ramp[1] - T.ramp[0], bevelEnabled: false }).translate(0, 0, T.ramp[0]), PALE, 0.03)) }
		const hedge = (u0, u1, d0, y, dw = 0.75, h = 0.6) => { block(F, u0, u1, y - 0.6, y + h * 0.7, d0 + 0.08, d0 + dw - 0.08, 0x3f6a2c, 0.12); const n = Math.max(1, Math.round((u1 - u0) / 0.42)); for (let i = 0; i < n; i++) put(parts, F, paint(ball(dw * 0.52, u0 + (u1 - u0) * (i + 0.5) / n, y + h * 0.62, d0 + dw / 2, 0.8, 0.62, 1, 6), 0x47762f, 0.22)) }
		{ let u = T.shop.u[0] + 0.3; for (const [a, b] of [...T.shop.doors, [T.shop.u[1] - 0.3]]) { hedge(u, a - 0.35, T.shop.d + 0.05, T.top + 0.1); u = b + 0.35 } } // under Zara's windows
		hedge(N.TERRACE.hedge[0], N.TERRACE.hedge[1], T.hedge[2] + 0.02, T.top + 0.2, 0.7, 0.6)
{ // the lawn before McDonald's, its bushes and stones, a low orange fence along the foot
			const [u0, u1] = T.food.lawn, d0 = T.food.d, s = new THREE.Shape(); s.moveTo(-d0, -1.5); s.lineTo(-d0, T.top - 0.05); s.lineTo(-d0 - 4, -0.16); s.lineTo(-d0 - 4, -1.5)
			put(parts, F, paint(new THREE.ExtrudeGeometry(s, { depth: u1 - u0, bevelEnabled: false }).rotateY(Math.PI / 2).translate(u0, 0, 0), 0x5d8a3a, 0.05)); block(F, u0, u1 + 0.15, -1, -0.06, d0 + 4, d0 + 4.2, PALE)
			for (const [u, d, r] of [[63.2, 5.4, 0.8], [64.3, 5.9, 0.5], [66.6, 5.2, 0.85], [67.3, 6.4, 0.55], [65.4, 6.6, 0.4]]) { const y = 0.5 - (d - d0) * 0.17; for (let k = 0; k < 7; k++) put(parts, F, paint(ball(r * 0.62, u + Math.cos(k * 2.4) * r * 0.35, y + r * (0.45 + 0.13 * k), d + Math.sin(k * 2.4) * r * 0.35, 1, 0.9, 1, 8), 0x3f6b2c, 0.25)); put(parts, F, paint(ball(0.16, u + r * 0.9, y + 0.05, d + 0.5, 1.4, 0.7, 1, 6), 0xb9b2a2)) }
			for (let u = u0 + 0.1; u < u1; u += 0.16) block(F, u, u + 0.09, -0.3, 0.12, d0 + 4.24, d0 + 4.27, 0xd98a35, 0.08); for (const y of [-0.12, 0.02]) block(F, u0, u1, y, y + 0.04, d0 + 4.22, d0 + 4.24, 0xc97c2c, 0.05)
		}
		drawRooms(F, { block, put, sign, parts, inner, clear, heads })
		const m = new THREE.Mesh(mergeGeometries(tops), paving(proj(...ORIGIN))); m.receiveShadow = true; surfaceKind(m.material, 'pave'); level.add(m)
	}
	let inside = null
	{ // the arcade: arches, a lit vault, shops at its back; the bakery beyond its west end
		const A = N.ARC, F = frame(A.o, A.to), W = A.end / A.arches, h = N.GH, rA = [F.r[0], F.r[1]]
		if (small) { for (let i = 0; i < A.arches; i++) { arched(F, i * W, (i + 1) * W, h - 0.3, W - 1.56, 3.6, -A.wall, 0, i % 2 ? STONE2 : STONE); for (const s of [0, W - 0.6]) for (let y = 0.5; y < 3; y += 0.5) block(F, i * W + s + 0.06, i * W + s + 0.54, y, y + 0.42, 0, 0.09, STONE2) }
		block(F, A.end, F.L, -0.6, h - 0.3, -A.wall, 0, STONE); cornice(F, 0, F.L, h, 0.05)
		const K = frame([176, 199.3], [179.5, 198.5]); arched(K, 0, K.L, h - 0.3, 2.1, 3.5, -A.wall, 0, STONE2); cornice(K, 0, K.L, h, 0.05) }
		// floor, ceiling and back wall; the floor covers the bakery too
		const ring = (P, y, up, hex, list) => { const R = P.map(at), I = earcut(R.flat()), pos = []; for (let i = 0; i < I.length; i += 3) { let [a, b, c] = [R[I[i]], R[I[i + 1]], R[I[i + 2]]]; if (((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) === up) [b, c] = [c, b]; for (const q of [a, b, c]) pos.push(q[0], F.y + y, q[1]) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); list.push(paint(g, hex)) }
		const p = A.depth, e1 = A.room[1], hall = [[176, 199.3], N.uv(0, 0), N.uv(A.end, 0), N.uv(A.end, p), N.uv(N.west(p), p)], room = [N.uv(N.west(p), p), N.uv(A.room[0], p), N.uv(A.room[0], e1), N.uv(N.west(e1), e1)]
		if (small) { ring(hall, 0.02, true, 0x8d6f56, parts); ring(hall, 4.2, false, 0xe0cfa6, inner) } ring(room, 0.03, true, 0x6e4a30, inner); ring(room, 4.15, false, 0xefe6d4, inner)
		const back = { ...F, m: F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -p)) } // z = 0 at the back wall, out into the arcade
		const S = [{ t: 'shop', kind: 'food', name: 'Fast fud', door: 1, look: 'red' }, null, { t: 'shop', kind: 'houseware', name: '', door: 1, look: 'dark' }, null, { t: 'shop', kind: 'clothes', name: '', door: 0, look: 'dark' }], u0 = 2 * W // one to an arch
		block(back, A.room[0], u0, 0, 4.2, 0, 0.1, STONE2)
		S.forEach((b, i) => { const x0 = u0 + i * W, x1 = x0 + W; if (b) archfront(back, x0, x1, b, 4.2, 0.12, i, !small); else if (small) block(back, x0, x1, 0, 4.2, 0, 0.12, STONE2) })
		if (small) for (let i = 2; i <= A.arches; i++) { const K = frame(N.uv(i * W, 0), N.uv(i * W, p)); arched({ ...K, m: K.m.clone().setPosition(K.p[0], F.y, K.p[1]) }, 0, p, 4.25, 3, 3.7, -0.3, 0.3, STONE) } else inside = buildArcadeInside(frame, S)
		// the bakery's front to the arcade: a wall with a door and a wide window
		const wx = N.west(p) + 0.1, [d0, d1] = A.door, [w0, w1] = A.window, wall = (x0, x1, y0, y1) => { block(back, x0, x1, y0, y1, -0.08, 0.02, STONE2); block(back, x0, x1, y0, y1, -0.2, -0.08, 0xe9dcc2, 0.02, inner) }
		wall(wx, d0, 0, 4.2); wall(d0, d1, 2.5, 4.2); wall(d1, w0, 0, 4.2); wall(w0, w1, 0, 0.7); wall(w0, w1, 3, 4.2); wall(w1, A.room[0], 0, 4.2)
		bars(back, w0, w1, 0.7, 3, -0.06); put(clear, back, new THREE.PlaneGeometry(w1 - w0, 2.3).translate((w0 + w1) / 2, 1.85, -0.03)); bars(back, d0 - 0.05, d1 + 0.05, -0.1, 2.55, -0.1, WOOD); sign(back, d0 - 0.3, w1, 3.1, 3.75, 0.07, 'Çörək · Qəhvə', 'wood')
		{ const leaf = new THREE.BoxGeometry(d1 - d0, 2.4, 0.05).translate((d1 - d0) / 2, 1.25, 0).rotateY(1.45).translate(d0, 0, -0.2); put(inner, back, paint(leaf, 0x7a4c2a)) } // the door stands open
		// its walls inside
		const I = back, zb = -(e1 - p), room2 = (x0, x1, y0, y1, z0, z1, hex, v = 0.03) => block(I, x0, x1, y0, y1, z0, z1, hex, v, inner)
		room2(N.west(e1), A.room[0], 0, 4.2, zb, zb + 0.06, 0xe9dcc2, 0.02); room2(A.room[0] - 0.06, A.room[0], 0, 4.2, zb, -0.2, 0xd9c4a0, 0.02)
		{ const G = frame(N.uv(N.west(e1) + 0.36, e1), N.uv(N.west(p) + 0.36, p)), v0 = { ...G }; // the wall on the street, seen from inside: whole but for the window
			const FW = frame([159.5, 228.1], [176, 199.3]), D = FW.L / 8, a = 6 * D + 0.5, e = 7 * D - 0.5, top = FW.L - 2.0
			const seg = (x0, x1, y0, y1) => block(FW, x0, x1, y0, y1, -0.36, 0, 0xe9dcc2, 0.02, inner); const lo = FW.L - 12.2; seg(lo, a, 0, 4.2); seg(e, top, 0, 4.2); seg(a, e, 0, 0.6); seg(a, e, 3.05, 4.2) }
		// counter with a glazed case, shelves of bread, coffee machine, board
		const [c0, cv0, c1, cv1] = N.COUNTER, z = v => -(v - p), bread = [0xb9752f, 0xc98a42, 0xa8622a, 0xd9a55c]
		room2(c0, c1, 0, 0.95, z(cv1), z(cv0), 0x4e3220); room2(c0 - 0.06, c1 + 0.06, 0.95, 1.0, z(cv1) - 0.05, z(cv0) + 0.05, 0xd8d0c2, 0); for (let i = 0; i < 12; i++) room2(c0 + 0.15 + i * 0.29, c0 + 0.38 + i * 0.29, 0.06, 0.9, z(cv0), z(cv0) + 0.02, 0x68452c, 0.08)
		for (const y of [1.03, 1.24]) for (let i = 0; i < 9; i++) put(inner, I, paint(ball(0.075, c0 + 1.7 + i * 0.2, y + 0.03, z(9.62), 1.1, 0.6, 1.3, 8), bread[i % 4], 0.1)); room2(c0 + 1.55, c1 - 0.1, 1.2, 1.215, z(9.85), z(9.4), 0xdfe6e8, 0)
		put(clear, I, new THREE.BoxGeometry(c1 - c0 - 1.6, 0.45, 0.5).translate((c0 + 1.55 + c1 - 0.05) / 2, 1.23, z(9.6)))
		room2(c0 + 0.35, c0 + 1.05, 1, 1.42, z(9.9), z(9.45), 0xb9bcc0, 0); room2(c0 + 0.4, c0 + 1, 1.42, 1.47, z(9.9), z(9.45), 0x2a2a2c, 0); for (const x of [0.52, 0.72]) room2(c0 + x, c0 + x + 0.08, 1.12, 1.24, z(9.45), z(9.45) + 0.14, 0x1e1e20, 0)
		for (let s = 0; s < 4; s++) { const y = 1.15 + s * 0.5; room2(2.9, 7.3, y, y + 0.04, zb + 0.06, zb + 0.42, 0x6d4729); for (let i = 0; i < 15; i++) if ((i * 7 + s * 3) % 11) put(inner, I, paint(s % 2 ? ball(0.12, 3.1 + i * 0.28, y + 0.12, zb + 0.24, 1, 0.75, 1, 8) : new THREE.CapsuleGeometry(0.055, 0.24, 3, 7).rotateX(Math.PI / 2).translate(3.1 + i * 0.28, y + 0.1, zb + 0.24), bread[(i + s) % 4], 0.12)) }
		room2(-2.6, -0.4, 1.7, 2.8, zb + 0.06, zb + 0.1, 0x23302a, 0); for (let i = 0; i < 6; i++) { room2(-2.4, -1.5 + (i * 5 % 3) * 0.12, 2.55 - i * 0.14, 2.58 - i * 0.14, zb + 0.1, zb + 0.105, 0xe8e4d8, 0); room2(-0.85, -0.65, 2.55 - i * 0.14, 2.58 - i * 0.14, zb + 0.1, zb + 0.105, 0xe8e4d8, 0) }
		N.TABLES.forEach(([u, v], i) => {
			const g = [paint(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20).translate(0, 0.74, 0), 0xcfc6b6), paint(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8).translate(0, 0.37, 0), IRON), paint(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 14).translate(0, 0.02, 0), IRON), paint(lathe([[0.02, 0.77], [0.035, 0.77], [0.045, 0.84], [0.04, 0.84], [0.02, 0.78]], 10).translate(0.12, 0, 0.08), 0xf2efe8), paint(ball(0.06, -0.12, 0.79, 0, 1.3, 0.6, 0.8, 7), bread[i % 4])]
			for (const s of [-1, 1]) for (const c of [paint(box(0.38, 0.04, 0.38, 0, 0.44, s * 0.62), 0x8a5c36), paint(box(0.38, 0.42, 0.03, 0, 0.5, s * 0.8), 0x8a5c36), ...[[-0.16, 0.46], [0.16, 0.46], [-0.16, 0.78], [0.16, 0.78]].map(([x, zz]) => paint(box(0.03, 0.44, 0.03, x, 0, s * zz), IRON))]) g.push(c)
			for (const q of g) put(inner, I, q.rotateY(i * 0.9).translate(u, 0.03, z(v)))
			put(inner, I, paint(new THREE.CylinderGeometry(0.008, 0.008, 1.7, 5).translate(u, 3.35, z(v)), IRON)); put(inner, I, paint(lathe([[0.2, 2.28], [0.16, 2.42], [0.05, 2.5], [0.02, 2.5]], 16).translate(u, 0, z(v)), 0x2a2a2a)); put(heads, I, ball(0.075, u, 2.32, z(v), 1, 1, 1, 10))
		})
		for (let i = 0; i < A.arches; i++) { put(parts, F, paint(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 5).translate((i + 0.5) * W, 3.9, -2.2), IRON)); put(heads, F, ball(0.13, (i + 0.5) * W, 3.55, -2.2, 1, 1.2, 1, 10)); if (i % 2 === 0) { const q = at(N.uv((i + 0.5) * W, 2.2)); lamps.push([q[0], F.y - UP, q[1], 3.6, 0.75, 1]) } }
	}
	buildEast({ at, frame, block, arched, pier, pane, bars, sign, archfront, put, parts, inner, heads, clear, lamps, small, colors: { STONE, STONE2, TRIM, PLINTH, IRON, UP } })
	buildGogol({ frame, block, arched, pier, bars, sign, cornice, put, parts, inner, heads, clear, colors: { STONE, STONE2, TRIM, PLINTH, IRON, WOOD } })
	const house = small ? null : N.HOUSES.find(H => H.relief === 'n50'), F50 = house && frame(house.walls[0].a, house.walls[0].b), FR = house && frame(WING_AT, WING_END); if (FR) { FR.y = F50.y; FR.m.elements[13] = F50.y }
	const n50 = house && buildNizami50({ at, y: F50.y, wing: { bays: N.WING_BAYS, shop: (x0, x1, y0, y1, kind) => pane(FR, x0, x1, y0, y1, 0.06, kind, 5), sign: (x0, x1, y0, y1, z, b) => { if (b.name) sign(FR, x0, x1, y0, y1, z, b.name, 'bare') } }, bays: house.walls[0].bays, shop: (x0, x1, y0, y1, kind) => pane(F50, x0, x1, y0, y1, 0.06, kind, 5), sign: (x0, x1, y0, y1, z, b) => { if (b.name) sign(F50, x0, x1, y0, y1, z, b.name, 'bare') } })
	const shops = small ? null : N.HOUSES.find(H => H.arcade), FW = shops && frame(shops.walls[0].a, shops.walls[0].b)
	const arc = shops && buildArcadeHouses({ at, y: frame(N.ARC.o, N.ARC.to).y, bays: shops.walls[0].bays, shop: (x0, x1, y0, y1, kind) => pane(FW, x0, x1, y0, y1, 0.06, kind, 5), sign: (x0, x1, y0, y1, z, b) => { if (b.name) sign(FW, x0, x1, y0, y1, z, b.name, 'bare') } })
	const five = small ? null : N.HOUSES.find(H => H.relief === 'tall'), F5 = five && frame(five.walls[0].a, five.walls[0].b)
	const tall = five && buildTallArches({ at, y: F5.y, bays: five.walls[0].bays, shop: (x0, x1, y0, y1, kind) => pane(F5, x0, x1, y0, y1, 0.06, kind, 6), sign: (x0, x1, y0, y1, z, b) => sign(F5, x0, x1, y0, y1, z, b.name, b.look) })
	const edge90 = small ? null : N.HOUSES.find(H => H.relief === 'cut'), FC = edge90 && CUT.map(w => frame(...w)); if (FC) for (const F of FC) { F.y = FC[2].y; F.m.elements[13] = F.y } // one floor all round it
	const cut = edge90 && buildCutCorner({ at, y: FC[2].y, bays: [edge90.walls[1].bays, edge90.walls[0].bays], shop: (k, x0, x1, y0, y1, kind) => pane(FC[k], x0, x1, y0, y1, 0.06, kind, 5), sign: (k, x0, x1, y0, y1, z, b) => sign(FC[k], x0, x1, y0, y1, z, b.name, 'bare') })
	const FX = small ? null : XAQANI.map(w => frame(...w)); if (FX) for (const F of FX) { F.y = FX[0].y; F.m.elements[13] = F.y }
	const xaqani = FX && buildXaqani({ at, y: FX[0].y, shop: (k, x0, x1, y0, y1, z, kind) => pane(FX[k], x0, x1, y0, y1, z, kind, 5), sign: (k, x0, x1, y0, y1, z, name, look) => sign(FX[k], x0, x1, y0, y1, z, name, look) })
	const FG = small ? null : WINGED.map(w => frame(...w)); if (FG) for (const F of FG) { F.y = FG[1].y; F.m.elements[13] = F.y }
	const winged = FG && buildWingedHouse({ at, y: FG[1].y, shop: (k, x0, x1, y0, y1, z, kind) => pane(FG[k], x0, x1, y0, y1, z, kind, 5), sign: (k, x0, x1, y0, y1, z, name, look) => sign(FG[k], x0, x1, y0, y1, z, name, look) })
	const FE = FG && frame(...ENTREE); if (FE) { FE.y = FG[1].y; FE.m.elements[13] = FE.y }
	const hall = FE && buildWingedHall({ at, y: FE.y, shop: (x0, x1, y0, y1, z) => pane(FE, x0, x1, y0, y1, z, 'food', 2.9), sign: (...a) => sign(FE, ...a) }) // Entrée is as deep as its window on the street is wide
	const stairs = FG && buildStairwell({ m: FG[0].m, x0: WINGED_LEN[0] - STAIRS.d1, x1: WINGED_LEN[0] - STAIRS.d0, z0: STAIRS.z0, z1: STAIRS.z1, top: STAIRS.top, deep: STAIRS.deep })
	const FL = small ? null : LANE.map(w => frame(...w)); if (FL) { const y = FG[1].y; for (const F of FL) { F.y = y; F.m.elements[13] = y } } // one floor all along
	const lane = FL && buildLaneHouses({ at, y: FL[0].y, shop: (k, x0, x1, y0, y1, z, kind) => pane(FL[k], x0, x1, y0, y1, z, kind, 5) })
	const down = FL && buildStairwell({ m: FL[0].m.clone().multiply(new THREE.Matrix4().makeTranslation(LANE_STAIRS.d, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), x0: -LANE_STAIRS.z1, x1: -LANE_STAIRS.z0, z0: -LANE_STAIRS.w / 2, z1: LANE_STAIRS.w / 2, top: LANE_STAIRS.top, deep: LANE_STAIRS.deep, landing: 0.35, end: true }) // turned: its x runs in from the street
	const FQ = small ? null : SCROLL.map(w => frame(...w)); if (FQ) { const y = FQ[1].y; for (const F of FQ) { F.y = y; F.m.elements[13] = y } }
	const scrolls = FQ && buildScrollHouse({ at, y: FQ[1].y, bays: N.HOUSES.find(H => H.relief === 'scroll').walls.map(w => w.bays), shop: (k, x0, x1, y0, y1, z, kind) => pane(FQ[k], x0, x1, y0, y1, z, kind, 5), sign: (k, x0, x1, y0, y1, z, name, look) => sign(FQ[k], x0, x1, y0, y1, z, name, look) })
	const FB = FQ && frame(...BACK); if (FB) { FB.y = FQ[1].y; FB.m.elements[13] = FB.y }
	const through = FB && buildScrollHall({ at, y: FB.y, shop: (x0, x1, y0, y1, z) => pane(FB, x0, x1, y0, y1, z, 'food', 5) })
	const FP = FQ && frame(...OVER[0]); if (FP) { FP.y = FQ[1].y; FP.m.elements[13] = FP.y } // one floor with the house of scrolls
	const over = FP && buildPassageHouse({ at, y: FP.y }), behind = FP && buildPassageHall({ at, y: FP.y, shop: (x0, x1, y0, y1, z, kind) => pane(FP, x0, x1, y0, y1, z, kind, 5), sign: (...a) => sign(FP, ...a) })
	const FM = FP && MADO.map(w => frame(...w)), FN = FP && frame(...MADO_LINE); if (FM) for (const F of [...FM, FN]) { F.y = FP.y; F.m.elements[13] = FP.y } // and with the one over the passage
	const mado = FM && buildMadoHouse({ at, y: FP.y, sign: (k, ...a) => sign(FM[k], ...a) }), cafe = FN && buildMadoHall({ at, y: FP.y, shop: (x0, x1, y0, y1, z, kind) => pane(FN, x0, x1, y0, y1, z, kind, 6), sign: (...a) => sign(FN, ...a) })
	const FO = small ? null : CAFE.map(w => frame(...w)); if (FO) for (const F of FO) { F.y = FO[2].y; F.m.elements[13] = F.y } // one floor round the corner
	const corner = FO && buildCornerCafe({ at, y: FO[2].y, shop: (k, x0, x1, y0, y1, z, kind) => pane(FO[k], x0, x1, y0, y1, z, kind, 5), sign: (k, ...a) => sign(FO[k], ...a) })
	const FSH = frame(...HOTEL.WALL), FSL = frame(...LINK.WALL), hotel = small ? null : buildSapphire({ at, y: FSH.y, sign: (...a) => sign(FSH, ...a) }), link = small ? null : buildOzsut({ at, y: FSL.y, shop: (x0, x1, y0, y1, z, kind) => pane(FSL, x0, x1, y0, y1, z, kind, 5), sign: (...a) => sign(FSL, ...a) })
	const FST = frame(...TWIN.WALL), abrau = small ? null : buildAbrau({ at, y: FST.y, shop: (x0, x1, y0, y1, z, kind) => pane(FST, x0, x1, y0, y1, z, kind, 5), sign: (...a) => sign(FST, ...a) })
	const FK = frame(...KIOSK_FRONT), press = small ? null : buildPressKiosk({ at, y: FK.y, sign: (x0, x1, y0, y1, z, name, look) => sign(FK, x0, x1, y0, y1, z, name, look) })
	if (small) { // the kiosk in a few blocks
		const { w, d, eaves, top, dome, tip, main } = KIOSK, z = 0.3 - d; block(FK, 0, main, -0.5, eaves, z, 0.2, 0x1b1e1d, 0); block(FK, main, w, -0.5, eaves - 0.12, z + 0.15, -0.4, 0x1b1e1d, 0); block(FK, -0.2, main + 0.1, eaves, top - 0.1, z - 0.2, 0.45, 0x232827, 0); block(FK, main + 0.1, w + 0.15, eaves - 0.12, top - 0.22, z, -0.15, 0x232827, 0); block(FK, 1.12, main - 0.12, 0.36, 2.42, 0.2, 0.24, 0x3a3d36, 0); sign(FK, 1.12, main - 0.12, 2.5, 2.92, 0.27, 'Kiosk Press', 'press')
		put(parts, FK, paint(lathe([[0.86, top - 0.1], [0.8, top + 0.2], [0.95, top + 0.3], [0.78, top + 0.32], [0.66, top + 0.8], [0.4, dome - 0.12], [0.06, dome], [0.03, dome + 0.35], [0.01, tip]], 12).translate(main / 2 + 0.25, 0, (z + 0.3) / 2), 0x2b302f))
	}
	const reliefs = [n50, arc, tall, cut, xaqani, winged, hall, stairs, down, lane, scrolls, through, over, behind, mado, cafe, corner, hotel, abrau, link, press, inside].filter(Boolean) // shown, lit and thinned out alike
	if (arc) { const G = frame([176, 199.3], N.ARC.o); sign(G, -1.05, -0.3, 2.95, 3.17, 0.36, 'Rəsul Rza küçəsi', 'street') }
	if (n50) { const G = frame(bend(MID - 1).p, bend(MID + 1).p); sign(G, G.L / 2 - 0.85, G.L / 2 + 0.85, 2.42, 2.88, 0.3, 'Falez Optik', 'bare') }
	// ---- the street ----
	const stand = (s, list, gs) => { const [x, z] = at(s.p), y = ground(x, z) + UP; for (const g of gs) list.push(g.rotateY(s.yaw).translate(x, y, z)) }
	for (const s of N.street()) {
		if (s.k === 'lamp') { // a black pole out of a slatted planter, a glass tulip held by two horns
			stand(s, parts, [paint(box(0.62, 0.62, 0.62), 0xb7a57e, 0.03), ...[-0.31, 0.31].flatMap(e => [paint(box(0.05, 0.68, 0.05, e, 0, -0.31), IRON), paint(box(0.05, 0.68, 0.05, e, 0, 0.31), IRON)]), paint(box(0.68, 0.05, 0.68, 0, 0.62), IRON), paint(new THREE.CylinderGeometry(0.05, 0.075, 3.3, 10).translate(0, 2.2, 0), IRON), ...[-1, 1].map(e => paint(tube([[0, 3.75, 0], [0.12 * e, 3.95, 0], [0.23 * e, 4.25, 0], [0.2 * e, 4.62, 0]], 0.022, 10, 5), IRON)), paint(lathe([[0.2, 4.6], [0.17, 4.7], [0.05, 4.77], [0.02, 4.77]], 14), IRON)])
			stand(s, heads, [lathe([[0.05, 3.95], [0.1, 4.05], [0.17, 4.35], [0.19, 4.6]], 14)]); const [x, z] = at(s.p); lamps.push([x, ground(x, z) + UP, z, 4.3, 0.75, 1])
		} else if (s.k === 'bench') for (const e of [-1, 1]) { // red slats bent into an S, two back to back
			const P = [[0.02, 0.9], [0.08, 0.66], [0.2, 0.46], [0.42, 0.4], [0.66, 0.44], [0.8, 0.5]]; for (let i = 0; i < 12; i++) { const t = i / 11 * 5, k = Math.min(4, Math.floor(t)), f = t - k; stand(s, parts, [paint(box(1.7, 0.03, 0.055, 0, P[k][1] + (P[k + 1][1] - P[k][1]) * f, e * (P[k][0] + (P[k + 1][0] - P[k][0]) * f)), 0x7a2c1e, 0.08)]) }
			stand(s, parts, [-0.75, 0.75].map(x => paint(tube([[x, 0.02, e * 0.7], [x, 0.36, e * 0.45], [x, 0.42, e * 0.2], [x, 0.86, 0]], 0.022, 8, 5), IRON)))
		} else if (s.k === 'trough') { // a white stone trough with a clipped bush
			stand(s, parts, [paint(box(1.7, 0.42, 0.6), 0xd9d5ca, 0.04), paint(box(1.78, 0.08, 0.68, 0, 0.42), 0xe6e2d8), ...[-0.55, -0.18, 0.18, 0.55].map((x, i) => paint(ball(0.27, x, 0.62, 0, 1, 0.75 + 0.1 * (i % 2), 0.95, 7), 0x3f6b30, 0.2))])
		} else if (s.k === 'urn') { // a white urn, a small round tree in it
			stand(s, parts, [paint(lathe([[0.2, 0], [0.2, 0.08], [0.1, 0.14], [0.1, 0.28], [0.26, 0.42], [0.33, 0.62], [0.36, 0.66], [0.3, 0.68]], 14), 0xeae6dc), paint(ball(0.33, 0, 0.98, 0, 1, 1.1, 1, 8), 0x3a6630, 0.2)])
		} else if (s.k === 'column') { // the poster column under its cap
			stand(s, parts, [paint(new THREE.CylinderGeometry(0.68, 0.74, 0.85, 24).translate(0, 0.42, 0), 0x4a2a1e), ...Array.from({ length: 18 }, (_, i) => paint(box(0.06, 0.75, 0.05, 0, 0.05, 0.72).rotateY(i / 18 * Math.PI * 2), 0x5b3626)), paint(lathe([[0.8, 2.75], [0.78, 2.95], [0.6, 3.1], [0.5, 3.42], [0.3, 3.6], [0.06, 3.68], [0.02, 3.8]], 28), 0x4a2a1e)])
			for (let i = 0; i < 6; i++) stand(s, parts, [paint(new THREE.CylinderGeometry(0.62, 0.62, 1.9, 5, 1, true, i / 6 * Math.PI * 2, Math.PI / 3 - 0.05).translate(0, 1.8, 0), [0xd8d2c4, 0x2f6f8f, 0xb8432f, 0xe0b84a, 0x4c7a4a, 0x6a4a80][i])])
		} else stand(s, parts, [paint(new THREE.CylinderGeometry(0.05, 0.06, 3.6, 10).translate(0, 1.8, 0), IRON), paint(ball(0.08, 0, 3.64, 0), IRON), ...[[0.35, 3.3], [1.95, 3.02], [3.5, 2.74], [5.1, 2.46]].map(([a, y]) => paint(box(1.05, 0.2, 0.03, 0.6, y).rotateY(a), 0x1f2f4a))])
	}
	// chandeliers of lights over Nizami, garlands from house to house
	for (const [a, b] of [[[195, 191.7], [189, 202]], [[211, 196.9], [205, 207.5]], [[227, 202.1], [222, 213.4]], [[244, 207.7], [240, 220]], [[262, 213.3], [257.5, 226.2]], [[280.5, 219.3], [272.6, 233]], [[299, 225.6], [292, 244.7]], [[334, 238.2], [329.6, 250.4]], [[352, 244.8], [347.6, 256.2]], [[372, 251.8], [367.6, 262.7]], [[162, 178.6], [153.5, 192.4]]]) {
		const [p, q] = [at(a), at(b)], c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], y = ground(...c), L = (u, v) => lines.push(...u, ...v), H = 9.2
		const shape = [[0.12, 0], [0.16, -0.7], [0.4, -1.5], [0.95, -2.1], [0.9, -2.6], [0.55, -3], [0.1, -3.15]]
		for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, t2 = (i + 1) / 16 * Math.PI * 2, P = (t, [r, h]) => [c[0] + Math.cos(t) * r, y + H + h, c[1] + Math.sin(t) * r]; for (let k = 1; k < shape.length; k++) L(P(t, shape[k - 1]), P(t, shape[k])); for (const k of [3, 4]) L(P(t, shape[k]), P(t2, shape[k])) }
		for (const e of [p, q]) for (let i = 0; i < 12; i++) { const at2 = t => [e[0] + (c[0] - e[0]) * t, y + H - 1.6 * Math.sin(Math.PI * t) * (0.6 + 0.4 * t), e[1] + (c[1] - e[1]) * t]; L(at2(i / 12), at2((i + 1) / 12)) }
	}
	// ---- the paving ----
	{
		const R = N.PAVED.map(at), I = earcut(R.flat()), pos = []; for (let i = 0; i < I.length; i += 3) { let [a, b, c] = [R[I[i]], R[I[i + 1]], R[I[i + 2]]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [b, c] = [c, b]; for (const q of [a, b, c]) pos.push(q[0], UP, q[1]) }
		const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
		const m = new THREE.Mesh(g, paving(proj(...ORIGIN), true)); m.receiveShadow = true; surfaceKind(m.material, 'pave'); flat.add(m); group.add(flat)
	}
	const merge = (list, mat, shade = true) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = shade; m.receiveShadow = shade; level.add(m); return m }
	const split = (list, mat, name) => { const m = merge(list, mat); m.name = name; level.remove(m); const c = inCells(m); level.add(c.group); return c } // all along the street: in squares, thin from far off
	const plain = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g }
	const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.35, side: THREE.DoubleSide })
	const lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.15, side: THREE.DoubleSide }), uIn = { value: 0.4 } // the bakery is lit by its own lamps, day and night
	lit.onBeforeCompile = sh => { sh.uniforms.uIn = uIn; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (1.0 + 0.2 * max(0.0, -dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz))) * diffuseColor.rgb * vec3(1.0, 0.86, 0.68) * uIn * (0.75 + 0.25 * abs(normalize(vNormal).y));') }
	lit.customProgramCacheKey = () => 'nizami-room'
	const headMat = new THREE.MeshStandardMaterial({ color: 0xf6eedc, emissive: 0xffd9a0, emissiveIntensity: 0.3 }), signMat = new THREE.MeshStandardMaterial({ map: type.t, alphaTest: 0.45, emissive: 0xffffff, emissiveMap: type.t, emissiveIntensity: 0, roughness: 0.6 })
	const glass = new THREE.MeshStandardMaterial({ color: 0xdfe8ea, transparent: true, opacity: 0.16, roughness: 0.05, envMapIntensity: 1, depthWrite: false, side: THREE.DoubleSide }), wire = new THREE.LineBasicMaterial({ color: 0xc9c4b4 })
	surfaceKind(glass, 'off'); surfaceKind(lit, 'off')
	const stones = split(parts, stone, 'nizami-stones'), room = split(inner, lit, 'nizami-rooms'), display = small ? null : buildShopWindows(shown, uGlow), windows = merge(panes, glassMaterial(uGlow, uUp, display?.uNear ?? { value: new THREE.Vector2() }), false); merge(signs, signMat, false); const lampHeads = split(heads.map(plain), headMat, 'nizami-lamps'); for (const m of lampHeads.group.children) m.castShadow = m.receiveShadow = false; merge(clear.map(plain), glass, false)
	const sprayMat = new THREE.MeshStandardMaterial({ color: 0xf2f8fc, emissive: 0xffd9a0, emissiveIntensity: 0, transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false }); surfaceKind(sprayMat, 'off')
	{ const m = new THREE.MeshStandardMaterial({ color: 0x5fa3a6, roughness: 0.08, metalness: 0.15, envMapIntensity: 0.9 }); surfaceKind(m, 'off'); merge(pools.map(plain), m, false); merge(spray.map(plain), sprayMat, false) }
	// the stone is floodlit at night, as the storeys above it are (oldHouses.mjs)
	const uFl = { value: 0 }; stone.onBeforeCompile = sh => { sh.uniforms.uFl = uFl; sh.uniforms.nzGrain = { value: grain() }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 nzP, nzN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nnzP = position; nzN = normal;'); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
		{ // the grain of the stone, on what is pale enough to be stone
			vec3 N = abs(nzN); vec2 q = N.y > 0.6 ? nzP.xz : N.x > N.z ? nzP.zy : nzP.xy; vec4 g = texture2D(nzGrain, q / 1.6); float pale = smoothstep(0.16, 0.3, vColor.g);
			diffuseColor.rgb *= mix(vec3(1.0), vec3(1.08, 0.97, 0.88) * (0.86 + 0.28 * g.b) * (1.0 - 0.2 * g.a) * (0.9 + 0.2 * texture2D(nzGrain, q / 9.0).b), pale);
		}`).replace('#include <common>', '#include <common>\nuniform float uFl; uniform sampler2D nzGrain; varying vec3 nzP, nzN;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.36) * uFl;') }; stone.customProgramCacheKey = () => 'nizami-stone'
	{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); level.add(new THREE.LineSegments(g, wire)) }
	for (const r of reliefs) { for (const m of r.materials) surfaceKind(m, 'off'); level.add(r.group) }
	if (display) { level.add(display.group); surfaceKind(display.material, 'off') }
	terrainMode(level, 'off'); group.add(level)
	for (const s of N.solids()) { const Q = s.P.map(at), y = ground(...(s.on ? at(s.on) : Q[0])) + UP; solids.push({ P: Q, holes: [], bottom: y + s.bottom, top: y + s.top }) }
	const O0 = at([0, 0]), [ax] = at([1, 0]), [, bz] = at([0, 1]), toLocalXZ = (x, z) => [(x - O0[0]) / (ax - O0[0]), (z - O0[1]) / (bz - O0[1])], mallY = frame(N.MALL.walls[0].a, N.MALL.walls[0].b).y
	const crowds = [[frame(N.MALL.walls[0].a, N.MALL.walls[0].b), MALL], [frame(N.MINI.a, N.MINI.b), MINISO], [frame(N.URFA.a, N.URFA.b), URFA]].map(([F, who]) => buildShopPeople(F, uIn, who)); for (const c of crowds) { terrainMode(c.group, 'off'); group.add(c.group) }
	let folk = null, clock = 0
	const mid = at([125, 155]), midY = ground(...mid)
	const day = new THREE.Color(0xc9c4b4), gold = new THREE.Color(3, 2.1, 0.9)
	const edge = [...N.PAVED.map(at), [O0[0] - 25, O0[1] - 155], [O0[0] + 155, O0[1] - 35]], X = edge.map(p => p[0]), Z = edge.map(p => p[1]), box0 = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], WALK = 0.08
	return {
		group, flat, solids, lamps,
		people: (t, hour, camera, real) => { // t in seconds; real: the people of people.mjs, once loaded; false: on their way
			if (real) display?.people(real.who); display?.update(camera)
			if (real && !folk) { folk = real.indoors(uIn); folk.group.name = 'shop people close by'; group.add(folk.group) }
			folk?.begin(Math.min(0.25, Math.max(0, t - clock))); clock = t
			for (const c of crowds) c.update(t, hour, camera, real === false ? false : folk ?? undefined)
			folk?.end()
		},
		// how far above the ground one stands at x, z on the mall's terrace and steps; 0 elsewhere
		// the street for cityWalkCore.mjs' busy: full of people, between the arcade and the lamps, and from the lamps to the shops
		busy: (() => { const a = at([179.5, 198.5]), b = at([273.2, 231.8]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { P: N.PAVED.map(at), along: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], on: 85, lanes: [[[1.7, 4.1]], [[-0.5, 1.2], [-0.5, 1.2], [-4.4, -3.9]]] } })(),
		// (walkers' feet are put WALK above the ground; the paving here lies UP above it)
		lift: (x, z) => {
			if (x < box0[0] || x > box0[1] || z < box0[2] || z > box0[3]) return 0
			const p = toLocalXZ(x, z), [ox, oz] = O0, t = Math.abs(x - ox - 65) > 90 || Math.abs(z - oz + 95) > 60 ? null : N.terraceTop(p)
			return t !== null ? Math.max(0, mallY + t - ground(x, z)) : N.inside(p, N.PAVED) ? UP - WALK : 0
		},
		// what is too far off to be made out is not drawn: the rooms' furniture and all shadows first, then everything but
		// the paving and the dark glass, which gives the mall its look from afar; metres as a 50° lens sees them, so a long lens counts as nearer
		far(camera) {
			const p = camera.position, d = Math.hypot(p.x - mid[0], p.y - midY, p.z - mid[1]) * Math.tan(camera.fov * Math.PI / 360) / 0.466
			for (const m of level.children) m.visible = m === display?.group ? display.shown > 0 : d < 1400 || m === windows
			const zoom = Math.tan(camera.fov * Math.PI / 360) / 0.466; for (const r of [...reliefs, stones, room, lampHeads]) r.far(p, zoom)
			for (const m of stones.group.children) m.castShadow = d < 700; room.group.visible = d < 700
		},
		update(night, hour) { // shops shut at 22 and open at 9: a few lamps stay on
			const open = hour >= 9 && hour < 22 ? 1 : 0.18
			for (const r of reliefs) r.update(night, hour)
			uGlow.value = (0.5 + 0.55 * night) * open; uUp.value = 0.12 + 0.2 * night; uIn.value = 0.36 + 0.2 * night; headMat.emissiveIntensity = 0.4 + 2 * night; signMat.emissiveIntensity = 0.75 * night; wire.color.copy(day).lerp(gold, night); uFl.value = 0.2 * night; sprayMat.emissiveIntensity = 0.5 * night
		},
	}
}
