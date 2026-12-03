import type { Id, IsoDate, Outcome } from '@/contracts/domain'
import { emit } from './events'
import { useEngine } from './store'

/**
 * ENGINE ACTIONS (owner: engine / Davin)
 *
 * Things other areas ask the engine to do. The mock APIs (#28) call these, so
 * screens go through fetch like a real app and never import this file.
 */

export type OutcomeInput = Omit<Outcome, 'id' | 'taskId' | 'patientId' | 'loggedOn'>

/**
 * The nurse logs what they did, which closes the task and sends 'task.closed'.
 * A "not at risk" dismissal is the same call with action "not-at-risk".
 * Returns the outcome, or undefined if the task is unknown or already closed.
 */
export function closeTask(taskId: Id, input: OutcomeInput, on: IsoDate): Outcome | undefined {
  const state = useEngine.getState()
  const task = state.tasks.find((t) => t.id === taskId)
  if (!task || task.status === 'closed') return undefined
  if (input.action === 'not-at-risk' && !input.notAtRiskReason?.trim()) {
    throw new Error('A "not at risk" dismissal needs a reason')
  }

  const outcome: Outcome = {
    ...input,
    id: `outcome-${state.nextId}`,
    taskId,
    patientId: task.patientId,
    loggedOn: on,
  }
  useEngine.setState({
    nextId: state.nextId + 1,
    outcomes: [...state.outcomes, outcome],
    tasks: state.tasks.map((t) =>
      t.id === taskId ? { ...t, status: 'closed', closedOn: on, outcomeId: outcome.id } : t,
    ),
  })
  emit('task.closed', {
    taskId,
    flagId: task.flagId,
    patientId: task.patientId,
    outcomeId: outcome.id,
    action: outcome.action,
  })
  return outcome
}
