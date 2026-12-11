import { Link } from '@tanstack/react-router'
import {
  Globe,
  House,
  MessageCircle,
  Package,
  Phone,
  UserRound,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useLanguage, useT, type Translate } from '@/app/language'
import { useSession } from '@/app/session'
import { cn } from '@/lib/utils'
import { VantiveV } from '@/ui/brand'
import { Portrait } from '@/ui/portrait'
import { CARE_TEAM_PHONE, telHref } from './phone'
import { FOCUS, ICON } from './styles'

/**
 * THE MYPD FRAME (owner: Dylan), from the Figma hero screen "Patient home v2":
 * the app bar, the tabs and the page width. Every MyPD screen sits inside it.
 *
 * Phone (under 768px): tab bar fixed at the bottom, in reach of a thumb.
 * Tablet and up: the tabs sit in the app bar. Content is at most 1040px wide.
 */

export type MyPDTab = 'home' | 'supplies' | 'care-team'

/**
 * Only built screens get a tab, so no tab opens a dead end. The nights chart on
 * Home covers treatments until a Treatments screen traces to the PRD.
 */
const TABS: readonly { id: MyPDTab; label: (t: Translate) => string; Icon: LucideIcon }[] = [
  { id: 'home', label: (t) => t('Home', 'Inicio'), Icon: House },
  { id: 'supplies', label: (t) => t('Supplies', 'Suministros'), Icon: Package },
  { id: 'care-team', label: (t) => t('Care team', 'Equipo'), Icon: UsersRound },
]

const TAB_PATH = {
  home: '/patient',
  supplies: '/patient/supplies',
  'care-team': '/patient/care-team',
} as const

export function MyPDPage({
  current,
  accountName,
  isCarePartner = false,
  careTeamPhone = CARE_TEAM_PHONE,
  children,
}: {
  /** The tab this screen belongs to, if any. */
  current?: MyPDTab
  /** The signed-in patient or care partner, for the account button's name. */
  accountName?: string
  isCarePartner?: boolean
  /** The number the call button dials, on every screen and size. A message button sits beside it. */
  careTeamPhone?: string
  children: ReactNode
}) {
  return (
    <div className="min-h-dvh bg-muted dark:bg-background">
      <div className="mx-auto flex w-full max-w-[65rem] flex-col gap-4 px-4 pt-3 pb-32 md:px-8 md:pb-12">
        <header className="flex items-center justify-between gap-4 pl-1">
          <Link to="/patient" className={cn('flex min-h-11 items-center gap-2 rounded-lg', FOCUS)}>
            <VantiveV className="h-[18px] w-[23px] text-primary" />
            <span className="text-card-title font-semibold text-primary">MyPD</span>
          </Link>
          <TopTabs current={current} />
          <div className="flex items-center gap-2">
            <MessageButton isCarePartner={isCarePartner} />
            <CallButton phone={careTeamPhone} isCarePartner={isCarePartner} />
            <AccountButton accountName={accountName} isCarePartner={isCarePartner} />
          </div>
        </header>
        {children}
        <LanguageSwitch />
      </div>
      <BottomTabs current={current} />
    </div>
  )
}

/**
 * Read MyPD in English or Spanish. At the foot of every screen, in the same place,
 * so it never crowds the app bar on a 320px phone. The button names the other
 * language in that language ("Español"), the way people look for it.
 */
function LanguageSwitch() {
  const language = useLanguage()
  const setLanguage = useSession((s) => s.setLanguage)
  const other = language === 'en' ? 'es' : 'en'
  return (
    <div className="flex justify-center border-t border-border pt-4 md:justify-start">
      <button
        type="button"
        lang={other}
        onClick={() => setLanguage(other)}
        className={cn(
          'flex min-h-11 items-center gap-2 rounded-full px-3 text-base font-medium text-primary hover:bg-accent',
          FOCUS,
        )}
      >
        <Globe {...ICON} className="size-5" />
        {other === 'es' ? 'Ver en español' : 'View in English'}
      </button>
    </div>
  )
}

/**
 * For when a call won't work: on every MyPD screen, beside the call button.
 * Opens the messages screen (simulated Azure Communication Services).
 */
