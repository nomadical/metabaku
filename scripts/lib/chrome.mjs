// Starts a Chrome of its own for a script, and makes sure it does not outlive the script: a headless Chrome left
// behind goes on drawing the city, unseen, for days.
//
// The debugging pipe does that: Chrome quits when the other end closes, which the system does however the script ends,
// even killed outright. The script itself talks to the port. Short of being killed outright, the script also clears the profile folder away.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// name: what the profile folder is called; args: Chrome's switches, after which it opens an empty page
export function startChrome(name, args) {
	const port = 9300 + Math.floor(Math.random() * 600), profile = mkdtempSync(join(tmpdir(), name + '-'))
	const proc = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
		`--remote-debugging-port=${port}`, '--remote-debugging-pipe', `--user-data-dir=${profile}`, ...args,
		'--no-first-run', '--no-default-browser-check', 'about:blank',
	], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] }) // 3 and 4: the debugging pipe
	const gone = new Promise(r => { proc.once('exit', r); proc.once('error', r) })
	const clear = () => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch {} }
	const close = async () => {
		proc.kill()
		const late = setTimeout(() => proc.kill('SIGKILL'), 3000)
		await gone
		clearTimeout(late); clear()
	}
	process.on('exit', () => { if (proc.exitCode === null && proc.signalCode === null) proc.kill('SIGKILL'); clear() }) // an error nobody caught
	for (const [signal, code] of [['SIGTERM', 143], ['SIGHUP', 129]]) process.once(signal, async () => { await close(); process.exit(code) })
	return { proc, port, close }
}
