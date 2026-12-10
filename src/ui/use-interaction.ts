import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * INTERACTION HOOKS (Grace, platform): debounce, hover intent and rubber band.
 */

/** The value, once it has stopped changing for `ms`. For search-as-you-type. */
export function useDebouncedValue<T>(value: T, ms = 150): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), ms)
    return () => window.clearTimeout(id)
  }, [value, ms])
  return settled
}

/**
 * Hover intent: calls `onIntent` only when the pointer rests on the element for
 * `delay` ms, so sweeping the mouse across a list doesn't fire for every row.
 * Focus counts at once, since a keyboard user has already chosen.
 */
export function useHoverIntent(onIntent: () => void, delay = 120) {
  const timer = useRef<number | undefined>(undefined)
  const cancel = useCallback(() => window.clearTimeout(timer.current), [])
  useEffect(() => cancel, [cancel])
  return {
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      cancel()
      timer.current = window.setTimeout(onIntent, delay)
    },
    onPointerLeave: cancel,
    onFocus: onIntent,
  }
}

/**
 * Rubber band: a horizontal scroller that stretches past its edge with
 * resistance, then springs back. Native scrolling still does the work; this
 * only adds the stretch when there is nothing left to scroll, on wheel and on
 * touch. Returns a ref for the scroll container; its first child moves.
 */
export function useRubberBand<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const target = () => el.firstElementChild as HTMLElement | null
    let offset = 0
    let release: number | undefined
    let touchX: number | null = null

    // Apple's curve: the further you pull, the less it moves. Never past a third of the width.
    const resist = (d: number) => {
      const w = el.clientWidth
      return Math.sign(d) * (1 - 1 / ((Math.abs(d) * 0.55) / w + 1)) * w * 0.33
    }
    const set = (px: number, animate: boolean) => {
      const t = target()
      if (!t) return
      t.style.transition = animate ? 'transform 480ms cubic-bezier(0.23, 1, 0.32, 1)' : 'none'
      t.style.transform = px === 0 ? '' : `translateX(${px}px)`
    }
    const atStart = () => el.scrollLeft <= 0
    const atEnd = () => el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
    const springBack = () => {
      offset = 0
      set(0, true)
    }
    const pull = (delta: number) => {
      // delta > 0 means content is pulled right (past the start edge).
      if ((delta > 0 && atStart()) || (delta < 0 && atEnd()) || offset !== 0) {
        offset += delta
        if ((offset > 0 && !atStart()) || (offset < 0 && !atEnd())) offset = 0
        set(resist(offset), false)
        return true
      }
      return false
    }

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      if (pull(-e.deltaX)) {
        e.preventDefault()
        window.clearTimeout(release)
        release = window.setTimeout(springBack, 90)
      }
    }
    const onTouchStart = (e: TouchEvent) => {
      touchX = e.touches[0]?.clientX ?? null
    }
    const onTouchMove = (e: TouchEvent) => {
      const x = e.touches[0]?.clientX
      if (touchX === null || x === undefined) return
      const delta = x - touchX
      touchX = x
      pull(delta)
    }
    const onTouchEnd = () => {
      touchX = null
      springBack()
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: true })
    el.addEventListener('touchend', onTouchEnd)
    el.addEventListener('touchcancel', onTouchEnd)
    return () => {
      window.clearTimeout(release)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [])

  return ref
}
