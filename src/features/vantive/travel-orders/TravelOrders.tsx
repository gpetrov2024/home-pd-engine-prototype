import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2, Circle, CircleDot, Clock, House } from 'lucide-react'
import { on } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { cn } from '@/lib/utils'
import { Button } from '@/ui/button'
import { EmptyState, ErrorState, LoadingState } from '@/ui/states'
import { fetchOrders, sendOrder, type ConsoleOrder, type OrdersPreview } from './api'
import {
  content,
  formatAddress,
  formatDay,
  formatNights,
  formatTrip,
  formatWindow,
  KIND_FILTERS,
  orderTitle,
  queueStatus,
  STAGE_LABEL,
  stageOf,
  trackingSteps,
  whyThisMany,
} from './content'

/**
 * VANTIVE CONSOLE: INCOMING ORDERS (owner: Davin, issues #31 and #38)
 *
 * A queue on the left, the selected order on the right (one panel per order).
 * Travel orders and reorders arrive pre-filled from MyPD, so the specialist
 * checks each one and sends it. The nurse decides first on travel: Send order
 * stays off until the trip is approved. Once sent, simulated Pinpoint tracks
 * the delivery as the demo clock moves.
 * Built from the Figma hero screen "Vantive console, incoming travel order".
 */

type Kind = ConsoleOrder['kind']

