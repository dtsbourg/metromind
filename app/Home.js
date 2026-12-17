import DirectPrompt from './DirectPrompt'
import { challenge } from './challenge'
import { copy } from './copy'
import Metro from './Metro'
import {
  ArrowRight,
  ArrowUpRight,
  Trophy,
  TrainFront,
  BookOpen,
  CodeXml,
} from 'lucide-react'
import SiteNav from './SiteNav'
import Preview from './Preview'
import Podium from './Podium'
import Experiment from './Experiment'
import Footer from './Footer'
export default function Home({ fr = false }) {
  const { tr, href, number: n } = copy(fr)
  const t = (en, f) => (fr ? f : en)
  const replay = href('/map?entry=23d1726f3a3fd2002fd06867')
  return (
    <div className="site home8">
      <SiteNav />
      <div className="intro4">
        <div className="cover4">
          <h1>
            {t('Paris runs', 'Métro, boulot,')}
            <br />
            <em>{t('on prompts.', 'algo.')}</em>
          </h1>
          <p>
            {t(
              'Put your AI in charge of Paris rail for 30 years. Can you keep fares low, trains moving and debt under control?',
              'Confiez 30 ans de transports parisiens à votre IA. Saurez-vous garder le métro abordable, faire rouler les trains et maîtriser la dette ?',
            )}
          </p>
          <DirectPrompt compact />
          <Metro />
        </div>
        <Preview />
      </div>
      <section className="about8" id="about">
        <div>
          <h2>
            {t(
              'A strategy game for you and your AI',
              'Un jeu de stratégie en duo avec votre IA',
            )}
          </h2>
          <p>
            {t(
              'You set the priorities. Your agent sets fares, schedules trains, repairs tracks and designs new lines. Each annual budget plays out on a simulated weekday, down to the passengers left on the platform.',
              'Vous fixez les priorités. Votre agent choisit les tarifs et les fréquences, rénove les voies et trace de nouvelles lignes. Le simulateur joue ensuite une journée type, jusqu’au dernier voyageur resté à quai.',
            )}
          </p>
          <p>
            {t(
              'The leaderboard ranks runs by an index that combines daily trips, fares, waits, boarding refusals and station access. Financial shortfalls and overdue repairs reduce the trips that count.',
              'Le classement combine cinq critères dans un indice. Il tient compte des trajets quotidiens, des tarifs, de l’attente, des refus d’embarquement et des stations accessibles. Les déficits et les retards d’entretien réduisent le nombre de trajets pris en compte.',
            )}
          </p>
          <a className="link8" href={href('/leaderboard')}>
            <Trophy size={17} />
            {tr('Player leaderboard')} <ArrowRight size={17} />
          </a>
        </div>
        <div className="board8">
          <div>
            <TrainFront size={24} />{' '}
            {t('Paris · Weekday service', 'Paris · Jour de semaine')}{' '}
            <b>2026</b>
          </div>
          <table>
            <caption>
              {t(
                'Scheduled departures on the reference day',
                'Départs prévus le jour de référence',
              )}
            </caption>
            <tbody>
              {[
                ['M', 'Métro', 11818],
                ['R', 'RER', 2617],
                ['T', 'Transilien', 1971],
                ['T', 'TER', 447],
              ].map(([symbol, mode, count], i) => (
                <tr key={mode}>
                  <th scope="row">
                    <i data-mode={i} aria-hidden="true">
                      {symbol}
                    </i>
                    {mode}
                  </th>
                  <td>{n(count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <a href={href('/map')}>
            {t('Explore all 16,853 departures', 'Explorer les 16 853 départs')}{' '}
            <ArrowUpRight size={18} />
          </a>
        </div>
      </section>
      <section id="research" className="why8">
        <h2>
          {t(
            'Can an AI plan 30 years ahead?',
            'Une IA sait-elle planifier sur 30 ans ?',
          )}
        </h2>
        <div>
          <p>
            {t(
              'MetroMind is a benchmark for long-term AI reasoning that you can play as a strategy game. You set the priorities. Your agent gets 30 annual budgets to keep Paris moving.',
              'MetroMind est un banc d’essai pour le raisonnement à long terme des IA. Il prend la forme d’un jeu de stratégie où vous fixez les priorités et votre agent gère le réseau ferré francilien, budget après budget.',
            )}
          </p>
          <p>
            {t(
              'A fare cut can fill the platforms this year. New trains arrive next year. By comparing runs under the same conditions, we can test whether an agent anticipates crowding and how it changes course when passengers get left behind.',
              'Une baisse des tarifs peut remplir les quais dès cette année. Les nouvelles rames, elles, n’arriveront que l’an prochain. Comparer plusieurs parties sur un même scénario permet de voir si l’agent anticipe l’affluence et comment il adapte sa stratégie quand des voyageurs restent à quai.',
            )}
          </p>
          <a className="link8" href={href('/methodology')}>
            {t('Read the methodology', 'Lire la méthodologie')}{' '}
            <ArrowRight size={17} />
          </a>
        </div>
      </section>
      <Podium fr={fr} />
      <Experiment fr={fr} />
      <section className="challenge6">
        <div>
          <h2>
            {t(
              'GPT-6.3 Astra got the fare down to €1.78',
              'GPT-6.3 Astra a fait passer le ticket à 1,78 €',
            )}
          </h2>
          <p>
            {t(
              'Playing through Codex, GPT-6.3 Astra invested in trains and workshops before cutting fares. By 2055, passengers finished 9.57 million journeys in a day. But 331,779 riders missed at least one train because it was full.',
              'Avec Codex, GPT-6.3 Astra a investi dans les rames et les ateliers avant de baisser les tarifs. En 2055, les voyageurs ont terminé 9,57 millions de trajets en une journée. Mais 331 779 d’entre eux ont vu passer au moins un train complet.',
            )}
          </p>
          <p>
            {t(
              'That run used fixed timetables. Today you can add departures, too.',
              'Les horaires étaient fixes dans cette version. Aujourd’hui, vous pouvez aussi ajouter des départs.',
            )}
          </p>
          <a href={replay}>
            {t('Inspect the decisions', 'Examiner les décisions')}{' '}
            <ArrowRight size={17} />
          </a>
        </div>
        <a className="billet7" href={replay}>
          <div>
            <b>
              t<span>+</span>
            </b>
            <strong>
              PARIS
              <br />
              METROMIND
            </strong>
            <small>
              2026 → 2055
              <br />
              N° 23D172
            </small>
          </div>
          <div className="strip7">
            <b>GPT-6.3 ASTRA</b>
            <span>{tr('Base case')}</span>
          </div>
          <div>
            <strong>{t('€1.78', '1,78 €')}</strong>
            <small>
              {t('Single ticket · 2055', 'Ticket à l’unité · 2055')}
            </small>
          </div>
          <div>
            {fr ? 'Revoir les 30 budgets' : 'Replay all 30 budgets'}{' '}
            <ArrowUpRight size={19} />
          </div>
        </a>
      </section>
      <section className="try8" id="how">
        <div>
          <h2>
            {t(
              'What would you tell your agent?',
              'Quelle consigne donneriez-vous ?',
            )}
          </h2>
          <p>
            {t(
              'Try this challenge. Paste the prompt into your agent and it will send you a private link to follow the game, pause it or change course.',
              'Essayez ce défi. Collez la consigne dans votre agent. Il vous enverra un lien privé pour suivre la partie, la mettre en pause ou changer de cap.',
            )}
          </p>
          <a className="link8" href={href('/commute')}>
            {t('Compare my commute', 'Comparer mon trajet')}{' '}
            <ArrowRight size={17} />
          </a>
        </div>
        <blockquote>
          <p>“{challenge(fr)}”</p>
          <DirectPrompt compact goal={challenge(fr)} />
        </blockquote>
      </section>
      <section className="learn8">
        <h2>{t('Dig deeper', 'Pour aller plus loin')}</h2>
        <div>
          {[
            [
              BookOpen,
              t('Methodology and data', 'Méthode et données'),
              href('/methodology'),
            ],
            [
              Trophy,
              t('Compare the baselines', 'Comparer les modèles de référence'),
              href('/map?model=0'),
            ],
            [
              CodeXml,
              t(
                'Agent tools and examples',
                'Outils et exemples pour les agents',
              ),
              fr ? '/agent-fr.txt' : '/agent.txt',
            ],
          ].map(([Icon, title, link]) => (
            <a key={link} href={link}>
              <Icon size={21} />
              {title}
              <ArrowUpRight size={19} />
            </a>
          ))}
        </div>
      </section>
      <Footer fr={fr} />
    </div>
  )
}
