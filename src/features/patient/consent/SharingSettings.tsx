import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, CircleMinus, Phone } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { accountName } from '@/app/accounts'
import { useSession } from '@/app/session'
import { emit } from '@/engine/events'
import { cn } from '@/lib/utils'
import { Button } from '@/ui/button'
import { SimulatedTag } from '@/ui/simulated-tag'
import { ErrorState, LoadingState } from '@/ui/states'
import { carePartnerLabel, firstName, formatLongDate } from '../home/content'
import { useMyPDAccount } from '../shared/account'
import { ConfirmDialog } from '../shared/ConfirmDialog'
import { MyPDPage } from '../shared/MyPDPage'
import { telHref } from '../shared/phone'
import { CARD, FOCUS, ICON, LINK_TEXT } from '../shared/styles'
import {
  fetchSharing,
  saveSharing,
  type Sharing,
  type SharingChange,
  type SharingPreview,
} from './api'

/**
 * MYPD SHARING SETTINGS (owner: Dylan). Answers "Who sees my treatment data?"
 *
 * Stopping either kind of sharing asks to confirm first and says what changes.
 * Stopping the care team's check sends 'consent.withdrawn', so the engine
 * stops scoring the patient and they drop off the nurse's risk list.
 */

type Asking = 'engine' | 'care-partner' | null

export function SharingSettings({ preview }: { preview?: SharingPreview }) {
  const { patientId, today, isCarePartner } = useMyPDAccount()
  const accountId = useSession((s) => s.accountId)
  const queryClient = useQueryClient()
  const [asking, setAsking] = useState<Asking>(null)
  /** The calm message after a change, read out once by screen readers. */
  const [done, setDone] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['mypd-consent', patientId, preview],
    queryFn: () => fetchSharing(patientId ?? '', preview),
    enabled: patientId !== null,
  })

  const save = useMutation({
    mutationFn: (change: SharingChange) => saveSharing(patientId ?? '', change, today),
    onSuccess: (consent, change) => {
      if (change.shareWithEngine === false)
        emit('consent.withdrawn', { patientId: consent.patientId, date: today })
      void queryClient.invalidateQueries({ queryKey: ['mypd-consent'] })
      void queryClient.invalidateQueries({ queryKey: ['mypd-home'] })
      setAsking(null)
      setDone(doneMessage(change, query.data))
    },
  })

  function ask(which: Asking) {
    save.reset()
    setDone(null)
    setAsking(which)
  }

  const data = query.data
  return (
    <MyPDPage
      accountName={isCarePartner ? (accountName(accountId) ?? undefined) : data?.patientName}
      isCarePartner={isCarePartner}
    >
      <div className="flex flex-col gap-1.5 px-1 pt-6 pb-2">
        <h1
          id="sharing-title"
          tabIndex={-1}
          className="text-title font-semibold text-balance text-foreground outline-none"
        >
          Sharing
        </h1>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {isCarePartner && data
            ? `${firstName(data.patientName)} chooses who sees ${firstName(data.patientName)}’s treatment data. Only ${firstName(data.patientName)} can change it.`
            : 'You choose who sees your treatment data. You can change this at any time.'}
        </p>
      </div>

      <p role="status" aria-live="polite" className="empty:hidden">
        {done && (
          <span
            className={cn(
              CARD,
              'flex items-start gap-3 border border-border p-5 text-base text-foreground',
            )}
          >
            <CircleCheck {...ICON} className="mt-0.5 size-5 shrink-0 text-risk-ok" />
            {done}
          </span>
        )}
      </p>

      {query.isPending && patientId !== null ? (
        <LoadingState>
          <div className="flex flex-col gap-4">
            <div className="h-64 rounded-2xl bg-card" />
            <div className="h-44 rounded-2xl bg-card" />
          </div>
        </LoadingState>
      ) : query.isError || patientId === null || !data ? (
        <ErrorState
          title="We couldn’t load your sharing settings"
          onRetry={() => void query.refetch()}
        >
          Nothing has changed. Your settings are the same as before. Try again, or call your care
          team at (555) 010-0100.
        </ErrorState>
      ) : isCarePartner ? (
        <CarePartnerView data={data} />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <EngineCard data={data} onStop={() => ask('engine')} />
          <CarePartnerCard
            data={data}
            onStop={() => ask('care-partner')}
            onStart={() => save.mutate({ shareWithCarePartner: true })}
            starting={save.isPending && asking === null}
          />
        </div>
      )}

      {data && !isCarePartner && (
        <>
          <ConfirmDialog
            open={asking === 'engine'}
            onOpenChange={(open) => !open && setAsking(null)}
            title="Stop sharing with your care team’s check?"
            confirmLabel="Stop sharing"
            cancelLabel="Keep sharing"
            onConfirm={() => save.mutate({ shareWithEngine: false })}
            pending={save.isPending}
            error={save.isError ? SAVE_ERROR : undefined}
            fallbackFocusId="sharing-title"
          >
            <p>If you stop sharing:</p>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>Your nurse won’t get alerts when your treatments change.</li>
              <li>You can still call your nurse, and they can still call you.</li>
              <li>Your cycler and your treatments stay the same.</li>
              <li>To start sharing again, call your care team at {data.careTeamPhone}.</li>
            </ul>
          </ConfirmDialog>
          {data.carePartner && (
            <ConfirmDialog
              open={asking === 'care-partner'}
              onOpenChange={(open) => !open && setAsking(null)}
              title={`Stop sharing with ${carePartnerLabel(data.carePartner).replace(/^Your /, 'your ')}?`}
              confirmLabel="Stop sharing"
              cancelLabel="Keep sharing"
              onConfirm={() => save.mutate({ shareWithCarePartner: false })}
              pending={save.isPending}
              error={save.isError ? SAVE_ERROR : undefined}
              fallbackFocusId="sharing-title"
            >
              <p>If you stop sharing:</p>
              <ul className="flex list-disc flex-col gap-2 pl-5">
                <li>They won’t see your treatments in MyPD anymore.</li>
                <li>They won’t get delivery or trip alerts.</li>
                <li>You can turn this back on here at any time.</li>
              </ul>
            </ConfirmDialog>
          )}
        </>
      )}
    </MyPDPage>
  )
}

