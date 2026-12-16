import { modeChoice } from './mobility.mjs'
// Real resources only (hors opérations d'ordre), in millions of 2026 euros.
// Annual payment appropriations are different from multi-year project commitments.
export const sources = [
  [
    '2025 accounts · p. 48',
    'https://www.iledefrance-mobilites.fr/medias/portail-idfm/ajAZ_41P9HI4UhaP_RapportCA2025.pdf#page=48',
  ],
  [
    '2026 initial budget · pp. 6–8, 13–14, 22, 24–25, 31, 33–36',
    'https://www.iledefrance-mobilites.fr/medias/portail-idfm/aUVvSnNYClf9og_F_RapportBP26.pdf',
  ],
  [
    '2026 ticket prices',
    'https://www.iledefrance-mobilites.fr/tarifs-titre-de-transport-en-commun-2026',
  ],
  [
    'RATP contract · 2025–29',
    'https://presse.iledefrance-mobilites.fr/plus-de-qualite-de-service-pour-les-voyageurs-au-coeur-du-nouveau-contrat-entre-ile-de-france-mobilites-et-la-ratp/?lang=fr',
  ],
  [
    'SNCF contract · 2026–30',
    'https://presse.iledefrance-mobilites.fr/un-nouveau-contrat-entre-ile-de-france-mobilites-et-sncf-voyageurs-pour-plus-dinvestissements-et-de-qualite-de-service-au-benefice-des-voyageurs/?lang=fr',
  ],
]
export const idfm = {
  debt: 13243.1,
  revenue: 13596.26,
  farebox: 4408,
  expenses: 12637.25,
  finance: 327,
  infrastructureManager: 1094.35,
  capital: 4354.34,
  principal: 314,
  capitalReceipts: 3395.34,
  borrowing: 3096.67,
  railStock: 1495.62,
  fixedSNCF: 225.1,
  multiRATP: 300,
  multiSNCF: 74,
  ticket: 2.55,
  pass: 90.8,
}
export const projects = {
  metro: {
    name: 'Métro & RER workshops',
    cost: 600,
    years: 5,
    effect: '+4% Métro and RER A/B capacity',
  },
  depot: {
    name: 'SNCF workshops',
    cost: 1200,
    years: 5,
    effect: '+6% RER, Transilien and TER capacity',
  },
  stations: {
    name: 'Station renewals',
    cost: 700,
    years: 5,
    effect: '10% shorter transfer walks',
  },
  control: {
    name: 'RER B/D control centre',
    cost: 40,
    years: 2,
    effect: '+3% capacity on RER B/D',
  },
}
export const startYear = 2026,
  years = 30,
  seeds = [11, 29, 47]
