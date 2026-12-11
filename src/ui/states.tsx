import { useT } from '@/app/language'
import { Button } from '@/ui/button'

/** Skeleton blocks shaped like content. Pass `lines`, or children to replace the default blocks. */
function LoadingState({ lines = 3, children }: { lines?: number; children?: React.ReactNode }) {
  const t = useT()
  return (
    <div role="status" aria-live="polite" aria-busy="true" data-slot="loading-state">
      <span className="sr-only">{t('Loading…', 'Cargando…')}</span>
      <div aria-hidden="true" className="flex flex-col gap-3">
        {children ??
          Array.from({ length: lines }, (_, i) => (
            <div
              key={i}
              className={`h-4 rounded-lg bg-muted ${i === lines - 1 ? 'w-2/3' : 'w-full'}`}
            />
          ))}
      </div>
    </div>
  )
}

/** Says what will appear here and when. */
function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    // Optical centre: a touch more space below than above, since the cap height sits high.
    <div data-slot="empty-state" className="rounded-xl border border-border bg-card px-6 pt-6 pb-7">
      <h2 className="text-card-title font-semibold">{title}</h2>
      {children && <p className="measure mt-1 text-sm text-muted-foreground">{children}</p>}
    </div>
  )
}

/** Says what went wrong and offers a retry. */
function ErrorState({
  title,
  children,
  onRetry,
}: {
  title: string
  children?: React.ReactNode
  onRetry: () => void
}) {
  const t = useT()
  return (
    <div
      role="alert"
      data-slot="error-state"
      className="flex flex-col items-start gap-3 rounded-lg border border-risk-high bg-risk-high-surface p-6"
    >
      <h2 className="text-card-title font-semibold text-risk-high">{title}</h2>
      {children && <p className="text-sm text-foreground">{children}</p>}
      <Button variant="secondary" onClick={onRetry}>
        {t('Try again', 'Intentar de nuevo')}
      </Button>
    </div>
  )
}

export { LoadingState, EmptyState, ErrorState }
