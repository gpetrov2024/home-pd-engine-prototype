import { useQuery } from '@tanstack/react-query'
import { Breadcrumb } from '@/ui/breadcrumb'
import { getRouteApi, Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useSimulation } from '@/engine/simulation'
import { cn } from '@/lib/utils'
import { fetchInbox, type MessageInbox } from '@/mocks/api'
import { EmptyState, ErrorState, LoadingState } from '@/ui/states'
import { formatDay } from '../risk-list/header-parts'
import { NURSE_ID } from '../risk-list/staff'
import { ClinicThread, PreferenceLine } from './ClinicThread'
import { MESSAGE_KEYS, useMessageRefresh } from './refresh'

const route = getRouteApi('/clinic/messages')

/**
 * CLINIC MESSAGES (owner: Theo). Answers "Who has written to me, and what do
 * they need?"
 *
 * Every patient on the nurse's caseload who has messaged, flagged or not, so a
 * message from someone without an open task still reaches a person. Unread
 * first. Sent through Azure Communication Services (simulated).
 *
 * 1024px and up: threads on the left, the open thread on the right. Below:
 * the list, and a chosen thread replaces it with a way back.
 */
export function MessagesInbox() {
  useMessageRefresh()
  const { patient: selectedId, state: preview } = route.useSearch()
  const inbox = useQuery({
    queryKey: [...MESSAGE_KEYS.inbox, preview],
    queryFn: () => fetchInbox(NURSE_ID, preview),
    staleTime: 0,
    // A preview shows its state straight away instead of retrying.
    retry: preview ? false : undefined,
  })

  const threads = inbox.data?.threads ?? []
  const selected = threads.find((t) => t.patientId === selectedId)

  return (
    <section className="mx-auto flex w-full max-w-344 flex-col gap-6 px-4 py-6 md:px-8">
      <header className="flex flex-col gap-1">
        <Breadcrumb
          className="mb-2"
          items={[{ label: 'Clinic', to: '/clinic' }, { label: 'Messages' }]}
        />
        <h1 className="text-title font-semibold text-balance">Messages</h1>
        <p className="text-sm text-muted-foreground">
          From patients and care partners who can’t talk on the phone. Through Azure Communication
          Services (simulated)
        </p>
      </header>

      {inbox.isPending ? (
        <LoadingState>
          <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <div className="h-64 rounded-xl bg-muted" />
            <div className="h-64 rounded-xl bg-muted" />
          </div>
        </LoadingState>
      ) : inbox.isError ? (
        <ErrorState title="Messages didn’t load" onRetry={() => void inbox.refetch()}>
          The simulated Azure Communication Services didn’t answer. Nothing was sent or lost.
        </ErrorState>
      ) : threads.length === 0 ? (
        <EmptyState title="No messages yet">
          When a patient or care partner writes from MyPD, their message shows here.
        </EmptyState>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div className={cn(selected && 'hidden lg:block')}>
            <ThreadList threads={threads} selectedId={selected?.patientId} />
          </div>
          {selected ? (
            <div className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-5">
              <Link
                to="/clinic/messages"
                search={{}}
                className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start rounded-md font-control text-sm font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              >
                <ChevronLeft aria-hidden="true" strokeWidth={1.75} className="size-4" />
                All messages
              </Link>
              <h2 className="text-section font-semibold break-words">{selected.patientName}</h2>
              <ClinicThread
                key={selected.patientId}
                patientId={selected.patientId}
                headingLevel={3}
              />
            </div>
          ) : (
            <p className="hidden rounded-xl border border-dashed p-6 text-sm text-muted-foreground lg:block">
              Choose a patient to read and reply.
            </p>
          )}
        </div>
      )}
    </section>
  )
}

function ThreadList({
  threads,
  selectedId,
}: {
  threads: MessageInbox['threads']
  selectedId?: string
}) {
  const today = useSimulation((s) => s.date)
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {threads.map((t) => {
        const selected = t.patientId === selectedId
        return (
          <li key={t.patientId}>
            <Link
              to="/clinic/messages"
              search={{ patient: t.patientId }}
              aria-current={selected ? 'true' : undefined}
              className={cn(
                'flex min-h-11 flex-col gap-1 px-4 py-3 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                selected && 'bg-selected text-selected-foreground hover:bg-selected',
              )}
            >
              <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span
                  className={cn(
                    'text-sm break-words',
                    t.unread > 0 ? 'font-semibold' : 'font-medium',
                  )}
                >
                  {t.patientName}
                </span>
                <span className="text-meta text-muted-foreground">
                  {t.last.sentOn === today ? 'Today' : formatDay(t.last.sentOn)}
                </span>
              </span>
              <span className="line-clamp-2 text-sm text-muted-foreground">
                {t.last.from === 'nurse' ? 'You: ' : ''}
                {t.last.body}
              </span>
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <PreferenceLine preference={t.preference} />
                {t.unread > 0 && (
                  <span className="text-sm font-medium text-primary">{t.unread} new</span>
                )}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
