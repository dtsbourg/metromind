// Île-de-France Mobilités GTFS routes.txt, route_type 1, route_color / route_text_color.
// Keep the timetable's line index order when merging into engine.colors.
export const metroColors = {
  M1: '#ffbe00',
  M2: '#0055c8',
  M3: '#6e6e00',
  M3B: '#82c8e6',
  M4: '#a0006e',
  M5: '#ff5a00',
  M6: '#82dc73',
  M7: '#ff82b4',
  M7B: '#82dc73',
  M8: '#d282be',
  M9: '#d2d200',
  M10: '#dc9600',
  M11: '#6e491e',
  M12: '#00643c',
  M13: '#82c8e6',
  M14: '#640082',
}

export function metroInk(key) {
  if (key === 'M15') return '#fff'
  if (['M16', 'M17', 'M18'].includes(key)) return '#000'
  if (!Object.hasOwn(metroColors, key)) return
  return ['M2', 'M3', 'M4', 'M11', 'M12', 'M14'].includes(key) ? '#fff' : '#000'
}

export function numberBadge(position) {
  const key = 'M' + position
  if (Object.hasOwn(metroColors, key))
    return { backgroundColor: metroColors[key], color: metroInk(key) }
}
