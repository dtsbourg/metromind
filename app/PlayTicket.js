'use client'
import { ArrowUpRight } from 'lucide-react'
import { useLocale } from './locale'

export default function PlayTicket() {
  const { href, tr } = useLocale()
  return (
    <a className="playTicket" href={href('/play')}>
      <span className="ticketFace">
        <span aria-hidden="true" className="ticketPrint">
          Métropolitain
        </span>
        <span className="ticketAction">
          {tr('Play')} <ArrowUpRight aria-hidden size={17} strokeWidth={2.4} />
        </span>
      </span>
      <span className="ticketStub" aria-hidden="true">
        2055
      </span>
    </a>
  )
}
