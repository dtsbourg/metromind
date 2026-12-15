import { routes, url } from './share'
export default function sitemap() {
  return routes.flatMap((route) =>
    [false, true].map((fr) => ({
      url: url(route, fr),
      alternates: { languages: { en: url(route), fr: url(route, true) } },
    })),
  )
}
