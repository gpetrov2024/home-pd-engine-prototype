import { http } from 'msw'
import { TaskStatusSchema } from '@/contracts/schemas'
import { useEngine } from '@/engine/store'
import { TaskListSchema, TaskViewSchema } from '../api'
import { respond } from '../service'
import { taskView, taskViews, today } from '../views'

/**
 * SIMULATED DYNAMICS 365 / POWER APPS (owner: engine / Davin): the nurse's
 * tasks with the 5-day clock, and the clinic manager's escalations.
 */
export const handlers = [
  http.get('/api/dynamics/tasks', ({ request }) =>
    respond('dynamics', request, TaskListSchema, ({ empty }) => {
      const params = new URL(request.url).searchParams
      const statuses = (params.get('status') ?? '')
        .split(',')
        .map((s) => TaskStatusSchema.safeParse(s))
        .flatMap((r) => (r.success ? [r.data] : []))
      const assignedTo = params.get('assignedTo')
      const tasks = useEngine
        .getState()
        .tasks.filter((t) => statuses.length === 0 || statuses.includes(t.status))
        .filter((t) => !assignedTo || t.assignedTo === assignedTo)
      return { clock: today(), tasks: empty ? [] : taskViews(tasks) }
    }),
  ),

  http.get('/api/dynamics/tasks/:id', ({ request, params }) =>
    respond('dynamics', request, TaskViewSchema, () => {
      const task = useEngine.getState().tasks.find((t) => t.id === params.id)
      return task ? taskView(task) : undefined
    }),
  ),

  http.get('/api/dynamics/escalations', ({ request }) =>
    respond('dynamics', request, TaskListSchema, ({ empty }) => {
      const escalated = useEngine.getState().tasks.filter((t) => t.status === 'escalated')
      return { clock: today(), tasks: empty ? [] : taskViews(escalated) }
    }),
  ),
]
