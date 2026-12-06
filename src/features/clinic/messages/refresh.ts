import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { EventName } from '@/contracts/events'
import { on } from '@/engine/events'

/** Query keys for care messages on the clinic side. */
export const MESSAGE_KEYS = {
  inbox: ['clinic-inbox'] as const,
  thread: (patientId: string) => ['acs-thread', patientId] as const,
}

const REFRESH_ON: EventName[] = [
  'message.sent',
  'message.read',
  'contactPreference.changed',
  'demo.reset',
]

/** Refetches the inbox and threads when a message is sent or read anywhere. */
export function useMessageRefresh(): void {
  const queryClient = useQueryClient()
  useEffect(() => {
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: MESSAGE_KEYS.inbox })
      void queryClient.invalidateQueries({ queryKey: ['acs-thread'] })
    }
    const offs = REFRESH_ON.map((name) => on(name, refresh))
    return () => offs.forEach((off) => off())
  }, [queryClient])
}
