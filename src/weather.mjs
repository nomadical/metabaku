// Real weather over Baku from Open-Meteo (free, no key; https://open-meteo.com, CC BY 4.0).
// Current conditions drive a cloud deck, rain or snow, haze from visibility, a dimmer sun under
// cloud, and the wind (direction + speed) that the flag and precipitation follow.
// The past day's rain says how wet the ground is (surfaceWeatherCore.mjs), so streets are still wet after a shower.
// Weather is always "now": time-lapse and scrubbing move the sun, not the weather.
// ?weather=rain (or storm, wet, snow, clear) shows that weather instead of the real one.
import * as THREE from 'three'
import { buildClouds } from './toonClouds.mjs?v=8'
import { isSnow, rainRate, surfaceFrom } from './surfaceWeatherCore.mjs?v=1'
import { setSurfaceWeather } from './surfaceWeather.mjs?v=2'

const URL = 'https://api.open-meteo.com/v1/forecast?latitude=40.375&longitude=49.85'
	+ '&current=temperature_2m,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation,weather_code,visibility,snow_depth'
	+ '&hourly=precipitation,snowfall,temperature_2m,shortwave_radiation,wind_speed_10m&past_hours=24&forecast_hours=1'
	+ '&wind_speed_unit=ms&timezone=Asia%2FBaku'
const REFRESH_MS = 15 * 60 * 1000 // the API's current values update every 15 min

const WMO = {
	0: 'clear', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'rime fog',
	51: 'light drizzle', 53: 'drizzle', 55: 'dense drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle',
	61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain',
	71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains',
	80: 'rain showers', 81: 'rain showers', 82: 'violent showers', 85: 'snow showers', 86: 'snow showers',
	95: 'thunderstorm', 96: 'thunderstorm, hail', 97: 'heavy thunderstorm', 99: 'thunderstorm, hail'
}
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
const PRESETS = {
	rain: { temp: 11, cloud: 1, code: 63, visibility: 12000, surface: { wet: 1, puddle: 0.7, snow: 0 } },
	storm: { temp: 14, cloud: 1, code: 82, visibility: 6000, windSpeed: 13, surface: { wet: 1, puddle: 1, snow: 0 } },
	wet: { temp: 12, cloud: 0.45, code: 2, visibility: 30000, surface: { wet: 0.85, puddle: 0.6, snow: 0 } }, // after the rain
	snow: { temp: -2, cloud: 1, code: 73, visibility: 8000, surface: { wet: 0.2, puddle: 0, snow: 0.85 } },
	clear: { temp: 18, cloud: 0, code: 0, visibility: 40000, surface: { wet: 0, puddle: 0, snow: 0 } },
}

const NOISE = `
	float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
	float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
		return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
	float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * vn(p); p *= 2.07; a *= 0.5; } return v; }
`

// precipitation that is stable in world space but always wraps around the camera
function precip(count, box, snow, uniforms) {
	const base = new Float32Array(count * (snow ? 3 : 6)), end = new Float32Array(count * (snow ? 1 : 2))
	for (let i = 0; i < count; i++) {
		const x = Math.random() * box, y = Math.random() * box, z = Math.random() * box
		if (snow) base.set([x, y, z], i * 3)
		else { base.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1 }
	}
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.BufferAttribute(base, 3))
	if (!snow) g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1))
	const mat = new THREE.ShaderMaterial({
		uniforms: { ...uniforms, uBox: { value: box } },
		transparent: true, depthWrite: false,
		vertexShader: `
			#include <common>
			#include <logdepthbuf_pars_vertex>
			uniform float uTime, uBox; uniform vec3 uCam, uVel; ${snow ? '' : 'attribute float aEnd;'}
			varying float vA;
			void main() {
				vec3 p = uCam + mod(position + uVel * uTime - uCam, uBox) - uBox * 0.5;
				${snow ? 'p.x += sin(uTime * 0.7 + position.y) * 1.5; p.z += cos(uTime * 0.6 + position.x) * 1.5;' : 'p -= normalize(uVel) * 7.0 * aEnd;'}
				vA = 1.0 - smoothstep(uBox * 0.25, uBox * 0.5, distance(p, uCam));
				vec4 mv = modelViewMatrix * vec4(p, 1.0);
				gl_Position = projectionMatrix * mv;
				${snow ? 'gl_PointSize = clamp(260.0 / -mv.z, 1.0, 6.0);' : ''}
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			#include <logdepthbuf_pars_fragment>
			uniform float uAmount; uniform vec3 uTint; varying float vA;
			void main() {
				#include <logdepthbuf_fragment>
				${snow ? 'if (length(gl_PointCoord - 0.5) > 0.5) discard;' : ''}
				gl_FragColor = vec4(uTint, vA * uAmount * ${snow ? '0.9' : '0.35'});
			}`
	})
	const obj = snow ? new THREE.Points(g, mat) : new THREE.LineSegments(g, mat)
	obj.frustumCulled = false
	return obj
}

