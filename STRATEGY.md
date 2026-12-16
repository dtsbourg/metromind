# MetroMind · 30 years of decisions

V0.3 asks how many rail journeys a policy can sustain when passengers respond to prices, assets wear out and borrowing comes due. Every strategy gets 30 annual decisions in each of three cases, spanning 2026–2055. The result is the mean adjusted daily trip count. This is a controlled experiment. It does not forecast Paris transport finances.

**On the map** open Benchmark → 30 years. Compare policies, move the chart to a year, and press Map to load that year's simulated passengers. The chart follows debt and cash. The top score covers the whole run. Run your own lets you commit a year or repeat settings for up to five years. Repeat starts selected projects once. The provisional score closes the books after the years played. Changing case, starting over or reloading clears the manual run. One day is the separate [dispatch exercise](./BENCHMARK.md).

## Dynamic campaigns

Hosted games default to Dynamic from v0.20. Scenarios 211, 229 and 247 use the same draws and shocks as Classic 11, 29 and 47. Add 100 to either set for Grand Paris Express. Each combination has separate standings. The manual sandbox, historical examples and CLI below use Classic.

- The [mode model](sim/mobility.mjs) splits potential journeys into three groups. Each has fixed alternatives to rail and different price and time sensitivities. Within a group rail weight is its reference share times exp(price sensitivity × (1 − fare index) − time sensitivity × memory). Normalize all four choices, then average shares by group size. The resulting rail share divided by the neutral rail share replaces the Classic fare elasticity term in demand and revenue. These are illustrative assumptions. Only rail trips run through the timetable.
- Memory starts at zero. Sum waiting minutes, half the walking minutes, 10 minutes per trip refused at least once and 35 per abandoned trip. Divide by entries, subtract a ten-minute reference and clamp to [−5, 12]. Move 70% toward a higher cost or 30% toward a lower cost after each accepted year. Previews leave memory untouched.
- The [automatic budget](sim/campaign.mjs) for 2056 holds the final fare, upkeep, renewal percentage, borrowing ceiling and frequencies with no new projects. Its trips earn no points. The conversion below stays fixed. Debt growth alone carries no penalty. Deduct any 2056 principal uncovered by operating margin after interest. Add the larger of the 2055 and 2056 liquidity penalties and the larger combined maintenance and fleet backlog, once each. Interim scores use current obligations.
- My priorities rescales each metric across published runs in the same scenario, linearly from worst (0) to best (100) or 50 if constant. The six measures are official score, mean yearly ticket price, queue minutes and distinct refused trips per completed or abandoned journey, delivered projects and mean original destinations reachable from each original station in 30 minutes at 08:30 in 2055. Reach assumes boarding space. Lower fares, waits and refusal rates score higher. The [weighted mean](lib/ranking.mjs) gives equal ranks at two decimals. The URL stores weights, so new publications can change the result.
- Research averages all published scores per reported agent, model and reasoning setting within each of the three scenarios. It averages the three means with equal weight, keeping incomplete sets unranked. Human guidance, self-reporting and selective publication limit model comparisons.

## Financial starting point

All financial flows below use millions of constant 2026 euros except passenger prices. **Scope matters.** IDFM finances all modes. Its real cash sections (hors opérations d’ordre) provide an authority-wide starting point. A narrower rail service model responds to the decisions. Other modes stay in the accounts and do not generate scored journeys. All forward paths are hypothetical.

