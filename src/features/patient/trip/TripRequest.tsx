import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Address, Trip } from '@/contracts/domain'
import { emit, on } from '@/engine/events'
import { cn } from '@/lib/utils'
import { VantiveChevrons } from '@/ui/brand'
import { Button } from '@/ui/button'
import { SimulatedTag } from '@/ui/simulated-tag'
import { ErrorState, LoadingState } from '@/ui/states'
import { useMyPDAccount } from '../shared/account'
import { CARE_TEAM_PHONE } from '../shared/phone'
import { MyPDPage } from '../shared/MyPDPage'
import { tripSupplies } from '../shared/server'
import { CARD, ICON } from '../shared/styles'
import { addressLine, orderLine } from '../supplies/content'
import { fetchTripPage, sendTripRequest, type TripPage, type TripPreview } from './api'
import {
  checkDates,
  formatTripDate,
  nightsBetween,
  parseTripDate,
  type DateErrors,
} from './content'

/**
 * MYPD TRIP REQUEST (owner: Dylan). Answers "Can I take treatment with me?"
 *
 * Three short steps: when, where, then check and send. Dates accept the ways
 * people type them. Supplies are sized from the prescription, so the patient
 * doesn't work them out. Sending tells the nurse and the Vantive travel team
 * with 'trip.requested'.
 */

const STEPS = ['When you’re away', 'Where you’re staying', 'Check and send'] as const

interface Draft {
  departText: string
  returnText: string
  label: string
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
}

const emptyDraft: Draft = {
  departText: '',
  returnText: '',
  label: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
}

type AddressErrors = Partial<Record<'label' | 'line1' | 'city' | 'state' | 'postalCode', string>>

function checkAddress(d: Draft): AddressErrors {
  const e: AddressErrors = {}
  if (!d.label.trim()) e.label = 'Give the trip a short name, like Visiting my sister.'
  if (!d.line1.trim()) e.line1 = 'Enter the street address.'
  if (!d.city.trim()) e.city = 'Enter the city.'
  if (!d.state.trim()) e.state = 'Enter the state.'
  if (!/^\d{5}(-\d{4})?$/.test(d.postalCode.trim())) e.postalCode = 'Enter a 5-digit ZIP code.'
  return e
}

const toAddress = (d: Draft): Address => ({
  line1: d.line1.trim(),
  ...(d.line2.trim() ? { line2: d.line2.trim() } : {}),
  city: d.city.trim(),
  state: d.state.trim(),
  postalCode: d.postalCode.trim(),
})

/** After a failed "Continue", focus moves to the first field with a problem. */
function focusFirstError(ids: string[]) {
  requestAnimationFrame(() => {
    const first = ids.map((id) => document.getElementById(id)).find(Boolean)
    first?.focus()
  })
}

export function TripRequest({ preview }: { preview?: TripPreview }) {
  const { patientId, today } = useMyPDAccount()
  const queryClient = useQueryClient()
  const [sent, setSent] = useState<Trip | null>(null)

  const query = useQuery({
    queryKey: ['mypd-trips', patientId, preview],
    queryFn: () => fetchTripPage(patientId ?? '', preview),
    enabled: patientId !== null,
  })

  const send = useMutation({
    mutationFn: sendTripRequest,
    onSuccess: ({ trip, order }) => {
      emit('trip.requested', { tripId: trip.id, patientId: trip.patientId, orderId: order.id })
      setSent(trip)
      void queryClient.invalidateQueries({ queryKey: ['mypd-trips'] })
    },
  })

  // The nurse approves in the clinic while this screen may be open.
  useEffect(
    () =>
      on('trip.approved', () => void queryClient.invalidateQueries({ queryKey: ['mypd-trips'] })),
    [queryClient],
  )

  const data = query.data
  const active = data?.trips.find((t) => t.status !== 'cancelled' && t.returnOn >= today)

  return (
    <MyPDPage accountName={data?.patientName}>
      <div className="flex flex-col gap-1.5 px-1 pt-6 pb-2">
        <h1 className="text-title font-semibold text-balance text-foreground">Plan a trip</h1>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          Tell us when and where once. We work out your supplies and send them ahead.
        </p>
      </div>

      {query.isPending && patientId !== null ? (
        <LoadingState>
          <div className="h-96 max-w-2xl rounded-2xl bg-card" />
        </LoadingState>
      ) : query.isError || patientId === null || !data ? (
        <ErrorState title="We couldn’t load your trips" onRetry={() => void query.refetch()}>
          Nothing was sent. Try again, or call your care team at {CARE_TEAM_PHONE} to plan a trip.
        </ErrorState>
      ) : sent ? (
        <TripSent trip={sent} nurseName={data.nurseName} />
      ) : active ? (
        <TripStatus trip={active} nurseName={data.nurseName} />
      ) : (
        <TripForm
          data={data}
          today={today}
          patientId={patientId}
          sending={send.isPending}
          failed={send.isError}
          onSend={(input) => send.mutate(input)}
        />
      )}
    </MyPDPage>
  )
}

