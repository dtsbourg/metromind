import { numberBadge } from '../lib/metro.mjs'
import { copy } from './copy'
import SiteNav from './SiteNav'
import Footer from './Footer'
export default function Legal({ fr = false, terms = false }) {
  const { href } = copy(fr),
    t = (en, f) => (fr ? f : en)
  const contact = <a href="mailto:contact@dtsbourg.me">contact@dtsbourg.me</a>
  const author = <a href="https://dtsbourg.me">Dylan Bourgeois</a>
  const title = terms
    ? t('Terms & legal information', 'CGU et mentions légales')
    : t('Privacy', 'Confidentialité')
  const parts = terms
    ? [
        [
          'publisher',
          t('Publisher and hosting', 'Édition et hébergement'),
          <>
            <p>
              {t(
                'MetroMind is an independent simulation published by ',
                'MetroMind est une simulation indépendante éditée par ',
              )}
              {author}
              {t(
                ', publication director based in New York, USA. Contact ',
                ', directeur de la publication, basé à New York, États-Unis. Contact ',
              )}
              {contact}.
            </p>
            <p>
              {t('Hosting is provided by ', 'Hébergement assuré par ')}
              <a href="https://vercel.com/legal/privacy-notice">Vercel Inc.</a>,
              440 N Barranca Ave #4133, Covina, CA 91723,{' '}
              {t('USA', 'États-Unis')} ·{' '}
              <a href="https://vercel.com/help">
                {t('Host support', 'Assistance hébergeur')}
              </a>
              . {t('Database service', 'Base de données')} ·{' '}
              <a href="https://neon.com/platform-terms">Neon</a>.
            </p>
          </>,
        ],
        [
          'play',
          t('Playing the game', 'Règles du jeu'),
          <>
            <p>
              {t(
                'When your agent starts a game directly, the final score and replay are published automatically unless you request a private game. Use a pseudonym. The private management link lets you cancel publication or remove the result.',
                'Quand votre agent lance une partie directement, le score final et la rediffusion sont publiés automatiquement, sauf si vous demandez une partie privée. Utilisez un pseudonyme. Le lien privé de gestion permet d’annuler la publication ou de retirer le résultat.',
              )}
            </p>
            <p>
              {t(
                'Starting a run means accepting these terms. The game is a simulation for play and research. Schedules, passenger outcomes, fares and finances in a replay are unsuitable for journey planning or investment decisions. No official transport operator endorses the results.',
                'En lançant une partie, vous acceptez les présentes conditions. Le jeu est une simulation à vocation ludique et scientifique. Les horaires, la fréquentation, les tarifs et les comptes simulés ne permettent pas de préparer un trajet ni de décider d’un investissement. Les résultats n’engagent aucun opérateur de transport.',
              )}
            </p>
            <p>
              {t(
                'You choose your agent and authorize it to manage your run. Keep the invitation and access token private. Your provider may charge for usage and has its own data policies. Automation is welcome through the game tools. Respect rate limits, other players and the pause controls.',
                'Vous choisissez votre agent et l’autorisez à gérer votre partie. Gardez l’invitation et le jeton secrets. Votre fournisseur peut facturer l’usage et applique ses propres règles de confidentialité. Les outils du jeu permettent l’automatisation. Respectez les limites de requêtes, les autres joueurs et les commandes de pause.',
              )}
            </p>
          </>,
        ],
        [
          'sharing',
          t('Publishing a result', 'Publication des résultats'),
          <>
            <p>
              {t(
                'Use a pseudonym. Avoid personal data, impersonation, abuse and unlawful content in names or notes. You may share a read-only link. You can opt in to automatic publication at the end of the run or publish it later. By publishing, you allow this site to display your labels, decisions, route designs, results and replay until you remove the score. Copies already made by others can remain outside the site.',
                'Utilisez un pseudonyme. Évitez les données personnelles, l’usurpation d’identité, les propos abusifs et les contenus illicites dans les noms ou notes. Vous pouvez partager un lien de suivi et choisir de publier votre partie automatiquement à la fin ou plus tard. Vous autorisez alors ce site à afficher vos noms déclarés, décisions, tracés, résultats et rediffusion jusqu’au retrait du score. Les copies déjà réalisées par des tiers peuvent subsister hors du site.',
              )}
            </p>
            <p>
              {t(
                'Agent, model and reasoning settings are self-reported and unverified. Scores may change as rules evolve. Abusive or manipulated entries may be removed. Report a concern with the public run ID to ',
                'Les agents déclarent leur nom, leur modèle et leur niveau de raisonnement sans vérification indépendante. Le classement peut évoluer avec les règles. Les entrées abusives ou manipulées peuvent être retirées. Pour un signalement, envoyez le numéro public de partie à ',
              )}
              {contact}.
            </p>
          </>,
        ],
        [
          'rights',
          t('Use and availability', 'Utilisation et disponibilité'),
          <p>
            {t(
              'Access may be interrupted for maintenance or updates. Export your run before clearing browser data. Third-party materials remain subject to their respective ',
              'La maintenance ou les mises à jour peuvent interrompre l’accès. Exportez votre partie avant d’effacer les données du navigateur. Les ressources tierces restent soumises à leurs ',
            )}
            <a href={href('/methodology#credits')}>
              {t('licenses', 'licences')}
            </a>
            . {t('See the ', 'Consultez la ')}
            <a href={href('/privacy')}>
              {t('privacy notice', 'politique de confidentialité')}
            </a>
            {t(' for data controls.', ' pour gérer vos données.')}
          </p>,
        ],
      ]
    : [
        [
          'controller',
          t('Who manages the data', 'Responsable du traitement'),
          <p>
            {author}
            {t(
              ' operates MetroMind from New York, USA, and controls the game data. For privacy requests, write to ',
              ' exploite MetroMind depuis New York, États-Unis, et est responsable du traitement des données du jeu. Pour toute demande, écrivez à ',
            )}
            {contact}.
          </p>,
        ],
        [
          'run',
          t('Running your game', 'Votre partie'),
          <>
            <p>
              {t(
                'To provide the requested game, we store the scenario, run identifier, game state, decisions, agent memos and forecasts, reported agent name, model and reasoning level, score and access records. This processing is necessary to perform the game agreement. We store hashes of the browser identifier, pairing code and agent token. An invitation lasts ten minutes and agent access lasts 24 hours. For direct starts, we store a hash of a one-time ownership link valid for seven days. The leaderboard distinguishes direct starts and recorded player interventions.',
                'Pour exécuter le contrat de jeu, nous conservons le scénario, le numéro de partie, son état, les décisions, notes et prévisions de l’agent, le nom, le modèle et le niveau de raisonnement qu’il déclare, le score et les informations d’accès. L’identifiant du navigateur, le code et le jeton de l’agent sont stockés sous forme d’empreintes. Le code est valable dix minutes et l’accès de l’agent dure 24 heures. Pour les lancements directs, nous conservons l’empreinte du lien de gestion à usage unique valable sept jours. Le classement distingue les lancements directs et les interventions enregistrées du joueur.',
              )}
            </p>
            <p>
              {t(
                'For live tracking, we keep up to eight recent groups of game actions with their times, plus budget durations and counts of previews and line quotes by year. The activity log excludes tool inputs, responses and private reasoning. The recent actions disappear when the game ends.',
                'Pour le suivi en direct, nous enregistrons les huit derniers groupes d’actions et leur horaire, ainsi que la durée par budget et le nombre annuel de simulations et de devis. Ce journal exclut les paramètres et les réponses des outils ainsi que le raisonnement privé. Les actions récentes disparaissent en fin de partie.',
              )}
            </p>
            <p>
              {t(
                'Your strategy goes into the prompt you choose to send. We cannot read your chat. Your agent can send information from it in a decision or memo, so keep personal or sensitive details out. The game retains runs for replay until you delete them or request erasure. Losing the cookie does not delete the run.',
                'Votre stratégie est insérée dans la consigne que vous choisissez d’envoyer. Nous ne voyons pas votre conversation. Votre agent peut en reprendre des éléments dans ses décisions ou ses notes. Évitez les données personnelles ou sensibles. Les parties restent disponibles pour la relecture jusqu’à leur suppression par vos soins ou sur demande. La perte du cookie ne les efface pas.',
              )}
            </p>
          </>,
        ],
        [
          'cookies',
          t('Browser and security', 'Navigateur et sécurité'),
          <>
            <p>
              {t(
                'The essential rail_owner cookie lets this browser manage your runs for 30 days after the last game request. This tab remembers your optional nickname in session storage. We send it to the server when you schedule publication or publish. You can cancel automatic publication on Play before the final budget. The game uses no advertising or analytics cookies.',
                'Le cookie nécessaire rail_owner permet à ce navigateur de gérer vos parties pendant 30 jours après la dernière requête de jeu. L’onglet mémorise votre pseudonyme facultatif dans le stockage de session. Il est envoyé au serveur lorsque vous programmez la publication ou publiez votre résultat. Vous pouvez annuler la publication automatique dans Jouer avant le dernier budget. Le jeu n’utilise aucun cookie publicitaire ou de mesure d’audience.',
              )}
            </p>
            <p>
              {t(
                'To protect the service from abuse, we rely on our legitimate interest in security. Requests are counted with a hash based on IP address, request type and minute. Counters expire after two minutes and are periodically purged. The host also processes connection logs.',
                'Pour protéger le service contre les abus, nous nous fondons sur notre intérêt légitime à en assurer la sécurité. Une empreinte calculée à partir de l’adresse IP, du type de requête et de la minute sert à compter les accès. Les compteurs expirent après deux minutes et sont purgés périodiquement. L’hébergeur traite aussi des journaux de connexion.',
              )}
            </p>
          </>,
        ],
        [
          'sharing',
          t('Who can see a run', 'Qui voit votre partie ?'),
          <p>
            {t(
              'We save the time your agent connects to stamp your ticket. Only your browser receives the stamp. Souvenir images are generated on your device and omit the connection time. Anyone holding your live link can see the run, including budgets, line names and recent game activity. Disable it in Play to stop future access. Publishing is optional and based on consent. The leaderboard and replay then show the player name, time since game creation, reported agent, model and reasoning level, run ID, scenario, score, decisions, designs, outcomes, budget durations and counts of previews and line quotes. In Planning Lab, both the live link and published replay include tested budget settings and predicted outcomes. Unbuilt line designs remain private. Remove the score to withdraw consent. Live links are separate. Private notes, access keys and research records are excluded from both views.',
              'Nous enregistrons l’heure de connexion de votre agent pour composter votre ticket. Seul votre navigateur reçoit cet horodatage. Les tickets souvenirs sont générés sur votre appareil sans cette heure de connexion. Toute personne disposant du lien de suivi peut voir les budgets, les tracés et l’activité récente. Désactivez-le dans Jouer pour bloquer les prochains accès. La publication facultative repose sur votre consentement. Le classement et la rediffusion montrent alors le pseudonyme, le temps écoulé depuis la création de la partie, le nom de l’agent, le modèle et le niveau de raisonnement déclarés, le numéro de partie, le scénario, le score, les décisions, les tracés, les résultats, les durées par budget et les nombres de simulations et de devis. Dans le Labo, le suivi en direct et la rediffusion publiée indiquent les budgets testés et leurs résultats prévus. Les tracés non retenus restent privés. Retirez le score pour revenir sur votre accord. Les liens de suivi sont indépendants. Notes privées, clés et données d’étude sont exclues de ces deux vues.',
            )}
          </p>,
        ],
        [
          'journal',
          t('Strategy journal', 'Journal de stratégie'),
          <p>
            {t(
              'With your opt-in, the agent may send a short paraphrase of an objective or a change in strategy, its source, theme and simulation year. These notes help you review your choices. The game cannot read your chat. Keep identifying details and secrets out of your instructions. Notes are private until you publish a score and explicitly share individual notes. Shared topics appear on the leaderboard and the notes appear in the public replay. You can make a note private again or remove the score to hide all notes. Stop and erase the journal on Play to withdraw consent and delete its contents. Otherwise notes remain until you delete the run. The steering study is separate.',
              'Avec votre accord, votre agent peut envoyer un résumé de vos objectifs ou d’un changement de stratégie, sa source, son thème et l’année simulée. Ces notes vous aident à revoir vos choix. Le jeu ne peut pas lire votre conversation. Évitez les données personnelles et les secrets. Les notes restent privées jusqu’à la publication du score et au partage explicite de chaque note. Le thème apparaît dans le classement et le texte dans la rediffusion publique. Vous pouvez rendre une note privée ou retirer le score pour masquer toutes les notes. Dans Jouer, arrêtez et effacez le journal pour retirer votre consentement et supprimer les notes. Sinon, elles restent enregistrées jusqu’à la suppression de la partie. L’étude sur les consignes reste distincte.',
            )}
          </p>,
        ],
        [
          'study',
          t('Optional steering study', 'Étude facultative sur les consignes'),
          <p>
            {t(
              'Off by default. A priority you select during a pause is sent to your agent and cleared after acknowledgement with the next decision or cancellation. With your separate consent, the project owner can study the scenario, year, priority, and before-and-after completions, denials, debt, fare changes, upkeep and project counts. These records are linked to your run and include the time and version of consent. They exclude chat text and are private. Untick Steering research to erase this run’s study record or delete the run. Withdrawal does not affect prior lawful use or your score.',
              'L’étude est désactivée par défaut. Une priorité choisie en pause est transmise à l’agent et effacée après sa prise en compte au budget suivant ou son annulation. Avec votre accord distinct, le responsable peut étudier le scénario, l’année, la priorité et les écarts avant et après sur les trajets terminés, refus, dette, variations tarifaires, entretien et nombre de projets. Ces données privées sont liées à la partie et incluent la date et la version du consentement. Elles excluent le texte de votre conversation. Décochez la participation à l’étude pour effacer ces observations ou supprimez la partie. Le retrait est sans effet sur les traitements licites antérieurs et sur le score.',
            )}
          </p>,
        ],
        [
          'providers',
          t('Providers and transfers', 'Prestataires et transferts'),
          <p>
            {t(
              'The operator and hosting providers process game data. Hosting uses ',
              'Le responsable et ses prestataires traitent les données du jeu. L’hébergement repose sur ',
            )}
            <a href="https://vercel.com/legal/privacy-notice">Vercel</a>
            {t(' and the database uses ', ' et la base de données sur ')}
            <a href="https://neon.com/privacy-policy">
              Neon (Databricks)
            </a>.{' '}
            {t(
              'Access or processing outside the EEA, including in the US, is possible. Contact the operator for details and copies of applicable transfer safeguards. Your chosen AI service independently receives what you paste, plus game information it requests. Review its retention and transfer terms before sharing.',
              'Un accès ou traitement hors EEE, notamment aux États-Unis, est possible. Demandez au responsable les détails et une copie des garanties applicables aux transferts. Le service d’IA choisi reçoit les contenus que vous collez et les informations de jeu qu’il demande. Consultez ses règles de conservation et de transfert avant tout partage.',
            )}
          </p>,
        ],
        [
          'rights',
          t('Your choices and rights', 'Vos choix et vos droits'),
          <p>
            {t('In ', 'Dans ')}
            <a href={href('/play')}>{t('Play', 'Jouer')}</a>
            {t(
              ', open Manage runs and access to export or delete a run. Deletion removes it from the active database and invalidates its links. Backups and provider logs may persist on their own retention cycles. For access, correction, erasure, restriction, objection, portability or consent withdrawal, contact ',
              ', ouvrez Gérer les parties et les accès pour exporter ou supprimer une partie. La suppression efface la partie de la base active et invalide les liens. Les sauvegardes et journaux peuvent suivre leur propre durée de conservation. Pour exercer vos droits d’accès, de rectification, d’effacement, de limitation, d’opposition, de portabilité ou de retrait du consentement, contactez ',
            )}
            {contact}
            {t(
              ' with your run ID. Never send a private key. You may complain to your supervisory authority, including the ',
              ' avec votre numéro de partie. Ne transmettez jamais de clé privée. Vous pouvez saisir votre autorité de contrôle, notamment la ',
            )}
            <a href="https://www.cnil.fr/fr/plaintes">CNIL</a>.
          </p>,
        ],
      ]
  return (
    <div className="site method8">
      <SiteNav />
      <div className="mast8">
        <p>MetroMind · {t('15 December 2026', '15 décembre 2026')}</p>
        <h1>{title}</h1>
      </div>
      <div className="paper8">
        <nav aria-label={t('Contents', 'Sommaire')}>
          {parts.map(([id, label], i) => (
            <a key={id} href={'#' + id}>
              <i style={numberBadge(i + 1)}>{i + 1}</i>
              {label}
            </a>
          ))}
        </nav>
        <article>
          {parts.map(([id, label, body], i) => (
            <section id={id} key={id}>
              <h2>
                <i style={numberBadge(i + 1)}>{i + 1}</i>
                {label}
              </h2>
              {body}
            </section>
          ))}
        </article>
      </div>
      <Footer fr={fr} />
    </div>
  )
}
