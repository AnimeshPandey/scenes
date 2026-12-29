# Scenes

A living Indian courtyard pond garden for the browser and the desktop. Koi glide beneath swaying lily pads and a guava branch, six articulated watercolor Indian garden birds visit on your local clock, a resident ginger tabby naps on a sun-warmed sandstone slab, butterflies and a pond damselfly drift across marigolds and jasmine, and after dusk a terracotta diya lights up as fireflies appear.

Live at **[scenes.anmshpndy.com](https://scenes.anmshpndy.com/)** — zero build step, zero runtime dependencies, WCAG 2.2 AA accessible, and packaged for Wallpaper Engine, Lively Wallpaper, and Plash.

![Scenes daytime pond garden at 08:30 with swimming koi, lily pads, corner rocks, visiting birds, and a ginger cat on its stone](docs/screenshots/garden-day.png)

---

## Features

### 1. Living Koi Pond & Real-Time Water Surface
- **Articulated koi school** (`assets/pond.js`): Spine-animated koi swim continuously with smooth turning curves, pectoral fin feathering, depth-layered cast shadows, and subtle caustic shimmer across the pond floor.
- **Interactive feeding**: Tap or click anywhere on the water — or press `F`, `Enter`, or the **Feed** button — to drop food pellets that send expanding ripples across the surface and draw nearby koi upward.
- **WebGL2 water refraction** (`assets/water.js`): Real-time 2D shallow-water heightfield simulation in raw WebGL2 bends the koi and stones beneath expanding ripples, with an automatic Canvas 2D ring fallback when WebGL2 is unavailable.
- **Swaying overhead guava branch**: Soft wind sway moves the overhanging branch, leaves, blossoms, green guavas, and its water-projected shadow together, creating live dynamic perches for visiting birds.

### 2. Six Articulated Indian Garden Birds (Clock-Scheduled)
Every bird is rendered through an articulated multi-part watercolor engine (`assets/birds.js`) with continuous organic breathing, second-order spring squash-and-stretch, smooth horizontal turning foreshortening, burst-flap + spread-wing glide flight cadence, velocity-aligned banking, landing flare, and saccadic head glances (`assets/garden.js`):

| Species | Hindi | Scientific name | Active hours | Favorite perches & behaviors |
|---|---|---|---|---|
| **Red-vented bulbul** | बुलबुल | *Pycnonotus cafer* | All day | Guava branch, birdbath rim, hibiscus crest, lawn — sings & bathes |
| **Common myna** | मैना | *Acridotheres tristis* | Morning & afternoon | Courtyard lawn & birdbath — walks, pecks, and drinks |
| **House sparrow** | गौरैया | *Passer domesticus* | Morning & afternoon | Lawn & birdbath — 3-beat biomechanical hops, dust-fluff & preening |
| **Rose-ringed parakeet** | तोता | *Psittacula krameri* | Dawn & dusk | Overhanging guava branch — nibbles guavas & calls |
| **Oriental magpie-robin** | दहियर | *Copsychus saularis* | Dawn & dusk | Pond rocks, guava branch, birdbath, lawn — expressive tail-cock & dawn song |
| **Purple sunbird** | शकरखोरा | *Cinnyris asiaticus* | Morning & midday | Hibiscus blossoms — rapid hover-sipping nectar with iridescent sheen |

### 3. Resident Ginger Tabby Cat
- Curled on a sun-warmed courtyard sandstone slab (`assets/cat.js`) with asymmetric diaphragmatic breathing, slow tail swish with secondary lag, subtle ear flicks, and head tracking toward birds or movement.
- **Interactive petting**: Tap or click the cat to wake it into a happy arched-eye stretch (`^_^`) with spring purr-tremble and floating warm heart motes, unlocking the **Cat Friend** stamp.
- **Day & night cycle**: Sleeps peacefully through sunny hours (`z` motes rise gently) and stays alert after dark with dilated pupils and warm terracotta diya rim-light.

### 4. Grounded Courtyard Flora & Ambient Micro-Life
- **Botanical layers** (`assets/garden.js`): Multi-stem layered watercolor hibiscus shrub with coral buds and arching sword ferns, golden & saffron Indian marigolds (*genda*), white star jasmine (*mogra*), rose periwinkle (*sadabahar*), recessed mossy sandstone flagstones, clustered wet-rimmed shoreline boulders, a carved terracotta birdbath with bobbing petals, and a mossy terracotta pot accent.
- **Painterly grounding**: Every rock, stone, birdbath, diya, urn, shrub, bird, and cat uses dual-layer ground-hue cast shadows + tight contact ambient occlusion creases, warm bounce light, and foreground grass/clover tuck occlusion drawn over lower rims.
- **Micro-life**: Swaying dappled overhead canopy sunlight, drifting petals & golden pollen motes, painted butterflies that fly smoothly and perch/fan wings on courtyard flowers, an iridescent teal-sapphire pond damselfly skimming the water, and interactive birdbath ripples on tap.

### 5. Real-Time Day-to-Night Lighting, Diya & Fireflies
![Scenes night garden at 22:00 with lit terracotta diya flame, glowing fireflies, silver moonlight ripples, awake cat, and dark translucent dock](docs/screenshots/garden-night.png)

- **Continuous solar grading** (`assets/clock.js`): Smoothly shifts ambient color temperature, radial sky glow, and UI surface palette across **Dawn**, **Day**, **Dusk**, and **Night** based on your local clock.
- **After-dusk magic**: A hand-shaped terracotta **diya** lights automatically with a flickering golden flame and warm ambient pool; drifting **fireflies** pulse over the grass and hibiscus; silver **moonlight ripples** shimmer on the indigo water.

### 6. Garden Field Guide & Collectible Garden Stamps
![Garden Field Guide dialog showing painted watercolor portraits of all 6 species, Hindi and Latin names, visit counts, and active hours](docs/screenshots/field-guide.png)

- **Visitors tab**: Displays painted watercolor portraits of all 6 species (with English, Hindi, and Latin names, visit counts, last-seen time, and active schedule), persisted locally in `localStorage` so your garden remembers who visited while you were away.
- **6 Garden Stamps**: Earnable milestones — *First Visitor*, *Koi Keeper*, *Cat Friend*, *Dawn Chorus*, *Diya Light*, and *Full Flock* — tracked with a crisp progress bar and gentle non-intrusive toast captions.

### 7. Three Visual Looks & Interactive Sky Preview
![Look tab inside the Field Guide showing Natural, Tone, and Ink drawing styles, Live/Dawn/Day/Dusk/Night sky preview controls, and keyboard shortcuts](docs/screenshots/look-and-sky.png)

- **Three cohesive looks**: Switch live between **Natural** (warm natural-history gouache), **Tone** (quiet archival sepia wash), and **Ink** (crisp woodblock linework) — saved across sessions and bound to keys `1`, `2`, and `3`. The same looks sit in the top-right chips.
- **Light & sky preview**: Preview **Live**, **Dawn**, **Day**, **Dusk**, or **Night** instantly from the **Look** tab without leaving your session.

### 8. Responsive Across Every Screen Size & Accessible by Default
<p align="center">
  <img src="docs/screenshots/mobile-portrait.png" alt="Scenes responsive mobile portrait layout at 375x812 with rose-ringed parakeet, red-vented bulbul, common myna, koi, damselfly, butterflies, and sleeping cat clear of the bottom dock" width="320">
</p>

- **Pond controls**: Settings opens sliders for koi count, size, light, waves, and rain, plus Lilies and Petals toggles and Reset pond. A 25/5 focus timer, pond sound, and full screen sit with the look chips. Glide the pointer for rings, tap or double-tap to feed, and scroll to stir.
- **Zero-overlap adaptive layout**: Checked at `390×844` and a wide desktop. On a phone the timer moves under the look chips, the cat and corner rocks sit above the dock, and Settings, Feed, Visitors, and Pause stay clear of each other.
- **WCAG 2.2 AA accessible**: Verified with zero violations; features WAI-ARIA roving-tabindex tablist navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), semantic `<dialog>` modal with `Escape` and backdrop dismiss, polite live-region announcements, high-contrast surfaces in both day and night palettes, and automatic `prefers-reduced-motion` support.

