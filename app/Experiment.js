'use client'
import { useState } from 'react'
import { ArrowUpRight, ArrowRight } from 'lucide-react'
import { copy } from './copy'
import study from '../public/x2-study.json'

const days = study.comparison
const opening = days.findIndex(day => day.boardings > 0)
const effects = [
  d => d.deniedWithout - d.deniedWith,
  d => d.waitWithout - d.waitWith,
  d => d.difference,
]

export default function Experiment({ fr }) {
  const { number, href } = copy(fr)
  const t = (en, f) => (fr ? f : en)
  const [i, seek] = useState(opening)
  const [metric, choose] = useState(0)
  const row = days[i]
  const active = i >= opening
  const labels = [
    t('Fewer riders denied boarding', 'Voyageurs qui évitent un refus'),
    t('Hours of waiting saved', 'Heures d’attente évitées'),
    t('Extra trips completed', 'Trajets terminés en plus'),
  ]
  const series = days.map(effects[metric])
  const peak = Math.max(...series)
  const description = row.year + ' · ' + labels[metric] + ' · ' + number(series[i])
  return (
    <section className="report8" id="network">
      <div>
        <h2>
          {t(
            'Would you spend €1.85 billion on this line?',
            'Mettriez-vous 1,85 milliard d’euros dans cette ligne ?',
          )}
        </h2>
        <p>
          {t(
            'We ran the same 30 budgets twice, with one change. In one simulation we built X2, a fictional line from République to Étoile. In the other we left it off the map.',
            'Nous avons rejoué les mêmes 30 budgets en changeant une seule décision. Dans une simulation, on construit la X2, une ligne fictive de République à Étoile. Dans l’autre, on y renonce.',
          )}
        </p>
        <p>
          {t(
            'On opening day, X2 recorded 39,653 boardings. Across Paris, only 164 more trips reached their destination. Was it worth it?',
            'Le jour de l’ouverture, la X2 enregistre 39 653 montées. À l’échelle du réseau, seuls 164 trajets de plus arrivent à destination. Le jeu en valait-il la chandelle ?',
          )}
        </p>
        <p>
          {t(
            'That same day, 8,251 fewer riders had to let a full train go by. By 2055, that gap grows to 25,912 riders a day.',
            'Ce même jour, 8 251 voyageurs de moins ont dû laisser passer une rame pleine. En 2055, cet écart atteint 25 912 voyageurs par jour.',
          )}
        </p>
        <a className="link8" href={href('/methodology#experiment')}>
          {t('How we ran the experiment', 'Voir le protocole de l’expérience')}{' '}
          <ArrowRight size={17} />
        </a>
      </div>
      <div className="line8">
        <div className="sign8">
          <b>X2</b> {row.year} ·{' '}
          {active ? t('In service', 'En service') : t('Under construction', 'En travaux')}
          <small>{number(row.boardings)} {t('boardings', 'montées')}</small>
        </div>
        <div className="diagram7" data-working={!active}>
          {['République', 'Gare du Nord', 'Saint-Lazare', 'Étoile'].map(v => (
            <span key={v}>{v}</span>
          ))}
        </div>
        <div className="x2Caption">
          {t('One simulated weekday with X2 vs without', 'Avec ou sans la X2, sur une journée simulée')}
        </div>
        <div className="readout8" role="group" aria-label={t('Chart metric', 'Indicateur du graphique')}>
          {labels.map((label, j) => (
            <button key={label} type="button" aria-pressed={metric === j} onClick={() => choose(j)}>
              <strong>{number(effects[j](row))}</strong>
              {label}
            </button>
          ))}
        </div>
        <div className="x2Chart">
          <div className="x2Bars" aria-hidden="true">
            {series.map((v, j) => (
              <i key={j} data-current={j === i} data-future={j > i}
                style={{ height: Math.max(3, 100 * v / peak) + '%' }} />
            ))}
          </div>
          <input
            type="range"
            aria-label={t('Simulated year', 'Année simulée')}
            aria-valuetext={description}
            min={days[0].year}
            max={days.at(-1).year}
            value={row.year}
            onChange={e => seek(+e.target.value - days[0].year)}
          />
        </div>
        <div className="years8">
          {[0, opening, 14, 24, days.length - 1].map(j => (
            <button key={j} type="button" onClick={() => seek(j)}
              aria-pressed={i === j} style={{ left: ((j + 0.5) / days.length) * 100 + '%' }}>
              {days[j].year}
            </button>
          ))}
        </div>
        <a className="link8" href={href('/map?demo=x2&year=' + row.year)}>
          {t('See ' + row.year + ' on the map', 'Voir la carte en ' + row.year)}{' '}
          <ArrowUpRight size={18} />
        </a>
      </div>
    </section>
  )
}
