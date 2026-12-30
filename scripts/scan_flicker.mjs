#!/usr/bin/env node
// Looks for flicker (z-fighting: two surfaces of different colours in the same place) in the finished city, as the
// graphics card draws it (src/flickerScan.mjs). Opens the page in headless Chrome, visits a list of views by day and
// prints the places found, the largest first, each with a link that shows it.
//
//   node scripts/scan_flicker.mjs                                   round every sight, from two sides
//   node scripts/scan_flicker.mjs --at 40.3661,49.8372 --radius 300   a grid over one area, from two sides
//   … --close                                                     the same from 50 m, where the stone laid on plain blocks shows (dress.mjs: 105 m)
//   node scripts/scan_flicker.mjs --sight flame-towers              one sight (src/sights.mjs)
//   options: --list 40 (how many to print)  --json out.json  --base https://… (the links' address)
//
// "speckled" places show both surfaces at once; in "swaps" ones a single surface won from that view, but close up or
// from elsewhere the other may (the stadium's windows did). Ctrl+C stops early and prints what was found so far.
//
// Needs Chrome (CHROME=<path> picks another binary); no packages: it serves the files itself, on this computer only, while
// it runs (the page's workers, which bring streets and stone, get nothing over the DevTools protocol). About half a second a view, after up to a minute of loading. Exits 0 whatever it finds: a place is a lead, look at it first.
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, extname, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:http'
import { places } from '../src/flickerCore.mjs'
import { viewHash } from '../src/notesCore.mjs'
import { SIGHTS } from '../src/sights.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const LON0 = 49.85, LAT0 = 40.375, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KY = 110540 // as in index.html
const xz = ([lon, lat]) => [(lon - LON0) * KX, -(lat - LAT0) * KY], lonLat = ([x, y, z]) => [x / KX + LON0, -z / KY + LAT0, y]
const NOON = Date.UTC(2026, 5, 15, 8) // 12:00 in Baku in June: lit from high up, nothing hidden in the dark

// views: { name, at: [x, z], y: height looked at, r: distance, up, a: bearing of the camera from there }
const views = [], both = v => { for (const a of [0.7, 0.7 + Math.PI]) views.push({ ...v, a }) }
if (arg('at')) {
	const [lat, lon] = arg('at').split(',').map(Number), R = Number(arg('radius', 200)), close = process.argv.includes('--close'), STEP = close ? 60 : 150, [cx, cz] = xz([lon, lat])
	if (![lat, lon, R].every(Number.isFinite)) { console.error('--at takes latitude,longitude and --radius metres'); process.exit(2) }
	const n = Math.floor(R / STEP)
	for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) both({ name: `${i},${j}`, at: [cx + i * STEP, cz + j * STEP], y: 5, ...(close ? { r: 42, up: 24 } : { r: 120, up: 80 }) })
} else for (const s of SIGHTS) if (s.id.includes(arg('sight', ''))) both({ name: s.name, at: xz(s.at), y: s.y, r: s.r, up: s.up })

const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.webp': 'image/webp', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' }
const files = createServer((q, r) => {
	const path = normalize(decodeURIComponent(new URL(q.url, 'http://localhost').pathname))
	let body = null; try { body = readFileSync(join(root, path)) } catch {}
	r.writeHead(body ? 200 : 404, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }); r.end(body)
})
await new Promise(r => files.listen(0, '127.0.0.1', r))
const url = `http://127.0.0.1:${files.address().port}/index.html`
const port = 9300 + Math.floor(Math.random() * 600), profile = mkdtempSync(join(tmpdir(), 'baku-flicker-')), sleep = ms => new Promise(r => setTimeout(r, ms))
const proc = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
	'--window-size=1280,800', '--force-device-scale-factor=1', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' })
async function done(code, why) {
	if (why) console.error(why)
	proc.kill()
	await Promise.race([new Promise(r => proc.once('exit', r)), sleep(3000)])
	try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch {}
	process.exit(code)
}
let stop = false, scanning = false
process.on('SIGINT', () => { if (scanning && !stop) stop = true; else done(130) })
proc.on('error', e => done(1, 'Chrome did not start: ' + e.message))

