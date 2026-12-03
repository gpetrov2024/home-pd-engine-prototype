import type { Id, Treatment, TreatmentStatus } from '@/contracts/domain'
import { dateToDay, dayToDate } from './dates'
import { faker } from './faker'
import { patientId, pdStartDay, previousPrescriptions, type PersonaKey, patients } from './people'

/**
 * EACH PERSONA'S NIGHTS ON THE CYCLER (owner: Dylan)
 *
 * The story nights (short, skipped, alarms, fluid removal drops) are written
 * out by hand, so the flag each persona gets never depends on chance. Faker only
 * adds up to ±20 mL of noise to steady nights.
 *
 * Nights run from the start of PD (or 60 nights back, whichever is later) to
 * LAST_SEED_DAY. Nights after today stay hidden until the clock reaches them.
 *
 * The engine first scores everyone on day 1, looking at nights -5 to 1.
 */

const HISTORY_NIGHTS = 60
/** How far the presenter can move forward and still get new nights. */
export const LAST_SEED_DAY = 14

const SHORT_MINUTES = 380

/** One hand-written night: [day, status, fluid removal mL, drain alarms, other alarms]. */
type Night = [day: number, status: TreatmentStatus, ufMl: number, drain?: number, other?: number]

interface Script {
  /** Fluid removal on a steady night, before noise. */
  steadyUfMl: number
  /** Hand-written nights. Any day not listed is a steady, complete night. */
  nights: Night[]
  /** Overrides steadyUfMl for a range of days (a slow trend). */
  trend?: (day: number) => number | undefined
}

/** A run of hand-written complete nights, e.g. a recovery after the nurse's call. */
function run(from: number, to: number, uf: (day: number) => number): Night[] {
  return Array.from({ length: to - from + 1 }, (_, i) => [from + i, 'complete', uf(from + i)])
}

const scripts: Record<PersonaKey, Script> = {
  // Week 3. Steady first two weeks, then 3 short nights, fluid removal down
  // about 20% and drain alarms rising. No skipped nights. Recovers after the call.
  maria: {
    steadyUfMl: 900,
    nights: [
      [-6, 'complete', 880],
      [-5, 'short', 700, 1],
      [-4, 'complete', 740],
      [-3, 'complete', 730, 1],
      [-2, 'short', 690, 1],
      [-1, 'complete', 720],
      [0, 'complete', 700, 1],
      [1, 'short', 680, 2],
      ...run(2, LAST_SEED_DAY, (d) => Math.min(880, 720 + d * 15)),
    ],
  },
  // 14 months, steady. 2 skipped nights and rising drain alarms in the last week.
  robert: {
    steadyUfMl: 950,
    nights: [
      [-5, 'complete', 950],
      [-4, 'complete', 940, 1],
      [-3, 'skipped', 0],
      [-2, 'complete', 930, 1],
      [-1, 'complete', 950, 1],
      [0, 'skipped', 0],
      [1, 'complete', 940, 2],
    ],
  },
  // 8 months. 1 skipped night when her supplies ran low (see supplies.ts).
  ana: {
    steadyUfMl: 900,
    nights: [[-2, 'skipped', 0]],
  },
  // 2 years. No skipped nights, but fluid removal sliding slowly over 4 weeks.
  tom: {
    steadyUfMl: 950,
    trend: (d) => {
      if (d < -25) return undefined
      if (d <= -12) return Math.round(950 - (d + 25) * 9) // 950 down to about 830
      if (d <= -6) return 820 - (d + 11) * 10 // 820 down to 770
      return 690
    },
    nights: [],
  },
  // Day 27. 3 complete weeks, then 2 skipped nights this week. No alarm pattern.
  omar: {
    steadyUfMl: 900,
    nights: [
      [-1, 'skipped', 0],
      [1, 'skipped', 0],
    ],
  },
  // Day 42. Prescription changed on demo day -7, cycler alarms up since then.
  // They settle once the presenter moves a few nights forward.
  dev: {
    steadyUfMl: 900,
    nights: [
      [-7, 'complete', 880, 0, 1],
      [-6, 'complete', 870, 0, 1],
      [-5, 'complete', 880, 0, 1],
      [-4, 'complete', 860, 0, 2],
      [-3, 'complete', 870, 0, 1],
      [-2, 'complete', 880],
      [-1, 'complete', 870, 0, 1],
      [0, 'complete', 880],
      [1, 'complete', 870, 0, 1],
    ],
  },
  // Day 8. Everything complete and steady.
  lena: { steadyUfMl: 900, nights: [] },
  // Day 63. Treatments complete so far. The risk is supplies (see supplies.ts).
  jamal: { steadyUfMl: 900, nights: [] },
  // Day 85. Steady since the start.
  ben: { steadyUfMl: 900, nights: [] },
}

function prescriptionIdFor(id: Id, day: number): Id {
  const current = patients.find((p) => p.id === id)?.prescription
  if (!current) throw new Error(`No patient ${id}`)
  if (day >= dateToDay(current.effectiveFrom)) return current.id
  const old = previousPrescriptions.find((rx) => rx.patientId === id)
  return old?.id ?? current.id
}

function buildNights(key: PersonaKey): Treatment[] {
  const id = patientId(key)
  const script = scripts[key]
  const byDay = new Map(script.nights.map((n) => [n[0], n]))
  const first = Math.max(pdStartDay[key], -HISTORY_NIGHTS)
  const nights: Treatment[] = []

  for (let day = first; day <= LAST_SEED_DAY; day++) {
    const written = byDay.get(day)
    // Draw noise for every night, written or not, so editing one story night
    // never shifts the noise on the others.
    const noise = faker.number.int({ min: -20, max: 20 })
    const [, status, ufMl, drain = 0, other = 0] = written ?? [
      day,
      'complete',
      (script.trend?.(day) ?? script.steadyUfMl) + noise,
    ]
    nights.push({
      id: `t-${key}-${day}`,
      patientId: id,
      date: dayToDate(day),
      status,
      prescriptionId: prescriptionIdFor(id, day),
      plannedMinutes: 540,
      actualMinutes: status === 'complete' ? 540 : status === 'short' ? SHORT_MINUTES : 0,
      ufMl: status === 'skipped' ? 0 : ufMl,
      drainAlarms: drain,
      otherAlarms: other,
    })
  }
  return nights
}

const keys = Object.keys(scripts) as PersonaKey[]

/** Every persona's nights, by patient id. */
export const treatmentsByPatient: Record<Id, Treatment[]> = Object.fromEntries(
  keys.map((key) => [patientId(key), buildNights(key)]),
)