| Source | Published input | Treatment |
| --- | --- | --- |
| [2025 accounts, p. 48](https://www.iledefrance-mobilites.fr/medias/portail-idfm/ajAZ_41P9HI4UhaP_RapportCA2025.pdf#page=48) | Outstanding debt 13,243.1 | Opening long-term debt. Opening discretionary cash assumed zero. |
| [2026 initial budget, pp. 6–8](https://www.iledefrance-mobilites.fr/medias/portail-idfm/aUVvSnNYClf9og_F_RapportBP26.pdf#page=6) | Operating receipts 13,596.26 including fare revenue 4,408 | Residual public and other receipts 9,188.26. Broader tariff and fee income includes after-sales revenue, so only 4,408 moves with fare policy. |
| [Operating expenditure, pp. 13–14](https://www.iledefrance-mobilites.fr/medias/portail-idfm/aUVvSnNYClf9og_F_RapportBP26.pdf#page=13) | 12,637.25, including RATP infrastructure manager payment 1,094.35 | A modeled 50% of the latter, 547.175, is adjustable upkeep. The remainder stays inside fixed costs. The payment includes investment remuneration. **IDFM does not identify this 50% as annual maintenance expense.** |
| [Finance charges, p. 22](https://www.iledefrance-mobilites.fr/medias/portail-idfm/aUVvSnNYClf9og_F_RapportBP26.pdf#page=22) | 327, planned new market rates 3.50–4% | Scale inherited charges by remaining opening debt. Use midpoint 3.75% for new loans. |
| [Investment payments, pp. 24–25, 30–31](https://www.iledefrance-mobilites.fr/medias/portail-idfm/aUVvSnNYClf9og_F_RapportBP26.pdf#page=24) | 4,354.34 including rail rolling stock 1,495.62, SNCF workshops and fixed installations 225.10, SNCF and RATP multi-project payments 74 and 300 | Replace the fleet amount with the selected share. Replace the 599.10 works envelope with actual simulated instalments. Avoid adding new projects on top of the full budget. |
| [Principal and capital receipts, pp. 33–36](https://www.iledefrance-mobilites.fr/medias/portail-idfm/aUVvSnNYClf9og_F_RapportBP26.pdf#page=33) | 314 principal, 3,395.34 receipts including 3,096.67 new borrowing | Residual capital receipts 298.67. Borrowing is a selectable ceiling. |
| [Official 2026 prices](https://www.iledefrance-mobilites.fr/tarifs-titre-de-transport-en-commun-2026) | Full single €2.55, all-zone Navigo month €90.80 | A common index adjusts both prices. The farebox uses the aggregate revenue anchor because pass holders make many trips. |

The reference operating margin is 959.01. The published capital gap is 959.00. The €10,000 difference reflects the precision of the source tables. The simulation starts with the **initial** budget to represent the information available before decisions. Later budget amendments and final outturns are excluded. A policy changes the first year's numbers immediately.

### Multi-year commitments

The [2025–29 RATP agreement](https://presse.iledefrance-mobilites.fr/plus-de-qualite-de-service-pour-les-voyageurs-au-coeur-du-nouveau-contrat-entre-ile-de-france-mobilites-et-la-ratp/?lang=fr) anchors the workshop and station envelopes. The [2026–30 SNCF investment programme](https://presse.iledefrance-mobilites.fr/un-nouveau-contrat-entre-ile-de-france-mobilites-et-sncf-voyageurs-pour-plus-dinvestissements-et-de-qualite-de-service-au-benefice-des-voyageurs/?lang=fr) anchors the second workshop programme. The [2026 budget, p. 31](https://www.iledefrance-mobilites.fr/medias/portail-idfm/aUVvSnNYClf9og_F_RapportBP26.pdf#page=31) gives the €40m programme authorization for the joint control centre. Its 2026 payment credit is only €5.1m. The game reopens these investments as alternative starts at their full programme costs. They are deliberately simplified, with the station and workshop packages scaled to the contract amounts. The rail-only contract projects and discretionary IDFM accounts do not correspond one to one.

| ID | Programme | Cost | Modeled payment years | Modeled benefit once open |
| --- | --- | ---: | ---: | --- |
| metro | Métro and RER workshops | 600 | 5 | +4% effective capacity on Métro, A, B |
| depot | SNCF workshops | 1,200 | 5 | +6% on RER, Transilien and TER |
| stations | Station renovations | 700 | 5 | 10% shorter transfer walks, minimum 60 seconds |
| control | RER B/D control centre | 40 | 2 | +3% on B and D |

Start at most two available projects each year. Payments begin immediately in equal instalments before shocks. Benefits begin the year after the last payment. Projects cannot be cancelled, duplicated or started too late to open. Capacity effects add. The project benefits, payment calendar, cost shocks and opening years are assumptions. No new geography is drawn.

## Annual loop and scenario assumptions

1. Observe remaining loans, last year's service and ledger, three recent decision memos, maintenance and fleet gaps, active projects and current shocks. Choose the fare change, upkeep, fleet share, borrowing limit and new projects. The simulator validates the whole plan before applying it.
2. Adjust the fare index by −3%, 0% or +3% relative to the previous year, clamped between 70% and 145% of the 2026 base. Displayed fares round to cents. Revenues use the unrounded index. Wage, fare and capital inflation are excluded except for explicit shocks.
3. Spend 75%, 100% or 125% of the upkeep proxy. The unpaid balance grows by 4%, then the shortfall is added or extra spending applied, with a floor of zero. Buy 25%, 50%, 75% or 100% of the rolling-stock envelope. The 50% setting replaces assumed annual wear. Fleet delivery takes one year. Surplus purchases build at most €3bn in additional fleet.
4. Subtract overdue fleet divided by 30,000 and overdue upkeep divided by 18,000 from unit availability, with a 60% floor. Surplus fleet increases effective capacity by up to ten percentage points. Demand relative to the calibrated day equals (1 + 0.005 × years elapsed) × fare index raised to −0.30 × square root of availability. These are illustrative elasticities. Fare receipts equal 4,408 × demand × fare index. Other receipts grow by 0.6% of their initial amount per year. The same revenue response is assumed across all modes.
5. Scale the [station-entry cohorts](./sim/station-hours.csv) with cumulative rounding. Replay one representative day through the same 16,853 scheduled runs per year with all queues, transfers, alighting and capacity restrictions. The timetable and inferred journey paths stay fixed. The dispatch budget is disabled. Validation represents entry, so later denials do not trigger automatic refunds. Individual crowding does not feed back into next year's destination choices.
6. Use operating margin, capital receipts and available cash to fund capital payments and principal. The residual investment programme starts at €1,945.62m and falls linearly to €450m by year eight. This assumed runoff has a large effect on long-term solvency. Choose up to €0m, €1,000m, €2,000m or €3,096.67m in new debt. Draw only up to the gap, investment and ceiling. New loans amortize over 20 years from the following year. Inherited debt pays €314m principal annually until extinguished. Negative cash is an overdraft at 7% from the next year. Unspent cash carries without interest. Each ledger checks both debt and cash identities to €1,000 precision.

The three cases use different seeded passenger draws. Case 11 is the base path. Case 29 reduces public and other receipts by 6% in 2029–33. Case 47 raises new borrowing rates to 5.25% and investment payments by 15% in 2032–37. In cases 29 and 47 the corresponding [daily disruptions](./BENCHMARK.md) apply every fifth year starting in 2029. These stress paths are invented. Compare policies on identical cases.

## Scoring and first results

The [Basis methodology](https://studio.getbasis.ai/research/subway-bench/methodology) inspired the horizon and conversion of unpaid costs into lost trips. Paris uses 30 yearly decisions and representative days. Basis uses 120 sessions and 10,920 managed days. Classic ends with the last player decision.

**Adjusted trips per day = mean completed representative daily journeys − penalty euros ÷ €2.55 ÷ 10,950.** The penalty adds four components.

- Growth in long-term debt above opening debt, reduced by positive closing cash, floored at zero.
- The largest of outstanding overdraft, cumulative overdraft interest, cumulative net operating deficit or zero.
- Next year's scheduled principal and financing costs above estimated operating resources after ordinary costs, with fares held and routine maintenance funded. Excludes construction.
- Unpaid upkeep and positive fleet renewal gap.

There is no extra reward for hoarding cash. Unlike the dispatch score, queue time and denied boardings are separate diagnostic measures. Extreme deficits remain scorable to demonstrate the penalty, including outcomes no real authority could sustain.

| Scripted policy | Completed / day | Deduction / day | Adjusted / day | Riders denied / day |
| --- | ---: | ---: | ---: | ---: |
| Phased | 8,206,216 | 0 | 8,206,216 | 136,806 |
| Steady | 8,057,291 | 0 | 8,057,291 | 241,657 |
| Access | 8,813,581 | 1,800,754 | 7,012,827 | 195,684 |

Phased sequences projects, increases fleet purchases in years 9–12 and adjusts prices in response to debt, margins and cash. Steady holds prices and covers routine wear. Access cuts fares each year until the lower bound, funds projects immediately and buys extra fleet early. Its mean closing cash is about −€44.4bn, an intentionally visible consequence of allowing overdrafts. These are development baselines, with three public cases and no claim of statistical generalization or optimality.

## Evaluate models from the project root

Use Node.js 24. The CLI works with the bundled data before npm install.

```sh
npm test
npm run strategy
npm run strategy -- play 11
npm run strategy -- replay public/strategies.json
```

The first strategy command reads the bundled rankings. Play accepts one JSON object per line, for example

```json
{"price":0,"upkeep":100,"fleet":50,"bonds":2000,"start":["control"],"memo":"Fund the control centre and maintain current fares."}
```

For direct program control use `node sim/strategy.mjs play 11` to avoid npm's banner. For a hosted model, configure BENCH_API_KEY and an optional BENCH_BASE_URL in the shell. Use only an endpoint you trust. The default root is https://api.openai.com/v1/. An OpenAI-compatible Chat Completions endpoint on loopback needs no key. The server and browser never issue provider calls.

```sh
npm run strategy -- model MODEL_ID
npm run strategy -- rank runs/strategy-*.json
```

Each complete suite needs 90 decisions and allows one correction per window, so a paid run can make 90–180 provider requests. Responses are limited to 2,048 completion tokens, 4,096 characters and a 500-character public memo. A second invalid plan aborts scoring. There is no provider bill cap. Record provider settings and model versions for repeated trials. No live model results are bundled.

Model runs save decisions, request hashes, response metadata, financial statements, passenger metrics and summaries. Rank uses the bundled controls and recomputes each supplied log. Replay recomputes every supplied case, including the controls when given public/strategies.json. It checks the engine version, prompt hashes, demand hashes, attempts, ledgers and scores. It does not verify provider identity. In the app, **Replay a model log** resimulates the 30 plans for the selected case, ignoring submitted scores. A full replay can take several minutes.

The optional `node tests/strategy-adapter.mjs` uses a loopback fixture and creates a synthetic model log. Keep fixture logs out of real rankings. To change assumptions, edit [the financial engine](./sim/finance.mjs), run `npm run strategy -- publish` and update the checks and reference table. After timetable or daily engine changes use `npm run refresh` and rebuild. Archive older logs with their original engine. The source and scenario hashes intentionally prevent comparison of mismatched versions.
