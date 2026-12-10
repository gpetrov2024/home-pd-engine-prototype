import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, CircleMinus, MessageCircle, Phone } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import type { CarePartner } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/ui/button'
import { Portrait } from '@/ui/portrait'
import { ErrorState, LoadingState } from '@/ui/states'
import { carePartnerLabel, firstName } from '../home/content'
import { useMyPDAccount } from '../shared/account'
import { ConfirmDialog } from '../shared/ConfirmDialog'
import { MyPDPage } from '../shared/MyPDPage'
import { telHref } from '../shared/phone'
import { CARD, FOCUS, ICON, LINK_TEXT } from '../shared/styles'
import {
  fetchCareTeam,
  saveCarePartner,
  type CareTeam as CareTeamData,
  type CareTeamPreview,
} from './api'
import {
  CARE_PARTNER_CAN,
  CARE_PARTNER_CAN_YOU,
  carePartnerWithRelationship,
  checkCarePartner,
  savedMessage,
  type CarePartnerDraft,
  type CarePartnerErrors,
  type SavedChange,
} from './content'

/**
 * MYPD CARE TEAM (owner: Dylan). Answers "Who helps me with my treatment?"
 *
 * The nurse first, with a way to call. Then the care partner (J2-B1-d): the
 * patient adds one, changes their details or removes them. Adding one is the
 * patient's consent to share with them. A signed-in care partner sees the
 * same screen without the controls, since only the patient can change it.
 */

type Mode = 'view' | 'add' | 'edit'

export function CareTeam({ preview }: { preview?: CareTeamPreview }) {
  const { patientId, isCarePartner, today } = useMyPDAccount()
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<Mode>('view')
  const [removing, setRemoving] = useState(false)
  /** The calm message after a change, read out once by screen readers. */
  const [done, setDone] = useState<string | null>(null)
  const sectionTitle = useRef<HTMLHeadingElement>(null)

  const query = useQuery({
    queryKey: ['mypd-care-team', patientId, preview],
    queryFn: () => fetchCareTeam(patientId ?? '', preview),
    enabled: patientId !== null,
  })

  const save = useMutation({
    mutationFn: ({ carePartner }: { carePartner: CarePartner | null; change: SavedChange }) =>
      saveCarePartner(patientId ?? '', carePartner, today),
    onSuccess: (data, { carePartner, change }) => {
      queryClient.setQueryData(['mypd-care-team', patientId, preview], data)
      // Home and Sharing show the care partner too.
      void queryClient.invalidateQueries({ queryKey: ['mypd-home'] })
      void queryClient.invalidateQueries({ queryKey: ['mypd-consent'] })
      const who = carePartner ?? query.data?.carePartner
      if (who) setDone(savedMessage(change, who))
      setMode('view')
      setRemoving(false)
      // The button that saved is gone, so focus moves to the section's heading.
      requestAnimationFrame(() => sectionTitle.current?.focus())
    },
  })

  function start(next: Mode) {
    save.reset()
    setDone(null)
    setMode(next)
  }

  const data = query.data
  const accountName = isCarePartner ? (data?.carePartner?.name ?? undefined) : data?.patientName
  return (
    <MyPDPage current="care-team" accountName={accountName} isCarePartner={isCarePartner}>
      <div className="flex flex-col gap-1.5 px-1 pt-6 pb-2">
        <h1
          id="care-team-title"
          tabIndex={-1}
          className="text-title font-semibold text-balance text-foreground outline-none"
        >
          Care team
        </h1>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {isCarePartner && data
            ? `The people who help ${firstName(data.patientName)} with treatment at home.`
            : 'The people who help you with treatment at home.'}
        </p>
      </div>

      <p role="status" aria-live="polite" className="empty:hidden">
        {done && (
          <span
            className={cn(
              CARD,
              'flex items-start gap-3 border border-border p-5 text-base break-words text-foreground',
            )}
          >
            <CircleCheck {...ICON} className="mt-0.5 size-5 shrink-0 text-risk-ok" />
            {done}
          </span>
        )}
      </p>

      {query.isPending && patientId !== null ? (
        <LoadingState>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <div className="h-56 rounded-2xl bg-card" />
            <div className="h-80 rounded-2xl bg-card" />
          </div>
        </LoadingState>
      ) : query.isError || patientId === null || !data ? (
        <ErrorState title="We couldn’t load your care team" onRetry={() => void query.refetch()}>
          Nothing has changed. Try again, or call your care team at (555) 010-0100.
        </ErrorState>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <NurseCard data={data} isCarePartner={isCarePartner} />
          <section
            aria-labelledby="care-partner-title"
            className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
          >
            <h2
              id="care-partner-title"
              ref={sectionTitle}
              tabIndex={-1}
              className="text-card-title font-semibold text-foreground outline-none"
            >
              {isCarePartner
                ? `${firstName(data.patientName)}’s care partner`
                : 'Your care partner'}
            </h2>
            {isCarePartner ? (
              <CarePartnerSelf data={data} />
            ) : mode !== 'view' ? (
              <CarePartnerForm
                initial={mode === 'edit' ? data.carePartner : null}
                pending={save.isPending}
                failed={save.isError}
                onCancel={() => setMode('view')}
                onSave={(carePartner) =>
                  save.mutate({ carePartner, change: mode === 'edit' ? 'changed' : 'added' })
                }
              />
            ) : data.carePartner ? (
              <CarePartnerDetails
                carePartner={data.carePartner}
                sharing={data.sharingWithCarePartner}
                onEdit={() => start('edit')}
                onRemove={() => {
                  save.reset()
                  setRemoving(true)
                }}
              />
            ) : (
              <NoCarePartner onAdd={() => start('add')} />
            )}
          </section>
        </div>
      )}

      {data?.carePartner && !isCarePartner && (
        <ConfirmDialog
          open={removing}
          onOpenChange={(open) => !open && setRemoving(false)}
          title={`Remove ${carePartnerLabel(data.carePartner).replace(/^Your /, 'your ')} as your care partner?`}
          confirmLabel="Remove"
          cancelLabel="Keep them"
          onConfirm={() => save.mutate({ carePartner: null, change: 'removed' })}
          pending={save.isPending}
          error={save.isError ? SAVE_ERROR : undefined}
          fallbackFocusId="care-team-title"
        >
          <p>If you remove them:</p>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>They won’t see your treatments or supplies in MyPD.</li>
            <li>They won’t get delivery or trip alerts.</li>
            <li>Your nurse can still call them if you ask.</li>
            <li>You can add them again here at any time.</li>
          </ul>
        </ConfirmDialog>
      )}
    </MyPDPage>
  )
}

