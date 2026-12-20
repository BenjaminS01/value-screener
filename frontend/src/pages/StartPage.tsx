import { ProjectOverview } from '../components/ProjectOverview'
import type { Navigate } from '../navigation'

export function StartPage({ navigate }: { navigate: Navigate }) {
  return (
    <section>
      <ProjectOverview navigate={navigate} />
    </section>
  )
}