### 9. 10-Room 3D Biological Motion & Weather Studio (`tools/motion-preview.html`)
![Scenes 3D 10-Room Live Biological Motion and Weather Studio showing koi pond, flying kingfisher, perched bulbul and calico cat on mossy stepping rocks, and caustic lighting](docs/screenshots/motion-studio.png)

An interactive studio sandbox showcasing the upcoming 10-room 3D WebP atlas collection (`assets/3d/`) and biological kinematics solvers (`assets/motion-rig.js`):
- **10 rooms**: Garden Koi Pond, Mountain Stream, Alpine Lake + Aurora, Coral Reef, Japanese Zen Courtyard, Coastal Tidepool, Rainforest Terrarium, Bioluminescent Lagoon, Monsoon Lotus Courtyard, and Sakura Koi Pavilion.
- **6 weather modes** (Clear, Sakura Petals, Monsoon Rain, Winter Snow, Autumn Leaves, Underwater Bubbles), **6 themes** (Gouache Plate, Woodblock Paper, Woven Linen, Cyanotype Blueprint, Layered Papercut, Midnight Starry), and **7 companions** (Calico Cat, Shiba Inu, Red Panda, River Otter, Red Fox Kit, Golden Corgi, Snow Persian).
- **8 biological solvers** in `assets/motion-rig.js`: multi-segment fish spine wave, pectoral fin feathering, articulated bird flight/hop rig, companion breathing/tail/paw rig, jellyfish bell pulsation, dragonfly hovering, wind & canopy gobo field, and weather particle physics.

