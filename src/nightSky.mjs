// The moon and the stars. The moon stands where it really is and shows its real phase: a disc always facing the
// camera, shaded as a ball lit from where the sun is, so the lit side and its tilt come out by themselves (a thin
// sliver near the sun, full opposite it). It is drawn 2.2 times its real size (0.52 degrees), or it would be seven
// pixels across. The stars turn with the real sky (sidereal time, Baku's latitude): the brightest ones a city sky
// shows are real (J2000 places, good to a fraction of a degree: the Plough, Cassiopeia, Orion, the winter and
// summer triangles and others), the faint ones between them are scattered at random. Both are placed around the
// camera, far beyond the city, behind the clouds, and hidden by hills and houses like anything else.
import * as THREE from 'three'

const RAD = Math.PI / 180
const DIST = 20000
const MOON_SCALE = 2.2, MOON_R = DIST * Math.tan(0.26 * MOON_SCALE * RAD)

// [right ascension h, m; declination degrees; magnitude; colour: 0 white, 1 blue-white, 2 yellow, 3 orange-red]
const BRIGHT = [
	[6, 45.1, -16.72, -1.46, 1], // Sirius
	[14, 15.7, 19.18, -0.05, 3], // Arcturus
	[18, 36.9, 38.78, 0.03, 1], // Vega
	[5, 16.7, 46.0, 0.08, 2], // Capella
	[5, 14.5, -8.2, 0.13, 1], // Rigel
	[7, 39.3, 5.22, 0.34, 0], // Procyon
	[5, 55.2, 7.41, 0.5, 3], // Betelgeuse
	[19, 50.8, 8.87, 0.77, 0], // Altair
	[4, 35.9, 16.51, 0.85, 3], // Aldebaran
	[13, 25.2, -11.16, 0.97, 1], // Spica
	[16, 29.4, -26.43, 1.06, 3], // Antares
	[7, 45.3, 28.03, 1.14, 2], // Pollux
	[22, 57.6, -29.62, 1.16, 0], // Fomalhaut
	[20, 41.4, 45.28, 1.25, 0], // Deneb
	[10, 8.4, 11.97, 1.35, 1], // Regulus
	[7, 34.6, 31.89, 1.58, 0], // Castor
	[5, 25.1, 6.35, 1.64, 1], // Bellatrix
	[5, 26.3, 28.61, 1.65, 1], // Elnath
	[5, 36.2, -1.2, 1.69, 1], // Alnilam
	[5, 40.8, -1.94, 1.77, 1], // Alnitak
	[5, 32.0, -0.3, 2.23, 1], // Mintaka
	[5, 47.8, -9.67, 2.06, 1], // Saiph
	[12, 54.0, 55.96, 1.77, 0], // Alioth
	[11, 3.7, 61.75, 1.79, 2], // Dubhe
	[13, 47.5, 49.31, 1.86, 1], // Alkaid
	[13, 23.9, 54.93, 2.04, 0], // Mizar
	[11, 1.8, 56.38, 2.37, 0], // Merak
	[11, 53.8, 53.69, 2.44, 0], // Phecda
	[12, 15.4, 57.03, 3.31, 0], // Megrez
	[2, 31.8, 89.26, 1.98, 2], // Polaris
	[14, 50.7, 74.16, 2.08, 3], // Kochab
	[0, 40.5, 56.54, 2.23, 3], // Schedar
	[0, 9.2, 59.15, 2.27, 0], // Caph
	[0, 56.7, 60.72, 2.47, 1], // Gamma Cassiopeiae
	[1, 25.8, 60.24, 2.68, 0], // Ruchbah
	[1, 54.4, 63.67, 3.38, 1], // Segin
	[3, 24.3, 49.86, 1.8, 2], // Mirfak
	[6, 37.7, 16.4, 1.93, 0], // Alhena
	[2, 7.2, 23.46, 2.0, 3], // Hamal
	[0, 8.4, 29.09, 2.06, 1], // Alpheratz
	[17, 34.9, 12.56, 2.07, 0], // Rasalhague
	[3, 8.2, 40.96, 2.12, 1], // Algol
	[11, 49.1, 14.57, 2.13, 0], // Denebola
]
const TINT = [[1, 1, 1], [0.8, 0.88, 1], [1, 0.95, 0.78], [1, 0.76, 0.56]]