function TripForm({
  data,
  today,
  patientId,
  sending,
  failed,
  onSend,
}: {
  data: TripPage
  today: string
  patientId: string
  sending: boolean
  failed: boolean
  onSend: (input: Parameters<typeof sendTripRequest>[0]) => void
}) {
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [dateErrors, setDateErrors] = useState<DateErrors>({})
  // Before the first "Continue", an empty return date isn’t flagged while the patient is still typing.
  const [tried, setTried] = useState(false)
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  // Moving between steps puts focus on the step's heading, so the change is announced.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    heading.current?.focus()
  }, [step])

  const departOn = parseTripDate(draft.departText, today)
  const returnOn = parseTripDate(draft.returnText, today)
  const nights = departOn && returnOn ? nightsBetween(departOn, returnOn) : 0
  const set = (key: keyof Draft) => (value: string) => setDraft((d) => ({ ...d, [key]: value }))

  function useDemoTrip() {
    const demo = data.demoTrip
    if (!demo) return
    setDraft({
      departText: formatTripDate(demo.departOn).replace(/^\w+, /, ''),
      returnText: formatTripDate(demo.returnOn).replace(/^\w+, /, ''),
      label: demo.label,
      line1: demo.destination.line1,
      line2: demo.destination.line2 ?? '',
      city: demo.destination.city,
      state: demo.destination.state,
      postalCode: demo.destination.postalCode,
    })
    setDateErrors({})
    setAddressErrors({})
  }

  function next() {
    if (step === 0) {
      const errors = checkDates(departOn, returnOn, today)
      setDateErrors(errors)
      setTried(true)
      if (Object.keys(errors).length > 0) {
        focusFirstError(
          ['trip-depart', 'trip-return'].filter((_, i) =>
            i === 0 ? errors.departOn : errors.returnOn,
          ),
        )
        return
      }
    }
    if (step === 1) {
      const errors = checkAddress(draft)
      setAddressErrors(errors)
      const order = ['label', 'line1', 'city', 'state', 'postalCode'] as const
      const bad = order.filter((k) => errors[k]).map((k) => `trip-${k}`)
      if (bad.length > 0) {
        focusFirstError(bad)
        return
      }
    }
    setStep((s) => s + 1)
  }

  return (
    <section
      aria-labelledby="trip-step-title"
      className={cn(CARD, 'flex w-full max-w-2xl min-w-0 flex-col gap-5 p-6')}
    >
      <div className="flex flex-col gap-2">
        <p className="text-base text-muted-foreground">
          Step {step + 1} of {STEPS.length}
        </p>
        <div aria-hidden="true" className="grid grid-cols-3 gap-1.5">
          {STEPS.map((s, i) => (
            <span
              key={s}
              className={cn('h-1.5 rounded-full', i <= step ? 'bg-foreground' : 'bg-muted')}
            />
          ))}
        </div>
        <h2
          id="trip-step-title"
          ref={heading}
          tabIndex={-1}
          className="pt-2 text-section font-semibold text-foreground outline-none"
        >
          {STEPS[step]}
        </h2>
      </div>

      {step === 0 && (
        <>
          {data.demoTrip && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="quiet" onClick={useDemoTrip} className="-ml-5">
                Fill in the demo trip
              </Button>
              <SimulatedTag>Demo only</SimulatedTag>
            </div>
          )}
          <DateField
            id="trip-depart"
            label="The day you leave"
            value={draft.departText}
            onChange={set('departText')}
            parsed={departOn}
            error={dateErrors.departOn}
            onBlur={() => setDateErrors(checkDates(departOn, returnOn, today))}
          />
          <DateField
            id="trip-return"
            label="The day you come home"
            value={draft.returnText}
            onChange={set('returnText')}
            parsed={returnOn}
            error={draft.returnText || tried ? dateErrors.returnOn : undefined}
            onBlur={() => setDateErrors(checkDates(departOn, returnOn, today))}
          />
        </>
      )}

      {step === 1 && (
        <div className="grid gap-4 sm:grid-cols-6">
          <TextField
            id="trip-label"
            label="What’s the trip?"
            hint="A short name, like Visiting my sister"
            value={draft.label}
            onChange={set('label')}
            error={addressErrors.label}
            className="sm:col-span-6"
          />
          <TextField
            id="trip-line1"
            label="Street address where you’re staying"
            autoComplete="shipping address-line1"
            value={draft.line1}
            onChange={set('line1')}
            error={addressErrors.line1}
            className="sm:col-span-6"
          />
          <TextField
            id="trip-line2"
            label="Apartment, unit or building (optional)"
            autoComplete="shipping address-line2"
            value={draft.line2}
            onChange={set('line2')}
            className="sm:col-span-6"
          />
          <TextField
            id="trip-city"
            label="City"
            autoComplete="shipping address-level2"
            value={draft.city}
            onChange={set('city')}
            error={addressErrors.city}
            className="sm:col-span-3"
          />
          <TextField
            id="trip-state"
            label="State"
            autoComplete="shipping address-level1"
            value={draft.state}
            onChange={set('state')}
            error={addressErrors.state}
            className="sm:col-span-1"
          />
          <TextField
            id="trip-postalCode"
            label="ZIP code"
            autoComplete="shipping postal-code"
            inputMode="numeric"
            value={draft.postalCode}
            onChange={set('postalCode')}
            error={addressErrors.postalCode}
            className="sm:col-span-2"
          />
        </div>
      )}

      {step === 2 && departOn && returnOn && (
        <div className="flex flex-col gap-5">
          <dl className="grid gap-4 text-base sm:grid-cols-2">
            <Summary term="Dates">
              {formatTripDate(departOn)} to {formatTripDate(returnOn)}
              <br />
              {nights} {nights === 1 ? 'night' : 'nights'} away
            </Summary>
            <Summary term={draft.label.trim()}>{addressLine(toAddress(draft))}</Summary>
            <Summary term="Supplies we’ll send" className="sm:col-span-2">
              <ul className="tabular-nums">
                {tripSupplies(patientId, nights).map((line) => (
                  <li key={line.sku}>{orderLine(line)}</li>
                ))}
              </ul>
              <span className="text-muted-foreground">
                Sized from your prescription, with 2 extra nights in case of a delay.
              </span>
            </Summary>
          </dl>
          <div className="flex flex-col gap-2">
            <h3 className="text-base font-medium text-foreground">What happens next</h3>
            <NextSteps nurseName={data.nurseName} city={draft.city.trim()} />
          </div>
          {failed && (
            <p role="alert" className="text-base font-medium text-risk-high">
              We couldn’t send your request, so nothing was sent. Please try again.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-between">
        {step > 0 ? (
          <Button
            variant="secondary"
            size="lg"
            onClick={() => setStep((s) => s - 1)}
            disabled={sending}
          >
            Back
          </Button>
        ) : (
          <span />
        )}
        {step < 2 ? (
          <Button size="lg" onClick={next}>
            Continue
            <VantiveChevrons />
          </Button>
        ) : (
          <Button
            size="lg"
            disabled={sending || !departOn || !returnOn}
            onClick={() =>
              departOn &&
              returnOn &&
              onSend({
                patientId,
                label: draft.label.trim(),
                destination: toAddress(draft),
                departOn,
                returnOn,
                date: today,
              })
            }
          >
            {sending ? 'Sending…' : 'Send trip request'}
            {!sending && <VantiveChevrons />}
          </Button>
        )}
      </div>
    </section>
  )
}

function NextSteps({ nurseName, city }: { nurseName: string; city: string }) {
  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-base text-foreground">
      <li>Your nurse, {nurseName}, checks the trip with you.</li>
      <li>
        The Vantive travel team books the delivery. <SimulatedTag>Simulated</SimulatedTag>
      </li>
      <li>Your supplies arrive{city ? ` in ${city}` : ''} the day you get there.</li>
    </ol>
  )
}

function Summary({
  term,
  children,
  className,
}: {
  term: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <dt className="font-medium break-words text-foreground">{term}</dt>
      <dd className="break-words text-foreground">{children}</dd>
    </div>
  )
}

const INPUT =
  'min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-risk-high'

function TextField({
  id,
  label,
  hint,
  value,
  onChange,
  error,
  className,
  autoComplete,
  inputMode,
}: {
  id: string
  label: string
  hint?: string
  value: string
  onChange: (v: string) => void
  error?: string
  className?: string
  autoComplete?: string
  inputMode?: 'numeric' | 'text'
}) {
  const hintId = useId()
  const errorId = useId()
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-base font-medium text-foreground">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-base text-muted-foreground">
          {hint}
        </p>
      )}
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete ?? 'off'}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={INPUT}
      />
      {error && (
        <p id={errorId} className="text-base text-risk-high">
          {error}
        </p>
      )}
    </div>
  )
}

