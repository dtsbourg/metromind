// The engine never imports the model client or evaluates a policy's code.
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { colors, mode } from '../lib/engine.mjs'
const bytes = (f) => readFileSync(process.cwd() + '/sim/' + f)
const unpack = (b) => JSON.parse(gunzipSync(b))
export const hash = (b) => createHash('sha256').update(b).digest('hex')
export const seeds = [11, 29, 47]
export const boundaries = [4, 10, 16, 20, 28].map((x) => x * 3600)
export const periods = ['04–10', '10–16', '16–20', '20–04']
export const limits = { reserve: 3, lease: 1, staff: 3 }
export const funds = 900000
export const patience = 2700
export const capacities = Object.fromEntries(
  Object.keys(colors).map((l) => [
    l,
    {
      M1: 720,
      M3B: 350,
      M7B: 350,
      M4: 720,
      M14: 1000,
      A: 2500,
      B: 1700,
      C: 1600,
      D: 1860,
      E: 1600,
    }[l] ?? [620, 1600, 1150, 650][mode(l)],
  ]),
)
const lines = Object.keys(capacities)
const impact = {
  11: [null, null, null, null],
  29: ['B', 'M4', 'A', 'D'],
  47: ['M13', 'C', 'M1', 'E'],
}
export const contract = {
  objective:
    'Maximize completed journeys minus total queue and transfer-walk seconds divided by 3600. Every journey counts once. Riders abandon after 45 minutes per boarding. Trains respect their stops. Transfer passengers join the next queue.',
  budgetEuros: funds,
  windows: periods,
  limits,
  rules:
    'Unused funds carry across all four windows. Scheduled operations are prepaid. The incident line loses 25% of nominal capacity for trains starting in this window. Train capacities are locked for the entire run. Reserve adds 20% of nominal capacity for this window. Lease adds 15% from the NEXT window through close. A lease can be bought once per line. Effects add. Staff reduces transfer walks starting at one group this window by 30%, minimum 60s. Passing costs nothing. Each action targets a listed quote. Demand and routes do not change with your decisions.',
  observation:
    'Forecast boardings and transfers are intended legs before losses. Last-window reports count events in that window. Denied attempts include repeats. Walk time is charged at alighting. Unserved riders time out after the last train if necessary. Staff quotes cover the 15 largest planned transfer groups this window.',
  reply: {
    actions: [],
    reason: 'Nonempty rationale, use an empty actions array to pass.',
    expected_effect: 'Nonempty prediction of passenger or budget impact.',
  },
}
export function validate(plan, offers, cash) {
  if (
    !plan ||
    Object.getPrototypeOf(plan) !== Object.prototype ||
    Object.keys(plan).sort().join(',') !== 'actions,expected_effect,reason' ||
    !Array.isArray(plan.actions) ||
    ![plan.reason, plan.expected_effect].every(
      (s) => typeof s === 'string' && s.trim() && s.length <= 1000,
    )
  )
    throw Error(
      'Expected actions array, reason and expected_effect (1–1000 characters each)',
    )
  const bills = [],
    usage = { reserve: 0, lease: 0, staff: 0 }
  for (const action of plan.actions) {
    if (typeof action !== 'string' || !Object.hasOwn(offers, action))
      throw Error('Unknown or unavailable quote')
    const type = action.split(':')[0]
    if (++usage[type] > limits[type] || bills.some((b) => b.action === action))
      throw Error('Duplicate action or resource limit exceeded')
    bills.push({ action, euros: offers[action] })
  }
  const cost = bills.reduce((n, b) => n + b.euros, 0)
  if (cost > cash) throw Error('Insufficient funds')
  return { bills, cost }
}
export function windowAt(time) {
  return time < boundaries[1]
    ? 0
    : time < boundaries[2]
      ? 1
      : time < boundaries[3]
        ? 2
        : 3
}
export function score(m) {
  return m.completed - (m.queueSeconds + m.walkSeconds) / 3600
}
const stats = () => ({
  entered: 0,
  boardings: 0,
  alightings: 0,
  completed: 0,
  transfers: 0,
  transferBoardings: 0,
  deniedAttempts: 0,
  peopleDenied: 0,
  abandoned: 0,
  noRoute: 0,
  queueSeconds: 0,
  walkSeconds: 0,
})
export function inputs() {
  const rail = bytes('../public/rail.bin'),
    catalog = bytes('routes.bin')
  const calibration = JSON.parse(bytes('calibration.json'))
  if (hash(rail) !== calibration.railSHA256)
    throw Error('Timetable and demand mismatch')
  const data = unpack(rail),
    routes = unpack(catalog)
  const signature = hash(Buffer.concat([rail, catalog, bytes('world.mjs')]))
  return { data, ...routes, signature, expected: calibration.targetEntries }
}
export function scenario(seed) {
  if (!seeds.includes(seed)) throw Error('Unknown scenario')
  const data = bytes('scenarios/' + seed + '.bin')
  return {
    requests: unpack(data),
    digest: hash(data),
    seed,
    incidents: impact[seed],
  }
}
// An indexed departure contains a call number and a downstream alighting index.
// The index is immutable. Each session allocates its own queues and ledgers.
export function compile(db) {
  const { data, legs, noDrop } = db
  const service = legs.map(() => []),
    lookup = new Map(),
    calls = [],
    events = [],
    departures = []
  const n = data.stations.length
  for (const [id, [line, a, b]] of legs.entries())
    lookup.set((lines.indexOf(line) * n + a) * n + b, id)
  const runs = data.runs.map(([pattern, t, blocked = []], id) => {
    const [path, st] = data.patterns[pattern],
      line = data.paths[path][0],
      l = lines.indexOf(line),
      offset = calls.length
    if (l < 0 || st.length >= 128) throw Error('Unsupported timetable')
    for (let j = 0; j < st.length; j++) {
      const time = t[4 * j],
        depart = t[4 * j + 1],
        k = calls.length
      calls.push({ id, j, line, station: st[j], time, depart, offset })
      if (j > 0) events.push({ time, k, dep: 0 })
      if (j < st.length - 1 && !blocked.includes(j)) {
        const ev = { time: depart, k, dep: 1 }
        departures.push(ev)
        events.push(ev)
      }
    }
    return { line, offset, start: t[1], st, t }
  })
  events.sort((a, b) => a.time - b.time || a.dep - b.dep || a.k - b.k)
  departures.sort((a, b) => a.time - b.time || a.k - b.k)
  for (const { k } of departures) {
    const { id, j, line, station } = calls[k],
      st = runs[id].st
    const prefix = (lines.indexOf(line) * n + station) * n
    for (let b = j + 1; b < st.length; b++) {
      const key = lookup.get(prefix + st[b])
      if (key !== undefined && !noDrop[id]?.includes(b))
        service[key].push(k * 128 + b)
    }
  }
  return { ...db, runs, calls, events, service }
}
export function forecast(world, requests) {
  const forecasts = periods.map(() => ({
    byLine: Object.fromEntries(
      lines.map((l) => [
        l,
        { trainStarts: 0, intendedBoardings: 0, capacity: capacities[l] },
      ]),
    ),
    hubs: {},
  }))
  for (const r of world.runs)
    forecasts[windowAt(r.start)].byLine[r.line].trainStarts++
  let demand = 0
  for (const [time, count, id] of requests) {
    demand += count
    if (id < 0) continue
    const row = forecasts[windowAt(time)],
      path = world.routes[id]
    for (let j = 0; j < path.length; j += 2) {
      const [l, , to] = world.legs[path[j]]
      row.byLine[l].intendedBoardings += count
      if (j + 1 < path.length) row.hubs[to] = (row.hubs[to] || 0) + count
    }
  }
  if (demand !== world.expected) throw Error('Entry demand mismatch')
  for (const row of forecasts)
    row.hubs = Object.entries(row.hubs)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([id, transfers]) => ({
        id,
        name: world.data.stations[id][0],
        transfers,
      }))
  return forecasts
}
export function session(world, scenario) {
  const { runs, calls, events, routes, service } = world,
    { requests, seed, incidents } = scenario
  scenario.monitor?.start(world)
  const forecasts = forecast(world, requests)
  const capacity = new Int32Array(runs.length),
    load = new Int32Array(runs.length)
  const boards = new Int32Array(calls.length),
    exits = new Int32Array(calls.length)
  const awaiting = new Array(calls.length),
    alight = new Array(calls.length)
  const windows = periods.map(stats),
    byLine = periods.map(() =>
      Object.fromEntries(
        lines.map((l) => [
          l,
          { boarded: 0, denied: 0, fullDepartures: 0, peakLoad: 0 },
        ]),
      ),
    )
  const leases = new Set(),
    history = [],
    stationDenials = new Int32Array(world.data.stations.length)
  let cash = funds,
    round = 0,
    event = 0,
    next = 0
  function inspect() {
    if (round === 4) return { done: true, report: report() }
    const { byLine: projection, hubs } = forecasts[round]
    const quotes = {}
    for (const l of lines) {
      const base = [20000, 45000, 28000, 19000][mode(l)]
      if (projection[l].trainStarts)
        quotes['reserve:' + l] = base + projection[l].trainStarts * 260
      if (round < 3 && !leases.has(l))
        quotes['lease:' + l] =
          base * 2 +
          forecasts
            .slice(round + 1)
            .reduce((a, r) => a + r.byLine[l].trainStarts, 0) *
            120
    }
    for (const hub of hubs) quotes['staff:' + hub.id] = 35000
    return structuredClone({
      round: round + 1,
      period: periods[round],
      remainingEuros: cash,
      leased: [...leases],
      capacityIncident: incidents[round],
      forecast: { byLine: projection, hubs },
      quotes,
      previous: history.at(-1) ?? null,
    })
  }
  function enqueue(p, from, after = -1) {
    const list = service[routes[p.path][p.leg]]
    let lo = 0,
      hi = list.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      const slot = Math.floor(list[mid] / 128),
        t = calls[slot].depart
      if (t < from || (t === from && slot <= after)) lo = mid + 1
      else hi = mid
    }
    const limit = p.ready + patience
    for (; lo < list.length; lo++) {
      const code = list[lo],
        k = Math.floor(code / 128)
      if (calls[k].depart > limit) break
      p.to = code % 128
      ;(awaiting[k] ??= []).push(p)
      return
    }
    const m = windows[windowAt(limit)]
    m.abandoned += p.n
    m.queueSeconds += p.n * patience
  }
  function step(input) {
    if (round >= 4) throw Error('Episode finished')
    const plan = structuredClone(input)
    const { cost, bills } = validate(plan, inspect().quotes, cash)
    const before = cash
    cash -= cost
    const staff = new Set(),
      extra = new Set(),
      incoming = []
    for (const { action } of bills) {
      const [kind, k] = action.split(':')
      if (kind === 'lease') incoming.push(k)
      else if (kind === 'reserve') extra.add(k)
      else staff.add(Number(k))
    }
    const incident = incidents[round]
    for (let i = 0; i < runs.length; i++) {
      const { start, line } = runs[i]
      if (windowAt(start) !== round) continue
      const pct =
        100 +
        (extra.has(line) ? 20 : 0) +
        (leases.has(line) ? 15 : 0) -
        (line === incident ? 25 : 0)
      capacity[i] = Math.floor(
        (capacities[line] * pct * (scenario.factors?.[line] ?? 1)) / 100,
      )
    }
    const end = boundaries[round + 1],
      m = windows[round]
    while (next < requests.length && requests[next][0] < end) {
      const [ready, n, path] = requests[next]
      m.entered += n
      if (path < 0) m.noRoute += n
      else enqueue({ ready, n, path, leg: 0, denied: false, tie: next }, ready)
      next++
    }
    while (event < events.length && events[event].time < end) {
      const { k, time, dep } = events[event++],
        { id, line, station, offset } = calls[k]
      const stat = byLine[round][line]
      if (!dep) {
        if (!alight[k]) continue
        for (const p of alight[k]) {
          const leg = routes[p.path]
          load[id] -= p.n
          scenario.monitor?.exit(station, p.n, p.leg + 1 !== leg.length)
          exits[k] += p.n
          m.alightings += p.n
          if (p.leg + 1 === leg.length) {
            m.completed += p.n
            continue
          }
          const walk = scenario.fastTransfers
            ? Math.max(60, Math.round(0.9 * leg[p.leg + 1]))
            : staff.has(station)
              ? Math.max(60, Math.round(0.7 * leg[p.leg + 1]))
              : leg[p.leg + 1]
          m.transfers += p.n
          m.walkSeconds += walk * p.n
          p.ready = time + walk
          p.leg += 2
          enqueue(p, p.ready)
        }
        alight[k] = null
        if (load[id] < 0) throw Error('Negative load')
        continue
      }
      const q = awaiting[k]
      const previousDenials = stat.denied
      if (q) {
        q.sort((a, b) => a.ready - b.ready || a.tie - b.tie)
        for (const p of q) {
          const take = Math.min(p.n, capacity[id] - load[id])
          if (take) {
            const passenger = take === p.n ? p : { ...p, n: take }
            ;(alight[offset + p.to] ??= []).push(passenger)
            load[id] += take
            scenario.monitor?.board(station, take, time - p.ready)
            boards[k] += take
            m.boardings += take
            stat.boarded += take
            m.queueSeconds += (time - p.ready) * take
            if (p.leg > 0) m.transferBoardings += take
          }
          if (p.n > take) {
            p.n -= take
            m.deniedAttempts += p.n
            stat.denied += p.n
            scenario.monitor?.denied(station, p.n, p.path)
            stationDenials[station] += p.n
            if (!p.denied) m.peopleDenied += p.n
            p.denied = true
            enqueue(p, time, k)
          }
        }
        awaiting[k] = null
      }
      scenario.monitor?.depart(
        id,
        round,
        boards[k],
        stat.denied - previousDenials,
        load[id],
        capacity[id],
      )
      if (load[id] > capacity[id]) throw Error('Capacity exceeded')
      if (load[id] === capacity[id]) stat.fullDepartures++
      stat.peakLoad = Math.max(stat.peakLoad, load[id])
    }
    for (const line of incoming) leases.add(line)
    const row = {
      round: round + 1,
      period: periods[round],
      incident,
      plan,
      before,
      cost,
      bills,
      after: cash,
      metrics: m,
      byLine: byLine[round],
    }
    history.push(row)
    round++
    return structuredClone(row)
  }
  function report() {
    if (round !== 4) throw Error('Incomplete episode')
    const totals = stats()
    for (const m of windows) for (const k in totals) totals[k] += m[k]
    if (
      totals.entered !== totals.completed + totals.abandoned + totals.noRoute ||
      totals.boardings !== totals.alightings ||
      load.some(Boolean) ||
      totals.entered !== world.expected ||
      cash < 0 ||
      cash + history.reduce((s, h) => s + h.cost, 0) !== funds
    )
      throw Error('Unreconciled run')
    const hotspots = Array.from(stationDenials, (denied, id) => ({
      id,
      name: world.data.stations[id][0],
      denied,
    }))
      .sort((a, b) => b.denied - a.denied)
      .slice(0, 10)
    return structuredClone({
      seed,
      engine: world.signature,
      demand: scenario.digest,
      totals,
      score: score(totals),
      spent: funds - cash,
      remaining: cash,
      hotspots,
      history,
    })
  }
  function snapshot() {
    const result = report()
    return {
      total: result.totals.completed,
      cap: Array.from(capacity),
      boards: Array.from(boards),
      exits: Array.from(exits),
    }
  }
  return { inspect, step, report, snapshot }
}
