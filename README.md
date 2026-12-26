# Scenes

A hand-drawn living garden for the browser and the desktop. The first room is the pond garden: koi under lily pads, six Indian garden birds that visit on your clock, a resident cat, and a log of who came. Free at [scenes.anmshpndy.com](https://scenes.anmshpndy.com/).

## Run it locally

No build step. Serve the folder and open it:

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/. Useful switches:

- `?time=18:40` sets the garden's clock; `?speed=60` runs the day sixty times faster.
- `?wallpaper` hides the buttons, as the wallpaper packages do.
- `?fps=60` changes the frame cap (30 by default).
- `lab.html` shows every bird in every pose.

Check the clock logic with `node test/check.js`.

## How the room is drawn

| Layer | Tool | Why |
|---|---|---|
| Koi, pads, stones, birds, cat, bank | Canvas 2D | Hand-drawn shapes with painted gradients stay crisp at any size; nothing here is 3D |
| Water surface | Raw WebGL2 (`assets/water.js`) | Waves that bend the koi below need per-pixel work; 2D rings are the fallback |
| Time of day | CSS blend layers | One drawing graded per hour costs no script per frame |
| three.js, baked maps | Not used in this room | No 3D forms to light here; kept for later rooms |

## Licences

Code: MIT ([LICENSE](LICENSE)). Drawings and animation: reserved ([ART-LICENSE](ART-LICENSE)).

## Wallpapers

`scripts/package.sh` builds `download/scenes-wallpaper-engine.zip` and `download/scenes-lively.zip` (the site files with the buttons hidden, plus each host's manifest). Wallpaper Engine passes its frame cap and pause to the page; Lively sends its own settings. On a Mac, Plash runs the site itself: add `https://scenes.anmshpndy.com/?wallpaper`. Every package links back to the site.
