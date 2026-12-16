// Fixed reference for this experimental index, independent of filters or
// subsequent publications. Steady, Classic base case, 08:30 reach in 2055.
const steady = [8056923.867, 2.55, 6.164076, 2.822839, 155.715584]

export function scoreIndex([trips, fare, wait, refused, reach]) {
  const parts = [
    50 * (trips / steady[0] - 1),
    3 * (steady[1] - fare),
    steady[2] - wait,
    (steady[3] - refused) / 2,
    (reach - steady[4]) / 5,
  ]
  const index = parts.reduce((total, v) => total + v, 100)
  return { index, parts }
}
export const indexRules = {
  formula:
    '100 + 50*(adjustedTrips/8056923.867 - 1) + 3*(2.55 - fare) + (6.164076 - wait) + (2.822839 - refused)/2 + (reach - 155.715584)/5',
  adjustedTrips:
    'Mean completed daily journeys minus closing penalties in EUR divided by (2.55 * years * 365).',
  fare: 'Mean single fare in euros. Navigo moves with it and counts once.',
  wait: 'Total queued minutes per attempt. Attempts are completed plus abandoned trips.',
  refused: 'Percent of attempts with at least one refusal, 0–100.',
  reach:
    'Mean stations accessible within 30 minutes at 08:30 on the final network. Interim scores use the latest network.',
}
