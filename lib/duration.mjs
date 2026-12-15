export function duration(ms) {
  if (ms == null) return '—'
  if (ms > 0 && ms < 1000) return '<1 s'
  const sec = Math.floor(ms / 1000)
  if (sec < 60) return sec + ' s'
  const mins = Math.floor(sec / 60)
  const pad = (n) => String(n % 60).padStart(2, '0')
  return mins < 60
    ? mins + ' min ' + pad(sec) + ' s'
    : Math.floor(mins / 60) + ' h ' + pad(mins) + ' min'
}