function MessageButton({ isCarePartner }: { isCarePartner: boolean }) {
  const t = useT()
  return (
    <Link
      to="/patient/messages"
      aria-label={
        isCarePartner
          ? t('Message the care team', 'Enviar un mensaje al equipo de atención')
          : t('Message your care team', 'Enviar un mensaje a su equipo de atención')
      }
      activeProps={{ 'aria-current': 'page', className: 'bg-selected' }}
      inactiveProps={{ className: 'bg-card hover:bg-accent' }}
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-full border border-border text-primary',
        FOCUS,
      )}
    >
      <MessageCircle {...ICON} className="size-5" />
    </Link>
  )
}

/** One press to the care team, from the top of the screen, as the stroke-care apps do. */
function CallButton({ phone, isCarePartner }: { phone: string; isCarePartner: boolean }) {
  const t = useT()
  const who = isCarePartner
    ? t('Call the care team', 'Llamar al equipo de atención')
    : t('Call your care team', 'Llamar a su equipo de atención')
  return (
    <a
      href={telHref(phone)}
      aria-label={`${who}, ${phone}`}
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary hover:bg-accent',
        FOCUS,
      )}
    >
      <Phone {...ICON} className="size-5" />
    </a>
  )
}

function AccountButton({
  accountName,
  isCarePartner,
}: {
  accountName?: string
  isCarePartner: boolean
}) {
  const t = useT()
  const yours = t('Your account', 'Su cuenta')
  const label = accountName ? `${yours}, ${accountName}` : yours
  const className = cn(
    'flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-accent',
    FOCUS,
  )
  // Their photo when there is one (simulated person), else a person icon. Never initials:
  // visible letters that differ from the spoken name fail WCAG 2.5.3 Label in Name.
  const content = accountName ? (
    <Portrait name={accountName} className="size-full border-0" />
  ) : (
    <UserRound {...ICON} className="size-5" />
  )
  // The patient's account opens their sharing settings. A care partner's account isn't built yet.
  return isCarePartner ? (
    <Link
      to="/patient/$screen"
      params={{ screen: 'account' }}
      aria-label={label}
      className={className}
    >
      {content}
    </Link>
  ) : (
    <Link to="/patient/sharing" aria-label={label} className={className}>
      {content}
    </Link>
  )
}

function TabLink({
  id,
  current,
  className,
  children,
}: {
  id: MyPDTab
  current?: MyPDTab
  className: string
  children: ReactNode
}) {
  const ariaCurrent = id === current ? ('page' as const) : undefined
  return (
    <Link to={TAB_PATH[id]} aria-current={ariaCurrent} className={cn(className, FOCUS)}>
      {children}
    </Link>
  )
}

function TopTabs({ current }: { current?: MyPDTab }) {
  const t = useT()
  return (
    <nav aria-label="MyPD" className="hidden md:block">
      <ul className="flex gap-1 rounded-full border border-border bg-card p-1">
        {TABS.map(({ id, label }) => (
          <li key={id}>
            <TabLink
              id={id}
              current={current}
              className={cn(
                'flex min-h-11 items-center rounded-full px-4 text-sm text-foreground hover:bg-accent',
                id === current && 'bg-chrome font-semibold text-chrome-foreground hover:bg-chrome',
              )}
            >
              {label(t)}
            </TabLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function BottomTabs({ current }: { current?: MyPDTab }) {
  const t = useT()
  return (
    <nav
      aria-label="MyPD"
      className="fixed inset-x-0 bottom-0 px-2 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))] min-[360px]:px-4 md:hidden"
    >
      <ul className="flex gap-0.5 rounded-full bg-chrome p-1 shadow-overlay min-[360px]:gap-1 min-[360px]:p-1.5">
        {TABS.map(({ id, label, Icon }) => (
          <li key={id} className="min-w-0 flex-1">
            <TabLink
              id={id}
              current={current}
              className={cn(
                'flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-full text-meta text-chrome-muted outline-none focus-visible:ring-2 focus-visible:ring-chrome-ring',
                id === current && 'bg-chrome-foreground text-sm font-medium text-chrome',
              )}
            >
              <Icon {...ICON} className="size-5" />
              <span className="whitespace-nowrap">{label(t)}</span>
            </TabLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
