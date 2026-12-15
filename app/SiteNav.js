'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { BookOpen, Map, Trophy, Images, Route, Menu, X } from 'lucide-react'
import { Languages, useLocale } from './locale'
import Gate from './Gate'
import PlayTicket from './PlayTicket'

const destinations = [
  ['/methodology', BookOpen, 'Methodology', 'Méthode'],
  ['/map', Map, 'Map', 'Carte'],
  ['/leaderboard', Trophy, 'Leaderboard', 'Classement'],
  ['/gallery', Images, 'Gallery', 'Galerie'],
  ['/commute', Route, 'My commute', 'Mon trajet'],
]

export default function SiteNav() {
  const { fr, tr, href } = useLocale()
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const menu = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return
    function dismiss(e) {
      if (!menu.current?.contains(e.target)) setOpen(false)
    }
    function escape(e) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])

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
      <div ref={menu} className="siteMenu">
        <button
          ref={trigger}
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="site-pages"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
          <span>Menu</span>
        </button>
        <div id="site-pages" className="sitePages">
          {destinations.map(([url, Icon, en, french]) => (
            <a
              key={url}
              href={href(url)}
              aria-current={path === href(url) ? 'page' : undefined}
            >
              <Icon size={17} />
              {fr ? french : en}
            </a>
          ))}
        </div>
      </div>
      <Languages />
      <PlayTicket current={path === href('/play')} />
    </nav>
  )
}
