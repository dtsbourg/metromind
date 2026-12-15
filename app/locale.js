'use client'
import { usePathname } from 'next/navigation'
import { copy } from './copy'
export function useLocale() {
  const path = usePathname()
  const fr = path === '/fr' || path.startsWith('/fr/')
  return copy(fr)
}
export function Languages() {
  const { fr } = useLocale()
  const path = usePathname()
  const alt = fr ? path.slice(3) || '/' : '/fr' + (path === '/' ? '' : path)
  return (
    <a
      className="lang5"
      href={alt}
      hrefLang={fr ? 'en' : 'fr'}
      aria-label={fr ? 'English' : 'Français'}
      onClick={(e) => {
        e.currentTarget.href = alt + location.search + location.hash
      }}
    >
      {fr ? 'EN' : 'FR'}
    </a>
  )
}
