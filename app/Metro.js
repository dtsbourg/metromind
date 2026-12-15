// Side elevation of a Paris train on a riveted viaduct.
export default function Metro() {
  return (
    <svg
      className="viaduct"
      viewBox="0 0 650 105"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="truss"
          width="32"
          height="17"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0L16 17 32 0M0 17L16 0 32 17"
            stroke="#27776f"
            strokeWidth="2"
          />
        </pattern>
        <g id="doors">
          <path fill="#bbe7dc" d="M0 22h44v46H0z" />
          {[2, 23].map((x) => (
            <g key={x} transform={'translate(' + x + ' 0)'}>
              <rect
                y="23"
                width="19"
                height="44"
                rx="1"
                stroke="#12645d"
                fill="#fdfbf0"
              />
              <rect
                x="2.5"
                y="26"
                width="14"
                height="24"
                rx="3"
                fill="#122846"
              />
              <path d="M4 45l11-13v-4H4z" fill="#355371" />
            </g>
          ))}
        </g>
        <g id="bay">
          <use href="#doors" />
          <rect x="50" y="26" width="43" height="24" rx="4" fill="#132644" />
          <path
            d="M52 47l18-19H54q-2 0-2 2zM64 48l19-20h-8L56 48z"
            fill="#385975"
          />
          <path d="M71 26v24" stroke="#80ded0" />
        </g>
        <g id="car">
          <rect x="2" y="22" width="13" height="43" fill="#152844" />
          <path fill="#879ba4" d="M22 12l6-6h56l6 6M145 12l6-6h101l7 6" />
          <path
            d="M6 16q0-6 8-6h259q16 0 21 15l6 25v14q0 5-8 5H6Z"
            fill="#fcfbed"
            stroke="#132747"
            strokeWidth="2"
          />
          <path d="M7 19h282l5 10 4 21v5H7z" fill="#0a907f" />
          <path d="M7 60h290" stroke="#1e4060" strokeWidth="2" />
          <use href="#bay" x="15" />
          <use href="#bay" x="115" />
          <use href="#doors" x="215" />
          <path d="M260 18h29l6 8 6 25h-29q-5 0-6-6z" fill="#142742" />
          <path d="M267 23h21l4 6-20 14z" fill="#385975" />
          <path d="M289 56h10" stroke="#ffcf35" strokeWidth="4" />
          <path fill="#132747" d="M7 69h286l-5 7H12z" />
          {[26, 47, 239, 260].map((x) => (
            <circle
              key={x}
              cx={x}
              cy="75"
              r="6"
              fill="#486175"
              stroke="#132747"
              strokeWidth="3"
            />
          ))}
        </g>
      </defs>
      <g className="train6">
        <use href="#car" transform="translate(324 0) scale(-1 1)" />
        <use href="#car" x="326" />
      </g>
      <path d="M0 83h650" stroke="#132747" strokeWidth="4" />
      <path d="M0 85h650v17H0z" fill="url(#truss)" />
      <path d="M0 103h650" stroke="#0b615d" strokeWidth="4" />
    </svg>
  )
}
