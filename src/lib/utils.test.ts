import { expect, it } from 'vitest'
import { cn } from './utils'

it('keeps theme text sizes next to text colors', () => {
  expect(cn('text-meta', 'text-risk-high')).toBe('text-meta text-risk-high')
  expect(cn('text-sm', 'text-title')).toBe('text-title')
  expect(cn('shadow-button', 'shadow-none')).toBe('shadow-none')
})
