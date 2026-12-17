import { mark, swarmModels } from '../lib/agentMarks.mjs'
import { modeName } from '../lib/caseNames.mjs'
import { duration, runAge } from '../lib/duration.mjs'
import { lab } from '../sim/cases.mjs'
import { AgentLogo, reasoningSetting } from './Agent'
import { useLocale } from './locale'
import { example } from './ResultTools'

export function RunIdentity({ run, family, name }) {
  const { fr } = useLocale()
  const t = (en, french) => (fr ? french : en)
  const { reasoning, swarm, agent, totalMs, ageMinutes } = run
  const label = name || t('Unreported', 'Non renseigné')
  const harness = agent && agent !== name ? agent : null
  const level = !swarm && reasoning && reasoningSetting(reasoning, fr)
  const setting = level && t('Reasoning', 'Raisonnement') + ' · ' + level
  return (
    <span className="pfIdentity">
      <strong className="pfModel" title={label}>
        <AgentLogo name={family || agent} swarm={swarm} />
        <span>{label}</span>
        {level && (
          <span className="pfLevel" title={setting} aria-label={setting}>
            {level}
          </span>
        )}
      </strong>
      <small className="pfByline">
        <span className="pfHarness" title={harness || run.alias}>
          {harness && mark(agent) && mark(agent) !== mark(family) && (
            <AgentLogo name={agent} />
          )}
          <span>{harness || run.alias}</span>
        </span>
        {totalMs != null && (
          <span
            title={t('Active time', 'Durée active') + ' · ' + duration(totalMs)}
          >
            {duration(totalMs, true)}
          </span>
        )}
        {ageMinutes != null && (
          <span
            className="pfWhen"
            title={t(
              'Time since game creation',
              'Temps écoulé depuis la création de la partie',
            )}
          >
            {runAge(ageMinutes, fr)}
          </span>
        )}
      </small>
    </span>
  )
}

export function RunDetails({ run, children }) {
  const { fr } = useLocale()
  const t = (en, french) => (fr ? french : en)
  const { swarm, exploration, firstMs, executionMs, previews, quotes } = run
  const models = swarmModels(swarm, fr)
  const counts = [
    [
      t('Active time', 'Durée active'),
      run.totalMs == null ? null : duration(run.totalMs),
    ],
    [
      t('Time to first budget', 'Avant le premier budget'),
      firstMs == null ? null : duration(firstMs),
    ],
    [
      t('After first budget', 'Après le premier budget'),
      executionMs == null ? null : duration(executionMs),
    ],
    [t('Budget previews', 'Budgets testés'), previews],
    [t('Line quotes', 'Devis de ligne'), quotes],
    [
      t('Policy changes', 'Changements de stratégie'),
      exploration?.policyChanges,
    ],
    ...(lab(run.seed) || exploration?.evaluations || exploration?.forecasts
      ? [
          [t('Alternatives', 'Variantes'), exploration?.evaluations],
          [t('Forecasts', 'Projections'), exploration?.forecasts],
        ]
      : []),
  ].filter(([, v]) => v != null)
  return (
    <>
      <div className="pfMeta">
        <div className="pfOrigin">
          <span>{run.alias}</span>
          {run.seed && <span>{modeName(run.seed, fr)}</span>}
          {run.id === example && (
            <span>{t('Fixed timetable', 'Horaires fixes')}</span>
          )}
          {run.playMode === 'assisted' && (
            <span>{t('Player intervention', 'Intervention du joueur')}</span>
          )}
          {run.replayedFrom && (
            <span>{t('Classic replay', 'Rejeu Classique')}</span>
          )}
          {run.mapId && (
            <span>
              {t('v0.24 replay', 'Rejeu v0.24')}
              {run.omittedStarts > 0 &&
                ' · ' +
                  run.omittedStarts +
                  ' ' +
                  (run.omittedStarts === 1
                    ? t('project omitted', 'projet écarté')
                    : t('projects omitted', 'projets écartés'))}
            </span>
          )}
        </div>
        {children}
      </div>
      {swarm && (
        <div className="pfRoster">
          <strong>{t('Final roster', 'Composition finale')}</strong>
          {models.length
            ? models.map(({ model, count }) => (
                <span key={model}>
                  <AgentLogo model={model} />
                  {count} × {model}
                </span>
              ))
            : t('Composition not reported', 'Composition non précisée')}
        </div>
      )}
      {counts.length > 0 && (
        <dl
          className="pfActivity"
          aria-label={t(
            'Original run activity',
            'Activité de la partie d’origine',
          )}
        >
          {counts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}
