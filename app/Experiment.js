'use client'
import { useState } from 'react'
import { ArrowUpRight, ArrowRight } from 'lucide-react'
import { copy } from './copy'
import study from '../public/x2-study.json'
export default function Experiment({ fr }) {
  const { number, href } = copy(fr)
  const t = (en, f) => (fr ? f : en)
  const [i, seek] = useState(5)
  const row = study.comparison[i]
  const active = i >= 5
  const delta = (row.difference > 0 ? '+' : '') + number(row.difference)
  return (
    <section className="report8" id="network">
      <div>
        <h2>
          {t(
            'How many more trips did X2 make possible?',
            'Une ligne de plus, combien de trajets en plus ?',
          )}
        </h2>
        <p>
          {t(
            'We ran the same strategy twice. In one run, Paris spent €1.85 billion on a fictional line from République to Étoile. In the other, it skipped X2. Every other decision stayed the same.',
            'Nous avons joué deux fois la même stratégie. Dans la première partie, Paris investit 1,85 milliard d’euros dans la X2, une ligne fictive entre République et Étoile. Dans la seconde, on renonce à la X2. Toutes les autres décisions restent identiques.',
          )}
        </p>
        <p>
          {t(
            'On opening day, X2 recorded 39,653 boardings. Across the whole network, just 164 more journeys reached their destination. Many riders could already make the trip with a transfer.',
            'À l’ouverture, la X2 enregistre 39 653 montées. Sur tout le réseau, seuls 164 trajets de plus arrivent à destination. Beaucoup de voyageurs pouvaient déjà faire le trajet avec une correspondance.',
          )}
        </p>
        <a className="link8" href={href('/methodology#experiment')}>
          {t('How we ran the comparison', 'Comment lire ces résultats')}{' '}
          <ArrowRight size={17} />
        </a>
      </div>
      <div className="line8">
        <div className="sign8">
          <b>X2</b> {row.year} ·{' '}
          {active
            ? t('In service', 'En service')
            : t('Under construction', 'En travaux')}
        </div>
        <div className="diagram7" data-working={!active}>
          {['République', 'Gare du Nord', 'Saint-Lazare', 'Étoile'].map((v) => (
            <span key={v}>{v}</span>
          ))}
        </div>
        <div className="readout8" aria-live="polite">
          <div>
            <strong>{number(row.boardings)}</strong>
            {t('X2 boardings', 'Montées sur la X2')}
          </div>
          <div>
            <strong>{delta}</strong>
            {t('Net change in completed trips', 'Écart de trajets terminés')}
          </div>
        </div>
        <label>
          {t('Simulated day in ', 'Journée simulée en ')}
          {row.year}
          <input
            type="range"
            min={2026}
            max={2055}
            value={row.year}
            onChange={(e) => seek(+e.target.value - 2026)}
          />
        </label>
        <div className="years8">
          <span>2026</span>
          <span>2055</span>
        </div>
        <a className="link8" href={href('/map?demo=x2&year=' + row.year)}>
          {t('See ' + row.year + ' on the map', 'Voir la carte en ' + row.year)}{' '}
          <ArrowUpRight size={18} />
        </a>
      </div>
    </section>
  )
}
