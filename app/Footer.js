import Gate from './Gate'
import { copy } from './copy'
import { ArrowUpRight } from 'lucide-react'
export default function Footer({ fr = false }) {
  const { href } = copy(fr)
  return (
    <footer className="terminus8">
      <div>
        <a className="stationBrand" href={href('/')}>
          <Gate />
          MetroMind
        </a>
        <p>
          {fr ? 'Un projet indépendant de ' : 'An independent project by '}
          <a href="https://dtsbourg.me">
            Dylan Bourgeois <ArrowUpRight size={14} />
          </a>
        </p>
      </div>
      <nav aria-label={fr ? 'À propos du projet' : 'Project information'}>
        <a href={href('/gallery')}>{fr ? 'Galerie' : 'Gallery'}</a>
        <a href={href('/#about')}>{fr ? 'À propos' : 'About'}</a>
        <a href={href('/methodology')}>{fr ? 'Méthodologie' : 'Methodology'}</a>
        <a href={href('/methodology#credits')}>
          {fr ? 'Sources et licences' : 'Sources & licenses'}
        </a>
        <a href="https://github.com/dtsbourg/metromind">GitHub</a>
        <a href={href('/privacy')}>{fr ? 'Confidentialité' : 'Privacy'}</a>
        <a href={href('/terms')}>
          {fr ? 'CGU et mentions légales' : 'Terms & legal'}
        </a>
      </nav>
      <div className="fine8">
        <span>© 2026 Dylan Bourgeois</span>
        <span>
          <a href="https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm">
            Île-de-France Mobilités · Licence Mobilité
          </a>{' '}
          ·{' '}
          <a href="https://www.openstreetmap.org/copyright">
            © OpenStreetMap · ODbL
          </a>
        </span>
      </div>
    </footer>
  )
}