const SAVE_ERROR = 'We couldn’t save this, so nothing has changed. Please try again.'

function doneMessage(change: SharingChange, data: Sharing | undefined): string {
  if (change.shareWithEngine === false) {
    return 'Sharing with your care team’s check is off. Keep doing your treatments as usual. Your nurse is still there if you need them.'
  }
  const who = data?.carePartner ? carePartnerLabel(data.carePartner) : 'Your care partner'
  return change.shareWithCarePartner
    ? `${who} can see your updates again.`
    : `${who} no longer sees your updates. You can turn this back on here at any time.`
}

function Status({ on, children }: { on: boolean; children: ReactNode }) {
  const Icon = on ? CircleCheck : CircleMinus
  return (
    <p
      className={cn(
        'flex items-center gap-2 text-base font-medium',
        on ? 'text-risk-ok' : 'text-muted-foreground',
      )}
    >
      <Icon {...ICON} className="size-4 shrink-0" />
      {children}
    </p>
  )
}

/**
 * A care partner reads what the patient shares, and can't change it: consent is
 * the patient's own. No stop or start controls here.
 */
function CarePartnerView({ data }: { data: Sharing }) {
  const name = firstName(data.patientName)
  return (
    <section
      aria-labelledby="shared-with-you-title"
      className={cn(CARD, 'flex max-w-[65ch] min-w-0 flex-col items-start gap-4 p-6')}
    >
      <h2 id="shared-with-you-title" className="text-card-title font-semibold text-foreground">
        What {name} shares
      </h2>
      <div className="flex flex-col gap-1">
        <p className="text-base text-foreground">With you</p>
        <Status on={data.consent.shareWithCarePartner}>
          {data.consent.shareWithCarePartner ? 'Sharing' : 'Not sharing'}
        </Status>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-base text-foreground">With the care team’s check</p>
        <Status on={data.consent.shareWithEngine}>
          {data.consent.shareWithEngine ? 'Sharing' : 'Not sharing'}
        </Status>
      </div>
      <SimulatedTag>Simulated in this demo</SimulatedTag>
      <a
        href={telHref(data.careTeamPhone)}
        className={cn('flex min-h-11 flex-wrap items-center gap-x-2 rounded-lg', FOCUS)}
      >
        <Phone {...ICON} className="size-4 text-primary" />
        <span className={LINK_TEXT}>Questions? Call the care team</span>
        <span className="text-base text-muted-foreground tabular-nums">{data.careTeamPhone}</span>
      </a>
    </section>
  )
}

