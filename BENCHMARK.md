# MetroMind · One-day operations · V0.3

**Can an operator improve passenger journeys with €900,000 and four chances to act?** Each episode covers one operating day across the Métro, RER, Transilien and the TER services in the Paris regional feed. This is an independent experiment inspired by [Basis Subway Bench](https://studio.getbasis.ai/research/subway-bench). The separate [30-year campaign](./STRATEGY.md) manages fares, renewal, financing and investment. The daily intervention budget is independent.

## First comparison

These are deterministic scripted policies. The table shows daily means across the three pinned cases, with counts rounded to whole units. Each policy sees the same forecast and available actions as a model.

| Policy | Mean score | Completed | Riders denied ≥1 time | Queue hours | Walk hours | Spend |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Staff at the top three hubs every window | 6,113,797.56 | 7,517,200 | 157,730 | 779,907 | 623,495 | €420,000 |
| Adaptive allocation | 6,108,103.15 | 7,517,101 | 103,446 | 772,815 | 636,184 | €899,387 |
| Reserve capacity first | 6,080,723.80 | 7,517,057 | 119,892 | 773,187 | 663,147 | €772,860 |
| No intervention | 6,075,149.85 | 7,517,050 | 156,863 | 778,754 | 663,146 | €0 |

**The choice of objective matters.** Staffing wins the score because of the assumed walk reduction at busy hubs. It also increases denials slightly against no intervention. Adaptive has 54,284 fewer denied riders per day than staffing alone. Inspect these outcomes separately before interpreting a ranking. The three scenarios are a small development suite, with public seeds and no statistical claim about model quality.

## Operator contract

Each scenario resets the budget to €900,000. Scheduled service is prepaid. Spend carries across four windows in Paris time, 04–10, 10–16, 16–20 and 20–04. Before each decision the operator receives the remaining balance, active leases, the current capacity incident, the prior window's plan and outcomes, planned boardings by line, train starts, nominal capacities, the 15 busiest planned transfer groups and exact prices. Boardings and transfers in the forecast are intended legs attributed to the original entry window. Actual events can occur later. The model sees the immediately preceding window, with no separate conversation history.

| Action | Limit per window | Effect | Price in euros |
| --- | ---: | --- | ---: |
| Reserve a line | 3 lines | +20% of nominal capacity on runs starting this window | Mode base + 260 × current starts |
| Lease for a line | 1 line | +15% of nominal capacity from the next window through close | Twice the mode base + 120 × later starts |
| Staff a hub | 3 hubs | −30% on transfers beginning here this window, minimum 60 seconds | 35,000 per hub |
| Pass | — | Keep cash for later | 0 |

Mode bases are €20,000 for Métro, €45,000 for RER, €28,000 for Transilien and €19,000 for TER. Each line can receive one lease per day. Capacity modifiers add and the resulting places round down. A train keeps its assigned capacity to its terminal. These interventions change capacity or walking time on the existing schedule. They do not add departures. All costs, limits, capacity values and effects are experimental parameters.

| Scenario | 04–10 | 10–16 | 16–20 | 20–04 |
| --- | --- | --- | --- | --- |
| 11 | Normal | Normal | Normal | Normal |
| 29 | RER B | Métro 4 | RER A | RER D |
| 47 | Métro 13 | RER C | Métro 1 | RER E |

Each listed line loses 25% of nominal capacity on new runs in that window. Each seed also changes destinations and entry times within the fixed station-hour totals. Compare policies **within** each seed. The difference between two seeds combines incident and demand effects.

Nominal capacities in riders per run are Métro 620, with 720 for 1 and 4, 350 for 3bis and 7bis, and 1,000 for 14. RER A through E use 2,500, 1,700, 1,600, 1,860 and 1,600 respectively. Transilien uses 1,150 and TER uses 650. Actual rolling stock varies.

**Score = completed journeys − (queue seconds + transfer walk seconds) / 3,600.** A completion counts once, including trips with several transfers. Waiting includes abandoned journeys. Walk time is charged at alighting and waiting at boarding or timeout. Denial, onboard time and spending have no additional explicit point penalty. The budget is a hard constraint. The leaderboard uses the unweighted mean of three unrounded daily scores and rounds the result to two decimals.

## Run a model

Use Node.js 24 in the project root. No npm install is needed for these commands.

```sh
npm test
npm run bench
npm run rank
npm run bench -- replay sim/adaptive.json
node sim/bench.mjs play 11
```

The last command is interactive. Read one JSON line containing the rules, observation and quotes. Return one JSON line per window, for example

```json
{"actions":["reserve:B"],"reason":"Cover morning crowding on RER B.","expected_effect":"Raise nominal capacity by 340 places per new run."}
```

Use only quoted IDs. Passing uses an empty actions array. Each response must have exactly the three fields shown, with nonempty text up to 1,000 characters per text field. An invalid action, duplicate, excess resource use or overspend rejects the entire window plan before any funds are spent. The runner allows one correction. A second rejection makes the suite unscorable. Decision text is logged, with no score for the prose.

For an OpenAI-compatible Chat Completions endpoint, configure BENCH_BASE_URL as the API root including the version prefix and BENCH_API_KEY via your environment. The default base is https://api.openai.com/v1/. Remote endpoints require HTTPS and an explicit key. Only set a key for an endpoint you trust. Loopback endpoints can run without one. The CLI sends the task, aggregate forecasts and previous outcomes, and receives plain JSON in message content. A suite uses 12 to 24 calls, each with a 2,048 completion token limit and a two-minute timeout. Provider defaults govern sampling and may vary. Provider charges are separate from the fictional operating budget.

```sh
npm run bench -- model MODEL_ID
npm run rank -- runs/*.json
```

Replace MODEL_ID with the served identifier. Successful runs create a JSON log under runs/. Use `node sim/bench.mjs replay path/to/log.json` for one file. Ranking replays all four controls plus each supplied log, verifies prompt hashes, corrections, plans, ledgers, demand and summary, then displays one row per suite. These checks demonstrate consistency. They cannot authenticate a claimed provider identity. Archive exact model versions, endpoint settings and repeated trials separately for a formal evaluation. The local smoke test `node tests/adapter.mjs` creates a fixture log under runs/. Exclude that file from model comparisons.

On the map, choose **Benchmark → One day** and select the scenario before importing a model log. The server reruns the four plans in the selected case and ignores submitted scores. Selecting a different scenario clears that custom result. Full-suite verification belongs to the CLI. Manual play allows a human to inspect the scripted outcomes and is intended for exploration.

## Where the passengers come from

- **Entries.** [IDFM daily rail validations](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-nombre-validations-par-jour-2eme-trimestre) and [hourly profiles](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-profils-horaires-par-jour-type-2eme-trimestre), Q2 2026. The [IDFM documentation](https://eu.ftp.opendatasoft.com/stif/Validations/Documentation/Donnees_de_validation.pdf) defines these as entries from outside the system. It excludes exits and connections. A modeled journey starts at one validation, without any identity tracking.
- **Matching.** Average April 7 and 14, May 5, 12, 19 and 26, and June 2 and 9. Of 61,263,994 training validations, 219,252 tram or funicular validations and 3,896 unmatched validations were excluded. The retained volume was 99.636%. The importer joins on ID_ZDC with explicit corrections for Châtelet, Saint-Fargeau and Orly. It uses operator, network and stop codes for the hourly mix and treats blank counts as zero.
- **Time.** Normalize nonholiday weekday profiles (JOHV) over the day beginning at 04:00. Distribute counts with largest-remainder rounding to match each rounded daily station mean. Each draw reproduces all 7,630,102 entries across 719 of 770 groups. The other 51 have zero origin and destination weights. Service still runs through them. Outlying rail demand, particularly for TER, is therefore incomplete. Apply this representative day to the December 15 timetable. The underlying counts come from spring 2026.
- **Daily check.** Station-level WAPE is the sum of absolute errors divided by the sum of observed entries. Across three held-out Tuesdays it was **9.768%**. June 16 was 4.999%, June 23 was 17.756% and June 30 was 7.812%. The profile data covers the quarter. Only daily station totals were held out. This check says nothing about the accuracy of hourly counts, destinations, train occupancy, transfer shares or intervention effects.
- **Journeys.** Each cohort has at most 24 riders. Destination weight is attraction raised to 0.8 times exp(−travel minutes / 26). For 04–10 entries, attraction uses destination entries from 16–20. For 16–22, it uses 06–10. At other times it uses the daily total. Self and unreachable destinations get zero weight. The coefficients are assumptions.
- **Paths.** Directed shortest paths use eligible stop pairs, median scheduled ride duration, a wait estimate of 36,000 seconds divided by daily pair departures clamped to 60–1,800 seconds, and transfer walks. Transfers aggregate GTFS type 2 minimum times by directed group pair using the median with a 60-second floor. Of 431 observed pairs, 81 link different groups. The default within a group is 240 seconds. Routes are fixed before simulation. Riders do not reroute after a denial.
- **Boarding.** Alight before boarding. Join the first departure on the chosen line that allows the pickup and downstream drop-off. Process ready riders in arrival order with a stable cohort tie-break. If capacity runs out, split the cohort and retry eligible departures until 45 minutes after joining that queue. A transfer restarts the wait clock after the walk. A rider denied multiple times contributes once to riders denied and once per failed try to denied attempts. The timetable ends at 01:16:40 the next morning. Later arrivals and missed last trains can time out. The day does not wrap onto another timetable.

[Calibration report and input hashes](./sim/calibration.json) · [Station-hour counts and daily holdouts](./sim/station-hours.csv) · [Calibration code](./tools/calibrate.py) · [Simulation](./sim/world.mjs) · [Policies](./sim/policies.mjs) · [CLI](./sim/bench.mjs)

To revise the rules, change the engine, run `npm run refresh`, rerun tests and rebuild the web app. Keep previous logs with their original project version. Engine source bytes participate in the version hash.