let target
for (let i = 0; i < 50 && !target; i++) try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json() } catch { await sleep(200) }
if (!target) await done(1, 'Chrome did not open its DevTools port; set CHROME=<path to a Chrome binary>')
const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map(), errors = new Set()
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no })
let id = 0
const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
ws.onmessage = e => {
	const m = JSON.parse(e.data), p = m.params
	if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id) }
	if (m.method === 'Runtime.exceptionThrown') errors.add(p.exceptionDetails.exception?.description || p.exceptionDetails.text)
	if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') errors.add(p.args.map(a => a.value ?? a.description).join(' '))
	if (m.method === 'Log.entryAdded' && p.entry.level === 'error' && !/404/.test(p.entry.text)) errors.add(p.entry.text)
}
const run = async expr => { const r = (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result; if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r?.result?.value }

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable')
await send('Page.navigate', { url: url + '?scan&weather=clear' })
for (let t = Date.now(); !(await run(`!!window.__scene && !document.getElementById('loading')`).catch(() => false));) {
	const failed = await run(`document.getElementById('loading')?.dataset.failed && document.getElementById('loading').textContent`).catch(() => '')
	if (failed || Date.now() - t > 120000) await done(1, 'the page did not load: ' + (failed || 'no city after 2 minutes') + '\n' + [...errors].join('\n'))
	await sleep(500)
}
const finds = [], cover = []
let t0 = Date.now(), untested = 0
try {
	await run(`(async () => { const s = window.__scene; await s.prof.source(); s.cine.setMode('free'); s.setTime(${NOON}); for (let t = 0; t < 60 && s.landmarks.busy(); t++) await new Promise(r => setTimeout(r, 500))
		window.__look = async (x, z, y, r, up, a) => {
			const g = s.ground(x, z)
			s.controls.target.set(x, g + y, z); s.camera.position.set(x + Math.cos(a) * r, g + y + up, z + Math.sin(a) * r); s.controls.update()
			for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame) // tiles, near models and shadows follow
			await new Promise(r => setTimeout(r, 250))
			const c = s.camera.position, t = s.controls.target
			return { cam: c.toArray(), look: t.toArray(), found: s.flicker(), covered: s.flicker.covered, untested: s.flicker.untested }
		} })()`)
	const wrong = await run('__scene.flicker.selfCheck(__scene, __scene.flicker)')
	if (wrong) await done(1, 'the scan does not work here: ' + wrong + '\n' + [...errors].join('\n'))
	t0 = Date.now(); scanning = true
	for (const v of views) {
		if (stop) break
		const r = await run(`__look(${[...v.at, v.y, v.r, v.up, v.a].join()})`)
		cover.push(r.covered); untested = r.untested
		for (const f of r.found) finds.push({ ...f, where: v.name, view: viewHash({ pos: lonLat(r.cam), look: lonLat(r.look), fov: 55, t: NOON }) })
		process.stderr.write(`\r${views.indexOf(v) + 1}/${views.length} views`)
	}
} catch (e) { await done(1, '\nthe scan stopped: ' + e.message + '\n' + [...errors].join('\n')) }
process.stderr.write('\n')

const shown = places(finds), specks = shown.filter(p => p.mix >= 0.02).length, base = arg('base', 'http://localhost:8000/')
console.log(`${cover.length} of ${views.length} views in ${Math.round((Date.now() - t0) / 1000)} s: ${shown.length} places with two surfaces in one, ${specks} of them speckled`)
if (cover.length) console.log(`looked at ${Math.round(cover.reduce((a, b) => a + b, 0) / cover.length * 100)}% of the picture on average (the rest is sky, glass and glow); ${untested} things drawn without the test`)
const pairs = new Map()
for (const p of shown) { const q = pairs.get(p.pair) || { n: 0, area: 0 }; q.n++; q.area += p.area; pairs.set(p.pair, q) }
console.log('\nwhat fights with what:'); for (const [k, q] of [...pairs].sort((a, b) => b[1].area - a[1].area).slice(0, 25)) console.log(`${String(q.n).padStart(5)} places ${q.area.toFixed(1).padStart(8)} m²  ${k}`)
console.log('\nplaces:')
for (const p of shown.slice(0, Number(arg('list', 40)))) {
	const [lon, lat, y] = lonLat(p.p)
	console.log(`${p.area.toFixed(1).padStart(7)} m²  contrast ${p.contrast.toFixed(2)}  ${p.mix >= 0.02 ? 'speckled' : 'swaps   '}  ${lat.toFixed(6)}, ${lon.toFixed(6)}, ${y.toFixed(1)} m  (${p.where}, ${Math.round(p.dist)} m off, pixel ${p.at.join()})\n           ${p.pair}\n           ${base}${p.view}`)
}
if (arg('json')) writeFileSync(arg('json'), JSON.stringify(shown, null, 1))
if (errors.size) console.log(`\npage errors:\n  ${[...errors].slice(0, 5).join('\n  ')}`)
await done(0)
