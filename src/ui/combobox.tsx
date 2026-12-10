import { Search } from 'lucide-react'
import { useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useDebouncedValue } from './use-interaction'

/**
 * COMBOBOX (Grace, platform). An ARIA 1.2 editable combobox with a list popup:
 * type to narrow, arrow keys to move, Enter to choose, Escape to close.
 * Filtering waits 150ms after the last key (debounce), so the list doesn't
 * flicker on every letter. The list opens from the field (origin-aware).
 */
export function Combobox<T>({
  label,
  items,
  getKey,
  getText,
  renderItem,
  onSelect,
  placeholder,
  emptyText = 'No matches',
  className,
}: {
  label: string
  items: T[]
  getKey: (item: T) => string
  /** The text matched against what the person types. */
  getText: (item: T) => string
  renderItem: (item: T) => ReactNode
  onSelect: (item: T) => void
  placeholder?: string
  emptyText?: string
  className?: string
}) {
  const id = useId()
  const listId = `${id}-list`
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const settled = useDebouncedValue(query, 150)

  const matches = useMemo(() => {
    const q = settled.trim().toLowerCase()
    const found = q ? items.filter((item) => getText(item).toLowerCase().includes(q)) : items
    return found.slice(0, 8)
  }, [items, settled, getText])

  const choose = (item: T | undefined) => {
    if (!item) return
    onSelect(item)
    setQuery('')
    setOpen(false)
    input.current?.blur()
  }
  const optionId = (i: number) => `${id}-opt-${i}`
  const expanded = open && query.length > 0

  return (
    <div className={cn('relative', className)}>
      <label htmlFor={`${id}-input`} className="sr-only">
        {label}
      </label>
      <div className="flex h-11 items-center gap-2 rounded-full border border-input bg-background px-4 transition-[border-color,box-shadow] duration-160 ease-brand focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
        <Search
          aria-hidden="true"
          strokeWidth={1.75}
          className="size-4 shrink-0 text-muted-foreground"
        />
        <input
          ref={input}
          id={`${id}-input`}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded && matches[active] ? optionId(active) : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setOpen(true)
              setActive((a) => Math.min(a + 1, matches.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            } else if (e.key === 'Enter' && expanded) {
              e.preventDefault()
              choose(matches[active])
            } else if (e.key === 'Escape') {
              if (expanded) e.preventDefault()
              setOpen(false)
              if (!expanded) setQuery('')
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-50 mt-2 max-h-80 origin-top animate-in overflow-y-auto overscroll-contain rounded-xl border bg-popover p-1 text-popover-foreground shadow-overlay fade-in-0 zoom-in-95 duration-200"
      >
        {matches.length === 0 ? (
          <li role="presentation" className="px-3 py-3 text-sm text-muted-foreground">
            {settled === query ? emptyText : 'Searching…'}
          </li>
        ) : (
          matches.map((item, i) => (
            <li
              key={getKey(item)}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => choose(item)}
              onPointerMove={() => setActive(i)}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm aria-selected:bg-accent"
            >
              {renderItem(item)}
            </li>
          ))
        )}
      </ul>
    </div>
  )
}
