import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { on } from '@/engine/events'
import { fetchUnread } from '@/mocks/api'

const UNREAD_KEY = ['nav', 'clinic-unread'] as const

/**
 * Unread care messages beside "Messages" in the clinic nav, so a message from a
 * patient with no open task still gets noticed. Words, not a bare dot.
 */
export function UnreadMessagesCount() {
  const queryClient = useQueryClient()
  const unread = useQuery({ queryKey: UNREAD_KEY, queryFn: fetchUnread })
  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries({ queryKey: UNREAD_KEY })
    const offs = (['message.sent', 'message.read', 'demo.reset'] as const).map((name) =>
      on(name, refresh),
    )
    return () => offs.forEach((off) => off())
  }, [queryClient])

  const total = Object.values(unread.data ?? {}).reduce((sum, n) => sum + n, 0)
  if (total === 0) return null
  return (
    <span className="ml-auto shrink-0 rounded-sm border bg-background px-1.5 text-meta font-semibold text-foreground tabular-nums">
      {total}
      <span className="sr-only"> unread</span>
    </span>
  )
}
