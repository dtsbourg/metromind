import {
  standings,
  sources,
  isReplay,
  replayWatch,
  projectedStats,
} from './replays.mjs'
import { indexed, lab, modern } from '../sim/cases.mjs'
import { boardModes, globalBoard } from '../lib/caseNames.mjs'
import { publicName, directName } from '../lib/nicknames.mjs'
import { replayKey, watch24 } from './replay24.mjs'
import snapshots from './standard24.json' with { type: 'json' }
import { profiles } from '../lib/profiles.mjs'
import {
  observationTools,
  planningRules,
  budgetLeft,
  indexCard,
  observedDay,
  diagnostics,
  experiment,
  exploration,
} from './planning.mjs'
import { networkProjection, reachVersion, stationReach } from './reach.mjs'
import { modelBoard } from '../lib/ranking.mjs'
import { highlights, validEntry } from './gallery.mjs'
import { record, activityView } from './activity.mjs'
import { baselines, measures } from './results.mjs'
import { sharedNotes } from '../lib/trace.mjs'
import { priorities } from '../lib/priorities.mjs'
import { population } from './catchment.mjs'
import { demandEstimate } from '../sim/journeyChoice.mjs'
import { installment } from '../sim/construction.mjs'
import { assess, searchStations } from '../sim/lines.mjs'
import { sqlite, postgres } from './storage.mjs'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { initial, outlook, advance, scorecard } from '../sim/network.mjs'
import {
  family,
  defaultCase,
  dynamic,
  playerCases as seeds,
  baseCase,
  hasExpress,
} from '../sim/cases.mjs'
import { years } from '../sim/finance.mjs'
import { compile, inputs, hash, scenario } from '../sim/world.mjs'
import { incidentYear } from '../sim/annual.mjs'
import { operate } from '../sim/campaign.mjs'
import { dynamicContract, contract } from '../sim/dispatch.mjs'

// Public projection only. Legacy name and name|agent rows stay readable.
// The player confirmed the model for the original fixed-timetable run.
const publicAlias = `CASE WHEN id='23d1726f3a3fd2002fd06867'
  AND alias IN ('Codex','poinconneur-lunaire-42|Codex','poinconneur-lunaire-42|Codex||')
  THEN 'poinconneur-lunaire-42|Codex|gpt-6.3-astra' ELSE alias END AS alias`
function identity(value) {
  const [alias, agent, model, reasoning] = value?.split('|') || []
  return {
    alias: publicName(alias) || null,
    agent: agent || null,
    model: model || null,
    reasoning: reasoning || null,
  }
}
function reported({ agent, model, reasoning, swarm }) {
  return {
    ...(swarm ? { swarm } : {}),
    agent: agent || null,
    model: model || null,
    reasoning: reasoning || null,
  }
}
function ticketStory(history, stories = highlights(history)) {
  // Prefer a decision over a crowding outcome when the agent made a change.
  return stories.find((s) => s.kind !== 'crowding') || stories[0] || null
}
function newJournal() {
  return { version: 1, enabledAt: Date.now(), entries: [], shared: [] }
}
function playerName(alias) {
  check(
    typeof alias === 'string' &&
      /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,25}$/u.test(alias),
    'Use a name of 1–26 letters, numbers, spaces or simple punctuation.',
  )
  return alias
}

function publishedStats(data) {
  const saved = data.publicStats11
  const reach =
    data.card?.metrics?.reach ??
    (saved?.reachVersion === reachVersion && Number.isFinite(saved.reach)
      ? saved.reach
      : stationReach(data.history.at(-1).ledger.network))
  const stats = measures(data)
  if (data.profile?.swarm) stats.swarm = data.profile.swarm
  if (data.playMode) stats.playMode = data.playMode
  if (data.card) {
    stats.adjustedTrips = data.card.metrics.adjustedTrips
    const { alternatives, ...counts } = exploration(data)
    stats.exploration = counts
  }
  return { ...stats, reachVersion, reach }
}

// Publish only on completion or by explicit owner action. Never put the pending
// name in games.alias, which is also the visibility flag for every public read.
function publication(alias, data, previous) {
  const { agent, model, reasoning } = data.profile ?? identity(previous)
  delete data.pendingAlias
  delete data.publicStats
  data.publicStats11 = publishedStats(data)
  data.gallery14 = highlights(data.history)
  return [playerName(alias), agent, model, reasoning]
    .join('|')
    .replace(/\|+$/, '')
}

const random = () => randomBytes(32).toString('base64url')
const shortId = () => randomBytes(12).toString('hex')
const keyHash = (value) => hash(String(value || ''))
const codeHash = (s) => keyHash(String(s).replace(/[- ]/g, '').toUpperCase())
// Domain separation keeps a handoff secret from ever working as a browser cookie.
const handoffOwner = (token) => keyHash('handoff:' + token)
const minute = 60000
const claimLifetime = 7 * 24 * 60 * minute
const build = JSON.parse(readFileSync('public/strategies.json'))[0].version
// The page and API can load separate Next bundles but share the same league.
// Share its error constructor too, so expected validation failures still return 400.
export const Invalid =
  (globalThis.__parisLeagueInvalid ??= class Invalid extends Error {})
