import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Treatment } from '@/contracts/domain'
import { NightsChart } from './NightsChart'

const night = (day: number): Treatment => ({
  id: `n-${day}`,
  patientId: 'p-dev',
  date: `2026-02-${String(day).padStart(2, '0')}`,
  status: 'complete',
  prescriptionId: 'rx',
  plannedMinutes: 540,
  actualMinutes: 540,
  ufMl: 900,
  drainAlarms: 0,
  otherAlarms: 0,
})
const nights = Array.from({ length: 14 }, (_, i) => night(i + 10))

describe('nights chart and the baseline reset (J1-X-b)', () => {
  it('marks the first night on a new prescription and says so in words', () => {
    render(<NightsChart nights={nights} changedOn="2026-02-17" />)
    expect(
      screen.getByText(/The solid line marks the new prescription, from Feb 17/),
    ).toBeInTheDocument()
  })

  it('leaves the mark out when the change is before the nights shown', () => {
    render(<NightsChart nights={nights} changedOn="2026-01-02" />)
    expect(screen.queryByText(/new prescription/)).toBeNull()
  })
})
