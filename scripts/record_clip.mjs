#!/usr/bin/env node
// Records a short vertical clip (1080×1350, 30 fps) of the city for social posts, frame by frame: the page's
// requestAnimationFrame and performance.now are stepped by hand, so the result does not depend on machine speed.
//
//   node scripts/record_clip.mjs --out <dir> [--url http://localhost:8765/index.html] [--shots maiden,day,flames,metro] [--stills]
//
// Needs the site served, ffmpeg, Chrome and Playwright (PLAYWRIGHT=<path to the package>). The weather is Baku's at the time
// of recording. --stills: first, middle and last frame of each shot only.
import { createRequire } from 'node:module'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const url = arg('url', 'http://localhost:8765/index.html'), out = arg('out'), stills = process.argv.includes('--stills')
if (!out) throw new Error('--out <dir> is required')
const FPS = 30
// from/to: target [lon, lat, height], camera [lon, lat, height], heights above the ground at the target if rel;
// fov: the lens in degrees; time: Baku clock, start → end
const SHOTS = {
	maiden: { sec: 5, rel: true, fov: 40, time: ['13:00', '13:00'], from: [[49.8373, 40.3661, 14], [49.8398, 40.3648, 75]], to: [[49.8373, 40.3661, 16], [49.8388, 40.3645, 50]] },
	day: { sec: 9, fov: 20, time: ['13:30', '20:00'], from: [[49.8290, 40.3605, 75], [49.8560, 40.3530, 170]], to: [[49.8278, 40.3600, 95], [49.8510, 40.3510, 150]] },
	flames: { sec: 5, fov: 32, time: ['20:30', '20:31'], from: [[49.8265, 40.3597, 130], [49.8375, 40.3575, 110]], to: [[49.8265, 40.3597, 145], [49.8350, 40.3555, 170]] },
	metro: { sec: 4, ride: true, time: ['12:00', '12:00'] },
}
const names = arg('shots', Object.keys(SHOTS).join(',')).split(',')
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal'] })

for (const name of names) {
	const s = SHOTS[name], dir = join(out, name)
	rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
	const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 })
	page.on('pageerror', e => console.error(name, 'page error:', e.message))
	await page.addInitScript(() => {
		const raf = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance)
		let queue = [], manual = false, t = 0
		window.requestAnimationFrame = cb => manual ? queue.push(cb) : raf(cb)
		performance.now = () => manual ? t : now()
		window.__rec = { start() { t = now(); manual = true }, step(ms) { t += ms; const q = queue; queue = []; for (const f of q) f(t) } }
	})
	await page.goto(url + '?dpr=1') // pinned: no adaptive resolution
	await page.waitForFunction(() => window.__scene && !document.getElementById('loading'), null, { timeout: 180000 })
	await page.addStyleTag({ content: '#hud,#nav,#legend,#scale,#toast,#credits,#cross,#walkHelp,#tree,#app>div{display:none!important}' })
	await page.evaluate(s => {
		const S = window.__scene, KX = Math.cos(40.375 * Math.PI / 180) * 111320, P = ([lon, lat]) => [(lon - 49.85) * KX, -(lat - 40.375) * 110540]
		const day = new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10), at = c => Date.parse(`${day}T${c}:00+04:00`)
		const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), t0 = at(s.time[0]), t1 = at(s.time[1])
		window.__pose = k => {
			const e = k * k * (3 - 2 * k)
			if (t1 !== t0) S.setTime(t0 + (t1 - t0) * k)
			if (s.ride) return
			const tg = mix(s.from[0], s.to[0], e), cm = mix(s.from[1], s.to[1], e), [tx, tz] = P(tg), [cx, cz] = P(cm)
			const g = s.rel ? S.ground(tx, tz) : 0
			S.controls.target.set(tx, g + tg[2], tz); S.camera.position.set(cx, g + cm[2], cz); S.controls.update()
		}
		S.cine.setMode(s.ride ? 'ride' : 'free')
		if (s.ride) document.getElementById('inside').click()
		if (s.fov) { S.camera.fov = s.fov; S.camera.updateProjectionMatrix() }
		S.setTime(t0)
	}, s)
	// let the models near both ends of the move load before recording
	for (const k of [1, 0]) {
		await page.evaluate(k => window.__pose(k), k)
		await page.waitForTimeout(stills ? 3000 : 6000)
		await page.waitForFunction(() => !window.__scene.landmarks.busy(), null, { timeout: 90000 }).catch(() => console.error(name, 'models still loading'))
	}
	const n = Math.round(s.sec * FPS), pick = stills ? new Set([0, n >> 1, n - 1]) : null
	await page.evaluate(() => window.__rec.start())
	await page.waitForTimeout(100)
	for (let i = 0; i < n; i++) {
		if (pick && ![...pick].some(p => p - i >= 0 && p - i < 4)) continue // stills: a few frames before each to settle
		await page.evaluate(([k, ms]) => { window.__pose(k); window.__rec.step(ms) }, [i / (n - 1), 1000 / FPS])
		if (!pick || pick.has(i)) await page.screenshot({ path: join(dir, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 93 })
	}
	await page.close()
	if (!stills) {
		execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', join(out, name + '.mp4')])
	}
	console.log(name, n, 'frames')
}
await browser.close()