function EngineCard({ data, onStop }: { data: Sharing; onStop: () => void }) {
  const on = data.consent.shareWithEngine
  return (
    <section
      aria-labelledby="engine-title"
      className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
    >
      <h2 id="engine-title" className="text-card-title font-semibold text-foreground">
        Your care team’s check
      </h2>
      <Status on={on}>
        {on ? 'Sharing' : `Not sharing since ${formatLongDate(data.consent.updatedOn)}`}
      </Status>
      <p className="max-w-[65ch] text-base text-foreground">
        Each night, a computer program looks at the treatment data from your cycler. If something
        changes, like treatments ending early, it lets your nurse know so they can check on you. It
        suggests. Your nurse decides.
      </p>
      <SimulatedTag>Simulated in this demo</SimulatedTag>
      {on ? (
        <Button
          variant="secondary"
          size="lg"
          onClick={onStop}
          aria-describedby="engine-title"
          className="mt-1 w-full sm:w-auto"
        >
          Stop sharing
        </Button>
      ) : (
        <a
          href={telHref(data.careTeamPhone)}
          className={cn('flex min-h-11 flex-wrap items-center gap-x-2 rounded-lg', FOCUS)}
        >
          <Phone {...ICON} className="size-4 text-primary" />
          <span className={LINK_TEXT}>Call to start sharing again</span>
          <span className="text-base text-muted-foreground tabular-nums">{data.careTeamPhone}</span>
        </a>
      )}
    </section>
  )
}

function CarePartnerCard({
  data,
  onStop,
  onStart,
  starting,
}: {
  data: Sharing
  onStop: () => void
  onStart: () => void
  starting: boolean
}) {
  const { carePartner } = data
  const on = data.consent.shareWithCarePartner
  return (
    <section
      aria-labelledby="care-partner-title"
      className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
    >
      <h2 id="care-partner-title" className="text-card-title font-semibold text-foreground">
        Your care partner
      </h2>
      {!carePartner ? (
        <p className="max-w-[65ch] text-base text-muted-foreground">
          No one else sees your updates. Later, you’ll be able to add a family member or friend to
          get delivery and trip alerts.
        </p>
      ) : (
        <>
          <Status on={on}>{on ? 'Sharing' : 'Not sharing'}</Status>
          <p className="max-w-[65ch] text-base break-words text-foreground">
            {on
              ? `${carePartnerLabel(carePartner)} sees your treatments and gets delivery and trip alerts.`
              : `${carePartnerLabel(carePartner)} doesn’t see your updates.`}
          </p>
          {on ? (
            <Button
              variant="secondary"
              size="lg"
              onClick={onStop}
              aria-describedby="care-partner-title"
              className="mt-1 w-full sm:w-auto"
            >
              Stop sharing
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="lg"
              onClick={onStart}
              disabled={starting}
              className="mt-1 w-full sm:w-auto"
            >
              {starting ? 'Saving…' : 'Start sharing again'}
            </Button>
          )}
        </>
      )}
    </section>
  )
}
