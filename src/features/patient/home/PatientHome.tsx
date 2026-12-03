import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ChevronRight,
  CircleAlert,
  CircleCheck,
  House,
  MessageSquare,
  Moon,
  Package,
  Phone,
  Send,
  UserRoundCheck,
  type LucideIcon,
} from 'lucide-react'
import type { Patient, SupplyForecast, Treatment } from '@/contracts/domain'
import { useSession } from '@/app/session'
import { useSimulation } from '@/engine/simulation'
import { cn } from '@/lib/utils'
import { VantiveChevrons, VantiveV } from '@/ui/brand'
import { buttonVariants } from '@/ui/button'
import { ErrorState, LoadingState } from '@/ui/states'
import { fetchHome, patientIdForAccount, type HomeSummary, type PreviewState } from './api'
import {
  carePartnerLabel,
  firstName,
  formatLongDate,
  formatShortDay,
  initials,
  isNewPatient,
  nightDescription,
  nightLabel,
  nightsSummary,
  supplySummary,
  timeAtHome,
} from './content'

/**
 * MYPD HOME (owner: Dylan), from the Figma hero screen "Patient home v2".
 *
 * Phone (under 768px): one column, tab bar fixed at the bottom.
 * Tablet (768 to 1023px): one column, tabs at the top between MyPD and the account.
 * Laptop (1024px and up): nights and check-in on the left, supplies and links on
 * the right, at most 1040px wide.
 */

const ICON = { strokeWidth: 1.75, 'aria-hidden': true } as const
const FOCUS =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
const LINK_TEXT = 'font-control text-sm font-bold text-primary'

/** Screens of MyPD not built yet open the "coming later" page (src/routes/patient/$screen.tsx). */
type Screen =
  'treatments' | 'supplies' | 'care-team' | 'check-in' | 'care-partner' | 'trip' | 'account'

const TABS: readonly { label: string; Icon: LucideIcon; screen?: Screen }[] = [
  { label: 'Home', Icon: House },
  { label: 'Treatments', Icon: Moon, screen: 'treatments' },
  { label: 'Supplies', Icon: Package, screen: 'supplies' },
  { label: 'Care team', Icon: MessageSquare, screen: 'care-team' },
]

