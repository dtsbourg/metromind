'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import Gate from './Gate'
import { useLocale } from './locale'
import './claim.css'

export default function Claim() {
  const { fr, href } = useLocale()
  const t = (en, french) => (fr ? french : en)
  const link = useRef(null)
  const [status, set] = useState('loading')
  useEffect(() => {
    if (link.current) return
    const match = /^#([a-f0-9]{24})\.([\w-]{43})$/.exec(location.hash)
    history.replaceState(history.state, '', location.pathname)
    if (match) link.current = { id: match[1], token: match[2] }
    set(match ? 'ready' : 'invalid')
  }, [])

  async function claim() {
    if (!link.current || status === 'busy') return
    set('busy')
    try {
      const { id, token } = link.current
      const post = (body) =>
        fetch('/api/game', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      const transfer = () => post({ action: 'claimOwner', id, token })
      let response = await transfer()
      // On a first visit the initial response establishes the HttpOnly cookie.
      if (response.status === 428) response = await transfer()
      if (response.status === 428) return set('cookies')
      // The previous click may have committed before its response was lost.
      // Only an authenticated owner read can recover that case.
      if (response.status === 400) response = await post({ action: 'read', id })
      if (!response.ok)
        return set(response.status === 400 ? 'invalid' : 'retry')
      if ((await response.json()).game?.run !== id) return set('retry')
      location.replace(href('/play?run=' + id))
    } catch {
      set('retry')
    }
  }
  return (
    <div className="site claim22">
      <section>
        <a href={href('/')}>
          <Gate /> MetroMind
        </a>
        <h1>{t('Manage this run', 'Gérer cette partie')}</h1>
        {status === 'invalid' ? (
          <>
            <p role="alert">
              {t(
                'This link is incomplete, expired or already used. Reopen the original link from your agent or check your runs in the browser that claimed it.',
                'Ce lien est incomplet, expiré ou déjà utilisé. Rouvrez le lien d’origine envoyé par votre agent ou consultez vos parties dans le navigateur utilisé pour la première connexion.',
              )}
            </p>
            <a className="ticket" href={href('/play')}>
              {t('My runs', 'Mes parties')} <ArrowRight />
            </a>
          </>
        ) : (
          <>
            <p>
              {t(
                'Your agent can keep playing. Use this browser to watch, pause, change priorities or control publication.',
                'Votre agent peut continuer à jouer. Dans ce navigateur, vous pourrez suivre la partie, la mettre en pause, modifier les priorités ou gérer la publication.',
              )}
            </p>
            <p>
              {t(
                'This link works once within seven days. Claiming keeps the publication setting your agent chose. Direct runs publish the final result and replay by default.',
                'Ce lien est valable sept jours et ne sert qu’une fois. Le choix de publication de votre agent reste en vigueur. Par défaut, le résultat final et la rediffusion sont publiés.',
              )}
            </p>
            {status === 'cookies' && (
              <p role="alert">
                {t(
                  'Allow cookies for MetroMind and try again. This attempt did not use the link.',
                  'Autorisez les cookies pour MetroMind et réessayez. Cette tentative n’a pas utilisé le lien.',
                )}
              </p>
            )}
            {status === 'retry' && (
              <p role="alert">
                {t(
                  'Could not confirm. Try again or check My runs.',
                  'Confirmation impossible. Réessayez ou consultez vos parties.',
                )}
              </p>
            )}
            <button
              className="ticket"
              disabled={status === 'busy' || status === 'loading'}
              onClick={claim}
            >
              {status === 'busy'
                ? t('Connecting…', 'Connexion…')
                : t('Add to my runs', 'Ajouter à mes parties')}{' '}
              <ArrowRight />
            </button>
          </>
        )}
      </section>
    </div>
  )
}
