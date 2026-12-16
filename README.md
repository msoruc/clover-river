# Clover River Highlands 8

Game creators · **msoruc** and **Betul**

Open **Settings & controls → Credits** for the [third-party assets, recordings, music and licenses](CREDITS.txt).

**[Play Clover River online](https://clover-river.adorableclematis2.chatgpt.site)**

An offline 3D mowing game for Mac and the browser. Start on the village green with the Clover Classic, a free Clover Push and **$2,000**. Spend it in the workshop, or save it for a new mower. Sell your clippings at the yellow grass market to earn more.

![The Clover Classic on the village green, facing the market](docs/clover-village.jpg)

## Play

Open the [browser game](https://clover-river.adorableclematis2.chatgpt.site) in a WebGL browser. No account or installation is needed. Use WASD with a keyboard or the steering buttons and pedals on a touch screen. Each browser saves locally, with separate slots for the campaign and Free Play. The web, Mac and downloaded HTML editions have independent saves.

For offline play, download a build from [Releases](https://github.com/msoruc/clover-river/releases/latest). Extract **Clover-River-Mac.zip** for the standalone Apple silicon app, or **Clover-River-Offline.zip** to open the game in a WebGL browser. The app uses an ad hoc signature and is not notarized. If your Mac blocks the app, the HTML game is also playable offline.

Your progress is stored locally. Reopen the same edition in the same browser or app to continue. Clearing browser data clears both of that browser's saves.

## Free Play

Choose **Free Play** beside the campaign button. The entire valley is open, with all ten stock mowers available at the dealership. Free Play has its own money, machines, upgrades and mowing progress. There are no stage targets.

Set **Asset density** in 1% steps, or use one of the five presets. The preview shows the layout before you drive.

- **0%** leaves a continuous lawn across all six hills. Sell clippings anywhere with **E**. If there are no markets, a full hopper sells automatically.
- **1–99%** adds groups of trees, rocks, landmarks, stars and markets. The river, road and bridges appear together at 50%.
- **100%** uses the complete campaign landscape without stage fences.

Press **P** or **Esc**, then choose **Edit asset density** to change the layout. Previously cut grass stays short. **Reset grass** restores the lawn and stars after confirmation and keeps your equipment and earnings. **Main menu** returns to the campaign selection.

![Free Play preview at 50% asset density](docs/free-play.jpg)

### Free Play damage

The slider also sets how much condition each distinct collision costs. At 0% there is no damage, at 50% a hit costs 2.5 points, and at 100% it costs 5 points. Holding the throttle against an obstacle counts once. Move clear to register another hit. Driving, boosting and mowing cause no wear in Free Play. Switching density preserves any existing damage. Repair your mower in the workshop.

## The campaign

The first seven stages open up one valley. Stages 8–14 each take you to a new map. Cut grass stays short when the weather changes, when a day passes and when you return to the game. At **95%**, the game automatically trims the remaining patches, awards the cash bonus and two stars, and opens the next stage. The dashboard shows how much grass you still need to cut to reach that target. Existing saves at or above 95% advance on load. If you finished Beacon Coast in an older version, choose **Continue** to begin Cup Final with your fleet, upgrades, stars and wallet intact. After Lantern Fair, you can explore the fair or start a new campaign with your equipment and earnings.

| Stage | Landscape | Clearing bonus |
| --- | --- | ---: |
| Clover Village | Cottages and a central green | $600 |
| Apple Row | Orchard lanes and crates | $1,400 |
| Mill Crossing | A turning windmill and three bridges | $2,800 |
| Hayfield Downs | Rolling fields and straw bales | $4,800 |
| Cedar Ridge | Wooded slopes and lookout towers | $7,200 |
| Alpine Pass | Six summits | $11,000 |
| Beacon Coast | Lighthouses and coastal meadows | $16,500 |
| Cup Final | Striped football pitch, stands and floodlights | $5,200 |
| Blossom Court | Flowering trees, lantern gates and pagodas | $8,200 |
| Painted Canyon | Sandstone mesas and cacti | $12,500 |
| Sunwheel Prairie | Turbines and rows of solar panels | $17,500 |
| Kestrel Airfield | Grass runway, planes and hangars | $23,500 |
| Kingfisher Keep | Castles, river crossings and stone circles | $31,200 |
| Lantern Fair | Turning Ferris wheels, stalls and tents | $43,000 |

## Driver

Press **J** to view the groundskeeper, drag to turn the character and scroll to zoom in. You can change your workwear, hair, hat, shades and colors. Choose **Save look** or **Buy & wear** to use your selection across the fleet.

The character uses a 16-bone Blender rig. Six animations cover standing, resting at the push handle, walking, driving straight and turning left or right. The game blends them with foot placement on slopes, a glance back when reversing a rider and a grip fitted to each machine. The Brook EV runs without a driver.

## New machines

![Walking the Clover Push across the Cup Final pitch](docs/clover-push.jpg)

Press **B** to visit the dealership. Select **Clover Push** (01 / 10) to walk behind a petrol rotary or **Dewline Twin** ($5,800) for electric drive assist. Both have compact fixed decks. The operator adjusts stride, lean and pace as you push, reverse, turn or climb. Sell your load first if it will not fit the smaller hopper.

**Hornet ZR** ($48,200) is a quick-turn rider. **Atlas Six** ($178,000) drives six wheels and carries a wide front deck. Both have folding wings. Each machine has its own upgrades, condition, paint and engine sound.

![Looking down the orchard lanes in Apple Row](docs/apple-row.jpg)

## Tree movement

Watch the tree crowns in a storm or bump a trunk on the village green. The trunk stays rooted as the canopy flexes and settles. A bump can shake loose leaves, blossom petals or snow. Oak and fir meshes share wind and contact animation across their three detail levels and shadow passes.

The game adapts the wind shader and damped contact response from [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) in `src/treeMotion.js`. Tree placement, collision boundaries and mowing progress are unchanged. See [Credits](CREDITS.txt) for the MIT license.

## Controls

| Keys | Action |
| --- | --- |
| WASD or arrows | Drive, steer and reverse |
| Shift / Space | Boost / brake |
| G | Find uncut grass |
| I / Tab | Hide dashboard / open map |
| C / drag / scroll / Q | Change camera / look around / zoom / reset view |
| F / E | Find a market / sell clippings |
| B / U / H | Dealership / upgrades / repairs |
| T / X / V | Fold the deck / switch to or from plow / drop snow |
| J / O / L | Driver / paint / lights |
| K / [ / ] / N | Radio power / previous station / next station / skip |
| P / M / R | Pause and settings / mute / return to village |

Press **P** or **Esc** to pause. Use the **Game**, **Audio**, **Controls** and **Credits** tabs. Under **Audio**, choose **Field** for individual engines, **Cab** for softer sound or **Original** for one lawnmower recording on every vehicle.

![Pause screen with field progress, world settings and workshop access](docs/pause.jpg)

## Build and test

Run these commands from the project folder with Python 3.10 or newer and Node.js 18 or newer installed.

```sh
python3 build.py
node tests/campaign.js
```

On macOS with the Xcode command line tools installed, run `python3 build.py --mac` to include an ad hoc signed app for the build machine's architecture. Builds go into `dist/`. The game uses bundled media, Three.js and native WebKit on the Mac. The Python build has no third-party package dependencies.

The module order is in `src/order.txt`. Stage boundaries, payouts and save handling are in `src/state.js`. Landscape and mowing logic live in `src/places.js`, `src/grass.js` and `src/play.js`. The field layout and menus are in `src/layout.js` and `src/menu.js`. The Free Play tests check all density steps, collisions, switching modes and save isolation. The campaign tests simulate a drive, save and reload, then seed near-complete cut maps to exercise every unlock and the final replay.

### Build the website

The public website uses the same game sources and clean starting profile. To export the site and preview it on your own computer, run the following commands from the repository root.

```sh
python3 web/build_web.py dist/site
python3 -m http.server 8431 --bind 127.0.0.1 --directory dist/site
```

Open `http://127.0.0.1:8431/` in a WebGL browser. Use a dedicated output directory. The exporter replaces generated media files there as their content hashes change. It writes the meshes, textures, engine samples and songs as separate files. Music loads on demand. Deploy the whole generated directory as one static site, including `credits.txt`.

## Releases and credits

Pushing a game or website change to `main` runs the release workflow. It tests the game, builds the website and verifies the media hashes before moving the `web-live` branch to the new build. The public site reads that branch on page load and keeps the same address and browser saves. Open sessions continue until reloaded. Previous hashed assets stay available to players already in the game. A failed build leaves the previous website in place.

Bump `VERSION` and update `RELEASE.md` for each downloadable game release. Successful release builds publish both ZIP files with checksums. See [the release notes](RELEASE.md).

This is a noncommercial game. [Credits and licenses](CREDITS.txt) list the models, field recordings, textures and music. The modified Simplicity model is licensed under CC BY-NC-SA 4.0. The adapted impact recording is CC BY-SA 3.0. Other assets retain their respective licenses. The generated score and ambient sounds are bundled for use in the game. Three.js is distributed under its [MIT license](vendor/LICENSE).