const SAVE_ERROR = 'We couldn’t save this, so nothing has changed. Please try again.'

function NurseCard({ data, isCarePartner }: { data: CareTeamData; isCarePartner: boolean }) {
  return (
    <section
      aria-labelledby="nurse-title"
      className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
    >
      <h2 id="nurse-title" className="text-card-title font-semibold text-foreground">
        {isCarePartner ? `${firstName(data.patientName)}’s nurse` : 'Your nurse'}
      </h2>
      <div className="flex items-center gap-4">
        <Portrait name={data.nurseName} size="lg" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-section font-semibold break-words text-foreground">{data.nurseName}</p>
          <p className="text-base text-muted-foreground">PD nurse, {data.clinicName}</p>
        </div>
      </div>
      <p className="max-w-[65ch] text-base text-foreground">
        {isCarePartner
          ? `Call or send a message with questions about ${firstName(data.patientName)}’s treatment, supplies or how they’re feeling.`
          : 'Call or send a message with questions about treatment, supplies or how you’re feeling.'}
      </p>
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
        <a
          href={telHref(data.careTeamPhone)}
          className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full sm:w-auto')}
        >
          <Phone {...ICON} className="size-5" />
          Call {data.careTeamPhone}
        </a>
        <Link
          to="/patient/messages"
          className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full sm:w-auto')}
        >
          <MessageCircle {...ICON} className="size-5" />
          Message
        </Link>
      </div>
      <p className="text-base text-muted-foreground">
        Can’t talk on the phone? Send a message instead.
      </p>
      <p className="text-base text-muted-foreground">In an emergency, call 911.</p>
    </section>
  )
}

function CanList({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2 text-base text-foreground">
          <CircleCheck {...ICON} className="mt-1 size-4 shrink-0 text-risk-ok" />
          {item}
        </li>
      ))}
    </ul>
  )
}

function NoCarePartner({ onAdd }: { onAdd: () => void }) {
  return (
    <>
      <p className="max-w-[65ch] text-base text-foreground">
        A family member or friend can help with your treatment. Once you add them, they can:
      </p>
      <CanList items={CARE_PARTNER_CAN} />
      <Button size="lg" onClick={onAdd} className="mt-1 w-full sm:w-auto">
        Add a care partner
      </Button>
    </>
  )
}

function CarePartnerDetails({
  carePartner,
  sharing,
  onEdit,
  onRemove,
}: {
  carePartner: CarePartner
  sharing: boolean
  onEdit: () => void
  onRemove: () => void
}) {
  return (
    <>
      <div className="flex items-center gap-4">
        <Portrait name={carePartner.name} size="lg" />
        <p className="min-w-0 text-section font-semibold break-words text-foreground">
          {carePartnerWithRelationship(carePartner)}
        </p>
      </div>
      {sharing ? (
        <>
          <p className="text-base text-foreground">They can:</p>
          <CanList items={CARE_PARTNER_CAN} />
        </>
      ) : (
        <p className="flex max-w-[65ch] items-start gap-2 text-base text-foreground">
          <CircleMinus {...ICON} className="mt-1 size-4 shrink-0 text-muted-foreground" />
          <span>
            Sharing with them is off, so they don’t see your updates.{' '}
            <Link to="/patient/sharing" className={cn(LINK_TEXT, 'rounded-sm text-base', FOCUS)}>
              Turn it on in Sharing
            </Link>
          </span>
        </p>
      )}
      <div className="mt-1 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button variant="secondary" size="lg" onClick={onEdit}>
          Change their details
        </Button>
        <Button variant="quiet" size="lg" onClick={onRemove}>
          Remove care partner
        </Button>
      </div>
    </>
  )
}

