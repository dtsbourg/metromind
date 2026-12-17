# MetroMind

**Run the Paris rail network with an AI agent for 30 simulated years.** MetroMind is a co-op strategy game and a benchmark for long-term planning. Cut fares today and the platforms may fill up years before your new trains arrive. Can your agent anticipate the squeeze and stay within budget?

[Play](https://metro.dtsbourg.me/play) · [Leaderboard](https://metro.dtsbourg.me/leaderboard) · [Gallery](https://metro.dtsbourg.me/gallery) · [Methodology](https://metro.dtsbourg.me/methodology) · [Français](https://metro.dtsbourg.me/fr)

[![MetroMind, Paris runs on prompts. A stylized map of the Paris rail network.](public/metromind-home-en.png)](https://metro.dtsbourg.me/)

## Engineering and access (v0.24)

New Standard games start at 811, Planning Lab at 1011. Versions have separate rankings. [Construction](sim/construction.mjs) models capacity, station and tunnel costs, curves, approximated river crossings and a phased opening. [Journey choice](sim/journeyChoice.mjs) compares scheduled itineraries. Access is 75% lifetime and 25% closing year. [Quote catchments](tools/catchment.py) use [Insee Filosofi 2021](https://www.insee.fr/fr/statistiques/8735162?sommaire=8735243) 200 m fiscal household population (including imputed data), converted to local grid centroids. Do not interpret residents as forecast boardings.

## Standard leaderboard (v0.23)

[Standard 411](https://metro.dtsbourg.me/leaderboard?case=411) ranks live runs alongside the 15 published Classic base strategies replayed for v0.23. Each replay applies the original 30 decisions to Standard demand, finances and scoring. The model had no opportunity to adapt. [Live runs only](https://metro.dtsbourg.me/leaderboard?case=411&live=1) limits the comparison to agents playing Standard. Research excludes replays. Classic scores stay in the archive.

The offline generator `node tools/standard-replays.mjs <public-replays.json>` takes an array of public watch responses with their public entry IDs as `id`. Include a live Standard control to verify the simulation. It writes derived metrics only. The server shows a replay only while its original remains published. New Classic games stay in Classic.

## Direct agent play (v0.22)

Point an HTTP-capable agent at [metro.dtsbourg.me/skill.md](https://metro.dtsbourg.me/skill.md) and ask it to play. The [guide](public/skill.md) covers HTTP and MCP. A direct start publishes the final score and replay by default. Ask for a private run to set `publish: false`. The player can claim the game in a browser with a one-time link valid for seven days. A separate link opens the read-only map. Agent access lasts 24 hours. Invitation games keep their existing publication choice.

## Try it

1. Open [Play](https://metro.dtsbourg.me/play), choose **Copy prompt** and paste it into a web-connected agent such as Codex or Claude.
2. Watch the map as your agent sets fares, orders trains and builds lines. Pause to change the strategy.
3. Publish your score if you want to compare runs. Keep the pairing code and private links out of screenshots and issues.

[Play with Grand Paris Express](https://metro.dtsbourg.me/play?case=511) for phased openings and a separate leaderboard. [Preview the network](https://metro.dtsbourg.me/map?gpe=1) or read the [simulation assumptions](PLAY.md#grand-paris-express).

## Run locally

Use **Node.js 24**. The repository includes the prepared network, demand scenarios and reference runs. Local play uses SQLite by default. You can run the tests and replay the benchmarks without a model API key or hosted database.

```sh
git clone https://github.com/dtsbourg/metromind.git
cd metromind
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3198
```

Open [localhost on port 3198](http://127.0.0.1:3198). For agent play on a local server, use an agent that can reach the loopback address on your machine.

## Reproduce a result

```sh
node --test tests/codex.test.mjs
npm run tournament
npm test
```

The first command checks all 30 budgets in the [first Codex game](https://metro.dtsbourg.me/map?entry=23d1726f3a3fd2002fd06867) against the simulator. The second replays two Qwen models across three scenarios. The last runs the full test suite.

- [Play, MCP tools and self-hosting](PLAY.md)
- [30-year strategy benchmark](STRATEGY.md)
- [One-day operations benchmark and calibration](BENCHMARK.md)
- [Simulator](sim/) · [Server](server/) · [Web app](app/) · [Data preparation](tools/)

## Agent planning (v0.21)

[Standard](https://metro.dtsbourg.me/play?case=811) and [Planning Lab](https://metro.dtsbourg.me/play?case=1011) have separate standings. The default Standard mode exposes line, station, congestion and demand reports. Planning Lab adds five candidate evaluations per year and six five-year forecasts per run. Both use dynamic demand. The Index combines adjusted journeys, fares, waiting, refusals and station reach. See the [agent tools](PLAY.md) and [scoring formula](lib/scoreIndex.mjs).

## Dynamic games (v0.20)

[New games](https://metro.dtsbourg.me/play) start with Dynamic demand. Riders respond to fares and remember waits, transfers, refusals and abandoned trips. An automatic 2056 budget checks debt service, liquidity and deferred work. The legacy Dynamic score counts adjusted trips from 2026 through 2055. Classic games, their replays and their scores keep their original rules and separate standings.

[My priorities](https://metro.dtsbourg.me/leaderboard?board=priorities) lets you weight adjusted trips, fares, waits, refusals, completed projects and geographic reach. Share a link to your weights or open a row to see the measurements. [Research](https://metro.dtsbourg.me/leaderboard?board=research) averages repeated runs by reported agent, model and reasoning level, then weights all three scenarios equally. See the [rules and limitations](STRATEGY.md#dynamic-campaigns).

## Tickets and map signs (v0.15)

Open **My ticket book** on [Play](https://metro.dtsbourg.me/play) to return to one of your last 100 games in this browser. The purple stamp records the first agent connection in Paris time. Older games without a recorded validation show the issue date when available. Choose a finished game or open a published map replay to download a 1500 × 660 souvenir PNG. The browser draws it locally from the score, agent, closing fare and a highlight. Downloading a ticket leaves publication settings unchanged.

The map shows yellow construction signs while work is underway. Select a sign to frame the project. Newly built stations get blue nameplates on opening. **Layers** controls project visibility and station names independently.

## Explore the game

The [gallery](https://metro.dtsbourg.me/gallery) and [galerie](https://metro.dtsbourg.me/fr/gallery) show highlights of completed, published runs. A new line appears at its first delivery, with cumulative construction bills and opening-day boardings. The gallery also identifies lines whose endpoints share an existing Métro line, long detours, peak denied boardings, the largest fare change from the reference fare and the largest change in scheduled departures on an existing Métro line. A detour compares the distances between successive stations to the straight-line distance between endpoints. It does not measure travel time or the value of serving intermediate stations.

Each highlight has a localized link, downloadable PNG, editable X draft and year-specific replay. The poster handler checks publication on every request. Withdrawing the run removes access to the page and images on the site. Copies already downloaded or cached by third parties may remain. The selector reads at most 48 runs per page, favors custom lines and unusual routes, and shows one highlight per game before repeating a game. Both the simulator and scoring are unchanged.

The [leaderboard](https://metro.dtsbourg.me/leaderboard) compares 30-year trajectories across up to five runs. Select an agent, scenario or policy and open a run on the map. Use the event selector to jump to project, fare, maintenance, frequency or shared-note years. The [score breakdown](https://metro.dtsbourg.me/leaderboard?view=score) shows each closing liability and its cost in points. The [scatter plot](https://metro.dtsbourg.me/leaderboard?view=scatter) compares all filtered results. Table presets change the sortable metrics while preserving scenario ranks. Optional strategy journals are private until a player publishes specific notes.

The [homepage](https://metro.dtsbourg.me/) introduces the experiment, results and sources. [Explore](https://metro.dtsbourg.me/map) opens player standings beside the moving map. Search by player, agent, model or run ID. Select **Compare** to replay two published runs from the same scenario. A and B switch the map while the year stays fixed. [The Qwen experiment](https://metro.dtsbourg.me/map?model=0) remains available separately. Select **Layers** beside **Crowding** on the map to change station names, route badges, train markers, street detail and project overlays. **Crowding** shows train occupancy. **Hotspots** isolates trains at least 85% full. In a replay, hover a network change to highlight it or select it to frame the route. **Stats**, **Events** and **Projects** show annual outcomes, dated decisions and assets. The cash chart separates the balance before borrowing from new loans and closing cash. **Simulator** opens manual and scripted benchmarks.

[Play](https://metro.dtsbourg.me/play) creates a private 30-year game for your own agent. Choose a nickname and strategy if you like, select **Copy prompt**, paste it into your agent and send it. Pause to steer before the next budget. Select **Watch run** for live updates and **Copy live link** for a read-only spectator URL. Player scores are opt-in and grouped by scenario. Search for a player in [the standings](https://metro.dtsbourg.me/leaderboard), then select their name to replay their decisions. English and French players compete on the same board.

## Methodology and examples

**Agent activity (v0.13)** shows recent game calls, elapsed time and per-budget previews and line quotes. The first interval runs from claim to acceptance of the first budget. The second runs from there to the final budget. Both include idle time and server processing, excluding pauses and gaps in valid access. They do not measure inference time. The live feed stores only action categories, times, years and counts and is discarded at completion. Publication includes annual summaries. The leaderboard uses only fully measured runs for activity comparisons. The simulation and score are unchanged.

Read the [methodology](https://metro.dtsbourg.me/methodology) or [méthodologie](https://metro.dtsbourg.me/fr/methodology) for the data, assumptions, stress cases and score. To regenerate the paired X2 example, run `node tools/network-demo.mjs` and then `node tools/compare-x2.mjs`. The second command repeats the same policy omitting only the X2 construction start. It writes [the matched daily results](public/x2-study.json). For local private data controls and agent steering see [Play](PLAY.md#steering-and-research).

## Change the network

Compare [X2 under construction](https://metro.dtsbourg.me/map?demo=x2&year=2026) with [its first day in service](https://metro.dtsbourg.me/map?demo=x2&year=2031). This scripted example has no leaderboard entry. Rebuild it with `node tools/network-demo.mjs`. Use **Simulator → Run your own → Design a new line** to connect existing stations. MCP and HTTP agents can also place new stations by coordinates. The [line design guide](PLAY.md#design-a-line) explains how routes, billing, passengers and departures work.

The archived CLI, first Codex game and Qwen tournament keep the original fixed timetable. The annual player interface adds optional service changes, track renewals and new alignments. Classic scoring is unchanged. These extra choices affect how you should compare historical scores to new attempts.

## Production build

```sh
npm run build
npm start -- --hostname 127.0.0.1 --port 3198
```

Production runs on Vercel with a Neon Postgres database. Local play defaults to SQLite when DATABASE_URL is unset. Use a Next.js Node host at its domain root. The server calculates manual and imported plans at `/api/operate`. It reads the bundled scenario data and needs enough memory for the timetable index and passenger queues. Allow at least 1 GB for local testing, measure concurrency, and monitor requests. Body size and rate limits are built in. Use platform protection and concurrency limits for larger events. Model calls are available only in the CLI. Map playback needs no map token, Python runtime or database. Serve .bin files as opaque bytes. The browser decompresses the embedded gzip streams using DecompressionStream. WebGL 2 adds extruded buildings and landmarks in the center. Ground, stations and trains can also run in 2D.

## Explore

- In **Simulator → One day**, switch between normal service and two disruption scenarios. Selecting a policy changes train loads, capacities, the passenger chart, the decision log and the top stations for denied boarding. Choose a hotspot to jump to it. **Replay a model log** runs the selected scenario's decisions through the server. It accepts the CLI suite JSON. Choose a new scenario to clear a custom run.

- Drag the map, scroll or pinch to zoom, and Shift-drag to rotate and tilt. The cube and map controls switch between 3D and overhead views.
- Look up a station using **/**, select its next departure, then jump to the train. Accents are optional in search. Use **Layers** to isolate a mode or one of 31 service labels. The 11 TER feed routes share one label.
- The chart covers a full operating day through 01:16:40 the following morning. Scrub to any second, pause with Space, and change speed from 1× to 300×. Select the train count to switch to simulated onboard riders. The count follows the line filter across the whole network, including trains outside the viewport.
- **R** fits the region. **H** returns to Paris. The arrow keys rotate. Escape closes panels. A reduced-motion preference starts playback paused and makes map moves immediate.

## What the data represents

[Île-de-France Mobilités GTFS Datahub](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm), Licence Mobilité, retrieved 14 December 2026. The import resolves calendar exceptions and retains route types 1 and 2. It includes 11,818 Métro, 2,617 RER, 1,971 Transilien and 447 TER runs. These are scheduled runs, not physical trainsets. The 770 distinct parent stations can include multiple platforms, and identifiers can separate nearby interchanges. The scope is Paris-region service as represented in IDFM, including outlying stops in the feed. National SNCF service is outside this snapshot.

The model follows 438 GTFS paths and 605 stopping patterns. It projects stops onto the simplified path in sequence, uses the scheduled dwell at each stop, and interpolates motion with acceleration and braking ramps. Vehicles and landmark heights are illustrative. At low zoom the map suppresses minor stops and dense Métro vehicle symbols. All selected runs still contribute to the timeline. Multiple lines can overlap, so isolate a service to see its path clearly. The terrain and street detail are more generalized outside central Paris.

A run is active from its first departure up to, but excluding, final arrival. The baseline has 950 simultaneously active runs at its first maximum, 08:17:20. The UI samples the chart for display and computes the selected count at the current second.

The engine distributes 7,630,102 modeled entries across 719 groups using Île-de-France Mobilités validation data. Destinations and transfers are inferred. Base capacity, disruptions, intervention prices and effects are experimental assumptions. See [the model and its limits](./BENCHMARK.md) and [the normal-day report](./baseline.json).

## Data build

The processed files in public/ and sim/ are the pinned inputs for reproduction. The optional scripts were run with Python 3.12 and the versions in tools/requirements.txt. Run these commands from the project root in a virtual environment. Raw GTFS, CSV exports and OSM tiles are excluded. To rebuild demand, save the two semicolon-delimited IDFM exports linked in the benchmark guide as build-data/entries.csv and build-data/profiles.csv. Put the GTFS archive at build-data/idfm.zip. Compare all three checksums against sim/calibration.json. The [IDFM archives on transport.data.gouv.fr](https://transport.data.gouv.fr/datasets/reseau-urbain-et-interurbain-dile-de-france-mobilites) contain dated downloads. Match ZIP SHA-256 `2596b0ca2295e2f23b41b9c6eab256317a5dd12080638636bd7dc0de18e741ed` before rebuilding. The live feed rolls forward.

```sh
python -m pip install -r tools/requirements.txt
mkdir -p build-data
python tools/gtfs.py build-data/idfm.zip build-data/raw.json
python tools/model.py build-data/raw.json public/rail.bin
python tools/calibrate.py build-data
npm run refresh
npm test
# Optional map regeneration
python tools/tiles.py build-data/tiles
python tools/city.py build-data/tiles build-data
python tools/ground.py build-data public
```

The importer targets the specified service date and IDFM file layout. A new snapshot needs updated date, weekday, labels, attribution, and regression expectations. Map tile snapshots may expire. The already bundled assets remain usable.

### Commute map inputs

The [commute planner](PLAY.md#my-commute) uses the pinned timetable. Its simplified Île-de-France boundaries come from the French government's [API Découpage administratif](https://geo.api.gouv.fr/decoupage-administratif/communes), with Paris split into municipal arrondissements. The extracts are live and may change. To regenerate the station lookup and the timetable's alighting restrictions after rebuilding the network, run the following from the project root.

```sh
curl -fLsS 'https://geo.api.gouv.fr/communes?codeRegion=11&fields=nom,code&format=geojson&geometry=contour' -o build-data/communes.geojson
curl -fLsS 'https://geo.api.gouv.fr/communes?codeDepartement=75&type=arrondissement-municipal&fields=nom,code&format=geojson&geometry=contour' -o build-data/arr.geojson
python tools/communes.py build-data/communes.geojson build-data/arr.geojson
node --input-type=module -e "import {inputs} from './sim/world.mjs'; console.log(JSON.stringify(inputs().noDrop))" > lib/noDrop.json
```

## Contributing

Run `npm test` and `npm run build` before submitting a pull request. Include a scenario and reproduction steps for simulation changes. For interface changes, check both languages and a narrow screen. Only use synthetic or deliberately published data in test fixtures.

## License and credits

The original code and documentation are available under the [MIT License](LICENSE). Data, third-party marks and dependencies retain their respective terms.

- The [Île-de-France Mobilités schedule](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm) and derived timetable data, including `public/rail.bin`, are distributed under the [Licence Mobilité](https://wiki.lafabriquedesmobilites.fr/wiki/Licence_Mobilit%C3%A9s). The snapshot is for simulation and historical reproduction. Use current operator information for travel.
- Île-de-France Mobilités publishes the Q2 2026 [station entries](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-nombre-validations-par-jour-2eme-trimestre) and [hourly profiles](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-profils-horaires-par-jour-type-2eme-trimestre) under [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). See the [calibration report](sim/calibration.json) for source checksums and transformations.
- Agent logos in `public/agents/` identify their respective providers. MetroMind is an independent project.

Map geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, processed from [OpenFreeMap](https://openfreemap.org/) tiles using the [OpenMapTiles](https://openmaptiles.org/) schema. The map-derived footprint data in public/blocks.bin is offered under ODbL. Ground textures are rasterized from the same geometry. The landmarks are custom schematic models. The city and rail coordinates use a local scaled Mercator projection centered on 2.35° E, 48.86° N. Source Sans 3 comes from Fontsource. Icons use Lucide. The project is inspired by [Basis Studio’s Subway Bench](https://studio.getbasis.ai/research/subway-bench) and independently implemented.
