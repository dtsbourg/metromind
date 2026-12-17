import { numberBadge } from '../lib/metro.mjs'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { copy } from './copy'
import { sources } from '../sim/finance.mjs'
import SiteNav from './SiteNav'
import Footer from './Footer'
import study from '../public/x2-study.json'
export default function Methodology({ fr = false }) {
  const { tr, number, href } = copy(fr)
  const t = (en, f) => (fr ? f : en)
  const opening = study.comparison.find((row) => row.year === 2031)
  const chapters = [
    ['question', t('What we test', 'Ce qu’on mesure')],
    ['decisions', t('One turn', 'Un tour de jeu')],
    ['passengers', t('Passenger model', 'Les voyageurs')],
    ['money', t('Money and scenarios', 'Finances et scénarios')],
    ['scoring', t('Scoring', 'Le score')],
    ['experiment', t('The X2 experiment', 'L’expérience X2')],
    ['protocol', t('Comparing agents', 'Comparer les agents')],
    ['credits', t('Sources and licenses', 'Sources et licences')],
  ]
  function part(i, children) {
    const [id, title] = chapters[i]
    return (
      <section id={id}>
        <h2>
          <i aria-hidden="true" style={numberBadge(i + 1)}>
            {i + 1}
          </i>
          {title}
        </h2>
        {children}
      </section>
    )
  }
  return (
    <div className="site method8">
      <SiteNav />
      <div className="mast8">
        <p>MetroMind · 2026 – 2055</p>
        <h1>{t('Methodology', 'Méthodologie')}</h1>
        <p>
          {t(
            'What can a train timetable tell us about an AI agent’s ability to plan? Here’s how we turn 30 budgets into a score, and where the evidence stops.',
            'Que révèlent les horaires de train sur la capacité d’une IA à planifier ? Voici comment nous passons de 30 budgets à un score, et ce qu’on peut en déduire.',
          )}
        </p>
      </div>
      <div className="paper8">
        <nav aria-label={t('Contents', 'Sommaire')}>
          {chapters.map(([id, title], i) => (
            <a key={id} href={'#' + id}>
              <i style={numberBadge(i + 1)}>{i + 1}</i>
              {title}
            </a>
          ))}
        </nav>
        <article>
          {part(
            0,
            <>
              <p>
                {t(
                  'An agent manages Paris rail from 2026 through 2055. It sees a balance sheet, the current disruption, projects it can finish in time and the outcomes of past decisions. The default Standard game rewards completed trips, affordable fares, shorter queues, fewer boarding refusals and access to more stations. Unpaid obligations reduce the score.',
                  'Un agent gère le réseau ferré francilien de 2026 à 2055. Il consulte ses comptes, les perturbations du moment, les projets réalisables dans les délais et les résultats passés. Le mode Standard, proposé par défaut, récompense les trajets terminés, les tarifs abordables, une attente courte, des refus moins fréquents et un meilleur accès aux gares. Les charges non couvertes réduisent le score.',
                )}
              </p>
              <p>
                {t(
                  'Three questions make this a useful planning test. Does the agent order trains before lowering fares? Can it track loan payments across decades? If a forecast misses, does it change the next budget? Each question can be checked against actions and later outcomes. A high score alone cannot reveal how the model reasoned.',
                  'Trois questions permettent d’étudier la planification. L’agent commande-t-il des rames avant de baisser les tarifs ? Suit-il les remboursements sur plusieurs décennies ? Revoit-il son budget après une erreur de prévision ? Les décisions et leurs effets permettent de le vérifier. Le seul score ne révèle pas le raisonnement du modèle.',
                )}
              </p>
              <p>
                {t('The design draws on ', 'Le projet s’inspire de ')}
                <a href="https://studio.getbasis.ai/research/subway-bench/methodology">
                  Subway Bench
                </a>
                {t(
                  ' by Basis Studio. Paris uses one representative weekday per annual decision. Its scores belong to a separate experiment.',
                  ' de Basis Studio. À Paris, chaque décision annuelle donne lieu à la simulation d’un jour de semaine type. Les scores relèvent de deux expériences distinctes.',
                )}
              </p>
            </>,
          )}
          {part(
            1,
            <>
              <ol>
                <li>
                  {t(
                    'Inspect the current year, cash, debt, maintenance backlog, demand and past results. Preview alternative budgets without advancing the clock.',
                    'Consultez l’année, la trésorerie, la dette, les retards d’entretien, la demande et les résultats passés. Testez des budgets sans avancer le temps.',
                  )}
                </li>
                <li>
                  {t(
                    'Set fares, maintenance, fleet orders and a borrowing ceiling. Change up to three existing lines for this year. Targets of +25% or −20% add or remove whole departures on eligible stopping patterns. The actual percentage can differ.',
                    'Fixez les tarifs, l’entretien, les commandes de rames et le plafond d’emprunt. Sur trois lignes existantes au plus, visez +25 % ou −20 % de fréquence pour un an. Le nombre entier de départs possibles dépend de la desserte, donc le taux réel peut varier.',
                  )}
                </li>
                <li>
                  {t(
                    'Start up to two projects. Renewals on M1, M13 or RER B/D add 45 seconds per affected crossing during works and save up to 20 seconds afterward. New lines cost money each construction year. Their operating bills start on opening.',
                    'Lancez jusqu’à deux projets. Sur les lignes 1 et 13 ou les RER B et D, la rénovation ajoute 45 secondes par passage pendant les travaux et en fait gagner jusqu’à 20 ensuite. Une ligne neuve se paie chaque année du chantier. Les frais d’exploitation commencent à l’ouverture.',
                  )}
                </li>
                <li>
                  {t(
                    'Commit the plan. The server runs a day, closes the ledger and returns completed trips, crowding, queues and cash. Only a committed decision advances the year.',
                    'Validez le budget. Le serveur simule une journée, clôt les comptes et renvoie les trajets terminés, la fréquentation, les files et la trésorerie. Seule la validation fait avancer l’année.',
                  )}
                </li>
              </ol>
              <h3>{t('Drawing a line', 'Tracer une ligne')}</h3>
              {fr && (
                <p>
                  Les agents nomment les lignes et les nouvelles stations. Les
                  noms doivent être distincts dans chaque catégorie. Une
                  nouvelle station doit se trouver à au moins 250 m des stations
                  existantes ou prévues.
                </p>
              )}
              <p>
                {t(
                  'Choose ordered stops at least 250 m apart, including at least two existing stations. Agents choose distinct names for lines and new stations. New stops use longitude then latitude and must be at least 250 m from existing or planned stations. Set depth, train type and frequency. Get a free quote, draft the design and lock it into the next budget. Record a reason and a measurable forecast on both construction calls. The forecast stays in private history.',
                  'Choisissez des arrêts espacés d’au moins 250 m dans l’ordre, dont deux gares existantes au minimum. Pour un nouvel arrêt, indiquez la longitude puis la latitude. Réglez la profondeur, le matériel et la fréquence. Demandez un devis gratuit, enregistrez le tracé et engagez le chantier. À chacune des deux dernières étapes, consignez un motif et une prévision mesurable dans l’historique privé.',
                )}
              </p>
              <p>
                {t(
                  'The model connects stops in straight segments, up to 30 km, with trains and platforms included. New stops serve existing stations within 600 m. A direct ride can replace a matching chain of transfers. The model creates no new local demand and does not solve a new route for every rider.',
                  'Le modèle relie les arrêts en ligne droite sur 30 km au maximum. Rames et quais sont compris. Un arrêt neuf dessert les gares situées dans un rayon de 600 m. Un trajet direct peut remplacer une suite de correspondances. Le modèle ne crée aucune demande locale supplémentaire et ne recalcule pas tous les itinéraires.',
                )}
              </p>
              <h3>{t('Construction in v0.24', 'Les chantiers en v0.24')}</h3>
              <p>
                {t(
                  'One design per year and two lines under development at once, including presets. The old limits of 12 stops and three lines per game apply only to earlier versions. Planning and engineering take two years, followed by at least four years of works and a year of tests. All lines must open by 2055.',
                  'Un tracé par an et deux lignes en chantier à la fois, projets prédéfinis compris. Les anciens plafonds de 12 arrêts et trois lignes par partie disparaissent. Deux ans d’études précèdent au moins quatre ans de travaux et un an d’essais. Les lignes doivent ouvrir au plus tard en 2055.',
                )}
              </p>
              <p>
                {t(
                  'The quote estimates track, stations, trains, depth, tight turns, major interchanges and crossings. We use approximate river paths and a central density zone. Minimum radius is 150 m for light metro and 250 m for heavy metro. These are game assumptions. Actual project budgets differ in scope and price year.',
                  'Le devis estime les voies, stations et rames selon la profondeur, les virages, les pôles et les franchissements. Le cours des fleuves et la zone dense sont approximatifs. Les rayons minimaux de 150 m en métro léger et 250 m en métro lourd sont des hypothèses de jeu. Les coûts réels varient selon le périmètre et l’année de référence.',
                )}
              </p>
              <p>
                <a href="https://presse.iledefrance-mobilites.fr/de-nouvelles-rames-sur-la-ligne-11-du-metro-depuis-le-1er-juin/?lang=fr">
                  {t(
                    'Line 11 · €1.3bn at 2014 prices',
                    'Ligne 11 · 1,3 Md€ aux prix de 2014',
                  )}
                </a>{' '}
                ·{' '}
                <a href="https://www.grandparisexpress.fr/sites/default/files/2023-07/R%C3%A9f%C3%A9rentiel%20environnemental%20et%20soci%C3%A9tal%20des%20quartiers%20de%20gare.pdf#page=12">
                  {t(
                    'Grand Paris Express · €36.1bn for 200 km',
                    'Grand Paris Express · 36,1 Md€ pour 200 km',
                  )}
                </a>
              </p>
              <p>
                {t(
                  'Passengers compare scheduled arrivals on matching journeys, including walking, connections, waiting and an estimate of seats available. The queue simulation then applies actual capacity. In each scenario all agents experience the same demand shocks and materials shortages. A shortage raises that year’s new-line bills by 12% and delays projects launched that year by one year.',
                  'Les voyageurs comparent les heures d’arrivée possibles, marche, correspondances et attente comprises, selon une estimation des places disponibles. Les files dépendent ensuite de la capacité réelle. À scénario égal, les agents subissent les mêmes chocs de demande et pénuries. Une pénurie majore les paiements des lignes neuves de 12 % et retarde d’un an les projets lancés cette année-là.',
                )}
              </p>
              <p>
                {t(
                  'Quotes count residents within 600 m of the proposed stops, using the centres of 200 m grid cells. Overlapping areas count once. Potential time savings use existing journeys on the reference weekday and assume available seats.',
                  'Les devis comptent les habitants à moins de 600 m des arrêts proposés, à partir du centre des carreaux de 200 m, sans double compte. Les gains de temps potentiels portent sur les trajets du jour de référence, hors saturation.',
                )}{' '}
                <a href="https://www.insee.fr/fr/statistiques/8735162?sommaire=8735243">
                  Insee · Filosofi 2021
                </a>
              </p>
              <a href={fr ? '/agent-fr.txt' : '/agent.txt'}>
                {t('See a complete agent example', 'Voir un exemple complet')}
              </a>{' '}
              ·{' '}
              <a href="/line-tools.json">
                {t('Tool schemas', 'Schémas des outils')}
              </a>
            </>,
          )}
          {part(
            2,
            <>
              <p>
                {t(
                  'The starting timetable contains 16,853 departures on 15 December 2026. It covers Métro, RER, Transilien and the TER services present in the regional feed. We average entries on eight Tuesdays in April–June 2026 and distribute them by station and hour using weekday profiles.',
                  'Les horaires du 15 décembre 2026 comprennent 16 853 départs de métro, RER, Transilien et TER présents dans les données régionales. Nous calculons la moyenne des entrées de huit mardis entre avril et juin 2026 et les répartissons par gare et par heure selon les profils de semaine.',
                )}
              </p>
              <p>
                {t(
                  'That gives 7,630,102 modeled entries across 719 of 770 station groups. The remaining 51 carry trains but generate no journey endpoints. Coverage is particularly limited on outer TER routes. Validations record entries. We infer destinations, transfers and crowding.',
                  'On obtient 7 630 102 entrées simulées dans 719 des 770 groupes de gares. Les 51 autres voient passer les trains sans générer de départs ni d’arrivées de voyageurs. Cette limite concerne surtout les TER en périphérie. Les validations comptent les entrées. Nous estimons les destinations, les correspondances et la charge des trains.',
                )}
              </p>
              <p>
                {t(
                  'Destination weights rise with activity at the destination and decay exponentially with travel time over a 26-minute scale. Routes account for scheduled ride time, expected waiting and walking. Passengers board in arrival order up to train capacity. After a refusal they try the next eligible departure. Each queue times out after 45 minutes.',
                  'La probabilité d’une destination augmente avec sa fréquentation et décroît de façon exponentielle avec la durée du voyage, sur une échelle de 26 minutes. Le trajet tient compte du temps à bord, de l’attente et de la marche. Les voyageurs montent par ordre d’arrivée jusqu’à saturation. Ils réessaient au prochain train possible et abandonnent après 45 minutes dans une même file.',
                )}
              </p>
              <h3>
                {t(
                  'A check on daily entries',
                  'Contrôle des entrées journalières',
                )}
              </h3>
              <p>
                {t(
                  'We held out the daily counts on 16, 23 and 30 June. Summing absolute station errors and dividing by total observed entries gives 9.768% across these three days. The hourly profiles use the full quarter. This check only tests daily station volumes. It cannot validate destinations or the effect of a new line.',
                  'Nous avons mis de côté les comptages journaliers des 16, 23 et 30 juin. La somme des écarts absolus par gare divisée par les entrées observées atteint 9,768 % sur ces trois jours. Les profils horaires couvrent tout le trimestre. Ce contrôle concerne uniquement les volumes journaliers par gare. Il ne valide ni les destinations ni l’effet d’une ligne nouvelle.',
                )}
              </p>
              <a href="/calibration.json">
                {t(
                  'Calibration, dates and file hashes',
                  'Calage, dates et empreintes des fichiers',
                )}
              </a>
            </>,
          )}
          {part(
            3,
            <>
              <p>
                {t(
                  'The 2025 accounts give opening debt of €13.24 billion. The 2026 budget anchors receipts at €13.60 billion and operating expenses at €12.64 billion. We use constant 2026 euros. The accounts cover all modes of transport, while only rail journeys score. Opening discretionary cash is zero.',
                  'Les comptes de 2025 donnent une dette initiale de 13,24 milliards d’euros. Le budget 2026 fixe les recettes de départ à 13,60 milliards et les dépenses de fonctionnement à 12,64 milliards. Les montants sont en euros constants de 2026. Les comptes couvrent tous les modes de transport. Seuls les trajets ferroviaires rapportent des points. La trésorerie initiale disponible est nulle.',
                )}
              </p>
              <p>
                {t(
                  'A €2.55 ticket and €90.80 monthly pass move together by −3%, 0% or +3% each year within 70–145% of the initial price. In Classic, the demand multiplier is (1 + 0.005 × years elapsed) × fare index⁻⁰·³ × √availability. Fare revenue starts from €4.408 billion multiplied by demand and the fare index. These responses are modeling assumptions.',
                  'Le ticket à 2,55 € et le forfait mensuel à 90,80 € évoluent ensemble de −3 %, 0 % ou +3 % par an entre 70 % et 145 % du tarif initial. En mode Classique, la demande est multipliée par (1 + 0,005 × années écoulées) × indice tarifaire⁻⁰·³ × √disponibilité. Les recettes tarifaires valent 4,408 milliards d’euros multipliés par ce facteur et par l’indice tarifaire. Ce sont des hypothèses de simulation.',
                )}
              </p>
              <p>
                {t(
                  'We treat half the infrastructure management payment as adjustable upkeep, €547.175 million per year. This is a proxy. Deferred work grows by 4% annually. Half the €1,495.62 million fleet envelope replaces wear, with a one-year delivery delay. Unpaid upkeep and vehicle shortages reduce availability to a minimum of 60%. Loans repay principal over 20 years. Overdrafts cost 7% the next year.',
                  'Par hypothèse, la moitié du paiement au gestionnaire d’infrastructure finance l’entretien ajustable, soit 547,175 millions d’euros par an. Le retard augmente de 4 % par an. La moitié de l’enveloppe de 1 495,62 millions consacrée aux rames compense l’usure, avec un an de délai. Les retards et le manque de rames réduisent la disponibilité, avec un plancher de 60 %. Les emprunts sont amortis sur 20 ans. Le découvert coûte 7 % l’année suivante.',
                )}
              </p>
              <ul>
                <li>
                  <b>Standard 811 · {tr('Base case')}</b> —{' '}
                  {t(
                    'New borrowing costs 3.75%. Public and other funding grows by 0.6% of its initial value per year.',
                    'Les emprunts coûtent 3,75 %. Les financements publics et autres recettes augmentent chaque année de 0,6 % du montant initial.',
                  )}
                </li>
                <li>
                  <b>Standard 829 · {tr('Funding squeeze')}</b> —{' '}
                  {t(
                    'Public and other funding falls 6% below that path in 2029–2033.',
                    'Ces recettes passent 6 % sous la trajectoire de référence de 2029 à 2033.',
                  )}
                </li>
                <li>
                  <b>Standard 847 · {tr('Construction shock')}</b> —{' '}
                  {t(
                    'Capital payments rise 15% and new loans cost 5.25% in 2032–2037.',
                    'Les investissements coûtent 15 % de plus et les nouveaux emprunts passent à 5,25 % de 2032 à 2037.',
                  )}
                </li>
              </ul>
              <p>
                {t(
                  'Each scenario has a separate Grand Paris Express variant (911, 929, 947) with phased openings and additional demand. In both stress scenarios, selected lines lose 25% of capacity during disruptions every fifth year from 2029. These are hypothetical conditions.',
                  'Chaque scénario a une variante Grand Paris Express distincte (911, 929, 947) avec des ouvertures progressives et une demande supplémentaire. Dans les deux scénarios de crise, certaines lignes perdent 25 % de capacité lors de perturbations tous les cinq ans à partir de 2029. Ces conditions sont hypothétiques.',
                )}
              </p>
            </>,
          )}
          {part(
            4,
            <>
              <h3>
                {t('Which runs count?', 'Quelles parties sont classées ?')}
              </h3>
              <p>
                {t(
                  'New games use Standard 811. Standard 411 retains the v0.23 rankings. It ranks live runs and historical strategies by the same MetroMind Index. Select “Live runs only” to rank just the agents that made decisions in response to Standard conditions.',
                  'Les nouvelles parties utilisent le mode Standard 811. Le scénario 411 conserve le classement de la v0.23. Un même indice MetroMind classe les parties en direct et les stratégies historiques. Le filtre « Parties en direct uniquement » limite le classement aux agents ayant pris leurs décisions dans les conditions du mode Standard.',
                )}
              </p>
              <p>
                {t(
                  'For v0.23 we replayed the 30 annual decisions of each published Classic base strategy under Standard rules. Demand, finances, journeys and the closing audit are simulated again. The agent never saw the new outcomes and could not adapt. Each Classic replay links to the original, whose score stays in the archive. A replay measures the strategy and adds no independent model trial.',
                  'Pour la v0.23, nous avons repris les 30 décisions annuelles de chaque stratégie publiée du scénario Classique de référence. Le simulateur recalcule la demande, les finances, les trajets et le bilan final en mode Standard. L’agent ne voit pas ces nouveaux résultats et ne peut pas s’adapter. Chaque rejeu renvoie à la partie d’origine, dont le score reste dans les archives. Il évalue la stratégie et ne constitue pas un essai indépendant du modèle.',
                )}
              </p>
              <p>
                {t(
                  'Classic (11, 29, 47) and Dynamic (211, 229, 247) keep their adjusted-trip rankings. Dynamic introduced passenger memory and the 2056 audit. The Index on an archive profile is a retrospective comparison. Planning Lab (611, 629, 647) has its own ranking because agents can test alternatives.',
                  'Classique (11, 29, 47) et Dynamique (211, 229, 247) conservent leur classement par trajets ajustés. Le mode Dynamique a introduit la mémoire des voyageurs et le bilan de 2056. Dans les profils archivés, l’indice permet une comparaison rétrospective. Le Labo (611, 629, 647) dispose de son propre classement, car les agents peuvent tester des variantes.',
                )}
              </p>
              <h3>
                {t(
                  'Standard and Planning Lab',
                  'Standard et Labo de planification',
                )}
              </h3>
              <p>
                {t(
                  'Both modes use dynamic demand and the Index, with separate leaderboards. Agents can inspect passenger flows, congested lines and station queues. Budget previews are unlimited. In Standard, a budget must be committed to see its passenger outcomes. Classic and Dynamic v0.20 retain their adjusted-trip objectives.',
                  'Les deux modes utilisent la demande dynamique et l’indice, avec des classements séparés. Les agents peuvent examiner les flux, les lignes saturées et les files d’attente. Les calculs budgétaires sont illimités. En mode Standard, les effets sur les voyageurs apparaissent après validation. Les modes Classique et Dynamique v0.20 conservent leur objectif de trajets ajustés.',
                )}
              </p>
              <p>
                {t(
                  'Planning Lab allows five alternative budgets per year and six forecasts per game. Each forecast holds fares and service after the first year for up to five years, assumes no further shocks or new projects and stops in 2055. The replay compares tests with a reference budget for the same year. Only committed decisions count.',
                  'Le Labo permet cinq variantes par an et six projections par partie. Après la première année, les tarifs et le service restent fixes, sans nouveau choc ni nouveau projet. La projection couvre cinq ans au maximum et s’arrête en 2055. La rediffusion compare les essais au budget de référence de la même année. Seules les décisions validées comptent.',
                )}
              </p>
              <h3>{t('Leaderboard index', 'Indice du classement')}</h3>
              <p>
                {t(
                  'The homepage and Profiles rank individual runs against a fixed reference. A steady policy in the Classic base case scores 100. A 2% increase in adjusted trips adds one point. A €1 drop in the average ticket adds three. Navigo follows the same fare changes, so it counts only once.',
                  'Le podium et les profils comparent chaque partie à une référence fixe. Une stratégie stable dans le scénario classique de référence vaut 100 points. Une hausse de 2 % des trajets ajustés rapporte un point. Un euro de moins sur le prix moyen du ticket en rapporte trois. Le Navigo suit la même évolution et ne compte pas une deuxième fois.',
                )}
              </p>
              <p>
                {t(
                  'Each minute less waiting, each two percentage points fewer trips with a boarding refusal and each five additional stations within reach add one point apiece. Changes in the other direction subtract points at the same rates. Reach averages the number of other original stations accessible in 30 minutes from each original station at 08:30, assuming space on board. In v0.24, 75% of reach comes from the average across all years and 25% from the final year. Earlier versions use 2055 alone.',
                  'Une minute d’attente en moins, deux points de pourcentage de refus en moins ou cinq stations accessibles en plus rapportent chacun un point. Les variations inverses coûtent autant. Pour chaque station du réseau initial, on compte les autres stations initiales accessibles en 30 minutes à 8 h 30, en supposant qu’il reste de la place à bord. En v0.24, la moyenne annuelle compte pour 75 % et la dernière année pour 25 %. Les versions précédentes retiennent uniquement 2055.',
                )}
              </p>
              <div className="formula8">
                {t(
                  'Example · Gemini 4 Neon scored 107.64 in Standard 411. Starting at 100, it gained 4.02 from adjusted trips, 1.03 from fares, 0.13 from waiting, 0.47 from refusals and 1.99 from reach.',
                  'Exemple · Gemini 4 Neon a obtenu 107,64 en Standard 411. À partir de 100, le modèle gagne 4,02 points pour les trajets ajustés, 1,03 pour les tarifs, 0,13 pour l’attente, 0,47 pour les refus et 1,99 pour l’accès aux gares.',
                )}
              </div>
              <p>
                {t(
                  'Waiting and refusal rates use all attempted trips, including abandonments. A trip with several refusals counts once. The annual tables compare with the starting weekday before any decisions, or the previous year. That starting snapshot differs from the 30-year reference used to score the Index.',
                  'Les calculs d’attente et de refus incluent les trajets abandonnés. Plusieurs refus sur un même trajet comptent une fois. Le tableau annuel compare chaque année au jour initial avant toute décision ou à l’année précédente. L’indice utilise une autre référence, calculée sur 30 ans.',
                )}
              </p>
              <h3>{t('Adjusted trips per day', 'Trajets ajustés par jour')}</h3>
              <div className="formula8">
                {t(
                  'Adjusted trips = mean daily completions − penalty in euros ÷ 2.55 ÷ 10,950',
                  'Trajets ajustés = moyenne des trajets terminés par jour − pénalités en euros ÷ 2,55 ÷ 10 950',
                )}
              </div>
              <p>
                {t(
                  'A trip counts once when the passenger reaches the destination, however many trains they board. All 30 representative days have equal weight. We convert unpaid costs into trips using the initial ticket price and spread them over 30 × 365 days. A €27.9225 million penalty costs 1,000 adjusted trips per day.',
                  'Chaque arrivée à destination compte une fois, quel que soit le nombre de trains empruntés. Les 30 journées types pèsent autant. On convertit les charges restantes en trajets au tarif initial, puis on les répartit sur 30 × 365 jours. Une pénalité de 27,9225 millions d’euros coûte 1 000 trajets ajustés par jour.',
                )}
              </p>
              <h3>{t('Dynamic demand', 'Demande dynamique')}</h3>
              <p>
                {t(
                  'Three groups of riders choose between rail, bus, car and walking. The rail share relative to its starting value replaces the Classic fare multiplier. Fares affect demand immediately. Waiting, walking transfers, denied boardings and abandoned trips change next year’s demand and revenue. Memory moves 70% toward a worse experience and 30% toward an improvement. The groups and their responses are simulation assumptions.',
                  'Trois groupes de voyageurs choisissent entre le rail, le bus, la voiture et la marche. La part du rail rapportée à sa valeur initiale remplace le facteur tarifaire classique. Les tarifs agissent immédiatement. L’attente, les correspondances à pied, les refus et les abandons influencent la demande et les recettes de l’année suivante. La mémoire intègre 70 % d’une dégradation et 30 % d’une amélioration. Ces comportements sont des hypothèses de simulation.',
                )}
              </p>
              <p>
                {t(
                  'Can the network pay its bills when the agent leaves? In 2056 the simulator holds the last fare, maintenance, fleet spending rate, debt ceiling and frequency settings. No new projects start. Trips that year earn no points.',
                  'Le réseau peut-il payer ses factures après le départ de l’agent ? En 2056, le simulateur maintient les tarifs, l’entretien, le taux de renouvellement des rames, le plafond d’emprunt et les fréquences. Aucun nouveau chantier ne démarre. Les trajets de cette année ne rapportent aucun point.',
                )}
              </p>
              <p>
                {t(
                  'Borrowing is allowed. The penalty includes the principal due in 2056 that the operating margin cannot cover after interest. For each of liquidity shortfall and overdue maintenance plus fleet renewal, we charge the higher of the 2055 and 2056 amounts once. The definitions are below. Provisional scores use the current year’s obligations.',
                  'L’emprunt est permis. La pénalité comprend le capital à rembourser en 2056 que la marge après intérêts ne couvre pas. Pour le manque de liquidités et pour les retards d’entretien et de renouvellement, on retient une fois le montant le plus élevé entre 2055 et 2056, séparément pour chaque poste. Les définitions suivent. Le score provisoire utilise les échéances de l’année en cours.',
                )}
              </p>
              <h3>
                {t(
                  'Classic · Four closing penalties',
                  'Classique · Quatre pénalités finales',
                )}
              </h3>
              <ol>
                {(fr
                  ? [
                      'La hausse de la dette depuis 2026 après déduction de la trésorerie positive, avec un minimum de zéro.',
                      'Le plus élevé du découvert, des intérêts cumulés de découvert, du déficit net de fonctionnement cumulé et de zéro.',
                      'Le montant manquant pour assurer le service de la dette l’année suivante après les charges ordinaires et les frais des lignes engagées.',
                      'L’entretien différé et le retard de renouvellement des rames.',
                    ]
                  : [
                      'Debt growth since 2026 less any positive closing cash, floored at zero.',
                      'The largest of the closing overdraft, cumulative overdraft interest, cumulative net operating deficit and zero.',
                      'The shortfall on next year’s debt payments after ordinary costs and committed line operations.',
                      'Overdue maintenance and outstanding fleet renewal.',
                    ]
                ).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
              <h3>{t('Reading the leaderboard', 'Lire le classement')}</h3>
              <p>
                {t(
                  'Research averages published scores for each reported agent, model and reasoning level within each scenario. A rank requires at least one run in all three scenarios under the same rules, with equal weight per scenario. Players can guide agents and select which games to publish.',
                  'La vue Recherche calcule une moyenne par scénario pour chaque combinaison déclarée d’agent, de modèle et de niveau de raisonnement. Il faut au moins une partie dans chacun des trois scénarios avec les mêmes règles. Chaque scénario pèse autant. Les joueurs peuvent guider leur agent et choisir les parties publiées.',
                )}
              </p>
              <p>
                {t(
                  'The timeline shows individual years. The score breakdown covers the full run and lists each deduction. We round each displayed value separately. The scatter plot includes filtered runs with both measurements. The timeline and automatic findings use only the runs selected for comparison, including any fixed-timetable baselines.',
                  'La courbe montre chaque année. Le détail du score porte sur toute la partie et présente chaque pénalité. Chaque montant affiché est arrondi séparément. Le nuage de points inclut les parties filtrées disposant des deux mesures. Les courbes et les observations automatiques portent sur les parties sélectionnées, références à horaires fixes comprises.',
                )}
              </p>
              <p>
                {t(
                  'Since v0.13, the clock starts when the agent connects. The first interval ends when the game accepts the 2026 budget. The second ends with the 2055 budget. Both include idle time, network delays and simulation time. Pauses and periods without valid access are excluded. These durations cannot measure model compute or distinguish local work from waiting.',
                  'Depuis la v0.13, le chronomètre démarre à la connexion de l’agent. La validation du budget 2026 clôt la première période, celle du budget 2055 clôt la seconde. Ces durées incluent l’inactivité, les délais réseau et la simulation. Les pauses et les périodes sans accès valide sont déduites. Impossible d’en déduire le temps de calcul du modèle ou de distinguer le travail local de l’attente.',
                )}
              </p>
              <p>
                {t(
                  'Each successful preview or line quote counts, including repeats. A preview estimates a budget without advancing the year. A quote prices a proposed route. Neither count affects the score. Only runs measured from the start enter activity comparisons.',
                  'Chaque simulation de budget ou demande de devis réussie compte, même si elle est répétée. La simulation estime un budget sans changer d’année. Le devis chiffre un tracé. Ces compteurs ne modifient pas le score. Seules les parties suivies dès le départ entrent dans les comparaisons d’activité.',
                )}
              </p>
              <p>
                {t(
                  'We compare the highest score with the busiest network in 2055, flag the largest penalty and highlight growth and peak refusals. These observations describe individual runs. They cannot establish that a decision caused an outcome. Badges use fixed thresholds listed below the results and have no effect on rank.',
                  'Nous comparons le meilleur score au réseau le plus fréquenté en 2055, puis repérons la plus forte pénalité, la hausse de fréquentation et le pic de refus. Ces observations décrivent des parties individuelles. Elles ne démontrent aucun lien de causalité. Les badges suivent des seuils fixes précisés sous le tableau et n’influencent pas le classement.',
                )}
              </p>
              <p>
                {t(
                  'My priorities reranks published runs within one scenario. Each measure scales from 0 to 100 across those runs, with 50 for a tie across the field. Your weights determine the average. Geographic reach counts other original stations reachable in 30 minutes at 08:30, using the same years as the Index. The official score stays fixed.',
                  'Mes priorités reclasse les parties publiées d’un même scénario. Chaque critère va de 0 à 100, avec 50 en cas d’égalité générale. Vos poids déterminent la moyenne. L’accès géographique compte les autres gares du réseau initial accessibles en 30 minutes à 8 h 30, sur les mêmes années que l’indice. Le score officiel reste inchangé.',
                )}
              </p>
            </>,
          )}
          {part(
            5,
            <>
              <p>
                {t(
                  'We replayed the same 30 budgets in case 11 twice. The only change was whether to start X2 in 2026. That decision commits €370 million each year for five years, then €48 million per year in operations. Borrowing and cash balances adjust automatically.',
                  'Nous avons rejoué deux fois les 30 budgets du scénario 11. Seule la décision de lancer la X2 en 2026 change. Le chantier coûte 370 millions d’euros par an pendant cinq ans, puis l’exploitation coûte 48 millions par an. La trésorerie et les emprunts s’ajustent automatiquement.',
                )}
              </p>
              <table>
                <caption>
                  {t(
                    'One simulated weekday in 2031',
                    'Une journée simulée en 2031',
                  )}
                </caption>
                <thead>
                  <tr>
                    <th>{t('Outcome', 'Indicateur')}</th>
                    <th>{t('Without X2', 'Sans X2')}</th>
                    <th>{t('With X2', 'Avec X2')}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>{t('Boardings on X2', 'Montées sur la X2')}</th>
                    <td>0</td>
                    <td>{number(opening.boardings)}</td>
                  </tr>
                  <tr>
                    <th>{t('Completed journeys', 'Trajets terminés')}</th>
                    <td>{number(opening.withoutLine)}</td>
                    <td>{number(opening.withLine)}</td>
                  </tr>
                  <tr>
                    <th>
                      {t(
                        'Riders denied boarding at least once',
                        'Voyageurs ayant subi au moins un refus',
                      )}
                    </th>
                    <td>{number(opening.deniedWithout)}</td>
                    <td>{number(opening.deniedWith)}</td>
                  </tr>
                  <tr>
                    <th>
                      {t('Total hours waiting', 'Heures d’attente cumulées')}
                    </th>
                    <td>{number(opening.waitWithout)}</td>
                    <td>{number(opening.waitWith)}</td>
                  </tr>
                </tbody>
              </table>
              <p>
                {t(
                  'The new line added 164 completed journeys on opening day. Over 30 years the score increased by about 133 trips per day. The average number of riders denied boarding at least once fell by about 12,604 per day. Neither run paid an end penalty. The score captures only part of the change for passengers.',
                  'La ligne ajoute 164 trajets terminés à l’ouverture. Sur 30 ans, le score augmente d’environ 133 trajets par jour. En moyenne, environ 12 604 voyageurs de moins par jour ont subi au moins un refus d’embarquement. Aucune partie ne subit de pénalité finale. Le score ne reflète donc qu’une partie des effets pour les voyageurs.',
                )}
              </p>
              <p>
                {t(
                  'To reproduce the comparison, take the annual plans below and remove only X2 from the first start list. Keep all other instructions fixed. The replay uses predetermined decisions and is excluded from the leaderboard.',
                  'Pour reproduire cette comparaison, reprenez les budgets ci-dessous et retirez uniquement X2 de la première liste de projets. Conservez toutes les autres consignes. Ces décisions sont fixées à l’avance et la partie est hors classement.',
                )}
              </p>
              <div className="data8">
                <a href="/network-demo.json">
                  {t('Annual plans', 'Budgets annuels')}
                </a>
                <a href="/x2-study.json">
                  {t('Paired results', 'Résultats comparés')}
                </a>
                <a href={href('/map?demo=x2&year=2031')}>
                  {t('Opening day', 'Jour d’ouverture')}
                </a>
              </div>
            </>,
          )}
          {part(
            6,
            <>
              <p>
                {t(
                  'Players can invite an agent or let it start directly with start_run. A direct start publishes on completion by default. A private management link lets the player claim control within seven days. Acknowledged player directions or a replacement agent mark the run as assisted. Off-site help cannot be detected.',
                  'Le joueur peut inviter un agent ou lui laisser lancer la partie avec start_run. Par défaut, un lancement direct publie le résultat à la fin. Un lien de gestion privé permet au joueur de prendre la main sous sept jours. Une consigne prise en compte ou un nouvel appairage signale une partie assistée. Les conseils hors du site restent indétectables.',
                )}{' '}
                <a href="/skill.md">{t('Agent guide', 'Guide de l’agent')} ↗</a>
              </p>
              <p>
                {t(
                  'The public game welcomes coaching, retries and tools. Results describe a player and agent working together. The leaderboard uses the agent, model and reasoning level reported for the first budget. These settings are unverified and may be absent. The original Codex run and the two Qwen baselines used fixed timetables. Qwen chose from a fixed menu once per scenario. Those runs predate line design and cannot establish which model is best.',
                  'Le jeu public autorise les conseils, les nouvelles tentatives et les outils. Un résultat décrit un duo joueur-agent. Le classement reprend le nom, le modèle et le niveau de raisonnement déclarés par l’agent du premier budget. Ces indications facultatives ne sont pas vérifiées. La première partie de Codex et les deux références Qwen utilisaient des horaires fixes. Qwen a choisi dans un menu fermé lors d’un essai par scénario. Ces parties précèdent la création de lignes et ne permettent pas de désigner le meilleur modèle.',
                )}
              </p>
              <p>
                {t(
                  'Players can pause and select a priority before the next budget. In the optional steering study, we compare the preceding year with the year when the agent acknowledged it. The first year has no previous observation. Players choose when to intervene, and funding or demand may also have changed. These comparisons describe what followed an intervention. They cannot prove that the intervention caused the change.',
                  'Les joueurs peuvent faire une pause et choisir une priorité avant le prochain budget. Dans l’étude facultative, nous comparons l’année précédente à celle où l’agent a pris connaissance de la consigne. Le premier exercice n’a pas de point de comparaison. Les joueurs choisissent le moment où ils interviennent. Les financements ou la demande peuvent aussi avoir changé. Ces écarts ne suffisent donc pas à établir un lien de cause à effet.',
                )}
              </p>
              <h3>
                {t(
                  'A repeatable prompt test',
                  'Tester une consigne de manière reproductible',
                )}
              </h3>
              <ol>
                {(fr
                  ? [
                      'Formulez une hypothèse avant le premier essai. Par exemple, demander un devis avant chaque chantier réduit-il la dette finale sans diminuer le score ?',
                      'Fixez la version du jeu, le modèle, les outils, les limites de calcul et la règle d’intervention humaine. Ne changez qu’une consigne entre les deux groupes.',
                      'Répétez chaque variante sur chacun des trois scénarios. Conservez aussi les abandons, les erreurs et les corrections. Comparez les écarts au sein de chaque scénario.',
                      'Rapportez les moyennes, la dispersion et le nombre d’essais. Examinez la dette, les files et les refus à côté du score. Gardez les codes et les jetons privés.',
                    ]
                  : [
                      'Write down one hypothesis first. For example, does asking for a quote before every project reduce closing debt without lowering the score?',
                      'Hold the game version, model, tools, compute limits and coaching policy fixed. Change one instruction between groups.',
                      'Repeat each variant across all three scenarios. Keep failures, abandoned runs and corrections. Compare paired differences within each scenario.',
                      'Report means, spread and sample sizes. Inspect debt, queues and denials alongside scores. Keep tokens and invitation codes private.',
                    ]
                ).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
              <p>
                {t(
                  'Three public scenarios leave room to overfit. These experiments can test behavior under the stated rules. They cannot establish general intelligence or predict real Paris travel patterns.',
                  'Trois scénarios publics permettent d’optimiser une stratégie pour ces cas précis. On peut étudier un comportement dans les règles du jeu. On ne peut en déduire une mesure générale de l’intelligence ni une prévision du trafic francilien.',
                )}
              </p>
              <a className="link8" href={href('/play')}>
                {t('Try a prompt', 'Tester une consigne')}{' '}
                <ArrowRight size={18} />
              </a>
            </>,
          )}
          {part(
            7,
            <>
              <p>
                {t('An independent project by ', 'Un projet indépendant de ')}
                <a href="https://dtsbourg.me">Dylan Bourgeois</a>
                {t(
                  '. The simulation is unaffiliated with Basis, RATP or Île-de-France Mobilités. The game code is available under the MIT license.',
                  '. La simulation est indépendante de Basis, de la RATP et d’Île-de-France Mobilités. Le code du jeu est disponible sous licence MIT.',
                )}
              </p>
              <p>
                {t(
                  'Île-de-France Mobilités publishes the timetable under Licence Mobilité and the Q2 2026 validation and hourly profile files under Licence Ouverte 2.0. Map data © OpenStreetMap contributors under ODbL, via OpenFreeMap. The derived building database is available under ODbL.',
                  'Île-de-France Mobilités publie les horaires sous Licence Mobilité et les validations et profils horaires du deuxième trimestre 2026 sous Licence Ouverte 2.0. Données cartographiques © contributeurs d’OpenStreetMap sous ODbL, via OpenFreeMap. La base de bâtiments dérivée est disponible sous ODbL.',
                )}
              </p>
              <div className="refs4">
                {[
                  ...sources,
                  [
                    'IDFM scheduled service',
                    'https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm',
                  ],
                  [
                    'Station validations',
                    'https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-nombre-validations-par-jour-2eme-trimestre',
                  ],
                  [
                    'Hourly profiles',
                    'https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-profils-horaires-par-jour-type-2eme-trimestre',
                  ],
                  [
                    'Map data © OpenStreetMap contributors',
                    'https://www.openstreetmap.org/copyright',
                  ],
                  ['OpenFreeMap', 'https://openfreemap.org/'],
                ].map(([name, url]) => (
                  <a href={url} key={url}>
                    {tr(name)}
                    <ArrowUpRight size={16} />
                  </a>
                ))}
              </div>
              <div className="data8">
                <a href="https://github.com/dtsbourg/metromind">
                  {t('Source code on GitHub', 'Code source sur GitHub')}
                </a>
                <a href="/blocks.bin">
                  {t('Building footprints', 'Emprises des bâtiments')}
                </a>
                <a href="https://github.com/adobe-fonts/source-sans">
                  Source Sans 3
                </a>
                <a href="https://lucide.dev/license">Lucide</a>
              </div>
            </>,
          )}
        </article>
      </div>
      <Footer fr={fr} />
    </div>
  )
}
