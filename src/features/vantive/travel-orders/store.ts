import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Id, IsoDate } from '@/contracts/domain'
import { on } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'

/**
 * GLOBAL TRAVEL CLUB INBOX (simulated, owner: Davin)
 *
 * What the simulated Travel Club remembers about each incoming travel order:
 * when it arrived, whether the nurse approved the trip, and whether the
 * specialist sent it. The trip and the order themselves stay with MyPD and are
 * read through its API (GET /api/trips/:id and /api/orders/:id).
 *
 * Only this module's mock handlers read and write this. Kept in sessionStorage
 * so it survives "Switch account", and cleared on 'demo.reset'.
 */
export interface InboxEntry {
  orderId: Id
  tripId: Id
  patientId: Id
  receivedOn: IsoDate
  approvedBy?: Id
  approvedOn?: IsoDate
  sentOn?: IsoDate
  /** Quantities the specialist sent, by SKU, if they changed any. */
  sentQuantities?: Record<string, number>
}

interface TravelClubState {
  inbox: InboxEntry[]
  /** When the ?state=sample order was sent, so its confirmation stays after a refresh. */
  sampleSentOn?: IsoDate
}

const initial: TravelClubState = { inbox: [] }

export const useTravelClub = create<TravelClubState>()(
  persist(() => initial, {
    name: 'pd-demo-travel-club',
    storage: createJSONStorage(() => sessionStorage),
  }),
)

const today = () => useSimulation.getState().date

on('trip.requested', ({ tripId, patientId, orderId }) => {
  useTravelClub.setState((s) =>
    s.inbox.some((e) => e.orderId === orderId)
      ? s
      : { inbox: [...s.inbox, { orderId, tripId, patientId, receivedOn: today() }] },
  )
})

on('trip.approved', ({ tripId, approvedBy }) => {
  useTravelClub.setState((s) => ({
    inbox: s.inbox.map((e) =>
      e.tripId === tripId ? { ...e, approvedBy, approvedOn: today() } : e,
    ),
  }))
})

on('demo.reset', () => useTravelClub.setState(initial, true))

export function findEntry(orderId: Id): InboxEntry | undefined {
  return useTravelClub.getState().inbox.find((e) => e.orderId === orderId)
}

export function markSent(orderId: Id, date: IsoDate, quantities: Record<string, number>): void {
  useTravelClub.setState((s) => ({
    inbox: s.inbox.map((e) =>
      e.orderId === orderId ? { ...e, sentOn: date, sentQuantities: quantities } : e,
    ),
  }))
}

export function markSampleSent(date: IsoDate): void {
  useTravelClub.setState({ sampleSentOn: date })
}
