# People

The people in the streets (`src/people.mjs`, `src/peopleCore.mjs`) are made here, in Blender without its window (made with 5.3).

- **Body**: MakeHuman's base mesh, shape targets and rig weights, [CC0 1.0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) (its assets licence). Not kept in this repository: take `makehuman/data` from its GitHub and point `MH` at it.
- **Everything else is ours**: clothes cut from the base mesh and draped by a cloth simulation, hair, painted faces, shoes, the walk.

```sh
export MH=/path/to/makehuman/data PEOPLE=/path/to/a/work/folder
blender -b -P scripts/people/drape.py -- man   # body, clothes draped: $PEOPLE/man.npz (half a minute)
blender -b -P scripts/people/pack.py -- man    # $PEOPLE/man.person, man.png (the face)
```

Then `node scripts/people/squeeze.mjs $PEOPLE/man.person` writes `man.bin` (loaded with the page) and `man.near.bin` (full detail, loaded when someone comes close) in `data/models/people`. `man.png`, turned upside down (texture rows from the bottom), goes there as `man.webp`. Raise their `?v=` in `index.html`; a new person's name goes in the `people` list there too.

| File | What it does |
|---|---|
| `cast.py` | who there is: build, age, height, clothes, hair, what they carry |
| `body.py` | shapes a person, 25 bones, stands them up |
| `dress.py`, `drape.py` | cuts and drapes the clothes |
| `head.py`, `hairs.py` | face colours, hairline, hair |
| `look.py` | test pictures |
| `pack.py` | three levels of detail (15,000, 2,200 and 400 triangles), shading in the folds, one file |