export function PatientHome({ preview }: { preview?: PreviewState }) {
  const { role, accountId } = useSession()
  const today = useSimulation((s) => s.date)
  const patientId = patientIdForAccount(accountId)
  const isCarePartner = role === 'care-partner'

  const query = useQuery({
    queryKey: ['mypd-home', patientId, today, preview],
    queryFn: () => fetchHome(patientId ?? '', today, preview),
    enabled: patientId !== null,
  })

  return (
    <div className="min-h-dvh bg-muted dark:bg-background">
      <div className="mx-auto flex w-full max-w-[65rem] flex-col gap-4 px-4 pt-3 pb-32 md:px-8 md:pb-12">
        <AppBar accountName={accountName(query.data, isCarePartner)} />

        {query.isPending && patientId !== null ? (
          <HomeSkeleton />
        ) : query.isError || patientId === null || !query.data ? (
          <div className="pt-6">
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
      </div>
      <BottomTabs />
    </div>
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
  return (
    <>
      <Greeting patient={patient} today={today} isCarePartner={isCarePartner} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <NightsCard
          patientName={patient.name}
          nights={data.nights}
          newPatient={isNewPatient(patient.pdStartDate, today)}
          phone={data.careTeamPhone}
          isCarePartner={isCarePartner}
        />
        <div className="flex min-w-0 flex-col gap-4">
          <SuppliesCard supply={data.supply} />
          <MoreLinks data={data} isCarePartner={isCarePartner} />
        </div>
      </div>
      <p className="text-meta text-muted-foreground">
        Treatment data comes from your cycler through Sharesource (simulated). Updated today at{' '}
        {data.updatedAt}.
      </p>
    </>
  )
}

/** Whose initials go on the account button: the care partner's own, or the patient's. */
function accountName(data: HomeSummary | undefined, isCarePartner: boolean): string | undefined {
  if (!data) return undefined
  return isCarePartner ? data.patient.carePartner?.name : data.patient.name
}

function AppBar({ accountName }: { accountName?: string }) {
  return (
    <header className="flex items-center justify-between gap-4 pl-1">
      <Link to="/patient" className={cn('flex min-h-11 items-center gap-2 rounded-lg', FOCUS)}>
        <VantiveV className="h-[18px] w-[23px] text-primary" />
        <span className="text-card-title font-semibold text-primary">MyPD</span>
      </Link>
      <TopTabs />
      <Link
        to="/patient/$screen"
        params={{ screen: 'account' }}
        aria-label={accountName ? `Your account, ${accountName}` : 'Your account'}
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-sm font-medium text-foreground hover:bg-accent',
          FOCUS,
        )}
      >
        <span aria-hidden="true">{accountName ? initials(accountName) : ''}</span>
      </Link>
    </header>
  )
}

/** Tablet and up: the tabs sit in the app bar. */
function TopTabs() {
  return (
    <nav aria-label="MyPD" className="hidden md:block">
      <ul className="flex gap-1 rounded-full border border-border bg-card p-1">
        {TABS.map(({ label, screen }) => (
          <li key={label}>
            <TabLink
              screen={screen}
              className={cn(
                'flex min-h-11 items-center rounded-full px-4 text-sm text-foreground hover:bg-accent',
                !screen && 'bg-chrome font-semibold text-chrome-foreground hover:bg-chrome',
              )}
            >
              {label}
            </TabLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Phone: the tab bar stays at the bottom, in reach of a thumb. */
function BottomTabs() {
  return (
    <nav
      aria-label="MyPD"
      className="fixed inset-x-0 bottom-0 px-2 pt-1 min-[360px]:px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <ul className="flex gap-0.5 rounded-full bg-chrome p-1 shadow-overlay min-[360px]:gap-1 min-[360px]:p-1.5">
        {TABS.map(({ label, Icon, screen }) => (
          <li key={label} className="min-w-0 flex-1">
            <TabLink
              screen={screen}
              className={cn(
                'flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-full text-meta text-chrome-muted outline-none focus-visible:ring-2 focus-visible:ring-chrome-ring',
                !screen && 'bg-chrome-foreground text-sm font-medium text-chrome',
              )}
            >
              <Icon {...ICON} className="size-5" />
              <span className="whitespace-nowrap">{label}</span>
            </TabLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function TabLink({
  screen,
  className,
  children,
}: {
  screen?: Screen
  className: string
  children: React.ReactNode
}) {
  if (!screen) {
    return (
      <Link to="/patient" aria-current="page" className={cn(className, FOCUS)}>
        {children}
      </Link>
    )
  }
  return (
    <Link to="/patient/$screen" params={{ screen }} className={cn(className, FOCUS)}>
      {children}
    </Link>
  )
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
    <div className="relative flex flex-col gap-1.5 px-1 pt-10 pb-2">
      <VantiveChevrons className="absolute top-3.5 right-1 h-3.5 w-[38.5px] text-primary opacity-40" />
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

function NightsCard({
  patientName,
  nights,
  newPatient,
  phone,
  isCarePartner,
}: {
  patientName: string
  nights: Treatment[]
  newPatient: boolean
  phone: string
  isCarePartner: boolean
}) {
  const summary = nightsSummary(nights, newPatient, isCarePartner)
  const whose = isCarePartner ? `${firstName(patientName)}’s` : 'Your'
  const title = nights.length >= 7 ? `${whose} last 7 nights` : `${whose} nights so far`
  const showCheckIn = !isCarePartner && summary.missed > 0

  return (
    <section
      aria-labelledby="nights-title"
      className="flex min-w-0 flex-col gap-5 rounded-2xl bg-card px-6 pt-6 pb-3"
    >
      <h2 id="nights-title" className="text-card-title font-semibold text-foreground">
        {title}
      </h2>

      {nights.length === 0 ? (
        <p className="text-base text-muted-foreground">
          Your treatments will show here the morning after each one.
        </p>
      ) : (
        <>
          <ol className="grid grid-cols-7">
            {nights.map((night) => (
              <NightBar key={night.id} night={night} />
            ))}
          </ol>
          <p className="max-w-[65ch] text-base text-foreground">{summary.text}</p>
        </>
      )}

      {showCheckIn && (
        <div className="flex flex-col gap-3">
          <Link
            to="/patient/$screen"
            params={{ screen: 'check-in' }}
            className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full')}
          >
            Start your check-in
            <VantiveChevrons />
          </Link>
          <p className="text-base text-muted-foreground">
            3 short questions about your nights. Your nurse sees your answers.
          </p>
        </div>
      )}

      <a
        href={`tel:${phone.replace(/\D/g, '')}`}
        className={cn('flex min-h-11 flex-wrap items-center gap-x-2 self-start rounded-lg', FOCUS)}
      >
        <Phone {...ICON} className="size-4 text-primary" />
        <span className={LINK_TEXT}>
          {isCarePartner ? 'Call the care team' : 'Call your care team'}
        </span>
        <span className="text-base text-muted-foreground tabular-nums">{phone}</span>
      </a>
    </section>
  )
}

/** One night: a bar filled to the share of the planned time, with a label if it ended early. */
function NightBar({ night }: { night: Treatment }) {
  const label = nightLabel(night)
  const share = night.plannedMinutes > 0 ? night.actualMinutes / night.plannedMinutes : 0
  const full = night.status === 'complete'
  return (
    <li className="flex min-w-0 flex-col items-center gap-2">
      <span className="sr-only">{nightDescription(night)}</span>
      <div
        aria-hidden="true"
        className={cn(
          'relative h-28 w-[18px] overflow-hidden rounded-full',
          full ? 'bg-muted' : 'bg-risk-medium-surface',
        )}
      >
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 rounded-full',
            full ? 'bg-input/60' : 'bg-risk-medium',
          )}
          style={{ height: `${Math.min(1, share) * 100}%` }}
        />
      </div>
      <span aria-hidden="true" className="text-sm text-muted-foreground">
        {formatShortDay(night.date)}
      </span>
      <span aria-hidden="true" className="min-h-5 text-sm font-medium text-risk-medium">
        {label}
      </span>
    </li>
  )
}

function SuppliesCard({ supply }: { supply: SupplyForecast | null }) {
  return (
    <section
      aria-labelledby="supplies-title"
      className="flex min-w-0 flex-col gap-1 rounded-2xl bg-card px-6 pt-6 pb-2"
    >
      <h2 id="supplies-title" className="text-base text-muted-foreground">
        Supplies
      </h2>
      {supply ? (
        <SupplyDetail supply={supply} />
      ) : (
        <p className="pb-4 text-base text-foreground">
          Your supply estimate will show here after your first delivery.
        </p>
      )}
    </section>
  )
}

function SupplyDetail({ supply }: { supply: SupplyForecast }) {
  const s = supplySummary(supply)
  const ok = s.status === 'ok'
  const StatusIcon = ok ? CircleCheck : CircleAlert
  return (
    <>
      <p className="text-display font-semibold text-foreground tabular-nums">{s.headline}</p>
      <p
        className={cn(
          'flex items-center gap-2 pt-1 text-base font-medium',
          ok ? 'text-risk-ok' : 'text-risk-medium',
        )}
      >
        <StatusIcon {...ICON} className="size-4 shrink-0" />
        {s.statusLabel}
      </p>
      <p className="max-w-[65ch] text-base text-muted-foreground">{s.detail}</p>
      <Link
        to="/patient/$screen"
        params={{ screen: 'supplies' }}
        className={cn('flex min-h-11 items-center gap-1 self-start rounded-lg', LINK_TEXT, FOCUS)}
      >
        {ok ? 'See your supplies' : 'Reorder supplies'}
        <ChevronRight {...ICON} className="size-4" />
      </Link>
    </>
  )
}

function MoreLinks({ data, isCarePartner }: { data: HomeSummary; isCarePartner: boolean }) {
  const { carePartner } = data.patient
  const sharing = carePartner !== undefined && data.consent.shareWithCarePartner
  const rows: { title: string; detail: string; Icon: LucideIcon; screen: Screen }[] = []

  if (!isCarePartner) {
    rows.push(
      sharing
        ? {
            title: `${carePartnerLabel(carePartner)} sees your updates`,
            detail: `Your ${carePartner.relationship.toLowerCase()} gets delivery and trip alerts`,
            Icon: UserRoundCheck,
            screen: 'care-partner',
          }
        : {
            title: 'Add someone to help',
            detail: 'A family member or friend can get delivery and trip alerts',
            Icon: UserRoundCheck,
            screen: 'care-partner',
          },
    )
  }
  rows.push({
    title: 'Planning a trip?',
    detail: 'You may be able to take treatment with you',
    Icon: Send,
    screen: 'trip',
  })

  return (
    <ul className="rounded-2xl bg-card pr-3 pl-5">
      {rows.map(({ title, detail, Icon, screen }) => (
        <li key={screen} className="border-b border-border last:border-b-0">
          <Link
            to="/patient/$screen"
            params={{ screen }}
            className={cn('flex min-h-[72px] items-center gap-3.5 rounded-lg py-[18px]', FOCUS)}
          >
            <Icon {...ICON} className="size-5 shrink-0 text-foreground" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-base">
              <span className="font-medium break-words text-foreground">{title}</span>
              <span className="text-muted-foreground">{detail}</span>
            </span>
            <ChevronRight {...ICON} className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Skeletons shaped like the greeting and the two cards, so nothing jumps when data arrives. */
function HomeSkeleton() {
  return (
    <LoadingState>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 px-1 pt-10 pb-2">
          <div className="h-9 w-3/4 rounded-lg bg-card" />
          <div className="h-5 w-1/2 rounded-lg bg-card" />
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="h-[420px] rounded-2xl bg-card" />
          <div className="flex flex-col gap-4">
            <div className="h-52 rounded-2xl bg-card" />
            <div className="h-36 rounded-2xl bg-card" />
          </div>
        </div>
      </div>
    </LoadingState>
  )
}