export function TravelOrders({
  selectedId,
  kind,
  preview,
}: {
  selectedId?: string
  kind?: Kind
  preview?: OrdersPreview
}) {
  const today = useSimulation((s) => s.date)
  const queryClient = useQueryClient()
  const [announcement, setAnnouncement] = useState('')
  const seen = useRef<Set<string> | null>(null)

  const query = useQuery({
    queryKey: ['vantive-orders', today, preview],
    queryFn: () => fetchOrders(today, preview),
    placeholderData: (previous) => previous,
  })

  // New orders and trip approvals arrive from MyPD and the clinic while the demo runs.
  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries({ queryKey: ['vantive-orders'] })
    const offs = [
      on('trip.requested', refresh),
      on('trip.approved', refresh),
      on('reorder.confirmed', refresh),
      on('carePartner.changed', refresh),
    ]
    return () => offs.forEach((off) => off())
  }, [queryClient])

  // Announce each order that arrives after the first load, once.
  useEffect(() => {
    if (!query.data) return
    const ids = new Set(query.data.map((o) => o.orderId))
    if (seen.current) {
      const fresh = query.data.filter((o) => !seen.current?.has(o.orderId) && !o.sentOn)
      if (fresh.length > 0) setAnnouncement(fresh.map((o) => `New ${orderTitle(o)}`).join('. '))
    }
    seen.current = ids
  }, [query.data])

  const all = query.data ?? []
  const orders = kind ? all.filter((o) => o.kind === kind) : all
  const selected = all.find((o) => o.orderId === selectedId) ?? orders[0]
  const toCheck = orders.filter((o) => !o.sentOn)
  const onTheWay = orders.filter((o) => o.sentOn && o.delivery.status !== 'delivered')
  const delivered = orders.filter((o) => o.delivery.status === 'delivered')
  const allToCheck = all.filter((o) => !o.sentOn).length
  const allOnTheWay = all.filter((o) => o.sentOn && o.delivery.status !== 'delivered').length
  const nextTrip = all.find((o) => o.kind === 'travel' && !o.sentOn)?.trip?.departOn

  return (
    <div className="mx-auto flex w-full max-w-[1376px] flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-title font-semibold text-balance text-foreground">{content.title}</h1>
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            {formatDay(today)}. {content.intro}
          </p>
        </div>
        {query.isSuccess && all.length > 0 && (
          <div className="flex flex-col gap-1 sm:text-right">
            <p className="text-base font-medium text-foreground tabular-nums">
              {allToCheck} to check, {allOnTheWay} on the way
            </p>
            {nextTrip && (
              <p className="text-meta text-muted-foreground">
                Next trip starts {formatDay(nextTrip)}
              </p>
            )}
          </div>
        )}
      </header>

      {query.isPending ? (
        <LoadingState>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="h-64 rounded-xl bg-muted" />
            <div className="hidden h-96 rounded-xl bg-muted lg:block" />
          </div>
        </LoadingState>
      ) : query.isError ? (
        <ErrorState title={content.errorTitle} onRetry={() => void query.refetch()}>
          {content.errorBody}
        </ErrorState>
      ) : all.length === 0 ? (
        <EmptyState title={content.emptyTitle}>{content.emptyBody}</EmptyState>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <nav
            aria-label={content.queueLabel}
            className={cn(
              'flex flex-col gap-2 rounded-xl border border-border bg-card p-2',
              selectedId && 'hidden lg:flex',
            )}
          >
            <KindFilter all={all} kind={kind} />
            {orders.length === 0 ? (
              <p className="px-3 py-4 text-sm text-muted-foreground">
                {content.emptyKind(kind === 'travel' ? 'travel orders' : 'reorders')}
              </p>
            ) : (
              <>
                <QueueGroup
                  title={content.toCheck}
                  orders={toCheck}
                  selected={selected}
                  explicit={selectedId !== undefined}
                  kind={kind}
                  emptyText={content.toCheckEmpty}
                />
                <QueueGroup
                  title={content.sent}
                  orders={onTheWay}
                  selected={selected}
                  explicit={selectedId !== undefined}
                  kind={kind}
                />
                <QueueGroup
                  title={content.delivered}
                  orders={delivered}
                  selected={selected}
                  explicit={selectedId !== undefined}
                  kind={kind}
                />
              </>
            )}
          </nav>

          <div className={cn(!selectedId && 'hidden lg:block')}>
            {selected ? (
              <OrderPanel
                key={selected.orderId}
                order={selected}
                today={today}
                kind={kind}
                onSent={(o) => {
                  setAnnouncement(`${orderTitle(o)} sent`)
                  void queryClient.invalidateQueries({ queryKey: ['vantive-orders'] })
                }}
              />
            ) : (
              <EmptyState title={content.pickOrder} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ---- Queue ----

function KindFilter({ all, kind }: { all: ConsoleOrder[]; kind?: Kind }) {
  return (
    <ul aria-label={content.filterLabel} className="flex flex-wrap gap-2 px-1 pt-1">
      {KIND_FILTERS.map((f) => {
        const count = f.value ? all.filter((o) => o.kind === f.value).length : all.length
        const current = f.value === kind
        return (
          <li key={f.label}>
            <Link
              to="/vantive/travel-orders"
              search={f.value ? { kind: f.value } : {}}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-control font-bold transition-colors duration-160 ease-brand outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                current
                  ? 'bg-selected text-selected-foreground'
                  : 'text-foreground hover:bg-accent',
              )}
            >
              {f.label}
              <span className="font-sans font-normal text-muted-foreground tabular-nums">
                {count}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function QueueGroup({
  title,
  orders,
  selected,
  explicit,
  kind,
  emptyText,
}: {
  title: string
  orders: ConsoleOrder[]
  selected: ConsoleOrder | undefined
  /** True when the URL names the order. Otherwise the first order is only shown beside the
   * queue from 1024px, so the row is marked selected only there, and never announced. */
  explicit: boolean
  kind?: Kind
  /** Shown instead of hiding the group when it is empty, for groups that hold the work. */
  emptyText?: string
}) {
  if (orders.length === 0 && !emptyText) return null
  return (
    <section aria-label={title} className="flex flex-col gap-1">
      <h2 className="px-3 pt-3 pb-1 text-sm font-semibold text-foreground">
        {title}{' '}
        <span className="font-normal text-muted-foreground tabular-nums">{orders.length}</span>
      </h2>
      {orders.length === 0 && (
        <p className="px-3 pb-3 text-sm text-muted-foreground">{emptyText}</p>
      )}
      <ul className="flex flex-col gap-1">
        {orders.map((o) => {
          const isSelected = o.orderId === selected?.orderId
          const status = queueStatus(o)
          return (
            <li key={o.orderId}>
              <Link
                to="/vantive/travel-orders"
                search={kind ? { order: o.orderId, kind } : { order: o.orderId }}
                aria-current={isSelected && explicit ? 'true' : undefined}
                className={cn(
                  'flex min-h-11 flex-wrap justify-between gap-x-4 gap-y-1 rounded-lg border-2 px-3 py-3 transition-[background-color,border-color] duration-160 ease-brand outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                  isSelected && explicit
                    ? 'border-primary bg-selected text-selected-foreground'
                    : isSelected
                      ? 'border-transparent hover:bg-accent lg:border-primary lg:bg-selected lg:text-selected-foreground'
                      : 'border-transparent hover:bg-accent',
                )}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium break-words">{orderTitle(o)}</span>
                  <span className="text-sm text-muted-foreground">
                    {o.kind === 'travel'
                      ? `Trip ${formatTrip(o)}. ${o.lines.length} items.`
                      : `Monthly supplies. ${o.lines.length} items.`}
                  </span>
                </span>
                <span className="flex flex-col gap-1 text-sm sm:items-end sm:text-right">
                  <span className="font-medium">{status.label}</span>
                  <span className="text-muted-foreground">{status.when}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// ---- Selected order ----

const MAX_QUANTITY = 500

function quantityError(value: string): string | null {
  if (!/^\d+$/.test(value.trim())) return content.quantityError
  const n = Number(value)
  return n > MAX_QUANTITY ? content.quantityError : null
}

function OrderPanel({
  order,
  today,
  kind,
  onSent,
}: {
  order: ConsoleOrder
  today: string
  kind?: Kind
  onSent: (o: ConsoleOrder) => void
}) {
  const stage = stageOf(order)
  const titleId = `order-${order.orderId}-title`
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(order.lines.map((l) => [l.sku, String(l.quantity)])),
  )
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const send = useMutation({ mutationFn: sendOrder, onSuccess: onSent })

  const errors = Object.fromEntries(
    order.lines.map((l) => [l.sku, quantityError(draft[l.sku] ?? '')]),
  )

  function submit() {
    setTouched(Object.fromEntries(order.lines.map((l) => [l.sku, true])))
    const firstBad = order.lines.find((l) => errors[l.sku])
    if (firstBad) {
      document.getElementById(inputId(order, firstBad.sku))?.focus()
      return
    }
    const quantities = Object.fromEntries(order.lines.map((l) => [l.sku, Number(draft[l.sku])]))
    if (Object.values(quantities).every((n) => n === 0)) {
      setFormError(content.allZeroError)
      document.getElementById(inputId(order, order.lines[0]?.sku ?? ''))?.focus()
      return
    }
    setFormError(null)
    send.mutate({ orderId: order.orderId, quantities, date: today })
  }

  const partner = order.carePartner
  // Some demo care partners have only a relationship for a name ("Husband").
  const contact = !partner
    ? order.patientName
    : partner.name.toLowerCase() === partner.relationship.toLowerCase()
      ? `${order.patientName}’s ${partner.relationship.toLowerCase()}, care partner`
      : `${partner.name}, ${partner.relationship.toLowerCase()} and care partner`

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-6 rounded-xl border border-border bg-card p-4 sm:p-6 lg:p-8"
    >
      <Link
        to="/vantive/travel-orders"
        search={kind ? { kind } : {}}
        className="inline-flex min-h-11 items-center gap-2 self-start rounded-full px-3 font-control font-bold text-primary outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden="true" strokeWidth={1.75} />
        {content.back}
      </Link>

      <div className="flex flex-col gap-2">
        <h2 id={titleId} className="text-title font-semibold break-words text-balance">
          {orderTitle(order)}
        </h2>
        {order.needsApproval ? (
          <ApprovalLine order={order} />
        ) : (
          <p className="flex items-start gap-2 text-base">
            <CheckCircle2
              className="mt-1 size-4 shrink-0 text-risk-ok"
              aria-hidden="true"
              strokeWidth={1.75}
            />
            Confirmed by {order.patientName} in MyPD (simulated)
          </p>
        )}
        <p className="text-meta text-muted-foreground">
          {order.kind === 'travel' ? 'Sent from' : 'Placed in'} MyPD (simulated) on{' '}
          {formatDay(order.receivedOn)}.
        </p>
      </div>

      <dl className="grid gap-x-8 gap-y-4 border-t border-border pt-6 sm:grid-cols-2">
        {order.trip ? (
          <Detail label="Trip">
            {order.trip.label}
            <br />
            {formatTrip(order)} ({formatNights(order.nights)})
          </Detail>
        ) : (
          <Detail label={content.covers}>{formatNights(order.nights)} of home treatments</Detail>
        )}
        <Detail label="Deliver to">{formatAddress(order.order.deliverTo)}</Detail>
        <Detail label="Delivery window">{formatWindow(order.order.deliveryWindow)}</Detail>
        <Detail label="Contact for delivery">{contact}</Detail>
      </dl>

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <h3 className="text-section font-semibold">{content.itemsTitle}</h3>
        <p className="max-w-[65ch] text-sm text-muted-foreground">
          {content.itemsIntro(order.patientName)}
        </p>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-meta text-muted-foreground">
              <th scope="col" className="py-2 pr-4 font-normal">
                Item
              </th>
              <th scope="col" className="hidden py-2 pr-4 font-normal sm:table-cell">
                Why this many
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Send
              </th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line) => {
              const why = whyThisMany(line, order.nights)
              const error = touched[line.sku] ? errors[line.sku] : null
              const id = inputId(order, line.sku)
              return (
                <tr key={line.sku} className="border-b border-border align-top">
                  <th scope="row" className="py-3 pr-4 text-left font-medium">
                    {line.name}
                    <span className="mt-1 block font-normal text-muted-foreground sm:hidden">
                      {why}
                    </span>
                  </th>
                  <td className="hidden py-3 pr-4 text-muted-foreground sm:table-cell">{why}</td>
                  <td className="py-2 text-right">
                    {stage === 'sent' ? (
                      <span className="inline-flex min-h-11 items-center tabular-nums">
                        {line.quantity}
                      </span>
                    ) : (
                      <div className="flex flex-col items-end gap-1">
                        <label htmlFor={id} className="sr-only">
                          {line.name}, quantity to send
                        </label>
                        <input
                          id={id}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={MAX_QUANTITY}
                          step={1}
                          value={draft[line.sku] ?? ''}
                          onChange={(e) => setDraft((d) => ({ ...d, [line.sku]: e.target.value }))}
                          onBlur={() => setTouched((t) => ({ ...t, [line.sku]: true }))}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `${id}-error` : undefined}
                          className={cn(
                            'h-11 w-20 rounded-lg border bg-background px-3 text-right text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            error ? 'border-risk-high' : 'border-input',
                          )}
                        />
                        {error && (
                          <p id={`${id}-error`} className="max-w-40 text-meta text-risk-high">
                            {error}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <HomeDeliveryLine order={order} />
      </div>

      <DeliveryTracking order={order} />

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        {stage === 'sent' && order.sentOn ? (
          <div role="status" className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 size-5 shrink-0 text-risk-ok"
              aria-hidden="true"
              strokeWidth={1.75}
            />
            <div className="flex flex-col gap-1">
              <p className="text-card-title font-semibold">{content.sentTitle(order.kind)}</p>
              <p className="text-sm text-muted-foreground">
                Sent {formatDay(order.sentOn)}. Delivery {formatWindow(order.order.deliveryWindow)}.
              </p>
            </div>
          </div>
        ) : (
          <>
            {(send.isError || formError) && (
              <p role="alert" className="text-sm text-risk-high">
                {formError ?? content.sendFailed}
              </p>
            )}
            <div>
              <Button
                forward
                disabled={stage === 'waiting' || send.isPending}
                aria-describedby={`${titleId}-help`}
                onClick={submit}
              >
                {send.isPending ? content.sending : content.sendButton}
              </Button>
            </div>
            <p id={`${titleId}-help`} className="max-w-[65ch] text-meta text-muted-foreground">
              {stage === 'waiting' ? content.waitingHelp : content.sendHelp(order.kind)}
            </p>
          </>
        )}
      </div>
    </section>
  )
}

const inputId = (order: ConsoleOrder, sku: string) => `qty-${order.orderId}-${sku}`

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-meta text-muted-foreground">{label}</dt>
      <dd className="text-base break-words">{children}</dd>
    </div>
  )
}

function ApprovalLine({ order }: { order: ConsoleOrder }) {
  const stage = stageOf(order)
  if (stage === 'waiting') {
    return (
      <p className="flex items-start gap-2 text-base">
        <Clock
          className="mt-1 size-4 shrink-0 text-risk-medium"
          aria-hidden="true"
          strokeWidth={1.75}
        />
        {STAGE_LABEL.waiting}
      </p>
    )
  }
  return (
    <p className="flex items-start gap-2 text-base">
      <CheckCircle2
        className="mt-1 size-4 shrink-0 text-risk-ok"
        aria-hidden="true"
        strokeWidth={1.75}
      />
      Approved by {order.approval?.by}, PD nurse, on {formatDay(order.approval?.on ?? '')}
    </p>
  )
}

function HomeDeliveryLine({ order }: { order: ConsoleOrder }) {
  const home = order.homeDelivery
  if (!home) return null
  return (
    <p className="flex items-start gap-2 pt-1 text-sm">
      <House className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
      {home.movesTo
        ? `${order.patientName}’s home delivery on ${formatDay(home.on)} moves to ${formatDay(home.movesTo)}, the day after the trip.`
        : `${order.patientName}’s next home delivery, ${formatDay(home.on)}, is after the trip, so it stays as planned.`}
    </p>
  )
}

function DeliveryTracking({ order }: { order: ConsoleOrder }) {
  const steps = trackingSteps(order)
  const current = steps.findIndex((s) => !s.done)
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-section font-semibold">{content.trackingTitle}</h3>
        <p className="text-meta text-muted-foreground">{content.trackingSource}</p>
      </div>
      <ol
        className="grid gap-3 sm:grid-cols-3 xl:grid-cols-[repeat(var(--steps),minmax(0,1fr))]"
        style={{ '--steps': steps.length } as React.CSSProperties}
      >
        {steps.map((s, i) => {
          const state = s.done ? 'done' : i === current ? 'current' : 'upcoming'
          const Icon = state === 'done' ? CheckCircle2 : state === 'current' ? CircleDot : Circle
          return (
            <li key={s.label} className="flex items-start gap-2 sm:flex-col">
              <Icon
                className={cn(
                  'mt-0.5 size-5 shrink-0',
                  state === 'done' && 'text-risk-ok',
                  state === 'current' && 'text-primary',
                  state === 'upcoming' && 'text-muted-foreground',
                )}
                aria-hidden="true"
                strokeWidth={1.75}
              />
              <span className="flex min-w-0 flex-1 justify-between gap-x-3 text-sm sm:flex-col sm:gap-0.5">
                <span
                  className={cn('font-medium', state === 'upcoming' && 'text-muted-foreground')}
                >
                  {s.label}
                  <span className="sr-only">
                    {state === 'done' ? ', done' : state === 'current' ? ', next' : ', later'}
                  </span>
                </span>
                <span className="text-right text-muted-foreground sm:text-left">{s.when}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
