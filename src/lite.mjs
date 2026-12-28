// Light mode: the city without its extras, for laptops with weak graphics or little memory. The page's phone settings
// (SMALL), and on top of them no sun shadows, glow, houses from satellite data, street clutter or parked cars, and at
// most 30 frames a second. What each leaves out is where it is built, in index.html (LITE).
// On when the link says so (?lite, ?lite=0 for off), else as last chosen with the panel's button, else on phones and
// tablets, when the browser draws without a graphics card, or when the full city proved too slow here once (saved as
// 'auto', by the page itself).

const KEY = 'metabaku.lite'

// the names drivers that draw on the processor go by: Chrome's own, Windows', Mesa's
export const isSoftware = gpu => /swiftshader|basic render|llvmpipe|softpipe|software/i.test(gpu || '')

export function liteChoice({ search = '', saved = null, gpu = '', phone = false }) {
	const asked = new URLSearchParams(search).get('lite')
	if (asked !== null) return { on: asked !== '0', why: 'link' }
	if (saved === 'auto') return { on: true, why: 'auto' }
	if (saved === '1' || saved === '0') return { on: saved === '1', why: 'saved' }
	if (phone) return { on: true, why: 'phone' } // its browser closes a page that takes too much memory
	return { on: isSoftware(gpu), why: 'gpu' }
}

export function gpuName(gl) {
	const ext = gl.getExtension('WEBGL_debug_renderer_info')
	return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '')
}

export function readSaved() { try { return localStorage.getItem(KEY) } catch { return null } }

// what is built depends on it, so the page loads again; without ?lite, which would win over the choice
// the page may turn it on by itself only where nobody has chosen
export const mayAuto = ({ search = '', saved = null }) => saved === null && !new URLSearchParams(search).has('lite')

export function switchLite(on, auto = false) {
	const url = new URL(location.href)
	url.searchParams.delete('lite')
	try { localStorage.setItem(KEY, auto ? 'auto' : on ? '1' : '0') } catch { url.searchParams.set('lite', on ? '1' : '0') } // storage blocked: in the link
	if (url.href === location.href || url.href.split('#')[0] === location.href.split('#')[0]) return location.reload()
	location.replace(url.href)
}
