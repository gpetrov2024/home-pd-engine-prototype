import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ChevronRight,
  CircleAlert,
  CircleCheck,
  MessageCircle,
  Phone,
  Send,
  UserRoundCheck,
} from 'lucide-react'
import type { Patient, SupplyForecast, Treatment } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { VantiveChevrons } from '@/ui/brand'
import { buttonVariants } from '@/ui/button'
import { Disclosure } from '@/ui/motion'
import { ErrorState, LoadingState } from '@/ui/states'
import { useMyPDAccount } from '../shared/account'
import { MyPDPage } from '../shared/MyPDPage'
import { FOCUS, ICON, LINK_TEXT } from '../shared/styles'
import { fetchHome, type HomeSummary, type PreviewState } from './api'
import {
  carePartnerLabel,
  firstName,
  formatLongDate,
  isNewPatient,
  nightsSummary,
  supplySummary,
  timeAtHome,
} from './content'
import { NightsChart } from './NightsChart'
import { SupplyRunway } from './SupplyRunway'
import { WeekRing } from './WeekRing'

/**
 * MYPD HOME (owner: Dylan), from the Figma hero screen "Patient home v2".
 *
 * Answers "is there anything I need to do today?" first: a status card with the
 * one action, then supplies and the care team side by side, then the nights.
 * A call button sits in the app bar on every size.
 *
 * Phone (under 768px): one column, supplies and care team as two tiles from
 * 360px, tab bar fixed at the bottom.
 * Tablet (768 to 1023px): the same, tabs at the top between MyPD and the account.
 * Laptop (1024px and up): status and nights on the left, supplies, care team and
 * trip on the right, at most 1040px wide.
 */

export function PatientHome({ preview }: { preview?: PreviewState }) {
  const { patientId, isCarePartner, today } = useMyPDAccount()

  const query = useQuery({
    queryKey: ['mypd-home', patientId, today, preview],
    queryFn: () => fetchHome(patientId ?? '', today, preview),
    enabled: patientId !== null,
  })

  return (
    <MyPDPage
      current="home"
      accountName={accountName(query.data, isCarePartner)}
      isCarePartner={isCarePartner}
      careTeamPhone={query.data?.careTeamPhone}
    >
      {query.isPending && patientId !== null ? (
        <HomeSkeleton />
      ) : query.isError || patientId === null || !query.data ? (
        <div className="pt-6">
          {/* The page keeps its heading when the data fails, so the screen still has a name. */}
          <h1 className="sr-only">Home</h1>
          <ErrorState
            title="We couldn’t load your home screen"
            onRetry={() => void query.refetch()}
          >
            Your treatment data is safe. Check your internet connection and try again. If you feel
            unwell, call your care team at (555) 010-0100.
          </ErrorState>
        </div>
      ) : (
        <HomeContent data={query.data} today={today} isCarePartner={isCarePartner} />
      )}
    </MyPDPage>
  )
}

function HomeContent({
  data,
  today,
  isCarePartner,
}: {
  data: HomeSummary
  today: string
  isCarePartner: boolean
}) {
  const { patient } = data
  const newPatient = isNewPatient(patient.pdStartDate, today)
  // Phone: status, then supplies and care team side by side, then the nights and the trip.
  // Laptop: status and nights on the left, supplies, care team and trip on the right.
  // The two column wrappers are `contents` on a phone so `order` can interleave them.
  return (
    <>
      <Greeting patient={patient} today={today} isCarePartner={isCarePartner} />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <TodayCard
            nights={data.nights}
            newPatient={newPatient}
            isCarePartner={isCarePartner}
            patientFirstName={firstName(patient.name)}
            careTeamPhone={data.careTeamPhone}
            className="order-1"
          />
          <NightsCard
            patientName={patient.name}
            nights={data.nights}
            isCarePartner={isCarePartner}
            className="order-3"
          />
        </div>
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          {/* One column on a phone: two tiles at 390px squeezed every line to three words. */}
          <div className="order-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <SuppliesCard supply={data.supply} today={today} />
            <CareTeamCard data={data} isCarePartner={isCarePartner} />
          </div>
          {/* The trip request is the patient's own, so a care partner doesn't get the row. */}
          {!isCarePartner && <TripLink className="order-4" />}
        </div>
      </div>
      <p className="text-meta text-muted-foreground">
        Treatment data comes from your cycler through Sharesource (simulated). Updated today at{' '}
        {data.updatedAt}.
      </p>
    </>
  )
}

/** Whose name the account button carries: the care partner's own, or the patient's. */
function accountName(data: HomeSummary | undefined, isCarePartner: boolean): string | undefined {
  if (!data) return undefined
  return isCarePartner ? data.patient.carePartner?.name : data.patient.name
}

