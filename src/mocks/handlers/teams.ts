import { http } from 'msw'
import { useEngine } from '@/engine/store'
import { TeamsNoticesSchema } from '../api'
import { respond } from '../service'
import { findPatient } from '../views'

/** SIMULATED TEAMS (owner: engine / Davin): one morning notice per flag raised. */
export const handlers = [
  http.get('/api/teams/notices', ({ request }) =>
    respond('teams', request, TeamsNoticesSchema, ({ empty }) => ({
      notices: empty
        ? []
        : useEngine
            .getState()
            .flags.map((f) => ({
              id: `notice-${f.id}`,
              flagId: f.id,
              taskId: f.taskId,
              patientId: f.patientId,
              patientName: findPatient(f.patientId)?.name ?? 'Unknown patient',
              level: f.level,
              reasons: f.reasons,
              sentOn: f.raisedOn,
            }))
            .reverse(),
    })),
  ),
]
