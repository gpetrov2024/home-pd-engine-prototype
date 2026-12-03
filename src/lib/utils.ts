import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Teach tailwind-merge the theme's own sizes, or it reads `text-meta` as a color and drops it.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['meta', 'card-title', 'section', 'title', 'display'],
      shadow: ['button', 'button-hover', 'overlay'],
    },
  },
})

/** Merge Tailwind class names safely. Used by every shadcn component. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
