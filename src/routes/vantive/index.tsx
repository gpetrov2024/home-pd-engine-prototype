import { createFileRoute } from '@tanstack/react-router'
import { VantiveHome } from '@/features/vantive/home/VantiveHome'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/vantive/')({ component: VantiveHome })