---

## Controls & Keyboard Shortcuts

| Input | Action |
|---|---|
| Tap / click water | Feed the koi & create interactive water ripples |
| Tap / click cat | Pet the resident cat (stretches, purrs & floats hearts) |
| Tap / click birdbath | Create gentle water ripples & droplets |
| `F` or `Enter` | Feed the koi |
| `V` | Open or close the **Garden Field Guide** |
| `P` | Pause or resume animation |
| `1` / `2` / `3` | Switch look between **Natural**, **Tone**, and **Ink** |
| Double-tap water | Feed the koi again |
| Scroll | Stir the pond |
| `ArrowLeft` / `ArrowRight` / `Home` / `End` | Navigate Field Guide tabs |
| `Escape` | Close Field Guide or Settings |

---

## Run Locally & Query Parameters

No build step is required. Serve the repository directory with any static server:

```bash
python3 -m http.server 8765
```

Open **http://localhost:8765/**. Useful URL query switches:

- `?time=18:40` — pin the garden clock to any hour (`06:05` dawn, `08:30` morning, `18:15` dusk, `22:00` night).
- `?speed=60` — run the 24-hour cycle sixty times faster.
- `?wallpaper` — hide HUD chrome and dock buttons (used by desktop wallpaper packages).
- `?fps=60` — override the frame rate cap (default `30` FPS for calm desktop battery efficiency).
- `/lab.html` — inspect every bird in every pose and style.
- `/tools/motion-preview.html` — open the 10-room 3D Biological Motion & Weather Studio.

---

## Desktop Wallpapers

Run `sh scripts/package.sh` to generate lightweight (~287 KB) self-contained wallpaper archives in `download/`:

- **Wallpaper Engine (Windows)**: `download/scenes-wallpaper-engine.zip` (includes `project.json` with FPS, pause, and bird-name property listeners).
- **Lively Wallpaper (Windows)**: `download/scenes-lively.zip` (includes `LivelyInfo.json` & `LivelyProperties.json`).
- **Plash (macOS)**: Add `https://scenes.anmshpndy.com/?wallpaper` directly as a web wallpaper.

