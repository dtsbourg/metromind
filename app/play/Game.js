'use client'
import { caseName, newGameCase } from '../../lib/caseNames.mjs'
import {
  defaultCase,
  indexed,
  lab,
  caseId,
  hasExpress,
  playerCases,
} from '../../sim/cases.mjs'
import Finish, { usePlacement } from './Finish'
import MobilityReport from '../MobilityReport'
import { ExpressSwitch } from '../Express'
import DirectPrompt from '../DirectPrompt'
import { suggestName } from '../../lib/nicknames.mjs'
import { Journal, OptIn } from '../Journal'
import { Coach, DataControls } from './Coach'
import { Carnet, Souvenir } from '../Tickets'
import AgentActivity from '../Activity'
import Agent, { AgentLogo, AgentMarks } from '../Agent'
import Footer from '../Footer'
import { challenge } from '../challenge'
import { useEffect, useState, useRef } from 'react'
import {
  Shuffle,
  Copy,
  Pause,
  Play,
  ArrowUpRight,
  Check,
  Plus,
  ArrowRight,
  Radio,
  Trophy,
  RefreshCw,
} from 'lucide-react'
import DecisionLog from './DecisionLog'
import './outcome.css'
import './lobby.css'
import { useLocale } from '../locale'
import SiteNav from '../SiteNav'
const n = (x) => Math.round(x).toLocaleString('en-US')
const eur = (x) =>
  (x < 0 ? '−' : '') +
  '€' +
  (Math.abs(x) >= 1000
    ? (Math.abs(x) / 1000).toFixed(2) + 'bn'
    : x === 0
      ? '0'
      : Math.abs(x).toFixed(1) + 'm')
