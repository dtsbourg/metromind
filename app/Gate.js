// Twin lamps and a hand-drawn M on a porcelain disc.
export default function Gate() {
  return (
    <svg viewBox="0 0 108 74" className="gate" aria-hidden="true" fill="none">
      <g strokeLinecap="round" strokeLinejoin="round">
        {[false, true].map((flip) => (
          <g
            key={String(flip)}
            transform={flip ? 'translate(108 0) scale(-1 1)' : undefined}
          >
            <path
              d="M8 66C17 42 12 12 24 10C32 9 31 19 24 17"
              stroke="#79dcca"
              strokeWidth="4"
            />
            <path
              d="M13 49Q16 31 35 31M11 59Q17 44 33 52M23 10C14 0 5 5 5 15"
              stroke="#79dcca"
              strokeWidth="3"
            />
            <path d="M3 16Q9 11 17 15Q18 25 10 26Q4 26 3 16" fill="#ff5744" />
            <path d="M6 17L10 16" stroke="#ffcf81" strokeWidth="2.5" />
            <path d="M6 67H16L13 62H9Z" fill="#79dcca" />
          </g>
        ))}
        <circle
          cx="54"
          cy="39"
          r="31"
          fill="#093f40"
          stroke="#77dac5"
          strokeWidth="2.5"
        />
        <circle cx="54" cy="39" r="26.5" fill="#ffda57" />
        <path
          d="M39.8 52L41 26Q41 22 44 26L54 44L64 26Q67 22 67 26L68.2 52"
          stroke="#0e3540"
          strokeWidth="6.2"
        />
      </g>
    </svg>
  )
}
