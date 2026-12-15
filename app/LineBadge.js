import { label, mode } from '../lib/engine.mjs'
import { metroInk } from '../lib/metro.mjs'
import { colors } from '../lib/planned.mjs'
import { works, projects } from '../sim/network.mjs'
import { useLocale } from './locale'

export default function Badge({ k }) {
  const { tr } = useLocale()
  return (
    <b
      className={'badge kind' + mode(k)}
      aria-label={tr(label(k))}
      title={tr(label(k))}
      style={{
        background: colors[k],
        color:
          metroInk(k) ??
          (['C', 'R', 'L', 'J'].includes(k) ? '#222116' : 'white'),
      }}
    >
      {k.replace(/^M/, '').replace(/(\d)B/, '$1ᵇ')}
    </b>
  )
}

export function ProjectName({ id, network, explain = true, children }) {
  const { fr, tr } = useLocale()
  const project = works[id] || network?.designs?.[id]
  if (!project) return tr(projects[id]?.name || id)
  const name = project.points ? project.name : project.name.split(' · ').at(-1)
  return (
    <span className="projectName">
      <span className="routeBadges">
        {(project.lines || ['M' + id]).map((k) => (
          <Badge k={k} key={k} />
        ))}
      </span>
      <span>
        {name}
        {explain && project.stock && (
          <small>
            {project.points
              ? fr
                ? 'Ligne créée par l’agent'
                : 'Agent-designed line'
              : fr
                ? 'Ligne prédéfinie'
                : 'Preset line'}
          </small>
        )}
        {children}
      </span>
    </span>
  )
}
