import { beforeEach, describe, expect, it } from 'vitest'
import { OrderSchema, SupplyForecastSchema } from '@/contracts/schemas'
import { emit } from '@/engine/events'
import {
  currentSupply,
  deliveryWindows,
  pendingReorder,
  placeReorder,
  suggestedReorder,
} from '../shared/server'
import { itemName, orderLine, windowLong } from './content'

beforeEach(() => emit('demo.reset', {}))

describe('supplies and one-tap reorder', () => {
  it('sizes the suggested reorder from the prescription', () => {
    expect(suggestedReorder('p-jamal').map((l) => l.quantity)).toEqual([90, 30, 30])
  })

  it('offers the next 3 days, morning or afternoon', () => {
    const windows = deliveryWindows('2026-03-02')
    expect(windows).toHaveLength(6)
    expect(windows[0]).toEqual({ date: '2026-03-03', slot: 'morning' })
  })

  it('a placed reorder books the delivery, stops the suggestion, then adds supplies', () => {
    expect(currentSupply('p-jamal', '2026-03-03')).toMatchObject({
      daysLeft: 4,
      reorderSuggested: true,
    })
    const order = placeReorder('p-jamal', { date: '2026-03-05', slot: 'morning' }, '2026-03-03')
    expect(OrderSchema.parse(order)).toMatchObject({ kind: 'reorder', status: 'placed' })

    const waiting = currentSupply('p-jamal', '2026-03-03')
    expect(SupplyForecastSchema.parse(waiting)).toMatchObject({
      reorderSuggested: false,
      nextDeliveryOn: '2026-03-05',
    })
    expect(pendingReorder('p-jamal', '2026-03-03')?.id).toBe(order?.id)

    // After the delivery day, 30 more days of supplies and nothing pending.
    expect(currentSupply('p-jamal', '2026-03-05')?.daysLeft).toBe(2 + 30)
    expect(pendingReorder('p-jamal', '2026-03-05')).toBeUndefined()
  })

  it('writes units in words', () => {
    expect(itemName('Solution bags, 5 L')).toBe('solution bags (5 L)')
    expect(orderLine({ sku: 's', name: 'Drain bags', unit: 'bag', quantity: 30 })).toBe(
      '30 drain bags',
    )
    expect(windowLong({ date: '2026-03-03', slot: 'morning' })).toBe(
      'Tuesday, March 3, in the morning',
    )
  })
})