function DateField({
  id,
  label,
  value,
  onChange,
  parsed,
  error,
  onBlur,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  parsed: string | null
  error?: string
  onBlur: () => void
}) {
  const hintId = useId()
  const readId = useId()
  const errorId = useId()
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-base font-medium text-foreground">
        {label}
      </label>
      <p id={hintId} className="text-base text-muted-foreground">
        Type it any way, like July 10 or 7/10
      </p>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, readId, error && errorId].filter(Boolean).join(' ')}
        className={cn(INPUT, 'sm:max-w-xs')}
      />
      {/* Reads the date back, so the patient can see it was understood. */}
      <p id={readId} aria-live="polite" className="min-h-6 text-base text-foreground">
        {parsed && value ? formatTripDate(parsed) : ''}
      </p>
      {error && (
        <p id={errorId} className="text-base text-risk-high">
          {error}
        </p>
      )}
    </div>
  )
}

/** The calm ending after sending. Focus moves to the heading so it's announced. */
function TripSent({ trip, nurseName }: { trip: Trip; nurseName: string }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <section
      aria-labelledby="trip-sent-title"
      className={cn(CARD, 'flex w-full max-w-2xl min-w-0 flex-col items-start gap-4 p-6')}
    >
      <CircleCheck {...ICON} className="size-6 text-risk-ok" />
      <h2
        id="trip-sent-title"
        ref={heading}
        tabIndex={-1}
        className="text-section font-semibold text-foreground outline-none"
      >
        Trip request sent
      </h2>
      <p className="max-w-[65ch] text-base text-foreground">
        {trip.label}, {formatTripDate(trip.departOn)} to {formatTripDate(trip.returnOn)}. We’ll let
        you know when your nurse has checked it.
      </p>
      <div className="flex flex-col gap-2">
        <h3 className="text-base font-medium text-foreground">What happens next</h3>
        <NextSteps nurseName={nurseName} city={trip.destination.city} />
      </div>
    </section>
  )
}

