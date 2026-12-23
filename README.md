# Emberfling

A 3D physics adventure for the browser, by Opera Studio. Fling living embers, topple frozen forts and rescue Aurelle, princess of the dawn birds, from Skarn, the Winter Maw.

**Play:** https://the-ml-hero.github.io/EmberFling/

![Skarn in front of the eclipse](cover.jpg)

- 20 levels across four worlds, with cutscenes and two boss fights
- Kill cam replays you can save as video
- Works on phones and computers, and offline after the first visit

## Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step.

| File | What it holds |
|---|---|
| `sim.js` | Physics, damage, bosses |
| `levels.js` | Level layouts |
| `story.js` | Cutscene scripts and cameras |
| `art.js`, `fx.js` | Models, materials, particles, post-processing |
| `audio.js` | Synthesised sound and music |
| `map.js` | The rune map level select |
| `splash.js` | Studio intro |
| `game.js` | Game loop, camera, input, menus |

After an update, raise the number in `emberfling-5` at the top of `sw.js`.

Third-party licences are in `LICENSES.txt`.
