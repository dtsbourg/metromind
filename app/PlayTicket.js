'use client'
import { useLocale } from './locale'

export default function PlayTicket({ current = false }) {
  const { fr, href, tr } = useLocale()
  const label = tr('Play')
  return (
    <a
      className="playTicket"
      href={current ? undefined : href('/play')}
      aria-current={current ? 'page' : undefined}
      aria-label={label}
    >
      <span className="ticketPaper" aria-hidden="true">
        <svg viewBox="0 0 136 56" className="ticketFace" fill="currentColor">
          <text
            transform="translate(12 35) rotate(-90)"
            fontSize="8"
            fontWeight="950"
            letterSpacing=".6"
          >
            TICKET
          </text>
          <path d="M16 5h12v6h6v7h-6v5q0 5 6 5v7q-18 1-18-13Z" />
          <path
            d="M32 23h11m-5.5-5.5v11"
            stroke="currentColor"
            strokeWidth="2.3"
          />
          <path d="M15 19h14m-13 1h12" stroke="#fffaf0" strokeWidth=".45" />
          <g fill="none" stroke="currentColor" strokeWidth=".85">
            <circle cx="54" cy="9" r="5.4" />
            <circle cx="69" cy="9" r="5.4" />
            <circle cx="84" cy="9" r="5.4" />
          </g>
          <g textAnchor="middle" fontSize="8" fontWeight="850">
            <text x="54" y="11.7">
              M
            </text>
            <text x="69" y="11" fontSize="5.4">
              RER
            </text>
            <text x="84" y="11.7">
              T
            </text>
          </g>
          <g transform="translate(99 4)">
            <rect width="10" height="10" rx="2" fill="#549fd2" />
            <rect x="10" width="21" height="10" rx="2" fill="#e5571c" />
            <path
              d="M2 7.5Q4 3 8 4M4 4l4 4"
              fill="none"
              stroke="#fff"
              strokeWidth="1.2"
            />
            <circle cx="4" cy="2.5" r=".9" fill="#fff" />
            <text
              x="11.5"
              y="7.8"
              fill="#fff"
              fontSize="8.5"
              fontStyle="italic"
              fontWeight="770"
            >
              Paris
            </text>
          </g>
          <text
            x={fr ? 48 : 51}
            y={fr ? 34 : 32}
            fontSize="22"
            fontWeight="850"
          >
            {label}
          </text>
          <path
            d="M114 31l10-10m-10 0h10v10"
            stroke="currentColor"
            strokeWidth="2.5"
            fill="none"
          />
          <path d="M0 38h136v7H0z" fill="#371e19" />
          <path d="M0 39h136" stroke="#613a29" strokeWidth=".6" />
          <text
            x="6"
            y="53.5"
            fontFamily="monospace"
            fontSize="8.6"
            fontWeight="600"
            letterSpacing=".7"
          >
            20262055 A1<tspan x="78">MM 30</tspan>
          </text>
        </svg>
        <span className="ticketFold" />
      </span>
    </a>
  )
}
