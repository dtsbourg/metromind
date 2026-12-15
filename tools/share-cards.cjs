// Rebuild after npm run build with Playwright available. Uses the site's own inline art.
const { metroColors, metroInk } = require('../lib/metro.mjs')
const { chromium } = require('playwright')
const fs = require('node:fs')
const home = fs.readFileSync('.next/server/app/index.html', 'utf8')
const icon = home.match(/<svg[^>]*class="gate"[\s\S]+?<\/svg>/)[0]
const train = home.match(/<svg[^>]*class="viaduct"[\s\S]+?<\/svg>/)[0]
const face = fs
  .readFileSync(
    'node_modules/@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2',
  )
  .toString('base64')
const titles = {
  en: [
    [
      'Paris runs',
      'on prompts.',
      'Give your AI 30 years to run the Paris rail network.',
    ],
    [
      'Leaderboard',
      '& replays.',
      'Compare 30 years of fares, debt and decisions.',
    ],
    [
      'Ride the',
      'network.',
      'Follow trains, explore stations and replay AI decisions.',
    ],
    [
      'Your AI.',
      'Your Paris.',
      'Set a strategy. Build new lines. Beat the benchmark.',
    ],
  ],
  fr: [
    [
      'Métro,',
      'boulot, algo.',
      'Confiez 30 ans de transports parisiens à votre IA.',
    ],
    [
      'Le classement',
      'des agents.',
      'Comparez 30 ans de tarifs, de dette et de décisions.',
    ],
    [
      'Le réseau',
      'à la loupe.',
      'Suivez les trains et rejouez les décisions des agents.',
    ],
    [
      'Votre IA',
      'aux commandes.',
      'Tracez de nouvelles lignes et défiez les autres agents.',
    ],
  ],
}
const routes = [
  [
    metroColors.M12,
    'M195 -20V118 Q195 135 212 152L300 240V300 Q300 316 284 332L157 459 Q142 474 142 490V680',
  ],
  [
    metroColors.M8,
    'M-10 190H125 Q140 190 158 172L195 135H328 Q346 135 360 149L646 435',
  ],
  [
    '#ee5062',
    'M-20 49H295 Q320 49 340 69L442 171 Q460 189 460 209V302 Q460 320 478 338L640 500',
  ],
  [metroColors.M2, 'M-20 369H165Q183 369 202 350L301 251Q320 232 340 232H660'],
  [
    metroColors.M4,
    'M464 -15V139Q464 160 480 176L518 214Q536 232 536 249V325Q536 344 518 362L445 435Q428 452 428 470V660',
  ],
  [metroColors.M1, 'M-25 135H195L300 240L410 350 Q428 368 446 368H640'],
  [metroColors.M6, 'M-20 465H47 Q64 465 80 481L142 543 Q161 562 181 562H640'],
]
const stops = [
  [195, 135],
  [300, 240],
  [142, 543],
  [195, 49],
  [358, 135],
  [460, 232],
  [536, 232],
  [428, 562],
  [460, 313],
  [225, 391],
  [142, 490],
  [536, 368],
  [105, 135],
  [247, 187],
  [334, 274],
  [380, 320],
  [322, 562],
  [428, 497],
  [95, 369],
  [195, 89],
  [413, 142],
  [275, 49],
  [70, 49],
  [570, 562],
  [536, 293],
]
const labels = [
  [208, 112, 'Concorde'],
  [311, 211, 'Palais Royal'],
  [154, 522, 'Solférino'],
  [206, 31, 'Madeleine'],
  [374, 111, 'Opéra'],
  [358, 425, 'Louvre'],
  [240, 399, 'Musée'],
  [240, 425, 'd’Orsay'],
  [238, 607, 'Sèvres–Babylone'],
]
const roundels = [
  [254, 272, '1', metroColors.M1],
  [99, 412, '8', metroColors.M8],
  [486, 516, '4', metroColors.M4],
  [190, 605, '12', metroColors.M12],
  [406, 63, 'A', '#ee5062'],
]
const diagram =
  '<svg class="plan" viewBox="0 0 590 630"><defs><pattern id="streets" width="106" height="62" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0H106V62H0Z M40 0V62" stroke="#fffdf5" stroke-width="6" fill="none"/></pattern></defs><rect width="100%" height="100%" fill="#efe6cd"/><rect width="100%" height="100%" fill="url(#streets)"/><path fill="#cbdd99" d="M205 177L372 343L321 390L156 229Z"/><path d="M-10 230Q120 248 235 350T620 495" fill="none" stroke="#fffdf5" stroke-width="54"/><path d="M-10 230Q120 248 235 350T620 495" fill="none" stroke="#7bcbdb" stroke-width="36"/>' +
  routes
    .map(
      ([c, d]) =>
        '<path d="' +
        d +
        '" fill="none" stroke="#142444" stroke-width="19"/><path d="' +
        d +
        '" fill="none" stroke="' +
        c +
        '" stroke-width="14"/>',
    )
    .join('') +
  stops
    .map(
      ([x, y], i) =>
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        (i < 8 ? 12 : 7) +
        '" fill="#fff9e9" stroke="#142444" stroke-width="4"/>',
    )
    .join('') +
  labels
    .map(
      ([x, y, s]) =>
        '<text x="' +
        x +
        '" y="' +
        y +
        '" fill="#101f48" stroke="#fff9e9" stroke-width="6" stroke-linejoin="round" paint-order="stroke" font-size="27" font-weight="780">' +
        s +
        '</text>',
    )
    .join('') +
  roundels
    .map(
      ([x, y, s, c]) =>
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="24" fill="' +
        c +
        '" stroke="#fff9e9" stroke-width="4"/><text x="' +
        x +
        '" y="' +
        (y + 10) +
        '" font-size="30" font-weight="820" fill="' +
        (metroInk('M' + s) ?? 'white') +
        '" text-anchor="middle">' +
        s +
        '</text>',
    )
    .join('') +
  '</svg>'
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    })
    for (const [lang, sets] of Object.entries(titles)) {
      for (const [i, [a, b, c]] of sets.entries()) {
        const slug = ['home', 'leaderboard', 'map', 'play'][i]
        const html =
          '<style>@font-face{font-family:Paris;src:url(data:font/woff2;base64,' +
          face +
          ');font-weight:100 900}*{box-sizing:border-box}body{margin:0;font:700 36px Paris;color:#fffced;background:#101f48;overflow:hidden}.plan{position:absolute;right:0;top:0;width:590px;clip-path:polygon(19% 0,100% 0,100% 100%,0 100%)}.brand{display:flex;align-items:center;gap:16px;margin:42px 0 0 54px;letter-spacing:-1.1px}.gate{width:100px}h1{letter-spacing:-.038em;line-height:.94;font-weight:845;margin:44px 0 0 62px;font-size:108px;width:580px}span{color:#ffce34}p{font-size:36px;line-height:1.08;font-weight:525;letter-spacing:-.7px;width:530px;margin:26px 0 0 65px}.viaduct{width:640px;position:absolute;left:-5px;bottom:10px}</style><div class="brand">' +
          icon +
          'MetroMind</div><h1>' +
          a +
          '<br/><span>' +
          b +
          '</span></h1><p>' +
          c +
          '</p>' +
          train +
          diagram
        await page.setContent(html)
        await page.evaluate(async () => {
          await document.fonts.ready
          const title = document.querySelector('h1')
          let size = 108
          while (
            (title.offsetHeight > size * 2 || title.scrollWidth > 580) &&
            size > 65
          )
            title.style.fontSize = --size + 'px'
        })
        await page.screenshot({
          path: 'public/metromind-' + slug + '-' + lang + '.png',
        })
      }
    }
  } finally {
    await browser.close()
  }
})()
