import { Dialog } from 'radix-ui'
import { useRef, type ReactNode } from 'react'
import { useT } from '@/app/language'
import { Button } from '@/ui/button'

/**
 * A confirm step for a choice with a big effect (owner: Dylan). Says in plain
 * words what will change before the patient confirms. Esc, the "Keep" button
 * and a click outside all close it without changing anything.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  pending,
  error,
  fallbackFocusId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** What changes, in everyday words. */
  children: ReactNode
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  pending: boolean
  /** Shown when saving failed. Nothing changed, so the patient can try again. */
  error?: string
  /** Where focus goes on close if the button that opened it is gone (it changed after saving). */
  fallbackFocusId?: string
}) {
  const opener = useRef<HTMLElement | null>(null)
  const t = useT()
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-chrome/60" />
        <Dialog.Content
          // Start on the safe choice, so Enter alone never confirms.
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            if (document.activeElement instanceof HTMLElement)
              opener.current = document.activeElement
            document.getElementById('confirm-dialog-cancel')?.focus()
          }}
          // Back to the button that opened it, so keyboard users keep their place.
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            const back = opener.current?.isConnected
              ? opener.current
              : fallbackFocusId
                ? document.getElementById(fallbackFocusId)
                : null
            back?.focus()
          }}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-2xl bg-popover p-6 text-foreground shadow-overlay"
        >
          <Dialog.Title className="text-section font-semibold text-balance">{title}</Dialog.Title>
          <Dialog.Description asChild>
            <div className="flex flex-col gap-3 text-base">{children}</div>
          </Dialog.Description>
          {error && (
            <p role="alert" className="text-base font-medium text-risk-high">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Dialog.Close asChild>
              <Button id="confirm-dialog-cancel" variant="secondary" size="lg" disabled={pending}>
                {cancelLabel}
              </Button>
            </Dialog.Close>
            <Button variant="destructive" size="lg" onClick={onConfirm} disabled={pending}>
              {pending ? t('Saving…', 'Guardando…') : confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
