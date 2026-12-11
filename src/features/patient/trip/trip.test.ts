import { beforeEach, describe, expect, it } from 'vitest'
import { emit } from '@/engine/events'
import { homeAddresses, patients } from '@/mocks/seed'
import { findOrder, findTrip, requestTrip, tripSupplies, tripsFor } from '../shared/server'
import { checkDates, nightsBetween, parseTripDate } from './content'

const today = '2026-03-02'

describe('parseTripDate', () => {
  it.each([
    ['2026-07-10', '2026-07-10'],
    ['7/10', '2026-07-10'],
    ['7/10/27', '2027-07-10'],
    ['July 10', '2026-07-10'],
    ['Jul 10, 2026', '2026-07-10'],
    ['10 July', '2026-07-10'],
    ['July 10th', '2026-07-10'],
    ['Feb 1', '2027-02-01'],
    ['Sept 3', '2026-09-03'],
  ])('reads %s', (input, expected) => {
    expect(parseTripDate(input, today)).toBe(expected)
  })

  it.each(['', 'soon', '2/30', '13/1', 'Julember 4'])('rejects %s', (input) => {
    expect(parseTripDate(input, today)).toBeNull()
  })
})

describe('checkDates', () => {
  it('accepts a trip with enough notice', () => {
    expect(checkDates('2026-07-10', '2026-07-17', today)).toEqual({})
  })
  it('asks for both dates', () => {
    const e = checkDates(null, null, today)
    expect(e.departOn).toBeDefined()
    expect(e.returnOn).toBeDefined()
  })
  it('needs 14 days of notice', () => {
    expect(checkDates('2026-03-10', '2026-03-14', today).departOn).toMatch(/14 days/)
  })
  it('needs the return after the departure', () => {
    expect(checkDates('2026-07-10', '2026-07-10', today).returnOn).toMatch(/after/)
  })
  it('caps a trip at 30 nights', () => {
    expect(checkDates('2026-07-01', '2026-08-15', today).returnOn).toMatch(/30 nights/)
  })
})

describe('trip requests', () => {
  beforeEach(() => emit('demo.reset', {}))

  it('sizes supplies from the prescription with 2 spare nights', () => {
    const maria = patients.find((p) => p.id === 'p-maria')!
    const lines = tripSupplies('p-maria', 7)
    expect(lines[0]?.quantity).toBe(9 * maria.prescription.bagsPerNight)
    expect(lines[1]?.quantity).toBe(9)
  })

  it('creates a trip and a travel order to the destination', () => {
    const destination = homeAddresses['p-ana']!
    const { trip, order } = requestTrip({
      patientId: 'p-maria',
      label: 'Visiting my sister',
      destination,
      departOn: '2026-07-10',
      returnOn: '2026-07-17',
      nights: nightsBetween('2026-07-10', '2026-07-17'),
      placedOn: today,
    })
    expect(trip.status).toBe('requested')
    expect(order.kind).toBe('travel')
    expect(order.tripId).toBe(trip.id)
    expect(order.deliverTo).toEqual(destination)
    expect(order.deliveryWindow.date).toBe('2026-07-10')
    expect(findTrip(trip.id)).toEqual(trip)
    expect(findOrder(order.id)).toEqual(order)
    expect(tripsFor('p-maria')).toHaveLength(1)
  })

  it('shows the trip as approved once the nurse approves it', () => {
    const { trip } = requestTrip({
      patientId: 'p-maria',
      label: 'Visiting my sister',
      destination: homeAddresses['p-maria']!,
      departOn: '2026-07-10',
      returnOn: '2026-07-17',
      nights: 7,
      placedOn: today,
    })
    emit('trip.approved', { tripId: trip.id, patientId: 'p-maria', approvedBy: 'staff-nurse' })
    expect(findTrip(trip.id)).toMatchObject({ status: 'approved', airlineLetterReady: true })
  })

  it('clears trips on demo reset', () => {
    requestTrip({
      patientId: 'p-maria',
      label: 'x',
      destination: homeAddresses['p-maria']!,
      departOn: '2026-07-10',
      returnOn: '2026-07-12',
      nights: 2,
      placedOn: today,
    })
    emit('demo.reset', {})
    expect(tripsFor('p-maria')).toHaveLength(0)
  })
})

describe('trip dates in Spanish', () => {
  it.each([
    ['10 de julio', '2026-07-10'],
    ['10 de julio de 2026', '2026-07-10'],
    ['10 jul', '2026-07-10'],
    ['3 de marzo de 2027', '2027-03-03'],
    ['1 de setiembre', '2026-09-01'],
    ['5 de enero', '2027-01-05'],
  ])('reads %s', (input, expected) => {
    expect(parseTripDate(input, today)).toBe(expected)
  })

  it('says what is wrong in Spanish', () => {
    expect(checkDates(null, null, today, 'es')).toEqual({
      departOn: 'Escriba el día en que sale, por ejemplo 10 de julio.',
      returnOn: 'Escriba el día en que regresa, por ejemplo 17 de julio.',
    })
  })
})