export function createWeather({ scene, camera, uTime, onChange }) {
	const state = { ok: false, temp: null, cloud: 0, windSpeed: 0, windFrom: 0, precip: 0, code: 0, visibility: 30000, text: 'loading…', windText: '—', surface: { wet: 0, puddle: 0, snow: 0 } }
	const group = new THREE.Group()
	scene.add(group)

	// cloud deck: one big fbm plane drifting with the wind, coverage from cloud_cover
	const cloudU = { uTime, uCover: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uLight: { value: new THREE.Color(1, 1, 1) }, uCamXZ: { value: new THREE.Vector2() } }
	const cloud = new THREE.Mesh(new THREE.PlaneGeometry(90000, 90000, 1, 1), new THREE.ShaderMaterial({
		uniforms: cloudU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
		vertexShader: `
			#include <common>
			#include <logdepthbuf_pars_vertex>
			varying vec3 vW;
			void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
				#include <logdepthbuf_vertex>
				// from below it is behind everything: not cut off where a slow computer's view ends (cutView in index.html)
				if (cameraPosition.y < 2000.0) {
					#ifdef USE_REVERSED_DEPTH_BUFFER
					gl_Position.z = 1e-6 * gl_Position.w;
					#else
					gl_Position.z = 0.999999 * gl_Position.w;
					#endif
				}
			}`,
		fragmentShader: `
			#include <logdepthbuf_pars_fragment>
			uniform float uTime, uCover; uniform vec2 uDrift, uCamXZ; uniform vec3 uLight; varying vec3 vW;
			${NOISE}
			void main() {
				#include <logdepthbuf_fragment>
				vec2 p = (vW.xz + uDrift) / 3200.0;
				float n = fbm(p + fbm(p * 0.5 + uTime * 0.002) * 0.6);
				float a = smoothstep(1.0 - uCover * 0.95 - 0.05, 1.0 - uCover * 0.95 + 0.25, n);
				a *= 1.0 - smoothstep(25000.0, 44000.0, distance(vW.xz, uCamXZ)); // fade before the plane's edge
				vec3 c = uLight * mix(1.0, 0.7, smoothstep(0.5, 1.0, n)); // thicker cloud reads darker underneath
				gl_FragColor = vec4(c, a * 0.92);
			}`
	}))
	cloud.rotation.x = -Math.PI / 2
	cloud.position.y = 2200
	cloud.renderOrder = 5
	group.add(cloud)
	const puffs = buildClouds() // the broken clouds of a fair sky (toonClouds.mjs); the deck is for a grey one
	group.add(puffs.mesh)

	const pU = { uTime, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(0, -9, 0) }, uAmount: { value: 0 }, uTint: { value: new THREE.Color(0.75, 0.8, 0.88) } }
	const rain = precip(9000, 700, false, pU)
	const sU = { uTime, uCam: pU.uCam, uVel: { value: new THREE.Vector3(0, -1.2, 0) }, uAmount: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } }
	const snow = precip(7000, 500, true, sU)
	group.add(rain, snow)

	const shown = { wet: 0, puddle: 0, snow: 0, rain: 0 } // on screen: follows state.surface over some seconds
	let settled = false
	const skyC = new THREE.Color(), cloudDay = new THREE.Color()
	const windText = () => `${Math.round(state.windSpeed)} m/s ${COMPASS[Math.round(state.windFrom / 22.5) % 16]}`

	const preset = PRESETS[new URLSearchParams(location.search).get('weather')]
	async function load() {
		if (preset) {
			Object.assign(state, { ok: true, windSpeed: 5, windFrom: 350 }, preset)
			state.windText = windText()
			state.text = `${state.temp}°C ${WMO[state.code]} (not the real weather)`
			return onChange?.(state)
		}
		try {
			const r = await fetch(URL)
			if (!r.ok) throw new Error(r.status)
			const answer = await r.json(), c = answer.current
			Object.assign(state, {
				ok: true, temp: c.temperature_2m, cloud: c.cloud_cover / 100, windSpeed: c.wind_speed_10m,
				windFrom: c.wind_direction_10m, precip: c.precipitation, code: c.weather_code, visibility: c.visibility ?? 30000, surface: surfaceFrom(answer)
			})
			state.windText = windText()
			state.text = `${Math.round(state.temp)}°C ${WMO[state.code] ?? 'code ' + state.code}`
		} catch (e) {
			state.text = 'unavailable'
		}
		onChange?.(state)
	}
	load()
	if (!preset) setInterval(load, REFRESH_MS)

	let drift = new THREE.Vector2()
	let lastT = null
	// call every frame after the sun/sky have been set; scales lighting for cloud and haze
	function update({ sun, hemi, fog, night, dark = night ? 1 : 0 }) {
		const t = uTime.value, dt = lastT == null ? 0 : Math.min(t - lastT, 0.25)
		lastT = t
		const cc = state.cloud
		// wind blows FROM windFrom: travel vector points the other way (north = -z)
		const to = (state.windFrom + 180) * Math.PI / 180
		const wx = Math.sin(to) * state.windSpeed, wz = -Math.cos(to) * state.windSpeed
		// clouds drift with an upper-air boost over the surface wind
		drift.x -= wx * 4 * dt; drift.y -= wz * 4 * dt
		cloudU.uDrift.value.copy(drift)
		cloudU.uCamXZ.value.set(camera.position.x, camera.position.z)
		cloudU.uCover.value = !state.ok ? 0 : cc * Math.min(Math.max((cc - 0.7) / 0.22, 0), 1)
		// cloud colour follows the light: sunlit white by day, a dim city-lit grey at night
		const day = night ? 0 : Math.min(Math.max(sun.intensity / 4, 0), 1)
		cloudU.uLight.value.setRGB(0.09, 0.09, 0.11).lerp(cloudDay.setRGB(0.93, 0.94, 0.96).multiplyScalar(1 - 0.35 * cc), day)

		puffs.update(camera.position, state.ok ? cc : 0, drift, day, cloudU.uLight.value)

		// overcast cuts direct sun; fog density from visibility (Koschmieder: 3.9 / range)
		sun.intensity *= 1 - 0.7 * cc
		hemi.intensity *= 1 + 0.4 * cc
		fog.density = Math.max(0.00009, 3.0 / Math.max(state.visibility, 500))

		const wet = rainRate(state.code)
		const snowy = isSnow(state.code) ? 1 : 0
		pU.uCam.value.copy(camera.position)
		pU.uVel.value.set(wx * 0.6, -9, wz * 0.6)
		pU.uAmount.value = wet
		sU.uVel.value.set(wx * 0.5, -1.2, wz * 0.5)
		sU.uAmount.value = snowy
		if (state.ok) {
			const k = settled ? 1 - Math.exp(-dt / 20) : 1
			settled = true
			for (const n of ['wet', 'puddle', 'snow']) shown[n] += (state.surface[n] - shown[n]) * k
			shown.rain = wet
		}
		// what wet ground mirrors: blue or cloud by day, the city's glow on the clouds at night
		skyC.setRGB(0.3, 0.42, 0.62).lerp(cloudDay, 0.25 + 0.75 * cc).multiplyScalar(0.3 * day)
		skyC.r += 0.035 * dark; skyC.g += 0.032 * dark; skyC.b += 0.036 * dark
		setSurfaceWeather(shown, skyC, dark, t)
		rain.visible = wet > 0
		snow.visible = snowy > 0
	}
	return { group, state, update }
}