export const money = (n) => Math.round(n * 1000) / 1000
const ratio = (n) => Math.round(n * 1e6) / 1e6
export const maintenance = money(idfm.infrastructureManager * 0.5)
export const works = idfm.fixedSNCF + idfm.multiRATP + idfm.multiSNCF
export const fixedCapital = money(
  idfm.capital - idfm.principal - idfm.railStock - works,
)
export const externalCapital = money(idfm.capitalReceipts - idfm.borrowing)
export const choices = {
  price: [-3, 0, 3],
  upkeep: [75, 100, 125],
  fleet: [25, 50, 75, 100],
  bonds: [0, 1000, 2000, idfm.borrowing],
}
export const basePlan = {
  price: 0,
  upkeep: 100,
  fleet: 50,
  bonds: 2000,
  start: [],
  memo: 'Maintain service.',
}
export function initial(seed) {
  if (!seeds.includes(seed)) throw Error('Unknown case')
  return {
    seed,
    index: 0,
    priceIndex: 1,
    legacy: idfm.debt,
    loans: [],
    debt: idfm.debt,
    cash: 0,
    backlog: 0,
    fleetGap: 0,
    started: {},
    overdraftInterest: 0,
    operatingDeficit: 0,
  }
}
export function available(s) {
  return Object.keys(projects).filter(
    (k) => s.started[k] === undefined && s.index + projects[k].years < years,
  )
}
export function validateYear(s, p, unattended = false) {
  if (s.index >= years && !(unattended && s.mobility && s.index === years))
    throw Error('Campaign complete')
  if (
    !p ||
    Object.keys(p).sort().join() !== 'bonds,fleet,memo,price,start,upkeep' ||
    typeof p.memo !== 'string' ||
    !p.memo.trim() ||
    p.memo.length > 500
  )
    throw Error('Supply price, upkeep, fleet, bonds, start and a short memo.')
  for (const k of Object.keys(choices))
    if (!choices[k].includes(p[k])) throw Error('Invalid ' + k + ' option')
  if (
    !Array.isArray(p.start) ||
    p.start.length > 2 ||
    new Set(p.start).size !== p.start.length ||
    p.start.some((k) => !available(s).includes(k))
  )
    throw Error('Choose at most two distinct available projects.')
}
export function prices(index) {
  return {
    ticket: Math.round(idfm.ticket * index * 100) / 100,
    pass: Math.round(idfm.pass * index * 100) / 100,
  }
}
export function outlook(s) {
  const i = s.index
  // Stress paths are hypothetical. Both start from the same financial base.
  const freeze = s.seed === 29 && i >= 3 && i <= 7
  const inflation = s.seed === 47 && i >= 6 && i <= 11
  return {
    year: startYear + i,
    price: prices(s.priceIndex),
    available: available(s),
    publicFunds: money(
      (idfm.revenue - idfm.farebox) * (1 + 0.006 * i) * (freeze ? 0.94 : 1),
    ),
    financingRate: inflation ? 0.0525 : 0.0375,
    worksMultiplier: inflation ? 1.15 : 1,
    shock: freeze
      ? 'Public receipts −6%'
      : inflation
        ? 'Capital costs +15%, bonds 5.25%'
        : 'Base conditions',
    otherCapital: money(
      Math.max(450, fixedCapital - ((fixedCapital - 450) * i) / 7),
    ),
    projects: Object.entries(s.started).map(([id, first]) => ({
      id,
      opens: startYear + first + projects[id].years,
    })),
    principal: money(
      Math.min(idfm.principal, s.legacy) +
        s.loans.reduce((t, l) => t + Math.min(l.annual, l.balance), 0),
    ),
    finance: money(
      (s.legacy * idfm.finance) / idfm.debt +
        s.loans.reduce((t, l) => t + l.rate * l.balance, 0) +
        Math.max(0, -s.cash) * 0.07,
    ),
  }
}
// Revenue scales with modeled entries, never with transfers or ticket face value per boarding.
export function advance(s, p, unattended = false) {
  validateYear(s, p, unattended)
  const o = outlook(s),
    i = s.index,
    started = { ...s.started }
  for (const k of p.start) started[k] = i
  const delivered = [],
    bills = {}
  for (const [k, first] of Object.entries(started)) {
    const a = projects[k]
    if (i - first >= a.years) delivered.push(k)
    else bills[k] = money((a.cost / a.years) * o.worksMultiplier)
  }
  const priceIndex = ratio(
    Math.max(0.7, Math.min(1.45, s.priceIndex * (1 + p.price / 100))),
  )
  const upkeep = money((maintenance * p.upkeep) / 100)
  const backlog = money(Math.max(0, s.backlog * 1.04 + maintenance - upkeep))
  // Annual fleet renewal is delivered the following year. Negative gap is headroom.
  const fleet = money(((idfm.railStock * p.fleet) / 100) * o.worksMultiplier)
  const fleetGap = money(
    Math.max(-3000, s.fleetGap + idfm.railStock * (0.5 - p.fleet / 100)),
  )
  const availability = ratio(
    Math.max(0.6, 1 - Math.max(0, s.fleetGap) / 30000 - backlog / 18000),
  )
  const modes = s.mobility && modeChoice(priceIndex, s.mobility.memory)
  const demand = ratio(
    (1 + 0.005 * i) *
      (modes ? modes.factor : priceIndex ** -0.3) *
      availability ** 0.5,
  )
  const supply = ratio(
    Math.max(0.55, availability + Math.max(0, -s.fleetGap) / 30000),
  )
  const farebox = money(idfm.farebox * demand * priceIndex)
  const receipts = money(o.publicFunds + farebox)
  const operating = money(
    idfm.expenses - idfm.finance - maintenance + upkeep + o.finance,
  )
  const margin = money(receipts - operating)
  const investment = money(
    o.otherCapital * o.worksMultiplier +
      fleet +
      Object.values(bills).reduce((a, b) => a + b, 0),
  )
  const beforeBorrow = money(
    s.cash + margin + externalCapital - investment - o.principal,
  )
  const borrowing = money(
    Math.min(p.bonds, investment, Math.max(0, -beforeBorrow)),
  )
  const cash = money(beforeBorrow + borrowing)
  const legacy = money(Math.max(0, s.legacy - idfm.principal))
  const loans = s.loans
    .map((l) => ({ ...l, balance: money(l.balance - l.annual) }))
    .filter((l) => l.balance > 0)
  if (borrowing)
    loans.push({
      balance: borrowing,
      rate: o.financingRate,
      annual: Math.ceil((borrowing * 1000) / 20) / 1000,
    })
  const debt = money(legacy + loans.reduce((v, l) => v + l.balance, 0))
  if (
    money(s.debt + borrowing - o.principal) !== debt ||
    money(
      s.cash +
        receipts +
        externalCapital +
        borrowing -
        operating -
        investment -
        o.principal,
    ) !== cash
  )
    throw Error('Ledger does not close')
  const next = {
    seed: s.seed,
    index: i + 1,
    started,
    priceIndex,
    cash,
    legacy,
    loans,
    debt,
    backlog,
    fleetGap,
    overdraftInterest: money(s.overdraftInterest + Math.max(0, -s.cash) * 0.07),
    operatingDeficit: money(s.operatingDeficit - margin),
  }
  const ledger = {
    year: o.year,
    shock: o.shock,
    priceIndex,
    ...prices(priceIndex),
    publicFunds: o.publicFunds,
    farebox,
    receipts,
    operating,
    upkeep,
    finance: o.finance,
    margin,
    investment,
    other: money(o.otherCapital * o.worksMultiplier),
    fleet,
    bills,
    externalCapital,
    principal: o.principal,
    borrowing,
    rate: o.financingRate,
    cash,
    debt,
    backlog,
    fleetGap,
    ...(modes ? { modes } : {}),
    demand,
    supply,
    delivered,
  }
  return { next, ledger }
}
export function closing(s) {
  if (s.mobility) {
    // A final, frozen budget tests the actual debt payments and network fees.
    // Use the worse endpoint per category, never both years added together.
    const audit = s.mobility.audit
    const liquidity = money(
      Math.max(
        0,
        s.overdraftInterest,
        s.operatingDeficit,
        -s.cash,
        audit?.liquidity ?? 0,
      ),
    )
    const serviceGap = money(
      Math.max(0, audit?.serviceGap ?? s.mobility.serviceGap ?? 0),
    )
    const repairs = money(
      Math.max(s.backlog + Math.max(0, s.fleetGap), audit?.repairs ?? 0),
    )
    return {
      loanGap: 0,
      liquidity,
      serviceGap,
      repairs,
      penalty: money(liquidity + serviceGap + repairs),
    }
  }
  const forward = outlook(s)
  const loanGap = Math.max(0, s.debt - idfm.debt - Math.max(0, s.cash))
  const liquidity = Math.max(
    0,
    s.overdraftInterest,
    s.operatingDeficit,
    -s.cash,
  )
  const income =
    forward.publicFunds +
    idfm.farebox *
      (1 + 0.005 * s.index) *
      s.priceIndex ** 0.7 *
      Math.sqrt(
        Math.max(
          0.6,
          1 - Math.max(0, s.fleetGap) / 30000 - (s.backlog * 1.04) / 18000,
        ),
      )
  const serviceGap = Math.max(
    0,
    forward.principal + forward.finance + idfm.expenses - idfm.finance - income,
  )
  const repairs = money(s.backlog + Math.max(0, s.fleetGap))
  return {
    loanGap: money(loanGap),
    liquidity: money(liquidity),
    serviceGap: money(serviceGap),
    repairs,
    penalty: money(loanGap + liquidity + serviceGap + repairs),
  }
}
export function scorecard(s, days) {
  const costs = closing(s),
    n = days.length
  if (!n || s.index !== n) throw Error('History mismatch')
  const average = (k) => days.reduce((t, d) => t + d[k], 0) / n
  const penaltyPerDay = (costs.penalty * 1e6) / idfm.ticket / (n * 365)
  return {
    ...costs,
    ...(s.mobility?.audit ? { unattended: s.mobility.audit } : {}),
    years: n,
    meanCompleted: money(average('completed')),
    meanDenied: money(average('denied')),
    meanQueueHours: money(average('queueHours')),
    score: money(average('completed') - penaltyPerDay),
    penaltyPerDay: money(penaltyPerDay),
    endDebt: s.debt,
    endCash: s.cash,
  }
}
