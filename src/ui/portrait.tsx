import { UserRound } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * PORTRAIT (assigned to Grace, platform)
 *
 * A demo persona's photo, round. The photos are made up (AI-generated people,
 * not real patients or staff) and live in src/assets/portraits/, one file per
 * persona, named from the display name: "Maria G." is maria-g.jpg,
 * "T. Tharitimanont" is t-tharitimanont.jpg. A persona with no file, or a
 * photo that fails to load, shows a person icon instead, so nothing breaks
 * while photos are added.
 *
 * The photo is decorative: the person's name is always written beside it or in
 * the control's label, so the image has empty alt text and is never read twice.
 */

const FILES = import.meta.glob<string>('../assets/portraits/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
})

const BY_SLUG = new Map(
  Object.entries(FILES).map(([path, url]) => [
    path.replace(/^.*\//, '').replace(/\.\w+$/, ''),
    url,
  ]),
)

/** "Maria G." → "maria-g", "J. Burnham" → "j-burnham". */
function portraitSlug(name: string): string {
  return name.toLowerCase().replace(/[.’']/g, '').trim().replace(/\s+/g, '-')
}

/** The photo's URL for a persona's display name, if one has been added. */
function portraitUrl(name: string): string | undefined {
  return BY_SLUG.get(portraitSlug(name))
}

const SIZE = {
  sm: 'size-8',
  md: 'size-11',
  lg: 'size-16',
} as const

export function Portrait({
  name,
  size = 'md',
  className,
}: {
  /** The persona's display name, as the screen shows it. */
  name: string
  size?: keyof typeof SIZE
  className?: string
}) {
  const url = portraitUrl(name)
  const [failed, setFailed] = useState<string | null>(null)
  const show = url !== undefined && failed !== url

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-muted-foreground',
        SIZE[size],
        className,
      )}
    >
      {show ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(url)}
          className="size-full object-cover"
        />
      ) : (
        <UserRound strokeWidth={1.75} className="size-1/2" />
      )}
    </span>
  )
}
