import { Download } from 'lucide-react'
import { useLocale } from '../locale'
import { drawTicket, ticketCopy } from '../../lib/tripTicket.mjs'
export default function ShareTicket({
  from,
  to,
  time,
  seed,
  diff,
  run,
  chosen,
  base,
}) {
  const { fr } = useLocale(),
    t = (a, b) => (fr ? b : a)
  const params = { fr, from, to, time, diff, run, chosen, base }
  const { change, summary } = ticketCopy(params)
  function download() {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 630
    const c = canvas.getContext('2d')
    drawTicket(c, params)
    const a = document.createElement('a')
    a.download = 'MetroMind-' + run.id.slice(0, 6) + '.png'
    a.href = canvas.toDataURL('image/png')
    a.click()
  }
  return (
    <div className="rideTicket">
      <div>
        <strong style={{ color: diff > 0 ? '#ad2648' : undefined }}>
          {change}
        </strong>
        <small>{t('220 one-way trips', '220 allers simples')}</small>
      </div>
      <button onClick={download}>
        <Download size={16} />
        Ticket
      </button>
      <a
        href={
          'https://twitter.com/intent/tweet?text=' +
          encodeURIComponent(summary) +
          '&url=' +
          encodeURIComponent(
            location.href.split('?')[0] +
              '?case=' +
              seed +
              '&entry=' +
              run.id +
              '&from=' +
              from +
              '&to=' +
              to +
              '&at=' +
              time,
          )
        }
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('Share on X', 'Partager sur X')}
      >
        𝕏
      </a>
    </div>
  )
}