function check(ok, message) {
  if (!ok) throw new Invalid(message)
}
export function railEngine(id) {
  const seed = baseCase(id)
  const engine = (globalThis.__parisBench ??= { world: compile(inputs()) })
  if (engine.day?.seed !== seed) engine.day = scenario(seed)
  return engine
}
export function makeLeague(dir, databaseUrl) {
  const db = databaseUrl ? postgres(databaseUrl) : sqlite(dir)
  // Transfer-only GPE games remain replayable, outside the new demand rankings.
  const demand = databaseUrl
    ? "result::json->'state'->>'gpeDemand'='1'"
    : "json_extract(result,'$.state.gpeDemand')=1"
  const rankedCase = (seed) => (hasExpress(seed) ? ' AND ' + demand : '')
  const eligible = seeds.filter((id) => !lab(id))
  const globalSelection =
    'seed IN (' +
    eligible.join(',') +
    ') AND (seed % 200 < 100 OR ' +
    demand +
    ')'
  function scope({ query, write, list, lock, ownerLock }) {
    async function create(owner, seed, record = false, pendingAlias = null) {
      check(seeds.includes(seed), 'Unknown scenario.')
      check(!lab(seed), 'Planning Lab is closed to new runs. Use Standard 811.')
      await ownerLock(owner)
      check(
        (
          await query(
            'SELECT count(*) n FROM games WHERE owner=? AND created>?',
            owner,
            Date.now() - 60 * minute,
          )
        ).n < 12,
        'Twelve new runs per browser per hour. Try later.',
      )
      const id = shortId()
      await write(
        'INSERT INTO games(id,owner,version,created,seed,result,spectator) VALUES(?,?,?,?,?,?,?)',
        id,
        owner,
        build,
        Date.now(),
        seed,
        JSON.stringify({
          state: initial(seed),
          history: [],
          ...(pendingAlias ? { pendingAlias } : {}),
          ...(record ? { journal: newJournal() } : {}),
        }),
        random(),
      )
      return await query('SELECT * FROM games WHERE id=?', id)
    }
    async function issue(g) {
      const code = randomBytes(12)
        .toString('hex')
        .toUpperCase()
        .match(/.{6}/g)
        .join('-')
      const expires = Date.now() + 10 * minute
      if (g.until) await observe({ ...g, until: null }, 'disconnect')
      await write(
        'UPDATE games SET code=?,expiry=?,credential=NULL,until=NULL,revision=revision+1 WHERE id=?',
        codeHash(code),
        expires,
        g.id,
      )
      return { code, expires }
    }
    async function grant(g, args, data = JSON.parse(g.result)) {
      if (data.direct && data.validatedAt && g.score === null)
        data.playMode = 'assisted'
      // Keep attribution stable once the first budget has been accepted.
      if (!data.history.length) data.profile = reported(args)
      const access = random(),
        now = Date.now(),
        until = now + 1440 * minute
      // First validation belongs only to the owner's ticket, never a replay.
      data.validatedAt ??= now
      record(data, { ...g, until }, 'claim', now)
      const result = JSON.stringify(data)
      await write(
        'UPDATE games SET code=NULL,expiry=NULL,credential=?,until=?,result=?,revision=revision+1 WHERE id=?',
        keyHash(access),
        until,
        result,
        g.id,
      )
      return {
        access,
        until,
        contract: indexed(g.seed)
          ? planningRules(g.seed)
          : dynamic(g.seed)
            ? dynamicContract
            : contract,
        ...state({ ...g, until, result, revision: Number(g.revision) + 1 }),
      }
    }
    function state(g, all = false) {
      const {
        state: s,
        profile,
        playMode,
        handoff,
        direct,
        pendingAlias,
        journal,
        history,
        draftLine,
        committedLine,
        steering,
        card,
        trials,
      } = JSON.parse(g.result)
      const done = s.index === years
      return {
        run: g.id,
        spectator: g.spectator,
        revision: Number(g.revision),
        scenario: g.seed,
        version: g.version,
        paired: Number(g.until) > Date.now(),
        trace_enabled: !!journal,
        published: identity(g.alias).alias,
        ...(playMode ? { playMode } : {}),
        ...(direct
          ? {
              owner_claimed: !handoff,
              publish_on_finish: !!pendingAlias,
              ...(pendingAlias ? { alias: pendingAlias } : {}),
            }
          : {}),
        ...(done && g.id
          ? {
              result_path: g.alias
                ? s.gpe && !s.gpeDemand
                  ? '/map?entry=' + g.id
                  : '/leaderboard?case=' + g.seed + '#run-' + g.id
                : '/play?run=' + g.id,
            }
          : {}),
        ...reported(profile ?? identity(g.alias)),
        ...(done && card ? { card } : {}),
        completedYears: s.index,
        status: done ? 'complete' : g.paused ? 'paused' : 'playing',
        pausedBy: g.paused,
        ...(indexed(g.seed)
          ? { planning: budgetLeft({ state: s, trials }, g.seed) }
          : {}),
        summary: history.length
          ? {
              ...scorecard(
                s,
                history.map((h) => h.day),
              ),
              ...(card
                ? {
                    score: card.index,
                    units: 'MetroMind Index',
                    adjustedTrips: card.metrics.adjustedTrips,
                    indexDelta: card.delta,
                  }
                : {}),
            }
          : null,
        current: done
          ? null
          : {
              ...outlook(s),
              ...(steering ? { steering } : {}),
              draftLine,
              committedLine,
              designs: s.designs,
              cash: s.cash,
              debt: s.debt,
              ...(s.mobility ? { serviceMemory: s.mobility.memory } : {}),
              priceIndex: s.priceIndex,
              backlog: s.backlog,
              fleetGap: s.fleetGap,
              loans: s.loans,
              cumulativeOperatingDeficit: s.operatingDeficit,
              overdraftInterest: s.overdraftInterest,
              incidents: incidentYear(s.seed, s.index)
                ? railEngine(g.seed).day.incidents
                : [],
            },
        last: history.at(-1) ?? null,
        ...(all ? { history } : {}),
      }
    }
    async function leaderboard(seed, { page = 1, search = '' } = {}) {
      check(seeds.includes(seed), 'Unknown scenario.')
      check(
        Number.isInteger(page) &&
          page >= 1 &&
          page < 100000 &&
          typeof search === 'string' &&
          search.length <= 40,
        'Invalid page or search.',
      )
      const pool = await standings(list, build, seed, publicAlias)
      const size = 10
      const filter = search.trim().replace(/[%_]/g, '')
      const ranked =
        'WITH ranked AS (SELECT id,' +
        publicAlias +
        (databaseUrl
          ? ",result::json->'publicStats11'->>'playMode' AS mode,result::json->'publicStats11'->>'swarm' AS team"
          : ",json_extract(result,'$.publicStats11.playMode') AS mode,json_extract(result,'$.publicStats11.swarm') AS team") +
        ',score,rank() OVER (ORDER BY score DESC) AS position FROM ' +
        pool.table +
        ' WHERE version=? AND seed=?' +
        rankedCase(seed) +
        ' AND alias IS NOT NULL) '
      const where =
        ' FROM ranked WHERE (lower(alias) LIKE lower(?) OR lower(id) LIKE lower(?))'
      const params = [
        ...pool.args,
        build,
        seed,
        '%' + filter + '%',
        '%' + filter + '%',
      ]
      const total = Number(
        (await query(ranked + 'SELECT count(*) AS total' + where, ...params))
          .total,
      )
      const entries = (
        await list(
          ranked +
            'SELECT id,alias,score,position,mode,team' +
            where +
            ' ORDER BY score DESC,id LIMIT ? OFFSET ?',
          ...params,
          size,
          (page - 1) * size,
        )
      ).map(({ mode, team, ...row }) => ({
        ...(team ? { swarm: JSON.parse(team) } : {}),
        ...row,
        ...(mode ? { playMode: mode } : {}),
        ...identity(row.alias),
        ...pool.meta(row.id),
        position: Number(row.position),
      }))
      const models = baselines(seed).map(({ model, score }) => ({
        name: model,
        score,
      }))
      return {
        scenario: seed,
        page,
        total,
        size,
        units: indexed(seed) ? 'MetroMind Index' : 'adjusted trips per day',
        entries,
        models,
      }
    }
    // The caller holds this game's transaction lock. Commit telemetry with the game.
    async function observe(g, action, data = JSON.parse(g.result)) {
      if (!record(data, g, action)) return
      g.result = JSON.stringify(data)
      await write(
        'UPDATE games SET result=?,revision=revision+1 WHERE id=?',
        g.result,
        g.id,
      )
      g.revision = Number(g.revision) + 1
    }
    async function control(g, actor, action) {
      check(g.score === null, 'Run already complete.')
      if (actor === 'agent')
        check(
          g.paused !== 'owner',
          'Paused by the player. Wait for them to resume in the browser.',
        )
      const paused = action === 'pause' ? actor : null
      if (paused === g.paused) return g
      const data = JSON.parse(g.result)
      record(data, { ...g, paused }, action)
      const result = JSON.stringify(data)
      await write(
        'UPDATE games SET paused=?,result=?,revision=revision+1 WHERE id=?',
        paused,
        result,
        g.id,
      )
      return { ...g, paused, result, revision: Number(g.revision) + 1 }
    }
    async function agent(tool, args) {
      if (tool === 'rules') {
        const seed = args.scenario ?? defaultCase
        return indexed(seed)
          ? planningRules(seed)
          : dynamic(seed)
            ? dynamicContract
            : contract
      }
      if (tool === 'leaderboard')
        return await leaderboard(args.scenario ?? defaultCase, args)
      {
        if (tool === 'start_run') {
          const token = random()
          const g = await create(
            handoffOwner(token),
            args.scenario ?? defaultCase,
          )
          const data = JSON.parse(g.result)
          data.playMode = 'agent'
          data.direct = true
          data.handoff = true
          if (args.publish !== false)
            data.pendingAlias = playerName(directName(args))
          const start = await grant(g, args, data)
          const origin =
            process.env.RAIL_ORIGIN?.replace(/\/$/, '') ||
            'https://metro.dtsbourg.me'
          return {
            ...start,
            watch_url:
              origin +
              (args.language === 'fr' ? '/fr' : '') +
              '/map#watch=' +
              g.spectator,
            claim_url:
              origin +
              (args.language === 'fr' ? '/fr' : '') +
              '/claim#' +
              g.id +
              '.' +
              token,
            claim_until: Number(g.created) + claimLifetime,
          }
        }
        if (tool === 'claim_run') {
          const g = await query(
            'SELECT * FROM games WHERE code=? AND expiry>? AND version=?' +
              lock,
            codeHash(args.code),
            Date.now(),
            build,
          )
          check(
            g,
            'This code expired, was already used or does not exist. Ask the player for a fresh one.',
          )
          return await grant(g, args)
        }
        const g = await query(
          'SELECT * FROM games WHERE credential=? AND until>? AND version=?' +
            lock,
          keyHash(args.access),
          Date.now(),
          build,
        )
        check(g, 'Access expired or revoked. Pair again from the browser.')
        if (tool === 'new_run') {
          check(
            !JSON.parse(g.result).direct,
            'Use start_run for a separate, authorized game with its own ownership link.',
          )
          return await grant(
            await create(g.owner, args.scenario ?? defaultCase),
            args.agent || args.model || args.reasoning || args.swarm
              ? args
              : (JSON.parse(g.result).profile ?? {}),
          )
        }
        if (['state', 'history', 'get_stations'].includes(tool))
          await observe(g, tool)
        if (tool === 'state') return state(g)
        if (tool === 'history')
          return state(g, true).history.filter(
            (h) => !args.year || h.ledger.year === args.year,
          )
        if (['play', 'pause'].includes(tool))
          return state(await control(g, 'agent', tool))
        if (tool === 'get_stations')
          return searchStations(args.query, args.offset)
        const data = JSON.parse(g.result),
          s = data.state
        if (
          tool === 'scorecard' ||
          observationTools.includes(tool) ||
          ['evaluate', 'forecast'].includes(tool)
        ) {
          check(
            indexed(g.seed),
            'Start a Standard or Planning Lab run for v0.21 tools.',
          )
          if (tool === 'scorecard')
            return {
              rules: planningRules(g.seed).indexRules,
              card: data.card ?? null,
              planning: budgetLeft(data, g.seed),
            }
          const read = observationTools.includes(tool)
          if (!read) check(!g.paused, 'Paused. Check state before resuming.')
          let result
          try {
            result = read
              ? diagnostics(data, g.seed, railEngine(g.seed), tool, args)
              : experiment(data, g.seed, railEngine(g.seed), tool, args)
          } catch (e) {
            throw new Invalid(e.message)
          }
          if (!read) await observe(g, tool, data)
          return result
        }
        if (['quote_line', 'build_line', 'commit_works'].includes(tool)) {
          check(s.index < years, 'Run complete. Start a new run to try again.')
          check(
            args.year === 2026 + s.index,
            'Wrong year. Read state and use current.year.',
          )
          if (
            tool === 'commit_works' &&
            data.committedLine?.id === args.project
          )
            return data.committedLine
          if (tool !== 'quote_line') {
            check(!g.paused, 'Paused. Check state before resuming.')
            check(
              !data.committedLine,
              'One custom line is already committed for this budget.',
            )
          }
          const commit = tool === 'commit_works'
          if (commit)
            check(
              data.draftLine?.id === args.project,
              'Use the project ID from build_line.',
            )
          const line = commit ? data.draftLine.line : args.line
          let quote
          try {
            quote = assess(s, line)
          } catch (e) {
            throw new Invalid(e.message)
          }
          const o = outlook(s)
          const result = {
            line,
            quote,
            year: args.year,
            ...(s.modern
              ? {
                  estimate: {
                    ...demandEstimate(railEngine(g.seed), quote),
                    catchment: population(quote.points),
                  },
                }
              : {}),
            firstPayment:
              Math.round(
                installment(quote, 0) *
                  o.worksMultiplier *
                  (o.railShock?.capital ?? 1) *
                  1000,
              ) / 1000,
          }
          if (tool === 'quote_line') {
            await observe(g, tool, data)
            return result
          }
          const forecast = {
            reason: args.reason,
            expected_effect: args.expected_effect,
          }
          if (commit) {
            data.committedLine = {
              ...data.draftLine,
              commitForecast: forecast,
              committed: true,
            }
            delete data.draftLine
          } else
            data.draftLine = {
              ...result,
              id: shortId(),
              buildForecast: forecast,
            }
          await observe(g, tool, data)
          return data.committedLine || data.draftLine
        }
        check(['preview', 'decide'].includes(tool), 'Unknown tool.')
        if (tool === 'decide') {
          const prior = data.history.find((h) => h.key === args.key)
          if (prior) {
            check(
              prior.year === args.year &&
                (!args.swarm ||
                  JSON.stringify(prior.swarm) === JSON.stringify(args.swarm)) &&
                JSON.stringify(prior.plan) ===
                  JSON.stringify(
                    prior.plan.line
                      ? { ...args.plan, line: prior.plan.line }
                      : args.plan,
                  ),
              'Use a different key for a different decision.',
            )
            return { ...state(g), alreadyApplied: true }
          }
          check(!g.paused, 'Paused. Check state before resuming.')
        }
        check(s.index < years, 'Run complete. Start a new run to try again.')
        check(
          args.year === 2026 + s.index,
          'Wrong year. Read state and use current.year.',
        )
        if (tool === 'decide') {
          check(
            args.steering_id === data.steering?.id,
            'Player direction changed. Read state.current.steering and revise the plan. Include its id as steering_id beside plan in decide. If absent, omit steering_id.',
          )
        }
        const plan = data.committedLine
          ? { ...args.plan, line: data.committedLine.line }
          : args.plan
        let scenarioStep
        try {
          scenarioStep = advance(s, plan)
        } catch (e) {
          throw new Invalid(e.message)
        }
        const { ledger, next } = scenarioStep
        if (tool === 'preview') {
          await observe(g, tool, data)
          return { projection: ledger, remainingYears: years - next.index }
        }
        const observed = indexed(g.seed)
          ? observedDay(railEngine(g.seed), scenarioStep, plan)
          : null
        const metrics =
          observed?.day ?? operate(railEngine(g.seed), scenarioStep, plan)
        if (args.swarm) data.profile = { ...data.profile, swarm: args.swarm }
        data.history.push({
          ...(data.profile?.swarm ? { swarm: data.profile.swarm } : {}),
          year: args.year,
          key: args.key,
          ...(data.committedLine
            ? {
                worksForecast: {
                  line: 'C' + Object.keys(next.designs).length,
                  opens: data.committedLine.quote.opens,
                  build: data.committedLine.buildForecast,
                  commit: data.committedLine.commitForecast,
                },
              }
            : {}),
          plan,
          ledger,
          day: metrics,
          ...(s.modern ? { reach: stationReach(ledger.network) } : {}),
        })
        if (data.steering && data.research && data.steering.contribute) {
          const measure = (h) =>
            h
              ? {
                  completed: h.day.completed,
                  denied: h.day.denied,
                  debt: h.ledger.debt,
                  price: h.plan.price,
                  upkeep: h.plan.upkeep,
                  starts: h.plan.start.length + (h.plan.line ? 1 : 0),
                }
              : null
          data.research.events.push({
            year: args.year,
            scenario: g.seed,
            priority: data.steering.priority,
            before: measure(data.history.at(-2)),
            after: measure(data.history.at(-1)),
          })
        }
        if (data.journal && args.trace) {
          const { source, topic, summary } = args.trace
          data.journal.entries.push({ year: args.year, source, topic, summary })
        }
        if (data.steering) data.playMode = 'assisted'
        delete data.steering
        record(data, g, tool)
        if (observed) {
          data.card = indexCard(data.history, next, data.card)
          data.diagnostics = observed.diagnostics
          delete data.requests
        }
        data.state = next
        delete data.draftLine
        delete data.committedLine
        // Persist the score and public projection in the same locked transaction.
        const alias =
          next.index === years && data.pendingAlias
            ? publication(data.pendingAlias, data, g.alias)
            : g.alias
        const updated = {
          ...g,
          alias,
          revision: g.revision + 1,
          result: JSON.stringify(data),
        }
        const result = state(updated)
        await write(
          'UPDATE games SET result=?,score=?,alias=?,revision=revision+1 WHERE id=?',
          updated.result,
          next.index === years ? result.summary.score : null,
          alias,
          g.id,
        )
        return result
      }
    }
    async function browser(secret, body) {
      if (body.action === 'watch') {
        const published = !!body.entry
        const projected =
          published && typeof body.entry === 'string' && isReplay(body.entry)
        const snapshot =
          published &&
          typeof body.entry === 'string' &&
          Object.hasOwn(snapshots, body.entry)
            ? snapshots[body.entry]
            : null
        // Resolve only while the original is published, including after a rename.
        const value = snapshot
          ? (
              await list(
                'SELECT id,seed FROM games WHERE version=? AND seed IN (11,211,411) AND alias IS NOT NULL AND score IS NOT NULL',
                build,
              )
            ).find((row) => replayKey(row.id, row.seed) === body.entry)?.id
          : projected
            ? (await sources(list, build)).get(body.entry)
            : published
              ? body.entry
              : body.spectator
        check(
          typeof value === 'string' &&
            (published ? /^[a-f0-9]{24}$/ : /^[A-Za-z0-9_-]{43}$/).test(value),
          'Invalid replay link.',
        )
        const clause = published ? 'id=? AND alias IS NOT NULL' : 'spectator=?'
        const meta = await query(
          'SELECT revision,until FROM games WHERE ' + clause + ' AND version=?',
          value,
          build,
        )
        check(meta, 'This link is no longer active.')
        if (
          body.revision === meta.revision &&
          (body.paired === undefined ||
            body.paired === Number(meta.until) > Date.now())
        )
          return { unchanged: true }
        const g = await query(
          'SELECT id,owner,result,seed,' +
            publicAlias +
            ',score,paused,revision,until FROM games WHERE ' +
            clause +
            ' AND version=?',
          value,
          build,
        )
        check(g, 'This link is no longer active.')
        const actual = state(g, true)
        const { status, revision } = actual
        const { summary, history, scenario } = snapshot
          ? watch24(snapshot, actual.history)
          : projected
            ? replayWatch(body.entry, actual.history)
            : actual
        const stories = published ? highlights(history) : []
        const progress = {
          revision,
          status,
          paired: Number(g.until) > Date.now(),
          activity: activityView(JSON.parse(g.result).activity),
          ...(indexed(g.seed)
            ? { exploration: exploration(JSON.parse(g.result)) }
            : {}),
        }
        if (
          !published &&
          body.revision != null &&
          body.seenYears === history.length &&
          status !== 'complete'
        )
          return { ...progress, activityOnly: true }
        return {
          scenario,
          ...progress,
          ...(actual.swarm ? { swarm: actual.swarm } : {}),
          ...(snapshot
            ? {
                replayedFrom: g.seed,
                originalId: value,
                omittedStarts: snapshot.omitted,
              }
            : {}),
          ...(projected ? { replayedFrom: 11, originalId: value } : {}),
          ...(!published && g.owner === keyHash(secret)
            ? { ownerRun: g.id }
            : {}),
          ...identity(g.alias),
          ...(published
            ? {
                traces: sharedNotes(JSON.parse(g.result).journal),
                stories,
                ticketStory: ticketStory(history, stories),
              }
            : {}),
          summary,
          history: history.map(({ year, plan, day, ledger, swarm }) => ({
            ...(swarm ? { swarm } : {}),
            year,
            day,
            ledger,
            plan: { ...plan, memo: 'Replay' },
          })),
        }
      }
      const owner = keyHash(secret)
      // Load the booklet only on demand, outside the three-second polling path.
      if (body.action === 'carnet') {
        const projection = databaseUrl
          ? `result::json->>'validatedAt' AS stamp,
             result::json->'history'->(-1)->'ledger'->>'ticket' AS fare,
             result::json->'history'->(-1)->>'year' AS season,
             result::json->'profile'->>'agent' AS agent`
          : `json_extract(result,'$.validatedAt') AS stamp,
             json_extract(result,'$.history[#-1].ledger.ticket') AS fare,
             json_extract(result,'$.history[#-1].year') AS season,
             json_extract(result,'$.profile.agent') AS agent`
        const tickets = await list(
          'SELECT id,seed,score,created,' +
            projection +
            ' FROM games WHERE owner=? AND version=? ORDER BY created DESC,id LIMIT 100',
          owner,
          build,
        )
        return {
          tickets: tickets.map(
            ({ id, seed, score, created, stamp, fare, season, agent }) => ({
              id,
              seed,
              score,
              agent,
              issuedAt: Number(created),
              validatedAt: Number(stamp) || null,
              fare: Number(fare) || null,
              year: Number(season) || null,
            }),
          ),
        }
      }
      if (body.action === 'board')
        return await leaderboard(body.scenario ?? defaultCase, body)
      {
        const { action = 'read', id } = body
        let g,
          info = {}
        if (action === 'claimOwner') {
          const invalid = 'Invalid, expired or already claimed link.'
          check(
            typeof id === 'string' &&
              /^[a-f0-9]{24}$/.test(id) &&
              typeof body.token === 'string' &&
              /^[A-Za-z0-9_-]{43}$/.test(body.token),
            invalid,
          )
          // Lock against concurrent claims, agent budgets and publication.
          g = await query(
            'SELECT * FROM games WHERE id=? AND version=? AND owner=?' + lock,
            id,
            build,
            handoffOwner(body.token),
          )
          check(g && Number(g.created) + claimLifetime > Date.now(), invalid)
          const data = JSON.parse(g.result)
          check(data.handoff, invalid)
          delete data.handoff
          await write(
            'UPDATE games SET owner=?,result=?,revision=revision+1 WHERE id=?',
            owner,
            JSON.stringify(data),
            id,
          )
        } else if (action === 'create') {
          g = await create(
            owner,
            body.scenario ?? defaultCase,
            body.record === true,
            body.autoPublish === true ? playerName(body.alias) : null,
          )
          info = await issue(g)
        } else if (id) {
          g = await query(
            'SELECT * FROM games WHERE owner=? AND id=? AND version=?' +
              (action === 'read' ? '' : lock),
            owner,
            id,
            build,
          )
          check(g, 'Run unavailable in this browser.')
        } else
          g = await query(
            'SELECT * FROM games WHERE owner=? AND version=? ORDER BY created DESC LIMIT 1',
            owner,
            build,
          )
        if (!['read', 'create', 'claimOwner'].includes(action)) {
          check(g && id, 'Select a run first.')
          if (action === 'delete') {
            check(body.confirm === g.id, 'Confirm deletion.')
            await write('DELETE FROM games WHERE id=? AND owner=?', id, owner)
            g = await query(
              'SELECT * FROM games WHERE owner=? AND version=? ORDER BY created DESC LIMIT 1',
              owner,
              build,
            )
          } else if (
            [
              'autoPublish',
              'journal',
              'shareNotes',
              'steer',
              'cancelSteer',
              'research',
            ].includes(action)
          ) {
            const data = JSON.parse(g.result)
            if (action === 'autoPublish') {
              check(g.score === null, 'Run already complete.')
              check(typeof body.autoPublish === 'boolean', 'Invalid choice.')
              if (body.autoPublish) data.pendingAlias = playerName(body.alias)
              else delete data.pendingAlias
            } else if (action === 'journal') {
              check(typeof body.record === 'boolean', 'Invalid choice.')
              if (body.record) {
                check(g.score === null, 'Run already complete.')
                data.journal ??= newJournal()
              } else delete data.journal
            } else if (action === 'shareNotes') {
              check(
                g.alias && g.score !== null && data.journal,
                'Publish the run first.',
              )
              check(
                Array.isArray(body.years) &&
                  body.years.length <= 30 &&
                  body.years.every((y) =>
                    data.journal.entries.some((e) => e.year === y),
                  ),
                'Choose existing notes.',
              )
              data.journal.shared = [...new Set(body.years)]
              data.journal.sharedAt = body.years.length ? Date.now() : null
            } else if (action === 'research') {
              check(
                typeof body.consent === 'boolean',
                'Choose whether to participate.',
              )
              if (body.consent) {
                check(g.score === null, 'Run already complete.')
                data.research ??= {
                  version: 'steering-1',
                  grantedAt: Date.now(),
                  events: [],
                }
              } else {
                delete data.research
                if (data.steering) delete data.steering.contribute
              }
            } else if (action === 'cancelSteer') {
              delete data.steering
            } else {
              check(g.score === null, 'Run already complete.')
              check(g.paused === 'owner', 'Pause the run first.')
              check(
                Object.hasOwn(priorities, body.priority) &&
                  typeof body.priority === 'string',
                'Select a priority.',
              )
              data.steering = {
                id: shortId(),
                year: 2026 + data.state.index,
                priority: body.priority,
                instruction: priorities[body.priority][0],
                ...(data.research ? { contribute: true } : {}),
              }
            }
            delete data.publicStats
            if (g.alias) data.publicStats11 = publishedStats(data)
            await write(
              'UPDATE games SET result=?,revision=revision+1 WHERE id=?',
              JSON.stringify(data),
              id,
            )
          } else if (action === 'share' || action === 'hide')
            await write(
              'UPDATE games SET spectator=?,revision=revision+1 WHERE id=?',
              action === 'share' ? random() : null,
              id,
            )
          else if (action === 'pair') info = await issue(g)
          else if (action === 'revoke') {
            await observe({ ...g, until: null }, 'disconnect')
            await write(
              'UPDATE games SET credential=NULL,code=NULL,until=NULL,revision=revision+1 WHERE id=?',
              id,
            )
          } else if (['pause', 'play'].includes(action))
            await control(g, 'owner', action)
          else if (action === 'publish') {
            check(g.score !== null, 'Finish all 30 years before publishing.')
            const data = JSON.parse(g.result)
            await write(
              'UPDATE games SET alias=?,result=?,revision=revision+1 WHERE id=?',
              publication(body.alias, data, g.alias),
              JSON.stringify(data),
              id,
            )
          } else if (action === 'unpublish') {
            const data = JSON.parse(g.result)
            delete data.publicStats
            delete data.pendingAlias
            delete data.publicStats11
            delete data.gallery14
            if (data.journal) {
              data.journal.shared = []
              data.journal.sharedAt = null
            }
            await write(
              'UPDATE games SET alias=NULL,result=?,revision=revision+1 WHERE id=?',
              JSON.stringify(data),
              id,
            )
          } else throw new Invalid('Unknown action.')
        }
        const runs = await list(
          'SELECT id,seed,created,score FROM games WHERE owner=? AND version=? ORDER BY created DESC LIMIT 100',
          owner,
          build,
        )
        const row = g
          ? await query('SELECT * FROM games WHERE id=?', g.id)
          : null
        const {
          research,
          journal,
          activity,
          pendingAlias,
          validatedAt,
          history,
        } = row ? JSON.parse(row.result) : {}
        return {
          runs,
          game: row
            ? {
                ...state(row, true),
                pendingAlias: pendingAlias ?? null,
                validatedAt: validatedAt ?? null,
                ticketStory: ticketStory(history),
                activity: activityView(activity),
                ...(indexed(row.seed)
                  ? { exploration: exploration(JSON.parse(row.result)) }
                  : {}),
              }
            : null,
          research: research ?? null,
          journal: journal ?? null,
          ...info,
        }
      }
    }
    return { agent, browser }
  }
  return {
    close: db.close,
    async gallery(id = null, offset = 0) {
      if (id !== null && !validEntry(id)) return { entries: [], next: null }
      check(
        Number.isSafeInteger(offset) && offset >= 0 && offset <= 1000000,
        'Invalid page.',
      )
      const size = id ? 1 : 48
      // Older publications have no gallery projection. Extract only their history,
      // then apply the same allowlist on the server without writing to the game.
      const field = databaseUrl
        ? "COALESCE(result::json->>'gallery14',result::json->>'history')"
        : "COALESCE(json_extract(result,'$.gallery14'),json_extract(result,'$.history'))"
      const rows = await db.read(
        'SELECT id,seed,' +
          publicAlias +
          ',revision,' +
          field +
          ' AS payload FROM games WHERE version=? AND alias IS NOT NULL AND score IS NOT NULL' +
          (id ? ' AND id=?' : '') +
          ' ORDER BY created DESC,id LIMIT ? OFFSET ?',
        build,
        ...(id ? [id] : []),
        size + 1,
        offset,
      )
      return {
        next: rows.length > size ? offset + size : null,
        entries: rows
          .slice(0, size)
          .map(({ id, seed, alias, revision, payload }) => {
            const records = JSON.parse(payload)
            return {
              id,
              seed,
              ...identity(alias),
              revision: Number(revision),
              stories: records[0]?.ledger ? highlights(records) : records,
            }
          }),
      }
    },
    async publishedScore(id) {
      if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) return null
      const [row] = await db.read(
        'SELECT score FROM games WHERE id=? AND version=? AND alias IS NOT NULL AND score IS NOT NULL',
        id,
        build,
      )
      return row ?? null
    },
    // A single indexed read. Existing publications without a projection are
    // reduced server-side. No private history crosses the client boundary.
    async networks(seed, offset = 0, entry = null) {
      check(
        seeds.includes(seed) &&
          Number.isSafeInteger(offset) &&
          offset >= 0 &&
          offset <= 1000000 &&
          (entry === null || validEntry(entry)),
        'Invalid selection.',
      )
      const field = databaseUrl
        ? "result::json -> 'history' -> (-1) -> 'ledger' ->> 'network'"
        : "json_extract(result,'$.history[#-1].ledger.network')"
      const size = 60
      const pool = await standings(db.read, build, seed, publicAlias)
      const rows = await db.read(
        'SELECT id,' +
          publicAlias +
          ',' +
          field +
          ' AS network FROM ' +
          pool.table +
          ' WHERE version=? AND seed=?' +
          rankedCase(seed) +
          ' AND alias IS NOT NULL AND score IS NOT NULL' +
          (entry ? ' AND id=?' : '') +
          ' ORDER BY score DESC,id LIMIT ? OFFSET ?',
        ...pool.args,
        build,
        seed,
        ...(entry ? [entry] : []),
        size + 1,
        offset,
      )
      return {
        next: rows.length > size ? offset + size : null,
        entries: rows.slice(0, size).map(({ id, alias, network }) => {
          const plan = network ? JSON.parse(network) : null
          return {
            id,
            ...identity(alias),
            ...pool.meta(id),
            network: networkProjection(plan),
          }
        }),
      }
    },
    async research(seed) {
      check(seeds.includes(seed), 'Invalid selection.')
      const cases = await Promise.all(
        family(seed).map(async (id) => {
          const rows = await db.read(
            'SELECT ' +
              publicAlias +
              ',score FROM games WHERE version=? AND seed=?' +
              rankedCase(id) +
              ' AND alias IS NOT NULL AND score IS NOT NULL',
            build,
            id,
          )
          return rows.map(({ alias, score }) => ({ ...identity(alias), score }))
        }),
      )
      return modelBoard(cases)
    },
    async competitors(seed) {
      check(seeds.includes(seed), 'Invalid selection.')
      const pool = await standings(db.read, build, seed, publicAlias)
      const rows = await db.read(
        'SELECT id,' +
          publicAlias +
          ' FROM ' +
          pool.table +
          ' WHERE version=? AND seed=?' +
          rankedCase(seed) +
          ' AND alias IS NOT NULL AND score IS NOT NULL ORDER BY score DESC,id',
        ...pool.args,
        build,
        seed,
      )
      return rows.map(({ id, alias }) => ({
        id,
        alias: identity(alias).alias,
        ...pool.meta(id),
      }))
    },
    async results(
      seed,
      offset = 0,
      size = 60,
      scope = 'case',
      original = false,
    ) {
      const includeGpe = scope === 'version' && boardModes.includes(seed - 11)
      const global = seed === globalBoard
      check(
        (global || seeds.includes(seed)) &&
          Number.isSafeInteger(offset) &&
          offset >= 0 &&
          offset <= 1000000,
        'Invalid selection.',
      )
      const field = databaseUrl
        ? "COALESCE(result::json->>'publicStats11',result)"
        : "COALESCE(json_extract(result,'$.publicStats11'),result)"
      // Older publications need only their last timetable for the lookup.
      const network = databaseUrl
        ? "CASE WHEN result::json->'publicStats11'->>'reachVersion' = ? THEN NULL ELSE result::json->'history'->(-1)->'ledger'->>'network' END"
        : "CASE WHEN json_extract(result,'$.publicStats11.reachVersion') = ? THEN NULL ELSE json_extract(result,'$.history[#-1].ledger.network') END"
      const pool = await standings(
        db.read,
        build,
        seed,
        publicAlias,
        includeGpe,
      )
      // Read each original publication once. Synthetic Classic replays only
      // belong to 411. The transfer-only GPE pilot is still unranked.
      const selection = global
        ? globalSelection
        : includeGpe
          ? '(seed=? OR (seed=? AND ' + demand + '))'
          : 'seed=?' + rankedCase(seed)
      const rows = await db.read(
        'SELECT id,seed,created,' +
          publicAlias +
          ',score,rank() OVER (ORDER BY score DESC) AS position,' +
          network +
          ' AS network,' +
          field +
          ' AS payload FROM ' +
          pool.table +
          ' WHERE version=? AND ' +
          selection +
          ' AND alias IS NOT NULL AND score IS NOT NULL ORDER BY score DESC,id' +
          (global ? '' : ' LIMIT ? OFFSET ?'),
        reachVersion,
        ...pool.args,
        build,
        ...(global
          ? []
          : [seed, ...(includeGpe ? [seed + 100] : []), size + 1, offset]),
      )
      // Scores stored before the Index are in trips/day. Project the same
      // public metrics used by Profiles before sorting and paginating.
      // Report elapsed whole minutes, never the owner's private connection stamp.
      const now = Date.now()
      let entries = rows.map(
        ({ id, seed: source, created, alias, score, position, payload, network }) => {
          const data = JSON.parse(payload)
          const {
            reachVersion: version,
            reach,
            ...stats
          } = data.points ? data : measures(data)
          const projected = projectedStats(id)
          return {
            ...stats,
            ...pool.meta(id),
            ...projected,
            ageMinutes: Math.max(0, Math.floor((now - Number(created)) / minute)),
            ...(global || scope === 'version' || indexed(source)
              ? { seed: source }
              : {}),
            reach:
              projected?.reach ??
              (version === reachVersion && Number.isFinite(reach)
                ? reach
                : stationReach(network ? JSON.parse(network) : null)),
            id,
            ...identity(alias),
            score: projected?.adjustedTrips ?? stats.adjustedTrips ?? score,
            ...(indexed(source) ? { index: score } : {}),
            position: Number(position),
          }
        },
      )
      if (global) {
        if (!original)
          entries = entries.map((run) => {
            if (modern(run.seed)) return run
            const mapId = replayKey(run.id, run.seed)
            const replay = snapshots[mapId]
            if (!replay) return { ...run, originalOnly: true }
            return {
              ...run,
              ...replay.stats,
              score: replay.stats.adjustedTrips,
              mapId,
              omittedStarts: replay.omitted,
            }
          })
        const reach = Object.fromEntries(
          entries.map((row) => [row.id, row.reach]),
        )
        entries = profiles(entries, reach)
          .map(({ run, index, rank }) => ({
            ...run,
            index,
            position: rank,
          }))
          .slice(offset)
      }
      return {
        seed,
        next: entries.length > size ? offset + size : null,
        entries: entries.slice(0, size),
        baselines: global || offset || size === 3 ? [] : baselines(seed),
      }
    },
    agent: (tool, args) => db.tx((ops) => scope(ops).agent(tool, args)),
    browser: (secret, body) => db.tx((ops) => scope(ops).browser(secret, body)),
    limit: (bucket, maximum, expires) =>
      db.tx(async (ops) => {
        if (Math.random() < 0.02)
          await ops.write('DELETE FROM rail_limits WHERE expires<?', Date.now())
        const hit = await ops.query(
          'INSERT INTO rail_limits(bucket,hits,expires) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=rail_limits.hits+1 RETURNING hits',
          bucket,
          expires,
        )
        return hit.hits <= maximum
      }),
  }
}
export function league() {
  if (process.env.VERCEL && !process.env.DATABASE_URL)
    throw Error('Database required')
  return (globalThis.__parisLeague ??= makeLeague(
    process.env.RAIL_DATA_DIR || join(process.cwd(), '.rail-data'),
    process.env.DATABASE_URL,
  ))
}
export function cookie(request) {
  const v = request.cookies.get('rail_owner')?.value
  return v && /^[a-zA-Z0-9_-]{43}$/.test(v) ? v : random()
}
