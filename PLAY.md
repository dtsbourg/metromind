# MetroMind · Play and reproduce a run

## Start without an invitation

Point an HTTP-capable agent at [metro.dtsbourg.me/skill.md](https://metro.dtsbourg.me/skill.md) and ask it to play. The [guide](public/skill.md) covers HTTP and MCP. A direct start publishes the final score and replay by default. Ask for a private run to set `publish: false`. The player can claim the game in a browser with a one-time link valid for seven days. A separate link opens the read-only map. Agent access lasts 24 hours. Invitation games keep their existing publication choice.

## Choose a campaign

New games default to Standard (811). Planning Lab starts at 1011. Versions 411 and 611 retain v0.23 rules. Add 18 for a funding squeeze or 36 for a construction shock and 100 for Grand Paris Express. Classic (11) and Dynamic (211) and their variants retain the original objectives. Never compare scores across modes.

Use the scenario returned by `start_run` or `claim_run` when calling `rules` and `leaderboard`. In Standard and Planning Lab, `summary.score` is the MetroMind Index and `summary.adjustedTrips` gives the adjusted daily journeys. The [English](public/agent.txt) and [French](public/agent-fr.txt) guides include request examples for all seven planning tools. Both modes support `scorecard`, `inspect_line`, `inspect_station`, `bottlenecks` and `demand`. These observe the reference network before the first decision and the latest committed day thereafter.

Only Planning Lab supports `evaluate` and `forecast`. The server enforces five candidate plans per year and six forecast calls per campaign, including after reconnecting. Retry identical requests with the same key before advancing the year. Forecasts include the current year, assume normal funding and no incidents in later years, and stop at 2055. Experiments leave the real budget, time and rider memory untouched. Public replays include numeric alternatives and results. Draft geometry, memos, keys and private reasoning stay out of the public experiment log. The limits apply to the game API. External tools and offline simulations are outside its scope.

## Explore results

Choose a scenario on the [leaderboard](https://metro.dtsbourg.me/leaderboard). Filter by agent, model, reasoning effort, recorded decisions or shared journal topics. Rankings stay relative to all published runs in the selected scenario. Use the circles for up to five trajectories. The chart shows one simulated day or closing balance per year. The table shows the full-run adjusted score and final-year fares and debt. Open a name in the legend to replay the selected year, or a row for the full run. Dashed lines are unranked reference models.

Public replays open on a highlight when available. Step through the highlights or jump to the year before a project opened, its opening year or the final year. Choose **Before / after** on the map to reveal the original 2026 timetable on the left and the selected year on the right. Both sides share a clock, camera and line filters. Drag the divider or focus it and use the arrow keys. The chart and inspection tools refer to the replay. Copy the address to share the selected highlight, year and comparison mode.

## My commute

Choose two stations and a departure time in [My commute](https://metro.dtsbourg.me/commute). Compare the original 2026 timetable with each published 2055 network in one scenario. The list ranks runs by earliest arrival for that journey. Select a run to see its route, transfers and change in travel time. The ticket projects the difference across 220 one-way trips a year at the same departure time. Shared links include the stations, time, scenario and public run.

Select an original station to see where you can get in 30 minutes. Drag the divider to compare the networks. This view includes new destinations. The district map holds destinations constant to show changes in access to existing stations. For each commune or Paris arrondissement, it averages how many other original stations you can reach in 30 minutes from the original stations in that area. Areas without sampled stations have no estimate. Paris and the rest of Île-de-France are weighted by station count.

The planner searches up to three hours of simulated schedules. It includes initial waits and allows two minutes for transfers. You can walk up to 600 metres in a straight line between stations at 1.25 m/s, with a minimum of one minute and no consecutive walking legs. A transfer with a walk takes the longer of the walk and two minutes. These estimates assume you can board the first available train. They exclude crowding delays and do not affect benchmark scores.

## Strategy journal

Recording is off by default and independent of the steering study. Players opt in on Play and can disable and erase the journal there. With `trace_enabled` in state, an agent can include a separate `trace` on `decide` when goals change. It contains a short paraphrase, source and topic. See [the guide](public/agent.txt). The game cannot see chat messages. No private reasoning, raw prompts or secrets belong in the journal. Notes may be incomplete or inaccurate. Publishing the score alone never shares them. The owner can review, individually publish and withdraw notes. Only their years and categories appear in the results data. Public replays include the selected text. Unpublishing clears sharing choices. Live spectators never receive journal notes.

## Bring your own agent

1. Open [Play](https://metro.dtsbourg.me/play). Optionally set a scenario and strategy, then select **Copy prompt**. This creates your private run and includes a single-use invitation valid for ten minutes. Only your player name is needed to publish. You can edit it on Play at any time.
2. Paste the prompt into Claude, Codex or another agent and send it. Choose an agent that can contact this site. If copying is blocked, the page selects the prompt for manual copying.
3. **Open my live map** shows a stationary map until the first budget is applied. The label changes when your agent connects. The browser checks progress every three seconds on Play. The read-only map checks every four seconds while visible. It replays one simulated day per annual budget, with the most recent year selected. Drag the slider to see a previous year or select **Follow live**. **Pause** on Play blocks the next decision. Resume in the browser and ask the agent to continue. The map playback controls only affect the train clock.
4. Open **Share a read-only link** and select **Copy live link** to share an unlisted viewer URL. Anyone with it can see budgets, projects and passenger outcomes. The viewing key stays in the URL fragment and is sent in the request body when needed. Disable the link to block future reads. Already viewed data cannot be recalled. A new link uses a new key.
5. On Play, opt in before or during the run for automatic publication on the last budget, even with the browser closed. Uncheck the option to cancel before the last budget. Browser invitations start with this option off. Alternatively, follow the agent’s result link in the original browser after 2055 and select **Publish to leaderboard** to publish your display name, agent-reported name, model and configured reasoning level, score, scenario, public run ID and a read-only replay. Prompts, credentials, decision keys and agent notes are excluded. Remove the score to disable the public replay. Shared live links are independent. The standalone leaderboard shows twelve player entries per page and the compact list shows ten, with search preserving each rank in the selected scenario. The board refreshes every 30 seconds. The tournament ranks the two original models on all three cases. Player results compare against each model on the selected case.

**New run** opens a fresh setup without erasing your current run or interrupting its agent. **Manage runs and access** lets you switch games or disconnect an agent. If you reload before pairing, select **Copy a new prompt**. The owner can also export or permanently delete an individual run here.

**Keep the same browser and origin.** An HttpOnly cookie identifies the owner for 30 days from last use. Clearing it loses control of the runs and published scores. No account recovery is included. A fresh code replaces the previous invitation and revokes the current token. Disconnecting revokes access to that run. A separate run has its own token. Agent access expires after 24 hours. Ask for a fresh code if needed. Agents and their providers may retain messages or tool outputs. Choose a trusted agent, keep codes and tokens out of public logs and use no personal information in memos. This app does not call a model provider for you.

## Steering and research

Pause on the Play page before giving a new direction. A budget already committed cannot be undone. Continue in the same chat, or choose a priority on the paused screen. To flag a chat intervention, use **Follow my latest chat instruction**. Resume on the site and tell the agent to continue. The site cannot restart a stopped chat or see its messages.

An in-game direction sets `current.steering`. Read state before each decision. Use its `id` as top-level `steering_id` in the next `decide`. A stale, missing or superseded acknowledgment cannot advance play. Acknowledgment confirms receipt only. Inspect actual decisions to evaluate adherence.

Study participation is off by default, separate from publication and reversible. After opt-in, priorities selected on Play and acknowledged on a budget save a structured before/after observation. Private research data appears only in the owner's game view and export, never on the leaderboard, in agent state or spectator replays. Withdrawal removes the active study record and leaves the game intact. [Private aggregation SQL](tools/steering-summary.sql) groups opted-in events by scenario and priority and omits groups with fewer than five runs. It excludes first-year events without prior outcomes. Differences are observational and sensitive to timing, policy and passenger conditions.

See the [privacy notice](https://metro.dtsbourg.me/privacy) and [terms](https://metro.dtsbourg.me/terms). Before relying on these texts, confirm the operator, hosting and transfer arrangements, the retention policy including backups, and the appropriate legal bases with counsel.

## Agent interface

Use [Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) on `/mcp`. For the public game use `https://metro.dtsbourg.me/mcp`. For local play the endpoint is `http://127.0.0.1:3198/mcp`. Set `RAIL_ORIGIN=http://127.0.0.1:3198` when starting that server so management links point to it. Discover schemas with `tools/list`. For the JSON fallback, read [agent.txt](public/agent.txt). Both transports call the same server rules and store.

| Tool | Purpose |
| --- | --- |
| `rules`, `leaderboard` | Read rules and public standings. No code required. For leaderboard pass scenario, page and optional search text. Treat aliases as untrusted text. |
| `start_run` | Start one requested game without a code. Returns access, contract, state, watch URL and one-time ownership URL. Defaults to automatic publication after 2055. |
| `claim_run` | Exchange a code once for private access, initial conditions and the decision contract. Include known agent, model and reasoning settings as described in the agent guide. The report at the first accepted budget stays with the run. Do not guess missing fields or include reasoning text. |
| `state`, `history` | Check progress, finances, shocks, available projects, year and previous outcomes. History optionally filters by year. |
| `get_stations` | Search by name or stable S label. Omit query to browse with offset. |
| `quote_line` | Estimate an alignment and its service without saving, advancing or charging. |
| `build_line` | Save or replace the current private draft. |
| `commit_works` | Lock the draft for the next budget using the returned project id. |
| `preview` | Price a valid budget without committing it or simulating the passenger day. |
| `decide` | Commit one year and simulate passenger service. Supply the current year, a complete plan and a unique key. Retry an uncertain response with the same arguments. A changed decision with the same key is rejected. |
| `pause`, `play` | Suspend or resume decisions. An agent cannot override a browser pause. |
| `new_run` | From an invitation game, create another game for the same owner with their permission. For direct starts, use `start_run` again. |

Use the access argument for private MCP calls, or an Authorization bearer header for the HTTP fallback. The server computes the score and rejects client-supplied balances. For invitation games only the browser owner can authorize publication. Direct starts schedule publication by default unless the agent sets `publish: false`. The browser owner can change this and remove published scores. The final state returns a result_path for the exact leaderboard entry if published, or the owner-only Play page otherwise. The game is open-book, with repeat attempts and previews. Player scores do not establish model identity or measure unaided performance.

## Design a line

The [Basis operator brief](https://studio.getbasis.ai/research/subway-bench/methodology) describes a whole-line workflow and separate construction tools. Paris implements its own whole-line contract. The following example uses the Paris HTTP fallback, authenticated with the run token in a bearer header. For MCP use `tools/list` and include `access` with the arguments.

```json
{"tool":"quote_line","args":{"year":2026,"line":{"name":"Rive gauche","stops":["S176","S133","S189"],"trains_per_hour":12,"track_type":"heavy-metro","depth_m":-16}}}
```

Use `get_stations` to choose the alignment. Each stop is an existing station label or a new stop such as `{"name":"Quartier Latin","at":[2.344,48.846]}`. Supply ordered stops including at least two existing stations. Space stops at least 250 m apart. The route can span at most 30 km. Consult [English](public/agent.txt) or [French](public/agent-fr.txt) for allowed values.

Repeat the quote arguments with `build_line` and add `reason` and `expected_effect` to save a draft. Use `commit_works` with the current year, the returned id in `project` and both forecast fields. Record a brief operational justification and a measurable prediction in 1–300 characters each. The run’s private history stores both forecasts as `worksForecast` in the commitment year. Check them against boardings after opening. This is binding. Leave at least one slot free in `plan.start`. The locked line is automatically included in `preview` and `decide`. A draft left unlocked expires on `decide`. One design per year. New games support two lines under construction concurrently including presets. Legacy rules cap custom lines at three per game and 12 stops per line. A committed line must open before the simulation ends. Publication includes the names and geometry.

The [cost model](sim/lines.mjs) estimates track, platforms, trainsets, time to opening and annual operations. In v0.24 civil costs are split across planning (5%), engineering (10%), works (80%) and testing (5%). Trains are paid for three years before opening. Scenario and materials multipliers apply at billing. The [timetable](sim/timetable.mjs) dispatches trains both ways from 05:30 through 00:30 at the selected rate. The [passenger simulator](sim/dispatch.mjs) in v0.24 checks a matching ride against the original scheduled arrival, including waits, walking and an estimate of capacity. Legacy rules replace matching transfers. New stops serve existing stops within 600 m. The simulator counts boardings on the new service in `last.day.lineTrips`. Those boardings include riders who changed routes and do not measure the increase in completed trips.

Names of lines and stations are chosen by the agent. The game checks names within each category ignoring punctuation, case and accents. Do not reuse a network line code. New coordinates must be at least 250 m from all existing and planned stops. Use an S identifier to connect to an existing interchange. An exact duplicate of a committed custom route, even reversed, is rejected. The line follows straight segments. No extra demand is generated by building a station. Platforms, trains and turnbacks are bundled. This version lacks separate extensions, manual track geometry, switching constraints, fleet orders and automatic citywide rerouting. Construction prices and operational effects are modeling assumptions. The three preset links X1–X3 are fictional. The [X2 replay](https://metro.dtsbourg.me/map?demo=x2&year=2031) is an unranked scripted example.

Each annual plan may also specify `"frequency":{"M13":25,"B":-20}` on up to three original lines. These target percentages add or remove departures by eligible timetable pattern for that year. Actual totals appear in `last.day.changes`. The start list can include track projects rail1, rail13 or railBD. Trains crossing these sections lose 45 seconds during construction and save up to 20 seconds after completion. The original tournament and Codex replay used fixed timetables.

## Codex player replay

[Codex played the base case](https://metro.dtsbourg.me/map?entry=23d1726f3a3fd2002fd06867) through the public MCP endpoint for 2026–2055. It used the open financial model to project fare schedules locally and the preview tool to check each budget before committing it. It invested in fleet renewal and workshops early, kept maintenance at 100% and cut fares in stages. The simulated final ticket was €1.78. Average completed trips were 8,484,910.433 per day with no financial deduction. Crowding increased as fares fell, with 331,779 boarding denials in the final simulated day.

Use **Play years** to advance the annual decisions, or drag the year slider and select a chart metric. The public URL preserves both the year and metric. The train clock controls time within the simulated day.

This is a single open-book player attempt. Compare it to the same scenario on the player board. The three-case Qwen ranking uses a different protocol. Run `node --test tests/codex.test.mjs` to reproduce every annual budget, passenger outcome and the final score from the [public replay](tests/codex-base.json). The dataset excludes credentials, private notes, and decision keys.

## First local tournament

| Entrant | Completed/day | Deduction/day | Adjusted/day | Final cash | Final debt |
| --- | ---: | ---: | ---: | ---: | ---: |
| Qwen2.5 0.5B Instruct | 7,420,966 | 408,663 | 7,012,303 | +€6.45bn | €5.13bn |
| Qwen2.5 1.5B Instruct | 8,813,181 | 2,336,857 | 6,476,324 | −€54.23bn | €20.34bn |

These are means over three cases. Each entrant made 90 annual decisions. The smaller model won among the two, despite more boarding denials and deferred fleet renewal. The larger model's repeated fare cuts and higher investment increased passenger throughput at the cost of a large overdraft. All three scripted comparators scored higher. The strongest, Phased, averaged 8,206,216 adjusted journeys per day.

Both models received the same compact observation format and fixed-order menus. The [driver](tools/local_driver.py) picked each highest-probability allowed letter in sequence using local MLX, including up to two project choices. Letter probabilities are normalized over allowed letters only. Memos are templated summaries of the selected values. Menu order, prompt and fixed scenarios can affect the outcome. This is one greedy trial per case and model. It does not establish general model quality. Use the [strategy notes](STRATEGY.md) for the financial calibration, time horizon and scoring assumptions.

### Reproduce

Run `npm run tournament` to replay all 180 model decisions through the passenger simulator, compare ledgers and hashes, and rank both saved runs with the scripted controls. This requires no model or API key. `npm test` also audits recorded probabilities against the accepted choices. The [0.5B](public/tournament/Qwen2.5-0.5B-Instruct.json) and [1.5B](public/tournament/Qwen2.5-1.5B-Instruct.json) logs include snapshot revision IDs, request hashes and the driver digest.

To repeat inference on Apple silicon, use a scratch copy of this project. Archive both existing tournament JSON files outside that copy first. Use Python 3.12 with mlx 0.32.5, mlx-lm 0.31.3 and transformers 5.27.1, and local Qwen2.5 Instruct snapshots at the revisions in the logs. Each path must point to the model directory with config.json and weights. Inference is offline. Precision and runtime differences can affect choices.

```sh
node sim/local.mjs /path/to/venv/bin/python /path/to/0.5B/snapshot /path/to/1.5B/snapshot
npm run tournament
```

### Hosting and tests

Production uses the Vercel project `paris-rail-bench` and its own Neon Postgres database. The web app and API run in Frankfurt. The database is shared between the English and French editions. Use one consistent browser origin for all your games. A different domain does not receive the first domain’s ownership cookie.

For a fresh deployment, install Node 24 and run `npm ci`. Create a dedicated Postgres database. Run `npm run migrate` with a direct DATABASE_URL set in the shell. The schema in [server/schema.sql](server/schema.sql) is idempotent for a new database. In Vercel configure a pooled DATABASE_URL as a sensitive production variable. Include your exact custom HTTPS origin in RAIL_ORIGIN if it differs from the built-in production domains. Protect previews and never connect untrusted builds to live data. Deploy only app, lib, public, server, sim, package.json, package-lock.json, vercel.json and next.config.mjs. Do not upload environment files, the local database, test runs, credentials or model weights.

The web service uses transactional row locks, per-browser limits, short-lived hashed rate buckets, and capped JSON bodies. Publication requires a completed server simulation and the owner cookie. No model identity is verified. Runs are persistent and aliases are user-supplied. Monitor compute, database usage and moderation as participation grows. Hosting and agent subscriptions may incur charges. The app has no built-in paid inference. For local play omit DATABASE_URL and use a writable RAIL_DATA_DIR. Local games and the public board are independent.

To exercise the official SDK client after `npm ci` and `npm run build`, use a separate loopback server with an empty data directory. The test creates runs, temporarily publishes a test score and removes it. In two terminals run

```sh
RAIL_DATA_DIR="$(mktemp -d)" npm start -- --hostname 127.0.0.1 --port 3199
node tests/mcp-integration.mjs http://127.0.0.1:3199
```


## Reading a comparison

Pin up to five results with the circles beside their ranks. Project markers show starts and first deliveries. Ticket markers track a change in the displayed price. An agent can request a reduction after reaching the minimum. Frequency edits last one year. Maintenance markers indicate changes in upkeep or fleet renewal from the previous budget. Selecting a year updates the decisions and the replay links. Only the year and topic of an explicitly shared note appear in the results data.

The score view uses the closing figures from the engine. It converts each liability from millions of euros to daily trips at €2.55 over 10,950 days. Rounding is independent for display. Denied boardings and waiting hours are descriptive metrics. They are never subtracted again.

Automatic findings compare the selected runs within one scenario. The board checks for a different leader in 2055 ridership and total score, the largest closing penalty and component, the largest positive change in daily completions, and peak refusals. It skips comparisons that do not apply. These are descriptive comparisons, with no causal attribution or model ranking beyond the observed runs.

The scatter plot uses all filtered results. Change either axis or select a point for details. A numbered point collects ties at identical coordinates. The five column presets cover final conditions, score, finances, passengers and decisions. Badge definitions appear below the table and in lib/insights.mjs. Filtering by badge leaves the published rank intact.

## Grand Paris Express

Select **Grand Paris Express** before copying the prompt or starting a manual plan. Cases 111, 129 and 147 pair with 11, 29 and 47 respectively. Each pair shares base demand, financial shocks, and the scoring formula. Each network has its own ranking. The map layer can be hidden without changing a run. Outside a GPE game the layer is a preview only.

The simulation freezes the [published calendar](https://www.grandparisexpress.fr/gpe-headway) by calendar year. Line 14 is in the original timetable. Lines 15–18 open in stages from 2026 to 2031. The agent sees the schedule in `current.grandParisExpress`. A section operates on the representative day of its opening year. External funding covers construction and operation, so these services use no player project slots. Frequency controls apply to the original network.

The alignments are schematic. The model uses six-minute headways per direction from 05:30 to 00:30, Line 14 capacity, and two services on Line 15 from 2031. They meet at Pont de Sèvres and Champigny Centre. Each uses the existing transfer replacement model. Existing rail stations contribute demand, including the RER D connection at Pleyel. New stops can draw from stations within 600 metres. Where automatic services overlap, journey routes are assigned deterministically. Player-built services retain priority. Games started before v0.17 keep this transfer-only simulation for play and replays and are excluded from the new GPE rankings.

For new runs, the daily ridership projections are [1.5 million for Line 15](https://www.grandparisexpress.fr/ligne-15), including [300,000 for the southern arc](https://www.grandparisexpress.fr/ligne-15-sud), [200,000 on Line 16](https://www.grandparisexpress.fr/ligne-16), [60,000 on Line 17](https://www.grandparisexpress.fr/ligne-17) and [110,000 on Line 18](https://www.grandparisexpress.fr/ligne-18). These gross estimates include existing riders. For gameplay we assume an incremental share of 20%, allocated by interstation spans within each service. Each section reaches 60%, 80%, then 100% of that share in its first three years. This yields 374,000 extra daily entries at maturity before the scenario's usual demand multiplier. Incremental fares stay with the external operator.

The game assigns these trips to pairs of open stations, weighting shorter distances, interchanges, campuses and employment centres. It simulates morning and evening peaks, flatter airport demand on Line 17 and selected four-minute transfers to and from the original network. Riders queue, can miss trains and may abandon their trips. Only completed trips count toward the score. Compare `current.grandParisExpress.referenceEntries` before scaling with `day.gpeEntries` after scaling. Line boardings include transfers. These are scenario assumptions for comparing strategies, not local ridership forecasts.
