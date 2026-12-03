import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Form pieces for the Log call and Not at risk forms. Every field has a visible label. */

export interface Option<T extends string> {
  value: T
  label: string
}

/** One choice from a few, as bordered tiles (the same look as Dylan's delivery windows). */
export function ChoiceGroup<T extends string>({
  legend,
  hint,
  name,
  options,
  value,
  onChange,
  error,
}: {
  legend: string
  hint?: string
  name: string
  options: Option<T>[]
  value: T | undefined
  onChange: (value: T) => void
  error?: string
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  return (
    <fieldset
      aria-describedby={cn(hint && hintId, error && errorId) || undefined}
      aria-invalid={error ? true : undefined}
      // Lets the form move focus here after a failed save.
      data-field={name}
      tabIndex={-1}
      className="outline-none"
    >
      <legend className="text-sm font-medium">{legend}</legend>
      {hint && (
        <p id={hintId} className="text-meta text-muted-foreground">
          {hint}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const on = option.value === value
          return (
            <label
              key={option.value}
              className={cn(
                'flex min-h-11 cursor-pointer items-center rounded-lg border-2 px-3 py-2 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2',
                on ? 'border-primary bg-selected font-medium' : 'border-input hover:bg-accent',
              )}
            >
              <input
                type="radio"
                name={`${id}-${name}`}
                value={option.value}
                checked={on}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          )
        })}
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </fieldset>
  )
}

/** A labeled text box. `required` only changes the label; the form checks it on save. */
export function TextField({
  label,
  hint,
  name,
  value,
  onChange,
  error,
  optional,
}: {
  label: string
  hint?: string
  name: string
  value: string
  onChange: (value: string) => void
  error?: string
  optional?: boolean
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      {hint && (
        <p id={hintId} className="text-meta text-muted-foreground">
          {hint}
        </p>
      )}
      <textarea
        id={id}
        data-field={name}
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(hint && hintId, error && errorId) || undefined}
        className={cn(
          'mt-2 block min-h-11 w-full rounded-lg border-2 bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none',
          error ? 'border-risk-high' : 'border-input',
        )}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  )
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1 text-sm font-medium text-risk-high">
      {children}
    </p>
  )
}
