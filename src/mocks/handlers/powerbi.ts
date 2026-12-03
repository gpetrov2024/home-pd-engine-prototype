import { http } from 'msw'
import { useEngine } from '@/engine/store'
import { KpisSchema } from '../api'
import { respond, useMockServer } from '../service'
import { today } from '../views'

/**
 * SIMULATED POWER BI (owner: engine / Davin): pilot counts for the clinic
 * manager, counted from this demo's simulated tasks and outcomes only.
 */
export const handlers = [
  http.get('/api/powerbi/kpis', ({ request }) =>
    respond('powerbi', request, KpisSchema, () => {
      const { tasks, outcomes, flags } = useEngine.getState()
      const contacted = tasks.filter((t) => {
        const o = outcomes.find((x) => x.id === t.outcomeId)
        return o && o.action !== 'not-at-risk' && t.closedOn && t.closedOn <= t.dueOn
      })
      return {
        clock: today(),
        flagsRaised: flags.length,
        contactedWithin5Days: contacted.length,
        openTasks: tasks.filter((t) => t.status === 'open').length,
        escalatedTasks: tasks.filter((t) => t.status === 'escalated').length,
        dismissedNotAtRisk: outcomes.filter((o) => o.action === 'not-at-risk').length,
        exitsCoded: useMockServer.getState().exits.length,
      }
    }),
  ),
]
