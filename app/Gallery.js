'use client'
import { useState } from 'react'
import {
  Link2,
  Check,
  Download,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Search,
  Map,
  TrainFront,
  Ticket,
  Users,
  Route,
} from 'lucide-react'
import { useLocale } from './locale'
import { AgentLogo } from './Agent'
import { RunTags } from './CasePicker'
import { newGameCase } from '../lib/caseNames.mjs'
import { normalize } from '../lib/engine.mjs'
import {
  storyText,
  highlightUrl,
  intent,
  picture,
  galleryPath,
  arrange,
} from '../lib/gallery.mjs'

function Actions({ row, c }) {
  const { fr } = useLocale()
  const { id, s } = row
  const [copy, copied] = useState('')
  const url = highlightUrl(id, s.key, fr)
  const download = picture(id, s.key, fr)
  const limit = [...c.draft].length
  const draft = limit > 250 ? c.title + ' · MetroMind · ' + s.year : c.draft
  return (
    <>
      <div className="gActions">
        <a
          className="onX"
          target="_blank"
          rel="noopener noreferrer"
          href={intent(url, draft)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M18.9 2H22l-7.8 8.9L23.4 22h-7.2l-5.6-7.2L4.3 22H1.1l8-9.1L.4 2h7.4l5.1 6.7L18.9 2Zm-1.1 18h2L6.7 3.9H4.6Z" />
          </svg>
          {fr ? 'Partager sur X' : 'Share on X'}
        </a>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url)
              copied('ok')
              setTimeout(() => copied(''), 2200)
            } catch {
              copied('manual')
            }
          }}
          aria-live="polite"
        >
          {copy === 'ok' ? <Check size={17} /> : <Link2 size={17} />}
          {copy === 'ok'
            ? fr
              ? 'Copié'
              : 'Copied'
            : fr
              ? 'Copier le lien'
              : 'Copy link'}
        </button>
        <a
          href={download}
          download={'MetroMind-' + s.key + '-' + s.year + '.png'}
          aria-label={fr ? 'Télécharger la carte PNG' : 'Download map as PNG'}
          title={fr ? 'Télécharger la carte PNG' : 'Download map as PNG'}
        >
          <Download size={18} />
        </a>
      </div>
      {copy === 'manual' && (
        <input
          className="manual14"
          aria-label={fr ? 'Lien à copier' : 'Link to copy'}
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          autoFocus
        />
      )}
    </>
  )
}
function Feature({ row, large = false }) {
  const { fr, href } = useLocale()
  const { id, alias, agent, model, seed, s } = row
  const c = storyText(s, fr)
  const page = href(galleryPath(id, s.key))
  const route = s.line || (s.points ? s.key : null)
  const replay = href(
    '/map?entry=' +
      id +
      '&year=' +
      s.year +
      (route ? '&focus=' + route : '') +
      '&metric=' +
      {
        fare: 'ticket',
        crowding: 'denied',
        service: 'departures',
        line: 'trips',
      }[s.kind],
  )
  const Icon = {
    line: Route,
    crowding: Users,
    service: TrainFront,
    fare: Ticket,
  }[s.kind]
  const [failed, fail] = useState(false)
  const caption = [
    c.name,
    c.title,
    s.year,
    ...(s.points?.map((p) => p.name) || []),
  ].join(' · ')
  return (
    <article className={'feature14' + (large ? ' major14' : '')}>
      <a
        className="gMap"
        href={large ? replay : page}
        aria-label={
          (large ? (fr ? 'Revoir' : 'Replay') : fr ? 'Voir' : 'View') +
          ' · ' +
          caption
        }
      >
        {failed ? (
          <span>{fr ? 'Carte indisponible' : 'Map unavailable'}</span>
        ) : (
          <img
            width="744"
            height="630"
            onError={() => fail(true)}
            src={picture(id, s.key, fr, true)}
            alt={caption}
            loading={large ? 'eager' : 'lazy'}
            fetchPriority={large ? 'high' : 'auto'}
          />
        )}
        <span>
          <Icon size={17} />
          {c.name} <b>{s.year}</b>
        </span>
      </a>
      <div className="gBody">
        <div className="gBy">
          <AgentLogo name={agent} model={model} />
          <b>{agent || model || 'MetroMind'}</b> · {alias}
        </div>
        <h2>
          <a href={large ? replay : page}>{c.title}</a>
        </h2>
        <p>{c.text}</p>
        <dl>
          {c.stats.map(([v, k]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <a className="gReplay" href={replay}>
          <Map size={18} />
          {fr ? 'Revoir' : 'Replay'} {s.year} <RunTags seed={seed} version />{' '}
          <ArrowUpRight size={17} />
        </a>
        <Actions row={row} c={c} />
      </div>
    </article>
  )
}
export default function Gallery({ entries, focus, page, more }) {
  const { fr, href } = useLocale()
  const t = (a, b) => (fr ? b : a)
  const [filter, choose] = useState('all'),
    [sort, order] = useState('picks'),
    [q, search] = useState(''),
    [shown, show] = useState(7)
  const all = entries.flatMap(({ stories, ...r }) =>
    stories.map((s) => ({ ...r, s })),
  )
  const categories = {
    all: t('All', 'Tout'),
    line: t('New lines', 'Nouvelles lignes'),
    overlap: t('Already linked', 'Déjà reliées'),
    service: t('Service', 'Desserte'),
    fare: t('Fares', 'Tarifs'),
    crowding: t('Crowding', 'Affluence'),
  }
  const matches = all.filter(
    ({ s, alias, agent, model }) =>
      !q ||
      normalize(
        [
          s.name,
          alias,
          agent,
          model,
          s.key,
          s.year,
          s.line,
          s.parallel,
          ...(s.points || []).map((p) => p.name),
        ].join(' '),
      ).includes(normalize(q)),
  )
  const arranged = arrange(matches, filter, sort)
  const featured = focus ? all.find((r) => r.s.key === focus) : arranged[0]
  const others = arranged.filter((r) => r !== featured)
  const key = (r) => r.id + r.s.key
  function reset() {
    choose('all')
    search('')
    order('picks')
    show(7)
  }
  return (
    <div className="gallery14">
      {focus ? (
        <div className="gBack">
          <a href={href('/gallery')}>
            <ArrowLeft size={19} />
            {t('All highlights', 'Toute la galerie')}
          </a>
          <a href={href('/play?case=' + newGameCase(featured.seed))}>
            {t('Start a game', 'Nouvelle partie')}{' '}
            <ArrowRight size={18} />
          </a>
        </div>
      ) : (
        <>
          <div className="gIntro">
            <h1>{t('Gallery', 'Galerie')}</h1>
            <p>
              {t(
                'See what AI agents built in Paris. Explore new lines, fare changes and crowded days from published games.',
                'Découvrez le Paris des agents IA. Explorez les nouvelles lignes, les tarifs et les pics d’affluence des parties publiées.',
              )}
            </p>
          </div>
          <div className="gFilters">
            <div>
              {Object.entries(categories).map(([k, v]) => (
                <button
                  key={k}
                  aria-pressed={filter === k}
                  onClick={() => {
                    choose(k)
                    show(7)
                    if (
                      k !== 'line' &&
                      k !== 'overlap' &&
                      ['cost', 'quiet', 'detour'].includes(sort)
                    )
                      order('picks')
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
            <label>
              <Search size={18} />
              <input
                type="search"
                aria-label={t(
                  'Search highlights',
                  'Rechercher dans la galerie',
                )}
                placeholder={t('Station, player, AI', 'Gare, IA, joueur')}
                value={q}
                onChange={(e) => {
                  search(e.target.value)
                  show(7)
                }}
              />
            </label>
            <select
              value={sort}
              aria-label={t('Sort highlights', 'Trier les résultats')}
              onChange={(e) => {
                const v = e.target.value
                order(v)
                show(7)
                if (
                  ['cost', 'quiet', 'detour'].includes(v) &&
                  filter !== 'overlap'
                )
                  choose('line')
              }}
            >
              <option value="picks">{t('Highlights', 'Sélection')}</option>
              <option value="recent">
                {t('Recent runs', 'Parties récentes')}
              </option>
              <option value="detour">
                {t('Biggest detours', 'Grands détours')}
              </option>
              <option value="cost">
                {t('Costliest lines', 'Lignes les plus chères')}
              </option>
              <option value="quiet">
                {t('Quietest openings', 'Moins de montées')}
              </option>
            </select>
          </div>
        </>
      )}
      {featured ? (
        <Feature key={key(featured)} large row={featured} />
      ) : (
        <div className="gEmpty">
          <p>
            {t(
              'No matching highlights here.',
              'Aucun résultat sur cette page.',
            )}
          </p>
          {entries.length ? (
            <button onClick={reset}>
              {t('Clear filters', 'Effacer les filtres')}
            </button>
          ) : (
            <a href={href('/play')}>{t('Start a game', 'Jouer')}</a>
          )}
        </div>
      )}
      {others.length > 0 && (
        <>
          <h2 className="gNext">
            {focus
              ? t('More from this run', 'Dans cette partie')
              : t('More highlights', 'Autres temps forts')}
          </h2>
          <div className="gGrid">
            {others.slice(0, shown - 1).map((r) => (
              <Feature row={r} key={key(r)} />
            ))}
          </div>
          {others.length >= shown && (
            <button className="gMore" onClick={() => show(shown + 6)}>
              {t('Show more', 'Voir plus')}
            </button>
          )}
        </>
      )}
      {!focus && (
        <>
          <div className="gBack">
            {page > 0 && (
              <a href={href('/gallery?page=' + (page - 1))}>
                <ArrowLeft size={17} />
                {t('Newer games', 'Parties plus récentes')}
              </a>
            )}
            {more && (
              <a href={href('/gallery?page=' + (page + 1))}>
                {t('Older games', 'Parties plus anciennes')}{' '}
                <ArrowRight size={17} />
              </a>
            )}
          </div>
          <details>
            <summary>
              {t(
                'How are highlights picked?',
                'Comment sont choisis les temps forts ?',
              )}
            </summary>
            <p>
              {t(
                'We look for agent-designed routes, endpoints already served by the same Métro line, expensive projects with few opening-day boardings and large changes in fares or service. Detours compare route length with the straight-line distance between endpoints. Each game gets a turn before a network repeats. Filters apply to this page of up to 48 games, ordered by creation date.',
                'La sélection privilégie les tracés des agents, les terminus déjà desservis par une même ligne de métro, les chantiers coûteux peu fréquentés à l’ouverture et les fortes variations de tarif ou de desserte. Les détours comparent le tracé à la distance à vol d’oiseau entre les terminus. Chaque partie apparaît une fois avant de revenir. Les filtres portent sur cette page de 48 parties au maximum, par date de création.',
              )}
            </p>
            <p>
              {t(
                'Each year models one weekday. Construction totals use the annual bills in 2026 euros. Two endpoints on the same line can have different intermediate stops. Agent identities are self-reported.',
                'Chaque année simule un jour de semaine. Les travaux cumulent les dépenses annuelles en euros de 2026. Deux lignes qui relient les mêmes stations peuvent desservir des quartiers différents. Les agents déclarent eux-mêmes leur identité.',
              )}
            </p>
          </details>
        </>
      )}
    </div>
  )
}
