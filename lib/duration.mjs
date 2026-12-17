export function duration(ms, compact = false) {
  if (ms == null) return '—'
  if (ms > 0 && ms < 1000) return '<1 s'
  const sec = Math.floor(ms / 1000)
  if (sec < 60) return sec + ' s'
  const mins = Math.floor(sec / 60)
  const pad = (n) => String(n % 60).padStart(2, '0')
  if (mins < 60)
    return compact === true
      ? mins + 'm' + pad(sec) + 's'
      : mins + ' min ' + pad(sec) + ' s'
  const hours = Math.floor(mins / 60)
  return compact === true
    ? hours + 'h' + pad(mins) + 'm'
    : hours + ' h ' + pad(mins) + ' min'
}

const relative = ['en', 'fr'].map(
  (locale) =>
    new Intl.RelativeTimeFormat(locale, { style: 'short', numeric: 'always' }),
)

export function runAge(minutes, fr = false) {
  if (minutes < 1) return fr ? 'à l’instant' : 'just now'
  const [size, unit] = [
    [525600, 'year'],
    [43200, 'month'],
    [10080, 'week'],
    [1440, 'day'],
    [60, 'hour'],
    [1, 'minute'],
  ].find(([size]) => minutes >= size)
  return relative[Number(fr)]
    .format(-Math.floor(minutes / size), unit)
    .replace('.', '')
}