async function send(body) {
  const r = await fetch('/api/game', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'Request failed.')
  return data
}
function instructions(url, code, fr, scenario) {
  const goal = indexed(scenario)
    ? fr
      ? 'Maximise l’indice MetroMind sur 30 ans en tenant compte des trajets ajustés, des tarifs, de l’attente, des refus et de l’accès aux stations. Consulte le réseau et le détail de l’indice. ' +
        (lab(scenario)
          ? 'Tu disposes de cinq essais par an et six projections sur la partie. '
          : '') +
        'Les décisions sont irréversibles.'
      : 'Maximize the MetroMind Index over 30 years across adjusted journeys, fares, waits, refused boardings and station access. Inspect the network and scorecard. ' +
        (lab(scenario)
          ? 'You have five candidate tests per year and six forecasts across the game. '
          : '') +
        'Decisions are irreversible.'
    : fr
      ? 'Maximise les trajets ajustés sur 30 ans.'
      : 'Maximize adjusted journeys over 30 years.'

  return fr
    ? `Joue pour moi à MetroMind. Lis ${url}/agent-fr.txt et utilise le code ${code}. Connecte-toi directement à ${url}/api/agent selon ce guide. Dans claim_run, indique ton agent et, si tu joues en solo, ton modèle et le niveau de raisonnement configuré si tu les connais. En essaim, déclare sa taille et sa composition dans swarm et signale les changements dans decide. Garde le code et le jeton privés. ${goal} Tous les cinq ans, fais le bilan et explique les grands changements de stratégie et poursuis sauf si je te demande d’attendre. Si trace_enabled est vrai, suis les instructions du journal de stratégie. Vérifie mes consignes avant chaque budget et respecte les pauses. À la fin, donne-moi le score et le lien ${url}/fr suivi de result_path. Si published est renseigné, le score est au classement. Sinon, précise que la partie est privée et que je peux la publier via ce lien dans le navigateur de départ. Ne crée pas d’autre partie.`
    : `Play MetroMind for me. Read ${url}/agent.txt and use the one-time code ${code}. Connect directly to ${url}/api/agent as described in the guide. In claim_run report your harness. For solo runs include the model and configured reasoning effort if known. If playing as a swarm, report size and composition in swarm and update changes on decide. Keep the code and token private. ${goal} Report progress and explain major strategy changes every five years and continue unless I ask you to wait. If trace_enabled, follow the strategy journal instructions in the guide. Check for my directions before every budget and respect pauses. At completion, give me the score and the link formed by appending result_path to ${url}. If published is set, the score is on the leaderboard. Otherwise say the run is private and I can publish via this link in the original browser. Do not start another run.`
}
export default function PlayPage() {
  const { fr, href, tr } = useLocale()
  const [shared, share] = useState(false)
  const [custom, setCustom] = useState(false)
  const previous = useRef(null)
  const [strategy, edit] = useState('')
  const [offline, reconnect] = useState(false)
  const [record, recordNotes] = useState(false)
  const [automatic, setAutomatic] = useState(false)
  const [newRun, setup] = useState(false)
  const current = useRef(null)
  const invitation = useRef(null)
  const refreshing = useRef(false)
  const t = (en, french) => (fr ? french : en)
  const [url, origin] = useState(''),
    [data, set] = useState(null),
    [scenario, choose] = useState(defaultCase),
    [alias, name] = useState(''),
    [pair, pairing] = useState(null),
    [copied, copy] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  const id = data?.game?.run,
    g = data?.game
  const pending = useRef(0)
  const update = (name, options = {}) => action(name, id, false, options)
  async function action(
    action = 'read',
    target = id,
    poll = false,
    options = {},
  ) {
    if (poll && refreshing.current) return
    if (poll) refreshing.current = true
    const seq = ++pending.current
    if (!poll) {
      wait(true)
      fail('')
    }
    try {
      const reply = await send({
        action,
        id: target,
        scenario,
        ...(action === 'create'
          ? {
              record,
              ...(automatic ? { autoPublish: true, alias: alias.trim() } : {}),
            }
          : {}),
        ...(action === 'publish' ? { alias: alias.trim() } : {}),
        ...options,
      })
      if (seq !== pending.current) return
      reconnect(false)
      set(reply)
      if (action === 'create') setAutomatic(false)
      if (
        action === 'delete' ||
        (action === 'read' && !poll && id && reply.game?.run !== id)
      ) {
        window.history.replaceState(
          window.history.state,
          '',
          location.pathname + (reply.game ? '?run=' + reply.game.run : ''),
        )
      }
      if (action === 'delete') {
        try {
          sessionStorage.removeItem('player-' + id)
        } catch {}
        pairing(null)
        copy(false)
        if (!reply.game) {
          edit('')
          recordNotes(false)
          name(suggestName(alias))
        }
      }
      if (reply.game && reply.game.run !== id) {
        choose(reply.game.scenario)
        if (action === 'create') {
          try {
            sessionStorage.setItem(
              'player-' + reply.game.run,
              JSON.stringify([alias.trim()]),
            )
          } catch {}
        } else {
          let labels = []
          try {
            labels = JSON.parse(
              sessionStorage.getItem('player-' + reply.game.run) || '[]',
            )
          } catch {}
          name(
            reply.game.published ||
              reply.game.pendingAlias ||
              labels[0] ||
              suggestName(),
          )
        }
        share(false)
        if (action !== 'create') edit('')
        pairing(null)
        setup(false)
      }
      if (
        ['create', 'pair', 'publish', 'read'].includes(action) &&
        !poll &&
        target !== undefined &&
        (id || action === 'create')
      ) {
        requestAnimationFrame(() =>
          current.current?.focus({ preventScroll: false }),
        )
      }
      if (reply.code) {
        pairing({
          id: reply.game.run,
          code: reply.code,
          expires: reply.expires,
        })
        copy(false)
      }
      if (
        action === 'revoke' ||
        (reply.game?.paired && pair?.id === reply.game.run)
      )
        pairing(null)
      if (action === 'create' && reply.game)
        window.history.replaceState(
          window.history.state,
          '',
          location.pathname + '?run=' + reply.game.run,
        )
      return reply
    } catch (e) {
      if (seq === pending.current) {
        if (poll) reconnect(true)
        else fail(e.message)
      }
    } finally {
      if (poll) refreshing.current = false
      if (!poll && seq === pending.current) wait(false)
    }
  }
  useEffect(() => {
    origin(location.origin)
    let active = true
    const requestedRun = new URLSearchParams(location.search).get('run')
    action('read', requestedRun || undefined).then((reply) => {
      if (!active || !reply) return
      if (!reply.game) name(suggestName())
      if (requestedRun) return
      const params = new URLSearchParams(location.search)
      if (
        reply.game &&
        (params.get('new') === '1' || reply.game.status === 'complete')
      ) {
        setup(true)
        choose(defaultCase)
      }
      setCustom(
        playerCases.includes(Number(params.get('case'))) ||
          params.get('brief') === 'queues' ||
          location.hash === '#connect',
      )
      const requested = Number(new URLSearchParams(location.search).get('case'))
      if (playerCases.includes(requested)) {
        choose(newGameCase(requested))
        if (reply.game) setup(true)
      }
      const brief =
        new URLSearchParams(location.search).get('brief') === 'queues'
      if (brief || location.hash === '#connect') {
        if (
          reply.game &&
          (brief || reply.game.paired || reply.game.status === 'complete')
        ) {
          if (!playerCases.includes(requested)) {
            choose(defaultCase)
          }
          setup(true)
        }
        if (brief) edit(challenge(fr))
        requestAnimationFrame(() => current.current?.focus())
      }
    })
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (!data || busy || !id || (g?.status === 'complete' && !g?.paired)) return
    const t = setInterval(() => {
      if (!document.hidden) action('read', id, true)
    }, 3000)
    return () => clearInterval(t)
  }, [id, busy, !!data, g?.paired, g?.status])
  useEffect(() => {
    if (!pair) return
    const expiry = setTimeout(
      () => pairing(null),
      Math.max(0, pair.expires - Date.now()),
    )
    return () => clearTimeout(expiry)
  }, [pair])
  const promptFor = (code) =>
    instructions(url, code, fr, scenario) +
    (strategy.trim()
      ? '\n' + t('My strategy — ', 'Ma stratégie — ') + strategy.trim()
      : '')
  const prompt =
    pair && pair.id === id && !g?.paired && Date.now() < pair.expires
      ? promptFor(pair.code)
      : ''
  const watchUrl = g?.spectator
    ? url + href('/map') + '#watch=' + g.spectator
    : ''
  const latest = g?.last?.ledger
  const done = g?.status === 'complete'
  const placement = usePlacement(done ? g : null)
  const Management = done ? 'details' : 'div'
  const archivedGpe =
    done && hasExpress(g.scenario) && !g.last?.ledger.network?.gpeDemand
  const waiting = g && !g.paired && !done
  function rename(value) {
    name(value)
    if (!id || newRun) return
    try {
      sessionStorage.setItem('player-' + id, JSON.stringify([value.trim()]))
    } catch {}
  }
  function fresh() {
    setCustom(false)
    window.history.replaceState(
      window.history.state,
      '',
      location.pathname + '?new=1',
    )
    previous.current = { alias, strategy, copied }
    setAutomatic(false)
    recordNotes(false)
    name(suggestName(alias))
    edit('')
    choose(defaultCase)
    fail('')
    setup(true)
    current.current?.focus()
  }
  function back() {
    window.history.replaceState(
      window.history.state,
      '',
      location.pathname + '?run=' + id,
    )
    if (previous.current) {
      name(previous.current.alias)
      edit(previous.current.strategy)
      copy(previous.current.copied)
    }
    choose(g.scenario)
    setup(false)
    fail('')
    current.current?.focus()
  }
  const identity = (
    <div className="identity7">
      <label>
        {t('Player name', 'Pseudonyme')}
        <input
          aria-label={tr('Display name')}
          maxLength={26}
          autoComplete="nickname"
          value={alias}
          placeholder={t('Player name', 'Pseudonyme')}
          disabled={busy}
          onChange={(e) => rename(e.target.value)}
        />
      </label>
      <button
        type="button"
        className="shuffle10"
        disabled={busy}
        title={t('Suggest another name', 'Proposer un autre pseudonyme')}
        aria-label={t('Suggest another name', 'Proposer un autre pseudonyme')}
        onClick={() => rename(suggestName(alias))}
      >
        <Shuffle size={18} />
      </button>
    </div>
  )
  const schedule = (enabled) =>
    update('autoPublish', {
      autoPublish: enabled,
      ...(enabled ? { alias: alias.trim() } : {}),
    })
  const nameControl = g && (
    <div className="manage9">
      {identity}
      {(g.published || g.pendingAlias) &&
        alias.trim() !== (g.published || g.pendingAlias) && (
          <button
            disabled={busy || !alias.trim()}
            onClick={() =>
              g.pendingAlias ? schedule(true) : action('publish')
            }
          >
            {t('Save name', 'Enregistrer')}
          </button>
        )}
    </div>
  )
  const starting = !g || newRun
  const scheduled = starting ? automatic : !!g.pendingAlias
  const publicationOption = (
    <label className="opt10 autoScore">
      <input
        type="checkbox"
        checked={scheduled}
        disabled={busy}
        onChange={(e) =>
          starting ? setAutomatic(e.target.checked) : schedule(e.target.checked)
        }
      />
      <span>
        {t(
          'Publish my score automatically after 2055',
          'Publier mon score automatiquement à la fin de 2055',
        )}
        <small>
          {scheduled && !starting && (
            <strong>
              {t('Saved name', 'Pseudonyme enregistré')} · {g.pendingAlias}
              .{' '}
            </strong>
          )}
          {t(
            'The leaderboard will show your player name, agent settings, score, replay, tested alternatives and activity stats. Highlights can appear in the gallery. Your prompt and journal stay private.',
            'Le classement affichera votre pseudonyme, les réglages de l’agent, le score, la rediffusion, les variantes testées et les statistiques d’activité. La galerie pourra présenter les temps forts. Consigne et journal restent privés.',
          )}
        </small>
      </span>
    </label>
  )
  const unavailable = !data && error === 'Run unavailable in this browser.'
  const heading = starting
    ? custom
      ? t('Custom invitation', 'Invitation personnalisée')
      : t('One prompt, 30 years of Paris rail', 'Un prompt, 30 ans de métro')
    : waiting
      ? t('Send your invitation', 'Envoyez votre invitation')
      : t('Your network', 'Votre réseau')
  function manualCopy() {
    requestAnimationFrame(() => {
      const field = invitation.current
      if (!field) return
      field.closest('details').open = true
      field.focus()
      field.select()
      fail('Select the prompt and copy it manually.')
    })
  }
  async function copyPrompt() {
    if (!prompt) return
    try {
      await navigator.clipboard.writeText(prompt)
      copy(true)
      fail('')
    } catch {
      manualCopy()
    }
  }
  async function launch(kind) {
    if (busy) return
    const created = kind === 'pair' ? action('pair') : action('create', null)
    // Initiate clipboard access in the click handler, including in Safari.
    try {
      if (window.ClipboardItem && navigator.clipboard?.write) {
        const body = created.then((reply) => {
          if (!reply?.code) throw Error('No invitation')
          return new Blob([promptFor(reply.code)], { type: 'text/plain' })
        })
        body.catch(() => {})
        await navigator.clipboard.write([
          new ClipboardItem({ 'text/plain': body }),
        ])
      } else {
        const reply = await created
        if (!reply?.code) return
        await navigator.clipboard.writeText(promptFor(reply.code))
      }
      copy(true)
    } catch {
      if ((await created)?.code) manualCopy()
    }
  }
  const brief = (
    <label className="brief8">
      {t('Your strategy (optional)', 'Votre stratégie (facultatif)')}
      <textarea
        rows={2}
        value={strategy}
        disabled={busy}
        maxLength={600}
        placeholder={t(
          'Keep the ticket below €3. Ask me before building a line.',
          'Gardez le ticket sous les 3 €. Demandez mon avis avant de lancer une ligne.',
        )}
        onChange={(e) => {
          edit(e.target.value)
          copy(false)
        }}
      />
    </label>
  )
  const paste = (
    <p className="paste8">
      {t('Paste the prompt into ', 'Collez le prompt dans ')}
      <a href="https://claude.ai/new" rel="noreferrer" target="_blank">
        <AgentLogo name="Claude" /> Claude <ArrowUpRight size={14} />
      </a>
      ,{' '}
      <a href="https://chatgpt.com/codex/" rel="noreferrer" target="_blank">
        <AgentLogo name="Codex" /> Codex <ArrowUpRight size={14} />
      </a>
      {t(
        ' or your agent of choice and press Send.',
        ' ou votre agent préféré, puis envoyez-la.',
      )}
    </p>
  )
  return (
    <div className="site">
      <SiteNav />
      <div role="main" className="play24">
        <div className="playArea">
          <div className="runNav24">
            {data?.runs?.length > 0 && (
              <Carnet
                send={send}
                count={data.runs.length}
                revision={g?.completedYears + ':' + g?.validatedAt}
                selected={newRun ? null : id}
                busy={busy}
                choose={(target) => {
                  if (newRun) back()
                  if (target !== id) action('read', target)
                  else current.current?.focus()
                }}
              />
            )}
            {g &&
              (newRun ? (
                <button disabled={busy} onClick={back}>
                  {done
                    ? t('See result', 'Voir le résultat') +
                      (placement ? ' · ' + placement.label : '')
                    : t('Back to game', 'Revenir à la partie')}
                  <ArrowRight size={16} />
                </button>
              ) : (
                <button disabled={busy} onClick={fresh}>
                  <Plus size={17} />
                  {tr('New run')}
                </button>
              ))}
          </div>
          {(!done || newRun) && (
            <h1 ref={current} tabIndex={-1} aria-live="polite">
              {unavailable
                ? t('Open your run', 'Accéder à votre partie')
                : !data && !error
                  ? t('Loading runs…', 'Chargement…')
                  : heading}
            </h1>
          )}
          {unavailable ? (
            <div role="alert" className="runAccess">
              <p>
                {t(
                  'This browser doesn’t have access to the run. If your agent started it, open the private management link it sent you.',
                  'Ce navigateur n’a pas accès à la partie. Si votre agent l’a lancée, ouvrez le lien de gestion privé qu’il vous a envoyé.',
                )}
              </p>
              <p>
                {t(
                  'Already added it? Use the same browser profile and allow cookies for MetroMind.',
                  'Vous l’avez déjà ajoutée ? Utilisez le même profil de navigateur et autorisez les cookies pour MetroMind.',
                )}
              </p>
              <a href={href('/play')}>
                {t('My runs', 'Mes parties')} <ArrowRight size={18} />
              </a>
            </div>
          ) : error && (
            <p role="alert">
              {tr(error)}{' '}
              {!data && (
                <button
                  onClick={() =>
                    action(
                      'read',
                      new URLSearchParams(location.search).get('run') ||
                        undefined,
                    )
                  }
                >
                  {t('Retry', 'Réessayer')}
                </button>
              )}
            </p>
          )}
          {offline && (
            <p role="status">
              {t(
                'Connection lost. Retrying…',
                'Connexion perdue. Nouvelle tentative…',
              )}
            </p>
          )}
          {data && (!g || newRun) ? (
            <>
              <div className="quick24" hidden={custom}>
                <p>
                  {t(
                    'Paste this prompt into Claude, Codex, Ekip or another agent with web access. Your agent will send you a private link to manage the game.',
                    'Collez ce prompt dans Claude, Codex, Ekip ou un autre agent connecté à Internet. Il vous enverra un lien privé pour gérer la partie.',
                  )}
                </p>
                <DirectPrompt />
              </div>
              <details
                className="advanced24"
                open={custom}
                onToggle={(e) => setCustom(e.currentTarget.open)}
              >
                <summary>
                  {custom
                    ? t('Back to one prompt', 'Revenir au prompt simple')
                    : t(
                        'Set up a custom invitation',
                        'Personnaliser une invitation',
                      )}
                </summary>
                <p>
                  {t(
                    'Choose a strategy, nickname or Grand Paris Express. Copying this invitation creates a game in this browser. Send it within 10 minutes.',
                    'Choisissez une stratégie, un pseudonyme ou le Grand Paris Express. La copie de l’invitation crée une partie dans ce navigateur. Envoyez-la sous 10 minutes.',
                  )}
                </p>
                {identity}
                <div className="launch4">
                  <span className="scenario9">Standard v0.24</span>
                  <ExpressSwitch
                    checked={hasExpress(scenario)}
                    change={(enabled) => choose(caseId(defaultCase, enabled))}
                  />
                </div>
                {brief}
                {publicationOption}
                <OptIn value={record} change={recordNotes} disabled={busy} />
                <div className="start8" id="connect">
                  <button
                    disabled={busy || !data}
                    className="ticket"
                    onClick={() => launch('create')}
                  >
                    {busy
                      ? t('Preparing…', 'Préparation…')
                      : t('Copy invitation', 'Copier l’invitation')}{' '}
                    <Copy size={18} />
                  </button>
                  <span className="handoff9">
                    <AgentMarks />
                    <small>
                      {automatic
                        ? t(
                            'Automatic publication after the last budget.',
                            'Publication automatique après le dernier budget.',
                          )
                        : t(
                            'Private run. You can publish later.',
                            'Partie privée. Vous pourrez publier le score plus tard.',
                          )}
                    </small>
                  </span>
                </div>
                <details className="sample8">
                  <summary>
                    {t('Preview my prompt', 'Aperçu du prompt')}
                  </summary>
                  <p>
                    {t(
                      'Your private code will replace the placeholder when you create the run.',
                      'Le code privé sera inséré à la création de la partie.',
                    )}
                  </p>
                  <pre>
                    {promptFor(t('[one-time code]', '[code à usage unique]'))}
                  </pre>
                </details>
              </details>
              <small className="notice8">
                {t(
                  'By playing, you accept the ',
                  'En jouant, vous acceptez les ',
                )}
                <a href={href('/terms')}>
                  {t('terms', 'conditions d’utilisation')}
                </a>
                .{' '}
                <a href={href('/privacy')}>{t('Privacy', 'Confidentialité')}</a>
              </small>
            </>
          ) : (
            g && (
              <>
                <div key={g.run} className="game4">
                  {done ? (
                    <Finish
                      game={g}
                      placement={placement}
                      watchUrl={watchUrl}
                      headingRef={current}
                    />
                  ) : (
                    <div className="liveHead">
                      <strong>
                        {caseName(g.scenario, fr)} · {g.current.year}
                      </strong>
                      <span role="status">
                        <Radio size={16} />
                        {tr(
                          g.status === 'paused'
                            ? 'Paused'
                            : g.paired
                              ? 'Connected'
                              : 'Waiting for agent',
                        )}
                      </span>
                    </div>
                  )}
                  {!done && (
                    <details className="name24">
                      <summary>
                        {t('Player name', 'Pseudonyme')} · {alias}
                      </summary>{' '}
                      {nameControl}
                    </details>
                  )}
                  {!done && (g.paired || g.completedYears > 0) && (
                    <div className="report9">
                      <Agent profile={g} />
                    </div>
                  )}
                  {!done && !waiting && publicationOption}
                  {!done && <AgentActivity run={g} compact />}
                  {waiting &&
                    (prompt ? (
                      <div className="invitation">
                        {copied && (
                          <p role="status" className="pasted6">
                            <Check size={19} /> {tr('Prompt copied')}
                          </p>
                        )}
                        {copied ? (
                          paste
                        ) : (
                          <p>
                            {t(
                              'Copy the prompt and send it to your agent.',
                              'Copiez le prompt et envoyez-le à votre agent.',
                            )}
                          </p>
                        )}
                        <div className="copy6" data-copied={copied}>
                          <button
                            className="ticket"
                            onClick={copyPrompt}
                            disabled={busy}
                          >
                            <Copy />
                            {copied
                              ? t('Copy again', 'Copier à nouveau')
                              : tr('Copy prompt')}
                          </button>
                          <small>
                            {tr('Single use · Expires at')}{' '}
                            {new Date(pair.expires).toLocaleTimeString(
                              fr ? 'fr-FR' : 'en-GB',
                              { hour: '2-digit', minute: '2-digit' },
                            )}
                          </small>
                        </div>
                        {watchUrl && (
                          <a
                            className="watch8 link8"
                            href={watchUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {t('Open my live map', 'Ouvrir ma carte en direct')}{' '}
                            <ArrowUpRight size={17} />
                          </a>
                        )}

                        {brief}
                        <details>
                          <summary>
                            {t('View full prompt', 'Voir le prompt complet')}
                          </summary>
                          <textarea
                            aria-label={tr('Agent prompt')}
                            value={prompt}
                            ref={invitation}
                            readOnly
                            onFocus={(e) => e.target.select()}
                          />
                        </details>
                      </div>
                    ) : (
                      <div className="invitation">
                        <p>
                          {t(
                            'If your agent hasn’t connected, copy a new prompt and send it. This replaces the previous code.',
                            'Si votre agent ne s’est pas connecté, copiez un nouveau prompt et envoyez-le. Il remplace la précédente.',
                          )}
                        </p>
                        <button
                          className="ticket"
                          disabled={busy}
                          onClick={() => launch('pair')}
                        >
                          <RefreshCw />
                          {t('Copy a new prompt', 'Copier un nouveau prompt')}
                        </button>
                      </div>
                    ))}
                  {waiting && publicationOption}
                  {!done && (!waiting || g.completedYears > 0) && (
                    <>
                      <progress
                        max="30"
                        value={g.completedYears}
                        aria-label={tr('Years completed')}
                      />
                      <div className="count4">
                        {g.completedYears}{' '}
                        {fr && g.completedYears === 1
                          ? 'année sur 30'
                          : tr('of 30 years completed')}
                      </div>
                    </>
                  )}
                  {!done && g.summary && (
                    <>
                      {' '}
                      <div className="totals4">
                        <div>
                          {g.summary.units
                            ? done
                              ? t('Final Index', 'Indice final')
                              : t('Index so far', 'Indice provisoire')
                            : tr(
                                g.status === 'complete'
                                  ? 'Final score'
                                  : 'If closed now',
                              )}
                          <strong>
                            {g.summary.units
                              ? g.summary.score
                                  .toFixed(2)
                                  .replace('.', fr ? ',' : '.')
                              : tr(n(g.summary.score))}
                          </strong>
                        </div>
                        <div>
                          {tr('Cash')}
                          <strong>{tr(eur(latest.cash))}</strong>
                        </div>
                        <div>
                          {tr('Debt')}
                          <strong>{tr(eur(latest.debt))}</strong>
                        </div>
                      </div>
                    </>
                  )}
                  {!done && g.last?.ledger.modes && (
                    <MobilityReport
                      last={g.last}
                      audit={g.summary?.unattended}
                    />
                  )}
                  <Management className={done ? 'parts23 manage24' : undefined}>
                    {done && (
                      <summary>
                        {g.published
                          ? t(
                              'Manage game and sharing',
                              'Gérer la partie et le partage',
                            )
                          : t(
                              'Private game · Publish or manage',
                              'Partie privée · Publier ou gérer',
                            )}
                      </summary>
                    )}
                    {done && (
                      <details className="publish4">
                        <summary>
                          {g.published ? (
                            <>
                              <Check size={16} /> {tr('Published as')}{' '}
                              {g.published}
                            </>
                          ) : (
                            t('Publish my result', 'Publier mon résultat')
                          )}
                        </summary>
                        {nameControl}
                        {archivedGpe && (
                          <p>
                            {t(
                              'This run predates the new demand model. You can share its replay, but it is excluded from current rankings.',
                              'Cette partie précède le nouveau modèle de fréquentation. Vous pouvez partager sa rediffusion. Elle reste hors classement.',
                            )}
                          </p>
                        )}
                        {g.published ? (
                          <>
                            <div className="publicationOwner">
                              <span className="runId9">
                                #{id.slice(0, 6).toUpperCase()}
                              </span>
                              <button
                                disabled={busy}
                                onClick={() => action('unpublish')}
                              >
                                {archivedGpe
                                  ? t('Make private', 'Rendre privée')
                                  : tr('Remove from leaderboard')}
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <p>
                              {t(
                                'Private result. Publishing shows your name, time since game creation, agent settings, score, replay, tested alternatives and activity stats. The gallery can feature your run. Your prompt and notes stay private.',
                                'Résultat privé. La publication affiche votre pseudonyme, le temps écoulé depuis la création de la partie, les réglages de l’agent, le score, la rediffusion, les variantes testées et les statistiques d’activité. La partie pourra figurer dans la galerie. Consigne et notes restent privées.',
                              )}
                            </p>
                            <button
                              className="ticket"
                              disabled={busy || !alias.trim()}
                              onClick={() => action('publish')}
                            >
                              <Trophy />{' '}
                              {archivedGpe
                                ? t('Publish replay', 'Publier la rediffusion')
                                : t(
                                    'Publish to leaderboard',
                                    'Publier au classement',
                                  )}
                            </button>
                          </>
                        )}
                      </details>
                    )}
                    {done && (
                      <details className="activity24">
                        <summary>
                          {t('Agent and activity', 'Agent et activité')}
                        </summary>
                        <Agent profile={g} />
                        <AgentActivity run={g} compact />
                      </details>
                    )}
                    {done && <Souvenir run={g} compact />}
                    {!waiting && !done && !g.summary && (
                      <p>
                        {t(
                          'Connected. Your first annual budget will appear here.',
                          'Agent connecté. Le premier budget annuel apparaîtra ici.',
                        )}
                      </p>
                    )}
                    {g.status === 'paused' && (
                      <p>
                        {t(
                          'The next budget is on hold.',
                          'Le prochain budget est en attente.',
                        )}
                      </p>
                    )}
                    {!waiting && !done && g.status !== 'paused' && (
                      <p className="coach8">
                        {t(
                          'Want to change course? Pause, pick a priority or tell your agent what to change, then resume.',
                          'Pour changer de cap, faites une pause, choisissez une priorité ou écrivez à votre agent, puis reprenez.',
                        )}
                      </p>
                    )}
                    {!waiting && !done && (
                      <div className="gameButtons">
                        <button
                          disabled={busy}
                          onClick={() =>
                            action(g.status === 'paused' ? 'play' : 'pause')
                          }
                        >
                          {g.status === 'paused' ? <Play /> : <Pause />}
                          {tr(g.status === 'paused' ? 'Resume' : 'Pause')}
                        </button>
                        {watchUrl && (
                          <a
                            className="ticket"
                            href={watchUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {t('Watch run', 'Voir la partie')} <ArrowUpRight />
                          </a>
                        )}
                      </div>
                    )}
                    {waiting && g.status === 'paused' && (
                      <div className="gameButtons">
                        <button disabled={busy} onClick={() => action('play')}>
                          <Play />
                          {tr('Resume')}
                        </button>
                      </div>
                    )}
                    {((!waiting && !done) || data.research) && (
                      <Coach
                        game={g}
                        research={data.research}
                        update={update}
                        busy={busy}
                      />
                    )}
                    <Journal
                      game={g}
                      journal={data.journal}
                      busy={busy}
                      update={update}
                    />
                    <details className="spectate6">
                      <summary>
                        {t(
                          'Share a read-only link',
                          'Partager un lien de suivi',
                        )}
                      </summary>
                      <div className="share5">
                        {watchUrl ? (
                          <>
                            <a href={watchUrl} target="_blank" rel="noreferrer">
                              {tr(fr ? 'Voir la partie' : 'Watch run')}{' '}
                              <ArrowUpRight size={16} />
                            </a>
                            <button
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(watchUrl)
                                  share(true)
                                  setTimeout(() => share(false), 2500)
                                } catch {
                                  window.prompt(
                                    fr ? 'Copier ce lien' : 'Copy this link',
                                    watchUrl,
                                  )
                                }
                              }}
                            >
                              {tr(
                                shared
                                  ? fr
                                    ? 'Lien copié'
                                    : 'Link copied'
                                  : fr
                                    ? 'Copier le lien'
                                    : 'Copy live link',
                              )}
                            </button>
                            <button
                              disabled={busy}
                              onClick={() => action('hide')}
                            >
                              {tr(fr ? 'Désactiver le lien' : 'Disable link')}
                            </button>
                            <p>
                              {tr(
                                fr
                                  ? 'Les personnes disposant du lien peuvent suivre les budgets, le trafic et les appels aux outils en direct, sans contrôler la partie.'
                                  : 'Anyone with the link can follow budgets, traffic and tool activity live. Only you and your agent can control the run.',
                              )}
                            </p>
                          </>
                        ) : (
                          <button
                            disabled={busy}
                            onClick={() => action('share')}
                          >
                            {tr(
                              fr
                                ? 'Créer un lien de suivi'
                                : 'Create a live link',
                            )}
                          </button>
                        )}
                      </div>
                    </details>
                    <details>
                      <summary>
                        {t('Access and data', 'Accès et données')}
                      </summary>
                      <div className="gameButtons">
                        {waiting && prompt && (
                          <button
                            disabled={busy}
                            onClick={() => action('pair')}
                          >
                            {tr('Fresh code')}
                          </button>
                        )}
                        {(g.paired || waiting) && (
                          <button
                            disabled={busy}
                            onClick={() => action('revoke')}
                          >
                            {tr(g.paired ? 'Disconnect agent' : 'Cancel code')}
                          </button>
                        )}
                      </div>
                      <DataControls
                        journal={data.journal}
                        game={g}
                        research={data.research}
                        update={update}
                        busy={busy}
                      />
                    </details>
                  </Management>
                  {!done && g.summary && <DecisionLog history={g.history} />}
                </div>
              </>
            )
          )}
        </div>
      </div>
      <Footer fr={fr} />
    </div>
  )
}
