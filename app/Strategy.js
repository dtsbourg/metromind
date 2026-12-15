'use client'
import { ExpressSwitch } from './Express'
import { caseId, hasExpress, baseCase } from '../sim/cases.mjs'
import Chooser from './Chooser'
import { useLocale } from './locale'
import { useState, useEffect } from 'react'
import {
  initial,
  outlook,
  advance,
  scorecard,
  projects,
  works,
  frequencyCosts,
} from '../sim/network.mjs'
import LineEditor from './LineEditor'
import {
  basePlan,
  choices,
  sources,
  years,
  startYear,
} from '../sim/finance.mjs'
const names = { steady: 'Steady', access: 'Access', balance: 'Phased' }
const nums = (n) => Math.round(n).toLocaleString('en-US')
const euros = (n) =>
  (n < 0 ? '−' : '') +
  '€' +
  (Math.abs(n) >= 1000
    ? (Math.abs(n) / 1000).toFixed(2) + 'bn'
    : nums(Math.abs(n)) + 'm')
const fixed = (n) => '€' + n.toFixed(2)
const tabs = {
  11: '11 · Base case',
  29: '29 · Funding squeeze',
  47: '47 · Construction shock',
}
function Row({ label, value }) {
  const { tr, href, fr } = useLocale()

  return (
    <div className="stat">
      <span>{tr(label)}</span>
      <strong>{tr(value)}</strong>
    </div>
  )
}
function Pair({ left, a, right, b }) {
  const { tr, href, fr } = useLocale()

  return (
    <div className="budget">
      <div>
        {tr(left)}
        <strong>{tr(a)}</strong>
      </div>
      <div>
        {tr(right)}
        <strong>{tr(b)}</strong>
      </div>
    </div>
  )
}
function Ledger({ v }) {
  const { tr, href, fr } = useLocale()

  return (
    <details className="accounts">
      <summary>
        {tr(v.year)} {tr('financial statement')}
      </summary>
      {Object.entries({
        'Public & other income': v.publicFunds,
        Fares: v.farebox,
        'Operating income': v.receipts,
        'Operating costs': v.operating,
        'Of which upkeep': v.upkeep,
        'Of which financing': v.finance,
        'Operating margin': v.margin,
        'Capital receipts excl. loans': v.externalCapital,
        'New loans': v.borrowing,
        'Principal repaid': v.principal,
        'Capital works': v.investment,
        'Of which fleet': v.fleet,
        'Other commitments': v.other,
        ...Object.fromEntries(
          Object.entries(v.bills).map(([k, a]) => [
            (projects[k] || v.network.designs[k]).name,
            a,
          ]),
        ),
        'Closing debt': v.debt,
        'Closing cash': v.cash,
        'Deferred upkeep': v.backlog,
        'Fleet renewal gap': Math.max(0, v.fleetGap),
      }).map(([label, n]) => (
        <Row key={label} label={label} value={euros(n)} />
      ))}
      <p>
        {tr(
          'Real 2026 euros. Negative cash incurs 7% overdraft interest next year.',
        )}
      </p>
    </details>
  )
}
function Chart({ history, i, select }) {
  const { tr, href, fr } = useLocale()

  const debts = history.map((r) => r.ledger.debt),
    cash = history.map((r) => r.ledger.cash)
  const lo = Math.min(0, ...cash),
    hi = Math.max(...debts, ...cash)
  const x = (t) => 3 + (t * 310) / (years - 1),
    y = (v) => 5 + ((hi - v) * 74) / (hi - lo)
  return (
    <div className="trend">
      <div>
        <b>{tr(startYear + i)}</b>
        <span>
          {tr('Debt')} {tr(euros(debts[i]))}
        </span>
        <span>
          {tr('Cash')} {tr(euros(cash[i]))}
        </span>
      </div>
      <svg viewBox="0 0 316 84" aria-hidden="true">
        <path
          d={'M3 ' + y(0) + 'H313'}
          stroke="#cac5b7"
          strokeDasharray="3 3"
        />
        <path d={'M' + x(i) + ' 1V83'} stroke="#939383" />
        {[debts, cash].map((series, j) => (
          <g key={j} color={j ? '#007961' : '#1951b6'}>
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              points={series.map((a, t) => x(t) + ',' + y(a)).join(' ')}
            />
            <circle cx={x(i)} cy={y(series[i])} r="3.3" fill="currentColor" />
          </g>
        ))}
      </svg>
      <input
        aria-label={tr('Campaign year')}
        type="range"
        min="0"
        max={history.length - 1}
        value={i}
        onChange={(e) => select(+e.target.value)}
      />
      <div>
        <small>2026</small>
        <small>2055</small>
      </div>
    </div>
  )
}
async function request(seed, plans, summary = false) {
  const r = await fetch('/api/operate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seed, plans, horizon: 'annual', summary }),
  })
  if (!r.ok)
    throw Error('Could not simulate that year. Check the plans and retry.')
  return r.json()
}
export default function Strategy({ campaign, setCampaign, applyYear }) {
  const { tr, href, fr } = useLocale()

  const {
    seed: originalSeed,
    index,
    policy,
    custom,
    draft,
    manual,
    book,
    busy,
  } = campaign
  const seed = manual || policy === 'custom' ? custom.seed : originalSeed
  const [error, setError] = useState('')
  const update = (patch) => setCampaign((old) => ({ ...old, ...patch }))
  useEffect(() => {
    if (!book)
      fetch('/strategies.json')
        .then((r) => r.json())
        .then((book) => update({ book }))
        .catch(() => setError('Campaigns unavailable. Reopen to retry.'))
  }, [book])
  if (!book) return <p>{tr(error || 'Loading strategy runs…')}</p>
  const run =
    policy === 'custom'
      ? custom
      : book
          .find((b) => b.name === policy)
          .runs.find((r) => r.seed === baseCase(seed))
  const { history, summary } = run
  const row = history[index],
    v = row?.ledger
  const state = custom?.state || initial(seed)
  const forecast = outlook(state)
  const preview = manual ? advance(state, draft).ledger : null
  const change = (p) => update({ draft: { ...draft, ...p } })
  function edit() {
    update({
      custom: { seed, state: initial(seed), history: [] },
      manual: true,
      draft: { ...basePlan, bonds: 3096.67 },
    })
  }
  async function simulate(plans, prior = [], from = initial(seed)) {
    setError('')
    let s = from,
      rows = [...prior]
    try {
      for (let j = 0; j < plans.length; j++) {
        update({ busy: 'Simulating ' + (startYear + s.index) + '…' })
        const plan = plans[j]
        const next = advance(s, plan).next
        const reply = await request(
          seed,
          [...rows.map((r) => r.plan), plan],
          j !== plans.length - 1,
        )
        rows.push({ plan, day: reply.metrics, ledger: reply.ledger })
        s = next
        if (reply.snapshot) applyYear(reply)
      }
      update({
        custom: {
          seed,
          state: s,
          history: rows,
          summary: scorecard(
            s,
            rows.map((a) => a.day),
          ),
        },
        index: rows.length - 1,
        policy: 'custom',
        manual: s.index < years,
        draft: { ...plans.at(-1), start: [], line: undefined, frequency: {} },
      })
    } catch (e) {
      setError(e.message)
    } finally {
      update({ busy: '' })
    }
  }
  async function show() {
    setError('')
    update({ busy: 'Loading ' + v.year + '…' })
    try {
      applyYear(
        await request(
          seed,
          history.slice(0, index + 1).map((r) => r.plan),
        ),
      )
    } catch (e) {
      setError(e.message)
    } finally {
      update({ busy: '' })
    }
  }
  async function load(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      if (f.size > 3000000) throw Error()
      const data = JSON.parse(await f.text())
      if (data.version !== book[0].version) throw Error()
      const plans = data.runs
        .find((r) => r.seed === baseCase(seed))
        .history.map((r) => r.plan)
      if (plans.length !== years) throw Error()
      plans.reduce((s, p) => advance(s, p).next, initial(seed))
      await simulate(plans)
    } catch {
      setError('Choose a V0.3 strategy log containing this case.')
    }
  }
  const latest = custom?.history.at(-1)
  return (
    <div className="strategy">
      {error && <p role="alert">{tr(error)}</p>}
      <fieldset disabled={!!busy}>
        <div className="casePicker">
          <Chooser
            aria-label={tr('Financial scenario')}
            value={baseCase(seed)}
            disabled={manual}
            onChange={(e) =>
              update({
                seed: +e.target.value,
                custom: null,
                index: 0,
                policy: 'balance',
              })
            }
          >
            {Object.entries(tabs).map(([k, v]) => (
              <option value={k} key={k}>
                {tr(v)}
              </option>
            ))}
          </Chooser>
          <strong>
            {tr(manual ? 'Year ' + (state.index + 1) + ' / 30' : '2026 – 2055')}
          </strong>
        </div>
        {manual ? (
          <>
            {state.index === 0 ? (
              <ExpressSwitch
                checked={hasExpress(seed)}
                change={(on) => {
                  const id = caseId(seed, on)
                  update({
                    custom: { seed: id, state: initial(id), history: [] },
                  })
                }}
              />
            ) : (
              state.gpe && (
                <strong>Grand Paris Express · {forecast.year}</strong>
              )
            )}
            <Pair
              left={forecast.year + ' · Operating margin'}
              a={euros(preview.margin)}
              right="Closing cash"
              b={euros(preview.cash)}
            />
            {latest && (
              <p>
                {tr(latest.ledger.year)} · {tr(nums(latest.day.completed))}{' '}
                {tr('completed ·')} {tr(nums(latest.day.denied))} {tr('denied')}
              </p>
            )}
            {forecast.shock !== 'Base conditions' && (
              <p>{tr(forecast.shock)}</p>
            )}
            <div className="actions">
              {Object.entries({
                price: 'Fare change',
                upkeep: 'Upkeep',
                fleet: 'Fleet renewal',
                bonds: 'Borrowing limit',
              }).map(([k, name]) => (
                <label key={k}>
                  {tr(name)}
                  <Chooser
                    aria-label={tr(name)}
                    value={draft[k]}
                    onChange={(e) => change({ [k]: +e.target.value })}
                  >
                    {choices[k].map((n) => (
                      <option key={n} value={n}>
                        {tr(
                          k === 'bonds'
                            ? euros(n)
                            : (k === 'price' && n > 0 ? '+' : '') + n + '%',
                        )}
                      </option>
                    ))}
                  </Chooser>
                </label>
              ))}
            </div>
            <p>
              {tr(fixed(preview.ticket))} {tr('single ·')}{' '}
              {tr(fixed(preview.pass))} {tr('monthly')}
            </p>
            <p>
              {tr(
                '100% upkeep covers routine wear. Fleet renewal at 50% keeps pace with aging.',
              )}
            </p>
            <LineEditor draft={draft} change={change} state={state} />
            <Row
              label={
                fr ? 'Variation des coûts de service' : 'Service cost change'
              }
              value={euros(
                (preview.network?.service || 0) +
                  (preview.network?.running || 0),
              )}
            />
            <h3>{tr('Start projects · up to two')}</h3>
            {Object.entries(projects).map(([k, p]) => {
              const on = draft.start.includes(k),
                opening = forecast.projects.find((a) => a.id === k)?.opens
              return (
                <button
                  key={k}
                  className="project"
                  aria-pressed={on}
                  disabled={
                    !forecast.available.includes(k) ||
                    (!on && draft.start.length + (draft.line ? 1 : 0) >= 2)
                  }
                  onClick={() =>
                    change({
                      start: on
                        ? draft.start.filter((t) => t !== k)
                        : [...draft.start, k],
                    })
                  }
                >
                  <span>
                    {tr(p.name)}
                    <small>
                      {p.stock
                        ? (fr ? 'Nouvelle ligne via ' : 'New line via ') + p.via
                        : p.lines
                          ? fr
                            ? 'Réfection · +45 s en travaux, puis −20 s'
                            : 'Track renewal · +45s during works, then −20s'
                          : tr(p.effect)}
                    </small>
                  </span>
                  <span>
                    {tr(
                      opening
                        ? opening <= forecast.year
                          ? 'Open'
                          : 'Opens ' + opening
                        : !forecast.available.includes(k)
                          ? 'Too late'
                          : euros(p.cost) + ' / ' + p.years + 'y',
                    )}
                  </span>
                </button>
              )
            })}
            <Row label="Capital works" value={euros(preview.investment)} />
            <Row label="Closing debt" value={euros(preview.debt)} />
            <Ledger v={preview} />
            <button
              className="reset"
              onClick={() => simulate([draft], custom.history, state)}
            >
              {tr(busy || 'Commit ' + forecast.year + ' and advance')}
            </button>
            {state.index < years - 1 && (
              <button
                className="secondary"
                onClick={() =>
                  simulate(
                    Array.from(
                      { length: Math.min(5, years - state.index) },
                      (_, i) =>
                        i ? { ...draft, start: [], line: undefined } : draft,
                    ),
                    custom.history,
                    state,
                  )
                }
              >
                {tr('Repeat settings for up to 5 years')}
              </button>
            )}
            <button
              className="secondary"
              onClick={() =>
                update({
                  manual: false,
                  policy: latest ? 'custom' : 'balance',
                  index: latest ? custom.history.length - 1 : 0,
                  custom: latest ? custom : null,
                })
              }
            >
              {tr(latest ? 'Review progress' : 'Back to results')}
            </button>
          </>
        ) : (
          <>
            <div className="switch">
              {Object.entries({
                ...names,
                ...(custom ? { custom: 'Your run' } : {}),
              }).map(([k, v]) => (
                <button
                  key={k}
                  aria-pressed={policy === k}
                  onClick={() =>
                    update({
                      policy: k,
                      index:
                        k === 'custom'
                          ? custom.history.length - 1
                          : Math.min(index, years - 1),
                    })
                  }
                >
                  {tr(v)}
                </button>
              ))}
            </div>
            {hasExpress(seed) && <strong>Grand Paris Express</strong>}
            <Pair
              left={
                history.length < years
                  ? 'If closed today'
                  : 'Adjusted trips / day'
              }
              a={nums(summary.score)}
              right="Penalty / day"
              b={nums(summary.penaltyPerDay)}
            />
            <Chart
              history={history}
              i={index}
              select={(index) => update({ index })}
            />
            <Row
              label="Single / Navigo month"
              value={fixed(v.ticket) + ' / ' + fixed(v.pass)}
            />
            <Row label="Operating margin" value={euros(v.margin)} />
            <Row label="Capital works" value={euros(v.investment)} />
            <Row
              label="Completed trips / day"
              value={nums(row.day.completed)}
            />
            <Row label="Riders denied / day" value={nums(row.day.denied)} />
            <div className="twins">
              <button className="reset" onClick={show}>
                {tr(busy || 'Map ' + v.year)}
              </button>
              <button
                className="reset"
                onClick={
                  custom && custom.history.length < years
                    ? () => update({ manual: true })
                    : edit
                }
              >
                {tr(
                  custom && custom.history.length < years
                    ? 'Resume plan'
                    : 'Run your own',
                )}
              </button>
            </div>
            <p>
              {fr
                ? 'Choisissez « Jouer à votre tour » pour modifier les fréquences, rénover des voies ou tracer une ligne.'
                : 'Choose Run your own to change service, repair tracks or design a new line.'}
            </p>
            <p>{tr(row.plan.memo)}</p>
            <p>
              {tr('Map a year to see its trains, works and simulated riders.')}
            </p>
            <details>
              <summary>
                {tr(v.year)} {tr('decisions & projects')}
              </summary>
              <p>
                {tr(v.shock)} {tr('· Fares')} {tr(row.plan.price)}
                {tr('% · Upkeep')} {tr(row.plan.upkeep)}
                {tr('% · Fleet')} {tr(row.plan.fleet)}
                {tr('% · Borrowing limit')} {tr(euros(row.plan.bonds))}
              </p>
              {Object.entries(projects).map(([k, p]) => (
                <Row
                  key={k}
                  label={tr(p.name)}
                  value={
                    v.delivered.includes(k)
                      ? 'Open'
                      : v.bills[k]
                        ? euros(v.bills[k])
                        : '—'
                  }
                />
              ))}
            </details>
            <Ledger v={v} />
            <details>
              <summary>{tr('Compare all three cases')}</summary>
              <p>
                {tr(
                  'Mean adjusted trips per day across the three 30-year runs.',
                )}
              </p>
              {[...book]
                .sort((a, b) => b.summary.score - a.summary.score)
                .map((b) => (
                  <Row
                    key={b.name}
                    label={names[b.name]}
                    value={nums(b.summary.score)}
                  />
                ))}
            </details>
            <details>
              <summary>{tr('How the score works')}</summary>
              <p>
                {tr(
                  'Average completed trips on a representative day each year, less financial and repair penalties at €2.55 per lost trip over',
                )}{' '}
                {tr(history.length)} {tr('years.')}
              </p>
              {Object.entries({
                'Net debt increase': summary.loanGap,
                'Loss or overdraft': summary.liquidity,
                'Debt service shortfall': summary.serviceGap,
                'Repairs due': summary.repairs,
              }).map(([label, n]) => (
                <Row key={label} label={label} value={euros(n)} />
              ))}
            </details>
            <label className="secondary">
              {tr(busy || 'Replay a model log')}
              <input type="file" accept=".json" onChange={load} />
            </label>
            <p>
              {tr(
                'Steady, Access and Phased are scripted. Importing replays 30 decisions. Changing case or starting over clears your run.',
              )}
            </p>
          </>
        )}
        <details>
          <summary>{tr('Financial sources & assumptions')}</summary>
          <p>
            {tr(
              'IDFM’s opening 2026 budget covers every mode. This simulation adjusts rail service within it. Upkeep uses half of the RATP infrastructure payment as a proxy. Future costs, demand response, schedules and project benefits are assumptions.',
            )}
          </p>
          {sources.map(([name, url]) => (
            <p key={url}>
              <a target="_blank" href={url}>
                {tr(name)} ↗
              </a>
            </p>
          ))}
        </details>
      </fieldset>
    </div>
  )
}