function Greeting({
  patient,
  today,
  isCarePartner,
}: {
  patient: Patient
  today: string
  isCarePartner: boolean
}) {
  return (
    <div className="relative flex flex-col gap-1.5 px-1 pt-4 pb-2">
      {/* Sits on the greeting's first line instead of above it, so it no longer pushes it down. */}
      <VantiveChevrons className="absolute top-7 right-1 h-3.5 w-[38.5px] text-primary opacity-40" />
      <h1 className="pr-12 text-display font-semibold break-words text-balance text-foreground">
        {isCarePartner ? 'Good morning' : `Good morning, ${firstName(patient.name)}`}
      </h1>
      <p className="text-base text-muted-foreground">
        {isCarePartner
          ? `${patient.name} shares updates with you. ${formatLongDate(today)}.`
          : `${formatLongDate(today)}. ${timeAtHome(patient.pdStartDate, today)}.`}
      </p>
    </div>
  )
}

/**
 * The answer to "is there anything I need to do today?": what happened, why that's
 * normal, and the one thing to do. Amber with a label when nights were missed.
 */
function TodayCard({
  nights,
  newPatient,
  isCarePartner,
  patientFirstName,
  careTeamPhone,
  className,
}: {
  nights: Treatment[]
  newPatient: boolean
  isCarePartner: boolean
  patientFirstName: string
  careTeamPhone: string
  className?: string
}) {
  if (nights.length === 0) {
    return (
      <section className={cn('flex flex-col gap-2 rounded-2xl bg-card p-6', className)}>
        <h2 className="text-card-title font-semibold text-foreground">Nothing to do today</h2>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {isCarePartner ? 'Treatments' : 'Your treatments'} will show here the morning after each
          one.
        </p>
      </section>
    )
  }

  const summary = nightsSummary(nights, newPatient, isCarePartner ? patientFirstName : undefined)
  const attention = summary.missed > 0
  const StatusIcon = attention ? CircleAlert : CircleCheck

  return (
    <section
      aria-labelledby="today-title"
      className={cn(
        'flex min-w-0 flex-col gap-4 rounded-2xl border p-6',
        attention ? 'border-risk-medium/30 bg-risk-medium-surface' : 'border-transparent bg-card',
        className,
      )}
    >
      <div className="flex items-center gap-5">
        <WeekRing nights={nights} />
        <div className="flex min-w-0 flex-col gap-2">
          <p
            className={cn(
              'flex items-center gap-2 text-base font-medium',
              attention ? 'text-risk-medium' : 'text-risk-ok',
            )}
          >
            <StatusIcon {...ICON} className="size-5 shrink-0" />
            {attention ? 'Worth a look' : 'On track'}
          </p>
          <h2
            id="today-title"
            className="text-section font-semibold text-balance break-words text-foreground"
          >
            {summary.headline}
          </h2>
        </div>
      </div>
      {summary.body && <p className="max-w-[65ch] text-base text-foreground">{summary.body}</p>}

      {attention && !isCarePartner && (
        <div className="flex flex-col gap-3">
          <Link
            to="/patient/messages"
            className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full')}
          >
            Message your nurse
            <VantiveChevrons />
          </Link>
          {/* Progressive disclosure: the main line and the button first, the how-to on request. */}
          <Disclosure
            summary={<span className="text-base">Can’t take a call?</span>}
            triggerClassName="text-foreground"
          >
            <p className="measure text-base text-muted-foreground">
              Tell your nurse how your nights are going in a message. They write back here, so you
              don’t need to pick up the phone.
            </p>
          </Disclosure>
        </div>
      )}

      {attention && isCarePartner && (
        <div className="flex flex-col gap-3">
          <p className="max-w-[65ch] text-base text-foreground">
            You can help by asking {patientFirstName} how the nights are going. If you’re worried,
            call the care team.
          </p>
          <a
            href={`tel:${careTeamPhone.replace(/\D/g, '')}`}
            className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full')}
          >
            <Phone {...ICON} className="size-5" />
            Call the care team
          </a>
        </div>
      )}
    </section>
  )
}

function NightsCard({
  patientName,
  nights,
  isCarePartner,
  className,
}: {
  patientName: string
  nights: Treatment[]
  isCarePartner: boolean
  className?: string
}) {
  if (nights.length === 0) return null
  const whose = isCarePartner ? `${firstName(patientName)}’s` : 'Your'
  const title = nights.length >= 7 ? `${whose} last 7 nights` : `${whose} nights so far`

  return (
    <section
      aria-labelledby="nights-title"
      className={cn('flex min-w-0 flex-col gap-4 rounded-2xl bg-card px-6 pt-6 pb-4', className)}
    >
      <h2 id="nights-title" className="text-card-title font-semibold text-foreground">
        {title}
      </h2>
      <p className="-mt-3 text-base text-muted-foreground">Hours of treatment each night</p>
      <NightsChart nights={nights} />
    </section>
  )
}

function SuppliesCard({ supply, today }: { supply: SupplyForecast | null; today: string }) {
  return (
    <section
      aria-labelledby="supplies-title"
      className="flex min-w-0 flex-col gap-1 rounded-2xl bg-card px-5 pt-5 pb-2"
    >
      <h2 id="supplies-title" className="text-base text-muted-foreground">
        Supplies
      </h2>
      {supply ? (
        <SupplyDetail supply={supply} today={today} />
      ) : (
        <p className="pb-3 text-base text-foreground">
          Your supply estimate will show here after your first delivery.
        </p>
      )}
    </section>
  )
}

