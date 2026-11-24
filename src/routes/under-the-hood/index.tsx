import { createFileRoute } from '@tanstack/react-router'
import { UnderTheHoodHome } from '@/features/under-the-hood/home/UnderTheHoodHome'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/under-the-hood/')({ component: UnderTheHoodHome })
