'use client'
import { Languages, useLocale } from './locale'
import Gate from './Gate'
import PlayTicket from './PlayTicket'
import { Map, Trophy, Images } from 'lucide-react'

export default function SiteNav({
  play = false,
  standings = false,
  gallery = false,
}) {
  const { fr, tr, href } = useLocale()
  return (
    <nav
      className="stationBar"
      aria-label={fr ? 'Navigation principale' : 'Main navigation'}
    >
      <a
        href={href('/')}
        className="stationBrand"
        aria-label={tr('MetroMind home')}
      >
        <Gate />
        <span>MetroMind</span>
      </a>
      <div className="stationLinks">
        <a href={href('/methodology')}>{fr ? 'Méthode' : 'Methodology'}</a>
        <a href={href('/map')}>
          <Map size={17} />
          {fr ? 'Carte' : 'Map'}
        </a>
        <a
          aria-current={standings ? 'page' : undefined}
          href={href('/leaderboard')}
        >
          <Trophy size={17} />
          {fr ? 'Classement' : 'Leaderboard'}
        </a>
        <a
          className="galleryNav"
          href={href('/gallery')}
          aria-current={gallery ? 'page' : undefined}
          aria-label={fr ? 'Galerie' : 'Gallery'}
        >
          <Images size={17} />
          <span>{fr ? 'Galerie' : 'Gallery'}</span>
        </a>
        <Languages />
        {!play && <PlayTicket />}
      </div>
    </nav>
  )
}
