import { CircleCheck } from 'lucide-react'
import { forwardRef } from 'react'

/**
 * The confirmation after a call is logged or a flag dismissed. The status
 * region is always on the page, so screen readers hear the message once
 * when it appears. It takes focus, since the button that saved is gone.
 */
export const SavedConfirmation = forwardRef<HTMLDivElement, { message: string | null }>(
  function SavedConfirmation({ message }, ref) {
    return (
      <div role="status" ref={ref} tabIndex={-1} className="outline-none">
        {message && (
          <p className="mt-6 flex items-start gap-3 rounded-lg border border-risk-ok bg-risk-ok-surface px-4 py-3 text-sm">
            <CircleCheck
              aria-hidden="true"
              strokeWidth={1.75}
              className="mt-0.5 size-4 shrink-0 text-risk-ok"
            />
            {message}
          </p>
        )}
      </div>
    )
  },
)