function SupplyDetail({ supply, today }: { supply: SupplyForecast; today: string }) {
  const s = supplySummary(supply)
  const ok = s.status === 'ok'
  const StatusIcon = ok ? CircleCheck : CircleAlert
  return (
    <>
      <p className="text-section font-semibold text-balance text-foreground tabular-nums">
        {s.headline}
      </p>
      <p
        className={cn(
          'flex items-center gap-2 text-base font-medium',
          ok ? 'text-risk-ok' : 'text-risk-medium',
        )}
      >
        <StatusIcon {...ICON} className="size-4 shrink-0" />
        {s.statusLabel}
      </p>
      <p className="text-base text-muted-foreground">{s.delivery}</p>
      <div className="pt-1 pb-1">
        <SupplyRunway supply={supply} today={today} compact />
      </div>
      <Link
        to="/patient/supplies"
        className={cn(
          'mt-auto flex min-h-11 items-center gap-1 self-start rounded-lg',
          LINK_TEXT,
          FOCUS,
        )}
      >
        {ok ? 'See supplies' : 'Reorder'}
        <ChevronRight {...ICON} className="size-4" />
      </Link>
    </>
  )
}

/** Who is helping: the care partner (or a prompt to add one) and the way to the care team. */
function CareTeamCard({ data, isCarePartner }: { data: HomeSummary; isCarePartner: boolean }) {
  const { carePartner } = data.patient
  const sharing = carePartner !== undefined && data.consent.shareWithCarePartner
  const line = isCarePartner
    ? `${firstName(data.patient.name)} shares updates with you`
    : sharing
      ? `${carePartnerLabel(carePartner)} sees your updates`
      : 'Add a family member or friend to get delivery and trip alerts'

  return (
    <section
      aria-labelledby="care-team-title"
      className="flex min-w-0 flex-col gap-1 rounded-2xl bg-card px-5 pt-5 pb-2"
    >
      <h2 id="care-team-title" className="text-base text-muted-foreground">
        Care team
      </h2>
      <p className="flex items-start gap-2 text-base font-medium break-words text-foreground">
        <UserRoundCheck {...ICON} className="mt-0.5 size-5 shrink-0" />
        {line}
      </p>
      <a
        href={`tel:${data.careTeamPhone.replace(/\D/g, '')}`}
        className={cn('flex min-h-11 items-start gap-2 self-start rounded-lg py-1', FOCUS)}
      >
        <Phone {...ICON} className="mt-0.5 size-4 shrink-0 text-primary" />
        <span className="flex flex-col">
          <span className={LINK_TEXT}>Call the care team</span>
          <span className="text-base whitespace-nowrap text-muted-foreground tabular-nums">
            {data.careTeamPhone}
          </span>
        </span>
      </a>
      <Link
        to="/patient/messages"
        className={cn('flex min-h-11 items-center gap-2 self-start rounded-lg', LINK_TEXT, FOCUS)}
      >
        <MessageCircle {...ICON} className="size-4 shrink-0" />
        Send a message
      </Link>
      <Link
        to="/patient/care-team"
        className={cn(
          'mt-auto flex min-h-11 items-center gap-1 self-start rounded-lg',
          LINK_TEXT,
          FOCUS,
        )}
      >
        {!isCarePartner && !sharing ? 'Add someone' : 'See care team'}
        <ChevronRight {...ICON} className="size-4" />
      </Link>
    </section>
  )
}

function TripLink({ className }: { className?: string }) {
  return (
    <Link
      to="/patient/trip"
      className={cn(
        'flex min-h-[72px] items-center gap-3.5 rounded-2xl bg-card py-[18px] pr-4 pl-5',
        FOCUS,
        className,
      )}
    >
      <Send {...ICON} className="size-5 shrink-0 text-foreground" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-base">
        <span className="font-medium break-words text-foreground">Planning a trip?</span>
        <span className="text-muted-foreground">You may be able to take treatment with you</span>
      </span>
      <ChevronRight {...ICON} className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  )
}

/** Skeletons shaped like the greeting and the two cards, so nothing jumps when data arrives. */
function HomeSkeleton() {
  return (
    <LoadingState>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 px-1 pt-4 pb-2">
          <div className="h-9 w-3/4 rounded-lg bg-card" />
          <div className="h-5 w-1/2 rounded-lg bg-card" />
        </div>
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
          <div className="flex flex-col gap-4">
            <div className="flex h-60 items-start gap-5 rounded-2xl bg-card p-6">
              <div className="size-28 shrink-0 rounded-full border-[10px] border-muted" />
            </div>
            <div className="h-80 rounded-2xl bg-card" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="h-44 rounded-2xl bg-card" />
            <div className="h-44 rounded-2xl bg-card" />
          </div>
        </div>
      </div>
    </LoadingState>
  )
}
