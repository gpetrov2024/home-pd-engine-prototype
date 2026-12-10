import { CircleCheck } from 'lucide-react'
import { forwardRef } from 'react'
import { SuccessPulse } from '@/ui/motion'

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
          <p className="mt-6 flex animate-rise items-start gap-3 rounded-lg border border-risk-ok bg-risk-ok-surface px-4 py-3 text-sm">
            {/* One pulse confirms the save; it plays again for each new message. */}
            <SuccessPulse pulseKey={message} className="mt-0.5">
              <CircleCheck aria-hidden="true" strokeWidth={1.75} className="size-4 text-risk-ok" />
            </SuccessPulse>
            {message}
          </p>
        )}
      </div>
    )
  },
)