---

## Architecture & Verification

| Layer | Implementation | Notes |
|---|---|---|
| Pond & koi | Canvas 2D (`assets/pond.js`) | Spine-interpolated koi, lily pads, blossoms, pond rocks, caustics |
| Water ripples | Raw WebGL2 (`assets/water.js`) | Per-pixel shallow-water refraction with automatic 2D fallback |
| Garden, flora & ambient life | Canvas 2D (`assets/garden.js`) | Offscreen baked bank, grounded botanicals, spring bird kinematics, butterflies, damselfly, diya & fireflies |
| Articulated birds & cat | Canvas 2D (`assets/birds.js`, `assets/cat.js`) | Soft-patch watercolor engines with cohesive Plate / Tone / Ink look filters |
| Clock & sky | `assets/clock.js` + CSS blend layers | Zero-cost hourly sky grading with smooth transitions |
| 3D motion & atlases | `assets/motion-rig.js` + `assets/3d/` | 126 WebP atlases, 31 JSON manifests, 8 biological kinematics solvers |

Run the test & integrity suite (clock checks, 3D atlas manifest checks, and all 8 biological kinematics solvers):

```bash
node test/check.js
sh scripts/package.sh
```

---

## Licences

- **Code**: MIT ([LICENSE](LICENSE))
- **Arrangement, artwork & animation**: Reserved ([ART-LICENSE](ART-LICENSE))
- **Reference plates & source photos**: Public domain / CC0 (listed below)

## Reference Credits

Public-domain natural-history plates and photographs referenced for species proportions, plumage markings, and botanical details (original vector trace tools live in `tools/trace.py`):

| Subject | Reference | Licence |
|---|---|---|
| Red-vented bulbul | *Ixos haemorrhous*, W. E. Hitchcock, lithograph, Philadelphia 1858, [Wellcome Collection V0022216](https://wellcomecollection.org/works/zpqurxe2) | Public Domain Mark |
| Rose-ringed parakeet | *Palaeornis torquatus*, J. G. Keulemans, *Onze vogels in huis en tuin*, 1876 ([Commons](https://commons.wikimedia.org/wiki/File:Psittacula_krameri_1876.jpg)) | Public domain |
| Purple sunbird | *Cinnyris asiaticus*, J. G. Keulemans, Shelley's *Monograph of the Nectariniidae*, 1880 ([Commons](https://commons.wikimedia.org/wiki/File:Cinnyris_asiaticus_Keulemans.jpg)) | Public domain |
| House sparrow | *Passer domesticus*, J. G. Keulemans, 1876 ([Commons](https://commons.wikimedia.org/wiki/File:Passer_domesticus_1876.jpg)) | Public domain |
| Common myna | "Merle des Philippines", Buffon plate, Iconographia Zoologica, University of Amsterdam ([Commons](https://commons.wikimedia.org/wiki/File:Acridotheres_tristis_-_1700-1880_-_Print_-_Iconographia_Zoologica_-_Special_Collections_University_of_Amsterdam_-_UBA01_IZ15800047.tif)) | Public domain (PD-art, PD-old) |
| Oriental magpie-robin | Magpie-robin, Elizabeth Gwillim, Madras 1801, McGill Blacker-Wood collection ([Commons](https://commons.wikimedia.org/wiki/File:Magpie_robin_Gwillim.jpg)) | Public domain |
| Cat | "Orange Cat in Basket", Franxes, 2006 ([Commons](https://commons.wikimedia.org/wiki/File:Orange_Cat_in_Basket.jpg)) | Public domain |
| Hibiscus | Plate 158, Curtis's *Botanical Magazine* vol. 5, 1792 ([Commons](https://commons.wikimedia.org/wiki/File:The_Botanical_Magazine,_Plate_158_(Volume_5,_1792).png)) | Public domain |
