import AnnualStats from './AnnualStats'
import { Calendar } from './Express'
import { expressLines } from '../sim/gpe.mjs'
import { useMemo, useState } from 'react'
import {
  CalendarDays,
  HardHat,
  TrainFront,
  Ticket,
  Wrench,
  ArrowUpRight,
  Timer,
  Route,
  ChartNoAxesCombined,
} from 'lucide-react'
import Badge, { ProjectName } from './LineBadge'
import { events } from '../lib/replay.mjs'
import Construction from './Construction'
import { useLocale } from './locale'
const icons = {
  start: HardHat,
  open: TrainFront,
  frequency: Timer,
  fare: Ticket,
  care: Wrench,
}
const delta = (v) => (v > 0 ? '+' : '') + v + '%'
export default function RunSummary({ history, i, jump, euro, spot, plot }) {
  const { fr, tr, number } = useLocale()
  const [tab, choose] = useState('stats'),
    [filter, narrow] = useState('all')
  const { day, plan, ledger, year } = history[i]

  const list = useMemo(() => events(history), [history])
  const open = ledger.delivered || []
  const network = ledger.network
  const building = Object.keys(ledger.bills || {})
  const title = (k, h = ledger) => <ProjectName id={k} network={h.network} />
  const changes = Object.entries(plan.frequency || {}).filter(([, v]) => v)
  const labels = {
    start: fr ? 'Travaux lancés' : 'Work started',
    open: fr ? 'Mise en service' : 'Opened',
    fare: tr('Single ticket'),
    care: fr ? 'Entretien et parc' : 'Upkeep and fleet',
    frequency: tr('Service changes'),
  }
  const money = (v) => euro(v / 1e6)
  const project = (k) => (
    <div key={k} className="asset12">
      {network?.open.includes(k) || network?.building.includes(k) ? (
        <button {...spot('p:' + k)}>
          {title(k)}
          <ArrowUpRight size={15} />
        </button>
      ) : (
        <span>{title(k)}</span>
      )}
      {network?.building.includes(k) && <Construction history={history} line={k} index={i} jump={jump} />}
      {day.lineTrips?.[k] != null && (
        <small>
          {number(day.lineTrips[k])} {tr('boardings')}
        </small>
      )}
    </div>
  )
  return (
    <div className="summary12">
      <div className="tabs12">
        {[
          ['stats', fr ? 'Bilan' : 'Stats', ChartNoAxesCombined],
          ['log', fr ? 'Journal' : 'Events', CalendarDays],
          ['build', fr ? 'Projets' : 'Projects', Route],
        ].map(([key, label, Icon]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => choose(key)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      {tab === 'stats' && (
        <>
          <AnnualStats {...{ history, i, plot }}>
            {changes.length > 0 && (
              <>
                <div className="freq12">
                  {changes.map(([key, v]) => (
                    <button key={key} {...spot('l:' + key)}>
                      <Badge k={key} /> {delta(v)}
                    </button>
                  ))}
                </div>
                <small>
                  {fr
                    ? 'Fréquences par rapport aux horaires de 2026'
                    : 'Frequencies relative to the 2026 timetable'}
                </small>
              </>
            )}
            {network?.gpe && (
              <section>
                <h3>
                  <TrainFront size={17} /> Grand Paris Express · {year}
                </h3>
                {expressLines(year).map((line) => (
                  <div className="asset12" key={line}>
                    <button {...spot('l:' + line)}>
                      <span className="projectName">
                        <Badge k={line} /> {fr ? 'Métro' : 'Metro'}{' '}
                        {line.slice(1)}
                      </span>
                      <ArrowUpRight size={15} />
                    </button>
                    <small>
                      {number(day.lineTrips[line.slice(1)])} {tr('boardings')}
                    </small>
                  </div>
                ))}
                {day.gpeEntries != null && (
                  <small>
                    {number(day.gpeEntries)}{' '}
                    {fr
                      ? 'nouvelles entrées simulées par jour, hors correspondances'
                      : 'simulated new entries per day, excluding transfers'}
                  </small>
                )}
                <Calendar year={year} legacy={!network.gpeDemand} />
              </section>
            )}
            <button className="projects12" onClick={() => choose('build')}>
              <HardHat size={16} />
              {open.length} {fr ? 'en service' : 'open'} · {building.length}{' '}
              {fr ? 'en travaux' : 'under construction'}
              <ArrowUpRight size={16} />
            </button>
          </AnnualStats>
        </>
      )}
      {tab === 'build' && (
        <>
          <h3>
            <HardHat size={17} />
            {tr('Under construction')} · {year}
          </h3>
          {building.map(project)}
          {!building.length && (
            <p>{fr ? 'Aucun chantier en cours.' : 'No work in progress.'}</p>
          )}
          <h3>
            <TrainFront size={17} />
            {tr('Open projects')} · {open.length}
          </h3>
          {open.map(project)}
          {!open.length && (
            <p>{fr ? 'Aucune mise en service.' : 'No projects open yet.'}</p>
          )}
        </>
      )}
      {tab === 'log' && (
        <>
          <div className="filters12">
            {[
              ['all', fr ? 'Tout' : 'All'],
              ['projects', fr ? 'Projets' : 'Projects'],
              ['service', fr ? 'Service' : 'Service'],
              ['fare', fr ? 'Tarifs' : 'Fares'],
            ].map(([k, v]) => (
              <button
                key={k}
                aria-pressed={filter === k}
                onClick={() => narrow(k)}
              >
                {v}
              </button>
            ))}
          </div>
          <small>
            {fr
              ? 'Sélectionnez un événement pour revoir son année.'
              : 'Select an event to replay its year.'}
          </small>
          <div className="log12">
            {list
              .filter(
                (e) =>
                  filter === 'all' ||
                  filter === e.type ||
                  (filter === 'projects'
                    ? ['start', 'open']
                    : filter === 'service'
                      ? ['frequency', 'care']
                      : []
                  ).includes(e.type),
              )
              .map(({ type, year, index, detail }, j) => {
                const Icon = icons[type]
                const caption =
                  type === 'frequency' ? (
                    <span className="serviceChanges">
                      {detail.map(([k, v]) => (
                        <span key={k}>
                          <Badge k={k} /> {delta(v)}
                        </span>
                      ))}
                    </span>
                  ) : type === 'fare' ? (
                    money(detail)
                  ) : type === 'care' ? (
                    detail.join('% / ') + '%'
                  ) : (
                    title(detail, history[index].ledger)
                  )
                return (
                  <button
                    key={year + '-' + j}
                    aria-current={i === index ? 'date' : undefined}
                    onClick={() => jump(index)}
                  >
                    <time>{year}</time>
                    <i className={type}>
                      <Icon size={15} />
                    </i>
                    <span>
                      <small>{labels[type]}</small>
                      {caption}
                    </span>
                  </button>
                )
              })}
          </div>
          <p className="empty12">{fr ? 'Aucun événement.' : 'No events.'}</p>
        </>
      )}
    </div>
  )
}
