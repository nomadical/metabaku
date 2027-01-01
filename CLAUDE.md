# MetaBaku

A real-time 3D Baku: plain JavaScript modules and three.js, no build step. `README.md` lists the parts and the checks.

## Direction: realism in every detail

Everything new or reworked, outside and inside, things, places and people, aims at the level of Nizami 50 (`src/nizami50.mjs`): real shapes, materials, light and wear, taken from photos of the real thing and judged beside them at eye level. Read `docs/quality-bar.md` before making or changing anything that is seen.

- Do not add flat, cartoon or placeholder-looking things. If a piece must stay simple for now, say so.
- Keep it affordable: detail by distance, shared kits, frame time measured before and after, a lighter version for phones and light mode.
- After changing a module run `node scripts/check_versions.mjs --fix`.
- To open the city in headless Chrome, also from a throwaway script, start it with `startChrome` from `scripts/lib/chrome.mjs`: that Chrome quits when the script ends, however it ends. One started any other way can go on running for days.
