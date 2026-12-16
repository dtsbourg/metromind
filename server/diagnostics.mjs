import { periods } from '../sim/world.mjs'
import { stationList } from '../sim/lines.mjs'
import { frequencyCosts } from '../sim/network.mjs'

// Observe only the accepted passenger day. Keep compact aggregates, never queues.
// Virtual dispatch platforms share their station object with the public stop.
export function monitorDay() {
  let stations, stop, lineFor, lines
  const deniedPaths = new Map()
  return {
    start(world) {
      lines = {}
      stations = []
      const ids = new Map()
      stop = world.data.stations.map((station, i) => {
        if (!ids.has(station)) {
          ids.set(station, i)
          stations[i] = [0, 0, 0, 0, 0]
        }
        return ids.get(station)
      })
      lineFor = world.runs.map(({ line }, i) => {
        const pattern = world.data.runs[i][0]
        const code =
          world.serviceCodes?.[world.data.patterns[pattern][0]] ?? line
        return (lines[code] ??= periods.map(() => [0, 0, 0, 0, 0]))
      })
    },
    board(id, n, seconds) {
      const row = stations[stop[id]]
      row[0] += n
      row[4] += seconds * n
    },
    exit(id, n, transfer) {
      const row = stations[stop[id]]
      row[1] += n
      if (transfer) row[2] += n
    },
    denied(id, n, path) {
      stations[stop[id]][3] += n
      deniedPaths.set(path, (deniedPaths.get(path) ?? 0) + n)
    },
    depart(id, period, boarded, denied, load, capacity) {
      const row = lineFor[id][period]
      row[0] += boarded
      row[1] += denied
      row[2] += Number(load === capacity)
      row[3] = Math.max(row[3], load)
      row[4]++
    },
    finish(world, requests) {
      const flows = new Map()
      for (const [, n, path] of requests) {
        if (path < 0) continue
        const route = world.routes[path]
        const from = stop[world.legs[route[0]][1]]
        const to = stop[world.legs[route.at(-1)][2]]
        const key = from + '-' + to
        if (!flows.has(key)) flows.set(key, [from, to, 0, 0, 0])
        const pair = flows.get(key)
        pair[2] += n
        if (route.length > 1) pair[3] += n
        pair[4] += deniedPaths.get(path) ?? 0
        deniedPaths.delete(path)
      }
      const top = (i) =>
        [...flows.values()]
          .filter((r) => r[i] > 0)
          .sort((a, b) => b[i] - a[i])
          .slice(0, 20)
      const names = {}
      stations.forEach((r, i) => {
        r[4] = r[0] ? Math.round(r[4] / r[0]) : 0
        if (!stationList[i]) names[i] = world.data.stations[i][0]
      })
      this.result = {
        lines,
        stations,
        names,
        busiest: top(2),
        transfers: top(3),
        refusals: top(4),
      }
    },
  }
}

export function inspect(d, tool, args) {
  const ref = (i) => ({ id: 'S' + i, name: stationList[i]?.name ?? d.names[i] })
  const station = (i) => {
    if (!d.stations[i]) throw Error('Unknown station. Use get_stations.')
    const [boards, exits, transfers, refusalAttempts, meanWaitSeconds] =
      d.stations[i]
    return {
      ...ref(i),
      boards,
      exits,
      transfers,
      refusalAttempts,
      meanWaitSeconds,
    }
  }
  const line = (code) => {
    if (!Object.hasOwn(d.lines, code))
      throw Error('Unknown line. Use a code from bottlenecks.')
    const windows = d.lines[code].map(
      ([boards, refusalAttempts, fullDepartures, peakLoad, departures], i) => ({
        period: periods[i],
        boards,
        refusalAttempts,
        fullDepartures,
        peakLoad,
        departures,
      }),
    )
    const total = (k) => windows.reduce((n, w) => n + w[k], 0)
    return {
      line: code,
      boards: total('boards'),
      refusalAttempts: total('refusalAttempts'),
      fullDepartures: total('fullDepartures'),
      extra25CostM: frequencyCosts[code] ?? null,
      windows,
    }
  }
  const top = (rows) =>
    rows.sort((a, b) => b.refusalAttempts - a.refusalAttempts).slice(0, 10)
  const byLine = Object.keys(d.lines).map(line)
  const meta = {
    year: d.year,
    source: d.source,
    units:
      'Representative weekday. Refusal attempts include repeats. Wait is per successful boarding. Departures count station calls.',
  }
  if (tool === 'inspect_station')
    return { ...meta, ...station(Number(args.station.slice(1))) }
  if (tool === 'inspect_line') return { ...meta, ...line(args.line) }
  if (tool === 'demand') {
    const sort = args.sort ?? 'busiest'
    return {
      ...meta,
      sort,
      flows: d[sort].map(([a, b, journeys, withTransfer, refusalAttempts]) => ({
        from: ref(a),
        to: ref(b),
        journeys,
        withTransfer,
        refusalAttempts,
      })),
    }
  }
  return {
    ...meta,
    codes: Object.keys(d.lines),
    stations: top(d.stations.flatMap((r, i) => (r ? [station(i)] : []))),
    lines: top(byLine).map(({ windows, ...r }) => ({
      ...r,
      worstPeriod: top(windows)[0].period,
    })),
  }
}