const STATUS_TEXT: Record<Trip['status'], string> = {
  requested: 'Waiting for your nurse to check it.',
  approved: 'Your nurse approved it. The travel team is booking your delivery.',
  'order-sent': 'Your supplies are booked to arrive the day you get there.',
  confirmed: 'All set. Your supplies will be there when you arrive.',
  completed: 'This trip is done.',
  cancelled: 'This trip was cancelled.',
}

function TripStatus({ trip, nurseName }: { trip: Trip; nurseName: string }) {
  return (
    <section
      aria-labelledby="trip-status-title"
      className={cn(CARD, 'flex w-full max-w-2xl min-w-0 flex-col items-start gap-3 p-6')}
    >
      <h2 id="trip-status-title" className="text-section font-semibold break-words text-foreground">
        {trip.label}
      </h2>
      <p className="text-base text-foreground">
        {formatTripDate(trip.departOn)} to {formatTripDate(trip.returnOn)}
        <br />
        {addressLine(trip.destination)}
      </p>
      <p className="text-base font-medium text-foreground">{STATUS_TEXT[trip.status]}</p>
      {trip.status === 'requested' && (
        <p className="text-base text-muted-foreground">
          {nurseName} will be in touch. You don’t need to do anything else now.
        </p>
      )}
    </section>
  )
}
