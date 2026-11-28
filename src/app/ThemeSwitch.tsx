import { type ThemeChoice, useTheme } from './theme'

const options: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

/**
 * Three-way color theme control (assigned to Grace, platform). A radio group,
 * so it works with arrow keys and screen readers. Each option is 44px tall.
 */
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme()

  return (
    <fieldset className="flex items-center gap-2">
      <legend className="sr-only">Color theme</legend>
      <span aria-hidden="true" className="text-muted-foreground">
        Theme
      </span>
      <div className="inline-flex rounded-md border border-input p-0.5">
        {options.map((o) => (
          <label
            key={o.value}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-[calc(var(--radius)-2px)] px-3 text-muted-foreground hover:bg-accent hover:text-accent-foreground has-checked:bg-selected has-checked:font-medium has-checked:text-selected-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name="color-theme"
              value={o.value}
              checked={theme === o.value}
              onChange={() => setTheme(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
