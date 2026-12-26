# Scenes

A living garden for the browser and the desktop. The first room is the pond garden: koi under lily pads, six Indian garden birds that visit on your clock, a resident cat, and a log of who came. Free at [scenes.anmshpndy.com](https://scenes.anmshpndy.com/).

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
| Birds, cat, hibiscus | Canvas 2D paths traced from real references (`tools/trace.py`) | Likeness comes from public-domain plates and free-licence photos: each is cut out, clustered into colour layers and tone bands, and traced to Path2D (about 6 KB gzipped a bird). One trace draws three looks: Plate, Tone and Ink |
| Koi, pads, stones, bank | Canvas 2D | Simple shapes with painted gradients stay crisp at any size; nothing here is 3D |
| Water surface | Raw WebGL2 (`assets/water.js`) | Waves that bend the koi below need per-pixel work; 2D rings are the fallback |
| Time of day | CSS blend layers | One drawing graded per hour costs no script per frame |
| three.js, baked maps | Not used in this room | No 3D forms to light here; kept for later rooms |

## Licences

Code: MIT ([LICENSE](LICENSE)). The tracing, arrangement and animation: reserved ([ART-LICENSE](ART-LICENSE)). The source paintings and photos below are public domain or CC0 and stay free for anyone.

## Credits

Each traced subject and the reference it was traced from. To retrace one: `python3 tools/trace.py <refs-dir> <id>`.

| Subject | Reference | Licence |
|---|---|---|
| Red-vented bulbul | *Ixos haemorrhous*, W. E. Hitchcock, lithograph, Philadelphia 1858, [Wellcome Collection V0022216](https://wellcomecollection.org/works/zpqurxe2) | Public Domain Mark |
| Rose-ringed parakeet | *Palaeornis torquatus*, J. G. Keulemans, *Onze vogels in huis en tuin*, 1876 ([Commons](https://commons.wikimedia.org/wiki/File:Psittacula_krameri_1876.jpg)) | Public domain |
| Purple sunbird | *Cinnyris asiaticus*, J. G. Keulemans, Shelley's *Monograph of the Nectariniidae*, 1880 ([Commons](https://commons.wikimedia.org/wiki/File:Cinnyris_asiaticus_Keulemans.jpg)) | Public domain |
| House sparrow | *Passer domesticus*, J. G. Keulemans, 1876 ([Commons](https://commons.wikimedia.org/wiki/File:Passer_domesticus_1876.jpg)) | Public domain |
| Common myna | "Merle des Philippines", Buffon plate, Iconographia Zoologica, University of Amsterdam ([Commons](https://commons.wikimedia.org/wiki/File:Acridotheres_tristis_-_1700-1880_-_Print_-_Iconographia_Zoologica_-_Special_Collections_University_of_Amsterdam_-_UBA01_IZ15800047.tif)) | Public domain (PD-art, PD-old) |
| Oriental magpie-robin | Magpie-robin, Elizabeth Gwillim, Madras 1801, McGill Blacker-Wood collection ([Commons](https://commons.wikimedia.org/wiki/File:Magpie_robin_Gwillim.jpg)) | Public domain |
| Cat | "Orange Cat in Basket", Franxes, 2006 ([Commons](https://commons.wikimedia.org/wiki/File:Orange_Cat_in_Basket.jpg)) | Public domain (released by the photographer) |
| Hibiscus | Plate 158, Curtis's *Botanical Magazine* vol. 5, 1792 ([Commons](https://commons.wikimedia.org/wiki/File:The_Botanical_Magazine,_Plate_158_(Volume_5,_1792).png)) | Public domain |


## Wallpapers

`scripts/package.sh` builds `download/scenes-wallpaper-engine.zip` and `download/scenes-lively.zip` (the site files with the buttons hidden, plus each host's manifest). Wallpaper Engine passes its frame cap and pause to the page; Lively sends its own settings. On a Mac, Plash runs the site itself: add `https://scenes.anmshpndy.com/?wallpaper`. Every package links back to the site.
