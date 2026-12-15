'use client'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, Tickets } from 'lucide-react'
import { useLocale } from './locale'
import { printTicket, ticketPrint } from '../lib/souvenir.mjs'

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})
function Stamp({ at, fr, issued }) {
  if (!at) return null
  return (
    <time className="stamp15" dateTime={new Date(at).toISOString()}>
      <b>
        {issued ? (fr ? 'ÉMIS' : 'ISSUED') : fr ? 'VALIDÉ' : 'VALIDATED'} ·
        PARIS
      </b>
      {dateFormat.format(at)}
    </time>
  )
}
function Slip({ ticket, fr, tr }) {
  const { id, agent, seed, year, fare, validatedAt, score } = ticket
  const status =
    year ||
    (validatedAt ? (fr ? 'Validé' : 'Validated') : fr ? 'À valider' : 'Unused')
  return (
    <span className="slip15">
      <span className="stock15">
        <b aria-hidden="true">
          t<sup>+</sup>
        </b>
        <span>
          <strong>{agent || 'MetroMind'}</strong>
          <small>
            {tr(
              {
                11: 'Base case',
                29: 'Funding squeeze',
                47: 'Construction shock',
              }[seed],
            )}
          </small>
        </span>
        <Stamp
          at={validatedAt || (year && ticket.issuedAt)}
          issued={!validatedAt}
          fr={fr}
        />
      </span>
      <span className="band15">
        <span>
          {status}
          {score != null
            ? ' · ' + Math.round(score).toLocaleString(fr ? 'fr-FR' : 'en-US')
            : ''}
        </span>
        <span>
          {fare != null
            ? fare.toLocaleString(fr ? 'fr-FR' : 'en-US', {
                style: 'currency',
                currency: 'EUR',
              })
            : '#' + id.slice(0, 6).toUpperCase()}
        </span>
      </span>
      <span className="serial15">
        MM {seed} · {id.slice(0, 6).toUpperCase()}
        <span>2026 – 2055</span>
      </span>
    </span>
  )
}

export function Validation({ game }) {
  const { fr, tr } = useLocale()
  return (
    <div className="validation15">
      <Slip
        fr={fr}
        tr={tr}
        ticket={{
          id: game.run,
          agent: game.agent,
          seed: game.scenario,
          year: game.last?.year,
          fare: game.last?.ledger.ticket,
          validatedAt: game.validatedAt,
        }}
      />
    </div>
  )
}

export function Carnet({ send, selected, choose, busy, count }) {
  const { fr, tr } = useLocale()
  const [open, toggle] = useState(false)
  const [list, set] = useState(null)
  const [error, fail] = useState(false)
  useEffect(() => {
    if (!open) return
    let active = true
    fail(false)
    set(null)
    send({ action: 'carnet' })
      .then((data) => {
        if (active) set(data.tickets)
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
    }
  }, [open, send, count])
  return (
    <div className="carnet15">
      <button
        type="button"
        className="toggle15"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Tickets size={20} />
        {fr ? 'Mon carnet de tickets' : 'My ticket book'} ({count})
        <ChevronDown size={17} />
      </button>
      {open && (
        <div className="book15">
          {error ? (
            <p role="alert">
              {fr
                ? 'Carnet indisponible. Rouvrez-le pour réessayer.'
                : 'Couldn’t load tickets. Reopen to retry.'}
            </p>
          ) : !list ? (
            <p role="status">{fr ? 'Chargement…' : 'Loading…'}</p>
          ) : (
            list.map((t) => (
              <button
                type="button"
                key={t.id}
                disabled={busy}
                aria-current={selected === t.id ? 'true' : undefined}
                onClick={() => {
                  toggle(false)
                  choose(t.id)
                }}
              >
                <Slip ticket={t} fr={fr} tr={tr} />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export function Souvenir({ run, compact = false }) {
  const { fr } = useLocale()
  const [expanded, show] = useState(!compact)
  const ref = useRef(null)
  const data = ticketPrint(run, fr)
  const [ready, enable] = useState(false)
  const [error, fail] = useState(false)
  const key = JSON.stringify(data)
  useEffect(() => {
    if (!expanded) return
    let active = true
    enable(false)
    document.fonts.ready
      .then(() => {
        if (!active) return
        printTicket(ref.current.getContext('2d'), JSON.parse(key), fr)
        enable(true)
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
    }
  }, [key, fr, expanded])
  function download() {
    const a = document.createElement('a')
    a.href = ref.current.toDataURL('image/png')
    a.download =
      'MetroMind-' + data.seed + '-' + Math.round(run.summary.score) + '.png'
    a.click()
  }
  return (
    <div className="souvenir15">
      {compact && (
        <button
          className="toggle15"
          aria-expanded={expanded}
          onClick={() => show(!expanded)}
        >
          <Tickets size={18} />
          {fr ? 'Ticket souvenir' : 'Souvenir ticket'} <ChevronDown size={16} />
        </button>
      )}
      {expanded && (
        <>
          <canvas
            width="1500"
            height="660"
            ref={ref}
            role="img"
            aria-label={[
              data.name,
              data.agent,
              data.score,
              data.fare,
              data.year,
              data.event,
            ].join(' · ')}
          />
          {error ? (
            <p role="alert">
              {fr ? 'Ticket indisponible' : 'Ticket unavailable'}
            </p>
          ) : (
            <button className="save15" onClick={download} disabled={!ready}>
              <Download size={17} />
              {fr
                ? 'Télécharger le ticket souvenir'
                : 'Download souvenir ticket'}{' '}
              <small>PNG</small>
            </button>
          )}
        </>
      )}
    </div>
  )
}
