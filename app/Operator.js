'use client'
import Chooser from './Chooser'
import { useLocale } from './locale'
import { useState } from 'react'
import { label, read } from '../lib/engine.mjs'
const number = (n) => Math.round(n).toLocaleString('en-US')
const money = (n) => '€' + number(n)
const keys = {
  hold: 'No action',
  reserve: 'Reserve',
  staff: 'Staff',
  adaptive: 'Adaptive',
  custom: 'Your run',
}
const descriptions = {
  reserve: 'Add 20% of nominal capacity to new departures this window.',
  lease: 'Add 15% from next window through the end of the day.',
  staff:
    'Cut transfer walks by 30% at a hub for this window, with a one-minute floor.',
}
export default function Operator({
  net,
  book,
  active,
  apply,
  game,
  setGame,
  jump,
}) {
  const { tr, href } = useLocale()

  const [busy, setBusy] = useState(false),
    [err, setErr] = useState(''),
    [kind, setKind] = useState('reserve')
  const { plans, obs, picks, custom, seed } = game
  const policies = seed === 11 ? book.policies : book.variants[seed]
  const run = active === 'custom' ? custom : policies[active]
  const { totals: t } = run
  const baseline = policies.hold
  const delta = run.score - baseline.score
  async function request(plans) {
    setBusy(true)
    setErr('')
    try {
      const resp = await fetch('/api/operate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plans, seed }),
      })
      if (resp.status >= 500) throw Error('Simulation unavailable. Try again.')
      const result = await resp.json()
      if (!resp.ok) throw Error(result.error)
      if (result.done) {
        setGame({
          plans: [],
          obs: null,
          picks: [],
          seed,
          custom: result.report,
          snapshot: result.snapshot,
        })
        apply('custom', result.snapshot)
      } else {
        setGame({ ...game, plans, obs: result, picks: [] })
        setKind('reserve')
      }
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function switchTo(name, nextSeed = seed) {
    setBusy(true)
    setErr('')
    try {
      const snapshot =
        name === 'custom'
          ? game.snapshot
          : await read(name + (nextSeed === 11 ? '' : '-' + nextSeed))
      if (nextSeed !== seed)
        setGame({
          seed: nextSeed,
          plans: [],
          picks: [],
          obs: null,
          custom: null,
        })
      apply(name, snapshot)
    } catch {
      setErr('Run data unavailable. Reload to retry.')
    } finally {
      setBusy(false)
    }
  }
  const cost = picks.reduce((a, id) => a + obs.quotes[id], 0)
  function describe(id) {
    const [type, k] = id.split(':')
    return type === 'staff'
      ? 'Staff ' + net.places[+k].name
      : (type === 'lease' ? 'Lease · ' : 'Reserve · ') + label(k)
  }
  const actions = obs
    ? Object.keys(obs.quotes)
        .filter((k) => k.startsWith(kind + ':'))
        .sort((a, b) =>
          kind === 'staff'
            ? 0
            : obs.forecast.byLine[b.split(':')[1]].intendedBoardings -
              obs.forecast.byLine[a.split(':')[1]].intendedBoardings,
        )
    : []
  async function load(e) {
    try {
      const file = e.target.files[0]
      e.target.value = ''
      if (!file) return
      if (file.size > 2000000) throw Error()
      const data = JSON.parse(await file.text())
      const record = (data.runs ?? [data.report || data]).find(
        (v) => v?.seed === seed,
      )
      if (
        !record ||
        record.engine !== baseline.engine ||
        record.demand !== baseline.demand ||
        record.history.length !== 4
      )
        throw Error()
      await request(record.history.map((x) => x.plan))
    } catch {
      setErr('Select a compatible run log containing scenario ' + seed + '.')
    }
  }
  return (
    <>
      <h2>{tr(obs ? 'Operate the network' : 'Operations benchmark')}</h2>
      {err && <p aria-live="polite">{tr(err)}</p>}
      {obs ? (
        <>
          <p>
            {tr('Window')} {tr(obs.round)} {tr('of 4 ·')} {tr(obs.period)} h ·
            Paris
          </p>
          {obs.capacityIncident && (
            <p>
              <b>{tr(label(obs.capacityIncident))}</b>{' '}
              {tr('loses 25% of nominal capacity this window.')}
            </p>
          )}
          <div className="budget">
            <div>
              {tr('Available')}
              <strong>{tr(money(obs.remainingEuros))}</strong>
            </div>
            <div>
              {tr('After decisions')}
              <strong>{tr(money(obs.remainingEuros - cost))}</strong>
            </div>
          </div>
          {obs.previous && (
            <p>
              {tr('Last window ·')} {tr(number(obs.previous.metrics.completed))}{' '}
              {tr('completed trips,')}{' '}
              {tr(number(obs.previous.metrics.deniedAttempts))}{' '}
              {tr('denied boardings.')}
            </p>
          )}
          <div className="switch">
            {Object.keys(descriptions).map((k) => (
              <button
                disabled={k === 'lease' && obs.round === 4}
                key={k}
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
              >
                {tr(k)}
              </button>
            ))}
          </div>
          <p>
            {tr(descriptions[kind])} {tr('Choose up to')}{' '}
            {tr(kind === 'lease' ? 1 : 3)}.
          </p>
          <div className="offers">
            {actions.map((id) => {
              const k = id.split(':')[1],
                f = obs.forecast.byLine[k],
                on = picks.includes(id)
              return (
                <button
                  className="row quote"
                  key={id}
                  aria-pressed={on}
                  disabled={
                    busy ||
                    (!on &&
                      (obs.quotes[id] + cost > obs.remainingEuros ||
                        picks.filter((x) => x.startsWith(kind + ':')).length >=
                          (kind === 'lease' ? 1 : 3)))
                  }
                  onClick={() =>
                    setGame({
                      ...game,
                      picks: on
                        ? picks.filter((x) => x !== id)
                        : [...picks, id],
                    })
                  }
                >
                  <span>
                    {tr(kind === 'staff' ? net.places[+k].name : label(k))}
                    <small>
                      {tr(
                        kind === 'staff'
                          ? number(
                              obs.forecast.hubs.find((h) => h.id === k)
                                .transfers,
                            ) + ' planned changes'
                          : number(f.intendedBoardings) +
                              ' planned boardings · ' +
                              f.trainStarts +
                              ' runs',
                      )}
                    </small>
                  </span>
                  <strong>
                    {tr(on ? '✓ ' : '')}
                    {tr(money(obs.quotes[id]))}
                  </strong>
                </button>
              )
            })}
          </div>
          {picks.length > 0 && <p>{tr(picks.map(describe).join(' · '))}</p>}
          <button
            className="reset"
            disabled={busy}
            onClick={() =>
              request([
                ...plans,
                {
                  actions: picks,
                  reason: 'Manual operator allocation.',
                  expected_effect: picks.length
                    ? 'Reduce queues or transfer time.'
                    : 'Preserve remaining funds.',
                },
              ])
            }
          >
            {tr(
              busy
                ? 'Simulating…'
                : (picks.length ? 'Spend ' + money(cost) : 'Pass') +
                    (obs.round === 4 ? ' and score' : ' and advance'),
            )}
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              setGame({ ...game, plans: [], obs: null, picks: [] })
            }
          >
            {tr('Discard decisions')}
          </button>
          <p>
            {tr(
              'Score one point per completed trip and lose one per passenger-hour spent waiting or walking. Unspent funds carry forward. The map shows the last finished run until you finish all four windows.',
            )}
          </p>
        </>
      ) : (
        <>
          <div className="casePicker">
            <Chooser
              aria-label={tr('Service scenario')}
              disabled={busy}
              value={seed}
              onChange={(e) =>
                switchTo(active === 'custom' ? 'hold' : active, +e.target.value)
              }
            >
              <option value="11">{tr('11 · Normal service')}</option>
              <option value="29">{tr('29 · Disruptions I')}</option>
              <option value="47">{tr('47 · Disruptions II')}</option>
            </Chooser>
            {tr('€900,000 / day')}
          </div>
          {seed !== 11 && (
            <p>{tr('One line loses 25% of nominal capacity each window.')}</p>
          )}
          <div className="switch">
            {Object.keys(keys)
              .filter((k) => k !== 'custom' || custom)
              .map((k) => (
                <button
                  key={k}
                  disabled={busy}
                  aria-pressed={active === k}
                  onClick={() => switchTo(k)}
                >
                  {tr(keys[k])}
                </button>
              ))}
          </div>
          <div className="budget">
            <div>
              {tr('Adjusted trips')}
              <strong>{tr(number(run.score))}</strong>
            </div>
            <div>
              {tr('vs. no action')}
              <strong>
                {tr(delta > 0 ? '+' : '')}
                {tr(number(delta))}
              </strong>
            </div>
          </div>
          {[
            ['Entered', t.entered],
            ['Completed', t.completed],
            ['Abandoned', t.abandoned],
            ['Riders denied at least once', t.peopleDenied],
            ['Transfer boardings', t.transferBoardings],
            ['Queue hours', t.queueSeconds / 3600],
            ['Transfer walk hours', t.walkSeconds / 3600],
          ].map(([label, x]) => (
            <div key={label} className="stat">
              {tr(label)}
              <strong>{tr(number(x))}</strong>
            </div>
          ))}
          <div className="stat">
            {tr('Spent')}
            <strong>{tr(money(run.spent))}</strong>
          </div>
          <button className="reset" disabled={busy} onClick={() => request([])}>
            {tr(busy ? 'Loading…' : 'Run your own day')}
          </button>
          <label className="secondary">
            {tr('Replay a model log')}
            <input type="file" accept=".json" disabled={busy} onChange={load} />
          </label>
          <h3>{tr('Decision log')}</h3>
          {run.history.map((r) => (
            <details key={r.round}>
              <summary>
                {tr(r.period)} h · {tr(money(r.cost))}
              </summary>
              {r.incident && (
                <p>
                  {tr('Capacity cut ·')} {tr(label(r.incident))} −25%
                </p>
              )}
              <p>{tr(r.plan.reason)}</p>
              <p>
                {tr('Forecast ·')} {tr(r.plan.expected_effect)}
              </p>
              {r.bills.map((b) => (
                <div className="stat" key={b.action}>
                  {tr(describe(b.action))}
                  <strong>{tr(money(b.euros))}</strong>
                </div>
              ))}
              <p>
                {tr(number(r.metrics.completed))} {tr('trips ended here.')}{' '}
                {tr(number(r.metrics.deniedAttempts))}{' '}
                {tr('boarding attempts failed.')}
              </p>
            </details>
          ))}
          <h3>{tr('Most denied boardings')}</h3>
          {run.hotspots.slice(0, 5).map((h) => (
            <button className="row" key={h.id} onClick={() => jump(h.id)}>
              {tr(h.name)}
              <strong>{tr(number(h.denied))}</strong>
            </button>
          ))}
          <h3>{tr('How to read the score')}</h3>
          <p>
            {tr(
              'Completed trips minus passenger-hours waiting or walking. These controls are scripted policies. The server replays imported decisions for the selected scenario. Switching scenarios clears your custom run. The map and counts show one full day across all lines, independent of map filters.',
            )}
          </p>
          <p>
            {tr(
              'Budget, train capacities and interventions are scenario settings. Entries use Q2 2026 data. Destinations and transfers are inferred.',
            )}
          </p>
        </>
      )}
    </>
  )
}
