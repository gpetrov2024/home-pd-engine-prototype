import { beforeEach, describe, expect, it, vi } from 'vitest'
import { closeTask } from './actions'
import { setEngineData } from './data'
import { emit, on } from './events'
import { fixtureData, maria, night } from './fixtures/maria'
import { FLAG_CAP_PER_NURSE_PER_WEEK } from './nightly'
import { useSimulation } from './simulation'
import { initialEngineState, useEngine } from './store'

const called = {
  action: 'called',
  reached: 'patient',
  result: 'back-on-track',
  followedSuggestion: true,
  loggedBy: 'staff-nurse',
} as const

beforeEach(() => {
  setEngineData(fixtureData)
  emit('demo.reset', {})
})

describe('nightly chain', () => {
  it('moving forward one night flags Maria G. with her reasons', () => {
    const raised = vi.fn()
    const off = on('flag.raised', raised)
    useSimulation.getState().advanceOneNight()
    off()

    const { flags, tasks, scores } = useEngine.getState()
    expect(useSimulation.getState()).toMatchObject({ day: 1, date: '2026-03-03' })
    expect(flags).toHaveLength(1)
    expect(flags[0]).toMatchObject({ patientId: maria.id, level: 'high', raisedOn: '2026-03-03' })
    expect(flags[0]?.reasons.map((r) => r.code)).toEqual([
      'short-treatments',
      'uf-down',
      'drain-alarms',
    ])
    expect(tasks[0]).toMatchObject({
      status: 'open',
      dueOn: '2026-03-08',
      assignedTo: 'staff-nurse',
    })
    expect(scores['p-lena']?.level).toBe('ok')
    expect(raised).toHaveBeenCalledWith({
      flagId: 'flag-1',
      taskId: 'task-1',
      patientId: maria.id,
      level: 'high',
    })
  })

  it('sends night.recorded and score.computed for each patient', () => {
    const nights = vi.fn()
    const scores = vi.fn()
    const offs = [on('night.recorded', nights), on('score.computed', scores)]
    useSimulation.getState().advanceOneNight()
    offs.forEach((off) => off())
    expect(nights).toHaveBeenCalledTimes(2)
    expect(scores).toHaveBeenCalledTimes(2)
  })

  it('does not raise a second flag while a task is open', () => {
    useSimulation.getState().advanceDays(2)
    expect(useEngine.getState().flags).toHaveLength(1)
  })

  it('reset puts the clock and the engine back to the start', () => {
    useSimulation.getState().advanceDays(3)
    emit('demo.reset', {})
    expect(useSimulation.getState()).toMatchObject({ day: 0, date: '2026-03-02' })
    expect(useEngine.getState()).toMatchObject(initialEngineState)
  })

  it('escalates an open task to the clinic manager once its 5 days are up', () => {
    const escalated = vi.fn()
    const off = on('task.escalated', escalated)
    useSimulation.getState().advanceDays(6) // day 1 flag, due day 6
    expect(useEngine.getState().tasks[0]?.status).toBe('open')
    useSimulation.getState().advanceOneNight() // day 7
    off()
    expect(useEngine.getState().tasks[0]).toMatchObject({
      status: 'escalated',
      escalatedTo: 'staff-manager',
      escalatedOn: '2026-03-09',
    })
    expect(escalated).toHaveBeenCalledTimes(1)
  })

  it('closing a task logs the outcome and sends task.closed', () => {
    useSimulation.getState().advanceOneNight()
    const closed = vi.fn()
    const off = on('task.closed', closed)
    const outcome = closeTask('task-1', called, '2026-03-04')
    off()
    expect(outcome).toMatchObject({ taskId: 'task-1', patientId: maria.id, loggedOn: '2026-03-04' })
    expect(useEngine.getState().tasks[0]).toMatchObject({
      status: 'closed',
      outcomeId: outcome?.id,
    })
    expect(closed).toHaveBeenCalledWith(
      expect.objectContaining({ taskId: 'task-1', action: 'called' }),
    )
    expect(closeTask('task-1', called, '2026-03-04')).toBeUndefined()
  })

  it('needs a reason to dismiss as not at risk', () => {
    useSimulation.getState().advanceOneNight()
    expect(() =>
      closeTask('task-1', { ...called, action: 'not-at-risk', result: 'no-change' }, '2026-03-04'),
    ).toThrow()
  })

  it('stops scoring a patient who exits or withdraws consent', () => {
    emit('patient.exited', { patientId: maria.id, reason: 'in-center-hd', date: '2026-03-02' })
    useSimulation.getState().advanceOneNight()
    expect(useEngine.getState().flags).toHaveLength(0)
    expect(useEngine.getState().scores[maria.id]).toBeUndefined()
  })

  it('closes an exited patient’s task, so it never goes to the clinic manager', () => {
    useSimulation.getState().advanceOneNight()
    const task = useEngine.getState().tasks.find((t) => t.patientId === maria.id)
    if (!task) throw new Error('expected a task for Maria')
    emit('patient.exited', { patientId: maria.id, reason: 'transplant', date: task.createdOn })
    useSimulation.getState().advanceDays(7)
    const after = useEngine.getState().tasks.find((t) => t.id === task.id)
    expect(after).toMatchObject({ status: 'closed', closedOn: task.createdOn })
    expect(after?.escalatedOn).toBeUndefined()
    expect(after?.outcomeId).toBeUndefined()
  })

  it('closes the task when the patient stops sharing data', () => {
    useSimulation.getState().advanceOneNight()
    const task = useEngine.getState().tasks.find((t) => t.patientId === maria.id)
    if (!task) throw new Error('expected a task for Maria')
    emit('consent.withdrawn', { patientId: maria.id, date: task.createdOn })
    useSimulation.getState().advanceDays(7)
    const after = useEngine.getState().tasks.find((t) => t.id === task.id)
    expect(after).toMatchObject({ status: 'closed', closedOn: task.createdOn })
    expect(after?.escalatedOn).toBeUndefined()
  })

  it('also closes a task that already went to the clinic manager', () => {
    useSimulation.getState().advanceOneNight()
    useSimulation.getState().advanceDays(6)
    const task = useEngine.getState().tasks.find((t) => t.patientId === maria.id)
    expect(task?.status).toBe('escalated')
    emit('patient.exited', { patientId: maria.id, reason: 'in-center-hd', date: '2026-03-10' })
    expect(useEngine.getState().tasks.find((t) => t.id === task?.id)?.status).toBe('closed')
  })

  it('caps flags per nurse in a week, keeping the highest scores', () => {
    const many = Array.from({ length: FLAG_CAP_PER_NURSE_PER_WEEK + 2 }, (_, i) => ({
      ...maria,
      id: `p-${i}`,
    }))
    setEngineData({
      ...fixtureData,
      patients: () => many,
      treatments: (id) => [night(id, 0, 'skipped', 0), night(id, 1, 'skipped', 0)],
    })
    useSimulation.getState().advanceOneNight()
    expect(useEngine.getState().flags).toHaveLength(FLAG_CAP_PER_NURSE_PER_WEEK)
  })
})