// local sidereal time (radians) at a longitude (degrees east)
export const siderealTime = (date, lon) => ((280.46061837 + 360.98564736629 * (date / 86400000 - 10957.5) + lon) % 360) * RAD

// equatorial (unit vector: x to the spring point, z to the pole) -> the scene's axes (x east, y up, north = -z), as the
// rows of a matrix
export function skyRotation(lst, lat, m = new THREE.Matrix3()) {
	const s = Math.sin(lst), c = Math.cos(lst), sp = Math.sin(lat * RAD), cp = Math.cos(lat * RAD)
	return m.set(-s, c, 0, cp * c, cp * s, sp, sp * c, sp * s, -cp)
}

export function createNightSky({ lat, lon, uTime }) {
	const group = new THREE.Group()
	group.name = 'night sky'

	// ---- stars ----
	let seed = 20261223
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	const FAINT = 1100, n = BRIGHT.length + FAINT
	const pos = new Float32Array(n * 3), aMag = new Float32Array(n), aCol = new Float32Array(n * 3)
	const put = (i, ra, dec, mag, tint) => {
		pos.set([Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)], i * 3)
		aMag[i] = mag; aCol.set(tint, i * 3)
	}
	BRIGHT.forEach(([h, m, dec, mag, t], i) => put(i, (h + m / 60) * 15 * RAD, dec * RAD, mag, TINT[t]))
	// the faint ones: evenly over the sphere, more of them the fainter (magnitude 2.8 to 5)
	for (let i = BRIGHT.length; i < n; i++) put(i, rnd() * 2 * Math.PI, Math.asin(rnd() * 2 - 1), 2.8 + 2.2 * Math.sqrt(rnd()), TINT[rnd() < 0.6 ? 0 : rnd() < 0.5 ? 1 : rnd() < 0.6 ? 2 : 3])
	const sg = new THREE.BufferGeometry()
	sg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
	sg.setAttribute('aMag', new THREE.BufferAttribute(aMag, 1))
	sg.setAttribute('aCol', new THREE.BufferAttribute(aCol, 3))
	const starU = { uTime, uRot: { value: new THREE.Matrix3() }, uShow: { value: 0 }, uPx: { value: 1 }, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uMoonGlare: { value: 0 } }
	const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
		uniforms: starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
		vertexShader: `
			#include <common>
			#include <logdepthbuf_pars_vertex>
			uniform mat3 uRot; uniform float uTime, uShow, uPx, uMoonGlare; uniform vec3 uMoon;
			attribute float aMag; attribute vec3 aCol;
			varying vec3 vC;
			void main() {
				vec3 d = uRot * position;
				// brightness from the magnitude (Sirius about 12 times a third-magnitude star, not 60: the screen has no such range)
				float b = pow(2.512, -0.65 * (aMag - 1.0));
				// thick air and the city's glow near the horizon: faint stars are lost first
				float low = smoothstep(-0.01, 0.12 + 0.07 * clamp(aMag, 0.0, 5.0), d.y);
				// a bright moon washes out the faint ones around it and dims the rest
				float glare = uMoonGlare * (0.35 + 0.65 * smoothstep(0.75, 1.0, dot(d, uMoon))) * smoothstep(0.5, 3.5, aMag);
				float tw = 0.85 + 0.15 * sin(uTime * (2.0 + fract(aMag * 37.7) * 4.0) + aMag * 91.0);
				float k = uShow * low * (1.0 - glare) * tw * b;
				vC = aCol * k;
				gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d * ${DIST.toFixed(1)}, 1.0);
				gl_PointSize = uPx * clamp(4.4 - 1.1 * aMag, 1.3, 5.0);
				if (k < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // not worth a pixel
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			#include <logdepthbuf_pars_fragment>
			varying vec3 vC;
			void main() {
				#include <logdepthbuf_fragment>
				float r = length(gl_PointCoord - 0.5) * 2.0;
				gl_FragColor = vec4(vC * (1.0 - smoothstep(0.25, 1.0, r)), 1.0);
			}`,
	}))
	stars.frustumCulled = false
	stars.renderOrder = 1 // behind the clouds (5)
	group.add(stars)

	// ---- moon ----
	const moonU = { uDir: { value: new THREE.Vector3(0, 1, 0) }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uGain: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) } }
	const moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
		uniforms: moonU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
		vertexShader: `
			#include <common>
			#include <logdepthbuf_pars_vertex>
			uniform vec3 uDir, uSun;
			varying vec2 vP; varying vec3 vL;
			void main() {
				// the disc's own axes: towards the camera, to the right, up
				vec3 f = -uDir, r = normalize(cross(vec3(0.0, 1.0, 0.0), f)), u = cross(f, r);
				vP = position.xy;
				vL = vec3(dot(uSun, r), dot(uSun, u), dot(uSun, f)); // where the sun is, in those axes
				vec3 p = cameraPosition + uDir * ${DIST.toFixed(1)} + (r * position.x + u * position.y) * ${MOON_R.toFixed(1)};
				gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			#include <logdepthbuf_pars_fragment>
			uniform float uGain; uniform vec3 uTint;
			varying vec2 vP; varying vec3 vL;
			float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
			float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
				return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
			void main() {
				#include <logdepthbuf_fragment>
				float r2 = dot(vP, vP);
				if (r2 > 1.0) discard;
				vec3 n = vec3(vP, sqrt(1.0 - r2));
				// the moon's dust scatters back about evenly over the lit side: a sharp edge at the terminator, no dark limb
				float lit = smoothstep(-0.02, 0.12, dot(n, normalize(vL)));
				// the seas: darker patches, the same face always
				float sea = smoothstep(0.42, 0.62, vn(n.xy * 2.3 + 3.1) * 0.65 + vn(n.xy * 5.7 + 9.4) * 0.35);
				float face = (1.0 - 0.45 * sea) * (0.9 + 0.1 * n.z);
				float edge = 1.0 - smoothstep(0.93, 1.0, r2);
				gl_FragColor = vec4(uTint * uGain * edge * face * (lit + 0.012), 1.0); // + earthshine on the dark side
			}`,
	}))
	moon.frustumCulled = false
	moon.renderOrder = 2
	group.add(moon)

	const WARM = new THREE.Color(1, 0.72, 0.45), COOL = new THREE.Color(0.95, 0.97, 1)
	const ease = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t) }
	return {
		group, stars, moon,
		// date; dark: 0 by day, 1 at night; sun: unit vector to the sun; moonDir: unit vector to the moon; moonAlt in
		// degrees; fraction: how much of the disc is lit; px: the drawing's pixels per screen pixel
		update({ date, dark, sun, moonDir, moonAlt, fraction, px = 1 }) {
			skyRotation(siderealTime(+date, lon), lat, starU.uRot.value)
			starU.uShow.value = ease(dark, 0.55, 1)
			starU.uPx.value = px
			starU.uMoon.value.copy(moonDir)
			starU.uMoonGlare.value = 0.75 * fraction * ease(moonAlt, -2, 6)
			stars.visible = starU.uShow.value > 0.001
			moon.visible = moonAlt > -1.5
			moonU.uDir.value.copy(moonDir)
			moonU.uSun.value.copy(sun)
			// rising and setting it is dim and orange, as the sun is; by day pale against the blue
			const up = ease(moonAlt, -1, 12)
			moonU.uTint.value.lerpColors(WARM, COOL, up)
			// at night just under what blooms, so the seas show on the face and it is not a white blot
			moonU.uGain.value = (0.3 + 0.7 * up) * (0.4 + 0.8 * dark)
		},
	}
}