/** What a signed-in care partner sees. Only the patient can change it. */
function CarePartnerSelf({ data }: { data: CareTeamData }) {
  const first = firstName(data.patientName)
  if (!data.carePartner || !data.sharingWithCarePartner) {
    return (
      <p className="max-w-[65ch] text-base text-foreground">
        {first} isn’t sharing updates with you right now. If you have questions, call the care team.
      </p>
    )
  }
  return (
    <>
      <p className="text-base break-words text-foreground">
        You’re listed as {first}’s {data.carePartner.relationship.toLowerCase()}. You can:
      </p>
      <CanList items={CARE_PARTNER_CAN_YOU(data.patientName)} />
      <p className="max-w-[65ch] text-base text-muted-foreground">Only {first} can change this.</p>
    </>
  )
}

function CarePartnerForm({
  initial,
  pending,
  failed,
  onCancel,
  onSave,
}: {
  initial: CarePartner | null
  pending: boolean
  failed: boolean
  onCancel: () => void
  onSave: (carePartner: CarePartner) => void
}) {
  const [draft, setDraft] = useState<CarePartnerDraft>({
    name: initial?.name ?? '',
    relationship: initial?.relationship ?? '',
  })
  const [errors, setErrors] = useState<CarePartnerErrors>({})
  const [touched, setTouched] = useState<Record<keyof CarePartnerDraft, boolean>>({
    name: false,
    relationship: false,
  })
  const nameInput = useRef<HTMLInputElement>(null)
  const relationshipInput = useRef<HTMLInputElement>(null)

  useEffect(() => nameInput.current?.focus(), [])

  const set = (key: keyof CarePartnerDraft, value: string) => {
    const next = { ...draft, [key]: value }
    setDraft(next)
    // Once a field has been left or a save tried, its error updates as they type.
    if (touched[key]) setErrors((e) => ({ ...e, [key]: checkCarePartner(next).errors[key] }))
  }

  const blur = (key: keyof CarePartnerDraft) => {
    // Leaving a field they never typed in stays quiet: an error here would push
    // the save button down mid-tap, so the tap would miss it.
    if (!touched[key] && draft[key] === '') return
    setTouched((t) => ({ ...t, [key]: true }))
    setErrors((e) => ({ ...e, [key]: checkCarePartner(draft).errors[key] }))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pending) return
    const result = checkCarePartner(draft)
    setTouched({ name: true, relationship: true })
    setErrors(result.errors)
    if (!result.carePartner) {
      ;(result.errors.name ? nameInput : relationshipInput).current?.focus()
      return
    }
    onSave(result.carePartner)
  }

  return (
    <form noValidate onSubmit={submit} className="flex w-full flex-col gap-5">
      <Field
        inputRef={nameInput}
        label="Their name"
        value={draft.name}
        onChange={(v) => set('name', v)}
        onBlur={() => blur('name')}
        error={errors.name}
      />
      <Field
        inputRef={relationshipInput}
        label="How they’re related to you"
        hint="For example, daughter, husband or friend"
        value={draft.relationship}
        onChange={(v) => set('relationship', v)}
        onBlur={() => blur('relationship')}
        error={errors.relationship}
      />
      {!initial && (
        <div className="flex flex-col gap-2">
          <p className="text-base text-foreground">When you add them, they can:</p>
          <CanList items={CARE_PARTNER_CAN} />
          <p className="max-w-[65ch] text-base text-muted-foreground">
            You can remove them here, or stop sharing with them in Sharing, at any time.
          </p>
        </div>
      )}
      {failed && (
        <p role="alert" className="text-base font-medium text-risk-high">
          {SAVE_ERROR}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" size="lg" forward={!pending && !initial} aria-disabled={pending}>
          {pending ? 'Saving…' : initial ? 'Save changes' : 'Add care partner'}
        </Button>
        <Button type="button" variant="secondary" size="lg" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

const INPUT =
  'min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-risk-high'

function Field({
  inputRef,
  label,
  hint,
  value,
  onChange,
  onBlur,
  error,
}: {
  inputRef: RefObject<HTMLInputElement | null>
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  error?: string
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-base font-medium text-foreground">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-base text-muted-foreground">
          {hint}
        </p>
      )}
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        // Someone else's details, so the browser shouldn't fill in the patient's own.
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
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
