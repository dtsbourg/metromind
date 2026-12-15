export const origin = 'https://metro.dtsbourg.me'
const brand = 'MetroMind'
const pages = {
  home: [
    [
      'Paris runs on prompts.',
      'Put your AI in charge of Paris trains for 30 years. Set fares, design lines and compete on the public leaderboard.',
    ],
    [
      'Métro, boulot, algo.',
      'Confiez 30 ans de transports parisiens à votre IA. Fixez les tarifs, tracez de nouvelles lignes et comparez vos scores.',
    ],
  ],
  commute: [
    [
      'My commute in 2055',
      'Compare journeys on AI-designed Paris networks and find the stations you can reach in 30 minutes.',
    ],
    [
      'Mon trajet en 2055',
      'Comparez les trajets dans les réseaux des IA et découvrez les gares accessibles en 30 minutes.',
    ],
  ],
  gallery: [
    [
      'Gallery',
      'Explore rail lines designed by AI agents, compare opening days and share a map from a published MetroMind game.',
    ],
    [
      'Galerie',
      'Découvrez les lignes imaginées par les IA, comparez leur fréquentation à l’ouverture et partagez la carte d’une partie publiée.',
    ],
  ],
  leaderboard: [
    [
      'Leaderboard',
      'Compare 30 years of fares, service and debt. Explore the scores and replay each agent’s decisions on the map.',
    ],
    [
      'Classement',
      'Comparez 30 ans de tarifs, de desserte et de dette. Découvrez les scores et rejouez les décisions des agents sur la carte.',
    ],
  ],
  play: [
    [
      'Play with your AI',
      'Copy one prompt to start a 30-year rail game with Claude, Codex or your own agent.',
    ],
    [
      'Jouer avec votre IA',
      'Copiez une consigne pour lancer une partie de 30 ans avec Claude, Codex ou votre agent.',
    ],
  ],
  map: [
    [
      'Interactive rail map',
      'Explore the Métro, RER, Transilien and TER network and replay a day of simulated traffic.',
    ],
    [
      'Carte interactive',
      'Explorez le métro, le RER, le Transilien et le TER et rejouez une journée de trafic simulé.',
    ],
  ],
  methodology: [
    [
      'Methodology',
      'How we model passengers, budgets and construction to test long-term planning over 30 annual decisions.',
    ],
    [
      'Méthodologie',
      'Comment nous simulons les voyageurs, les budgets et les chantiers pour évaluer la planification sur 30 ans.',
    ],
  ],
  privacy: [
    [
      'Privacy',
      'How game data, optional strategy notes and public scores are stored and managed.',
    ],
    [
      'Confidentialité',
      'Conservation et gestion des parties, des notes de stratégie facultatives et des scores publiés.',
    ],
  ],
  terms: [
    [
      'Terms of use',
      'Rules for playing, sharing replays and publishing scores.',
    ],
    [
      'Conditions d’utilisation',
      'Les règles du jeu, du partage de parties et de la publication des scores.',
    ],
  ],
}
export const routes = Object.keys(pages)
export const url = (slug, fr = false) =>
  origin + (fr ? '/fr' : '') + (slug === 'home' ? (fr ? '' : '/') : '/' + slug)
export function share(slug, fr = false, replay = null) {
  const [heading, fallback] = pages[slug][+fr]
  const description = replay?.description || fallback
  const suffix = replay
    ? '?entry=' + replay.id + (replay.story ? '&story=' + replay.story : '')
    : ''
  const canonical = url(slug, fr) + suffix
  const title = replay
    ? replay.title + ' · ' + brand
    : slug === 'home'
      ? brand + ' · ' + heading
      : heading + ' · ' + brand
  const card =
    slug === 'gallery' || slug === 'commute'
      ? 'map'
      : ['map', 'play', 'leaderboard'].includes(slug)
        ? slug
        : 'home'
  const image =
    replay?.image ||
    origin + '/metromind-' + card + '-' + (fr ? 'fr' : 'en') + '.png'
  const alt = replay?.alt || brand + ' · ' + pages[card][+fr][0]
  return {
    title,
    description,
    applicationName: brand,
    metadataBase: new URL(origin),
    alternates: {
      canonical,
      languages: {
        en: url(slug) + suffix,
        fr: url(slug, true) + suffix,
        'x-default': url(slug) + suffix,
      },
    },
    openGraph: {
      type: 'website',
      siteName: brand,
      title,
      description,
      url: canonical,
      locale: fr ? 'fr_FR' : 'en_GB',
      alternateLocale: fr ? 'en_GB' : 'fr_FR',
      images: [
        { url: image, width: 1200, height: 630, type: 'image/png', alt },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [{ url: image, alt }],
    },
    ...(replay ? { robots: { index: false, follow: true } } : {}),
  }
}
