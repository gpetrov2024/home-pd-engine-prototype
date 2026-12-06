import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleAlert, MessageCircle, Phone, Smartphone } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { ContactPreference, MessageThread } from '@/contracts/domain'
import { MESSAGE_MAX } from '@/contracts/schemas'
import { useSimulation } from '@/engine/simulation'
import { cn } from '@/lib/utils'
import { fetchThread, markThreadRead, sendCareMessage } from '@/mocks/api'
import { Button } from '@/ui/button'
import { ErrorState, LoadingState } from '@/ui/states'
import { formatDay } from '../risk-list/header-parts'
import { firstName, preferenceText, REPLY_EMPTY, REPLY_FAILED, replyHint } from './content'
import { MESSAGE_KEYS, useMessageRefresh } from './refresh'

const PREFERENCE_ICON: Record<ContactPreference, typeof Phone> = {
  call: Phone,
  text: Smartphone,
  mypd: MessageCircle,
}

/** How the patient wants to be reached, with an icon and words (never the icon alone). */
export function PreferenceLine({ preference }: { preference: ContactPreference }) {
  const Icon = PREFERENCE_ICON[preference]
  return (
    <p className="flex items-center gap-2 text-sm">
      <Icon aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
      {preferenceText(preference)}
    </p>
  )
}

/**
 * One patient's care messages for the nurse, with a reply box (owner: Theo).
 * Opening it marks the patient's messages read. A message never closes the task
 * or stops the 5-day clock: the nurse logs "Messaged or texted" for that.
 * Sent through Azure Communication Services (simulated).
 */
export function ClinicThread({
  patientId,
  /** Show only the newest few messages, for the patient panel. */
  latest,
  headingLevel = 2,
  onTask = false,
}: {
  patientId: string
  latest?: number
  /** A screen-reader heading for the thread. null when the caller already shows one. */
  headingLevel?: 2 | 3 | null
  /** The patient has an open task, so a reply can be logged on it. */
  onTask?: boolean
}) {
  useMessageRefresh()
  const queryClient = useQueryClient()
  const thread = useQuery({
    queryKey: MESSAGE_KEYS.thread(patientId),
    queryFn: () => fetchThread(patientId),
    staleTime: 0,
  })

  const read = useMutation({
    mutationFn: () => markThreadRead(patientId),
    onSuccess: (next) => {
      queryClient.setQueryData(MESSAGE_KEYS.thread(patientId), next)
      void queryClient.invalidateQueries({ queryKey: MESSAGE_KEYS.inbox })
    },
  })
  const unread = thread.data?.messages.some((m) => !m.readByNurse) ?? false
  const { mutate: markRead, isPending: marking } = read
  useEffect(() => {
    if (unread && !marking) markRead()
  }, [unread, marking, markRead])

  if (thread.isPending) {
    return (
      <LoadingState>
        <div className="h-40 rounded-xl bg-muted" />
      </LoadingState>
    )
  }
  if (thread.isError) {
    return (
      <ErrorState title="Messages didn’t load" onRetry={() => void thread.refetch()}>
        The simulated Azure Communication Services didn’t answer. Nothing was sent or lost.
      </ErrorState>
    )
  }
  return (
    <ThreadView thread={thread.data} latest={latest} headingLevel={headingLevel} onTask={onTask} />
  )
}

function ThreadView({
  thread,
  latest,
  headingLevel,
  onTask,
}: {
  thread: MessageThread
  latest?: number
  headingLevel: 2 | 3 | null
  onTask: boolean
}) {
  const today = useSimulation((s) => s.date)
  const shown = latest ? thread.messages.slice(-latest) : thread.messages
  const hidden = thread.messages.length - shown.length
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const titleId = useId()
  const headed = headingLevel !== null

  return (
    <section aria-labelledby={headed ? titleId : undefined} className="flex flex-col gap-3">
      {headed && (
        <Heading id={titleId} className="sr-only">
          Messages with {thread.patientName}
        </Heading>
      )}
      <PreferenceLine preference={thread.preference} />
      {thread.messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No messages yet. {firstName(thread.patientName)} can message the care team from MyPD.
        </p>
      ) : (
        <>
          {hidden > 0 && (
            <p className="text-meta text-muted-foreground">
              {hidden} older {hidden === 1 ? 'message' : 'messages'} in Messages
            </p>
          )}
          <ol className="flex flex-col gap-2">
            {shown.map((m) => {
              const fromNurse = m.from === 'nurse'
              return (
                <li
                  key={m.id}
                  className={cn(
                    'flex max-w-[90%] min-w-0 flex-col gap-0.5 rounded-lg px-3 py-2',
                    fromNurse
                      ? 'self-end bg-selected text-selected-foreground'
                      : 'self-start border bg-background',
                  )}
                >
                  <p className="text-meta text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {m.authorName}
                      {m.from === 'care-partner' ? ', care partner' : ''}
                    </span>
                    {', '}
                    {m.sentOn === today ? 'today' : formatDay(m.sentOn)}
                  </p>
                  <p className="text-sm break-words whitespace-pre-line">{m.body}</p>
                </li>
              )
            })}
          </ol>
        </>
      )}
      <ReplyForm thread={thread} onTask={onTask} />
    </section>
  )
}

function ReplyForm({ thread, onTask }: { thread: MessageThread; onTask: boolean }) {
  const queryClient = useQueryClient()
  const [body, setBody] = useState('')
  const [error, setError] = useState(false)
  const [sent, setSent] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  const ids = { box: useId(), hint: useId(), error: useId() }
  const name = firstName(thread.patientName)

  const send = useMutation({
    mutationFn: (text: string) => sendCareMessage(thread.patientId, { from: 'nurse', body: text }),
    onSuccess: (next) => {
      queryClient.setQueryData(MESSAGE_KEYS.thread(thread.patientId), next)
      void queryClient.invalidateQueries({ queryKey: MESSAGE_KEYS.inbox })
      setBody('')
      setSent(true)
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setSent(false)
    if (body.trim().length === 0) {
      setError(true)
      box.current?.focus()
      return
    }
    setError(false)
    send.mutate(body)
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2 border-t pt-3">
      <label htmlFor={ids.box} className="text-sm font-medium">
        Reply to {thread.patientName}
      </label>
      <textarea
        id={ids.box}
        ref={box}
        rows={3}
        value={body}
        maxLength={MESSAGE_MAX}
        aria-describedby={[ids.hint, error ? ids.error : null].filter(Boolean).join(' ')}
        aria-invalid={error ? true : undefined}
        onChange={(e) => setBody(e.target.value)}
        className={cn(
          'min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
          error && 'border-destructive',
        )}
      />
      <p id={ids.hint} className="text-meta text-muted-foreground">
        {replyHint(thread.preference, name)}
      </p>
      {error && (
        <p id={ids.error} className="text-sm text-destructive">
          {REPLY_EMPTY}
        </p>
      )}
      <Button type="submit" variant="secondary" disabled={send.isPending} className="self-start">
        {send.isPending ? 'Sending…' : 'Send reply'}
      </Button>
      <p role="status" aria-live="polite" className="text-sm empty:hidden">
        {send.isError ? (
          <span className="flex items-start gap-2 text-destructive">
            <CircleAlert aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
            {REPLY_FAILED}
          </span>
        ) : sent ? (
          `Sent to ${name}.${onTask ? ' To count this as reaching them, log “Messaged or texted” on the task.' : ''}`
        ) : null}
      </p>
    </form>
  )
}
