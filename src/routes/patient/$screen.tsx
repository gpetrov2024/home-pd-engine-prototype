import { createFileRoute } from '@tanstack/react-router'
import { ComingLater } from '@/features/patient/coming-later/ComingLater'

// Any MyPD screen not built yet. Built screens get their own route file, which wins.
export const Route = createFileRoute('/patient/$screen')({ component: ComingLater })
