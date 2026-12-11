import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, CircleMinus, MessageCircle, Phone } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import { useLanguage, useT } from '@/app/language'
import type { CarePartner } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/ui/button'
import { Portrait } from '@/ui/portrait'
import { ErrorState, LoadingState } from '@/ui/states'
import { carePartnerLabel, firstName, relationshipWord } from '../home/content'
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
  carePartnerCan,
  carePartnerCanYou,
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
  const t = useT()
  const lang = useLanguage()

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
      if (who) setDone(savedMessage(change, who, lang))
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
          {t('Care team', 'Equipo de atención')}
        </h1>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {isCarePartner && data
            ? t(
                `The people who help ${firstName(data.patientName)} with treatment at home.`,
                `Las personas que ayudan a ${firstName(data.patientName)} con el tratamiento en casa.`,
              )
            : t(
                'The people who help you with treatment at home.',
                'Las personas que le ayudan con el tratamiento en casa.',
              )}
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
        <ErrorState
          title={t('We couldn’t load your care team', 'No pudimos cargar su equipo de atención')}
          onRetry={() => void query.refetch()}
        >
          {t(
            'Nothing has changed. Try again, or call your care team at (555) 010-0100.',
            'No ha cambiado nada. Inténtelo de nuevo o llame a su equipo de atención al (555) 010-0100.',
          )}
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
                ? t(
                    `${firstName(data.patientName)}’s care partner`,
                    `Acompañante de ${firstName(data.patientName)}`,
                  )
                : t('Your care partner', 'Su acompañante')}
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
          title={t(
            `Remove ${carePartnerLabel(data.carePartner).replace(/^Your /, 'your ')} as your care partner?`,
            `¿Quitar a ${carePartnerLabel(data.carePartner, lang).replace(/^Su /, 'su ')} como su acompañante?`,
          )}
          confirmLabel={t('Remove', 'Quitar')}
          cancelLabel={t('Keep them', 'Mantener')}
          onConfirm={() => save.mutate({ carePartner: null, change: 'removed' })}
          pending={save.isPending}
          error={save.isError ? saveError(lang) : undefined}
          fallbackFocusId="care-team-title"
        >
          <p>{t('If you remove them:', 'Si lo quita:')}</p>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>
              {t(
                'They won’t see your treatments or supplies in MyPD.',
                'No verá sus tratamientos ni suministros en MyPD.',
              )}
            </li>
            <li>
              {t(
                'They won’t get delivery or trip alerts.',
                'No recibirá avisos de entregas ni de viajes.',
              )}
            </li>
            <li>
              {t(
                'Your nurse can still call them if you ask.',
                'Su equipo de enfermería todavía puede llamarle si usted lo pide.',
              )}
            </li>
            <li>
              {t(
                'You can add them again here at any time.',
                'Puede agregarlo de nuevo aquí cuando quiera.',
              )}
            </li>
          </ul>
        </ConfirmDialog>
      )}
    </MyPDPage>
  )
}

const saveError = (lang: 'en' | 'es') =>
  lang === 'es'
    ? 'No pudimos guardar esto, así que no ha cambiado nada. Inténtelo de nuevo.'
    : 'We couldn’t save this, so nothing has changed. Please try again.'

function NurseCard({ data, isCarePartner }: { data: CareTeamData; isCarePartner: boolean }) {
  const t = useT()
  const first = firstName(data.patientName)
  return (
    <section
      aria-labelledby="nurse-title"
      className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
    >
      <h2 id="nurse-title" className="text-card-title font-semibold text-foreground">
        {isCarePartner
          ? t(`${first}’s nurse`, `Enfermería de ${first}`)
          : t('Your nurse', 'Su equipo de enfermería')}
      </h2>
      <div className="flex items-center gap-4">
        <Portrait name={data.nurseName} size="lg" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-section font-semibold break-words text-foreground">{data.nurseName}</p>
          <p className="text-base text-muted-foreground">
            {t(`PD nurse, ${data.clinicName}`, `Enfermería de DP, ${data.clinicName}`)}
          </p>
        </div>
      </div>
      <p className="max-w-[65ch] text-base text-foreground">
        {isCarePartner
          ? t(
              `Call or send a message with questions about ${first}’s treatment, supplies or how they’re feeling.`,
              `Llame o envíe un mensaje si tiene preguntas sobre el tratamiento de ${first}, sus suministros o cómo se siente.`,
            )
          : t(
              'Call or send a message with questions about treatment, supplies or how you’re feeling.',
              'Llame o envíe un mensaje si tiene preguntas sobre el tratamiento, los suministros o cómo se siente.',
            )}
      </p>
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
        <a
          href={telHref(data.careTeamPhone)}
          className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full sm:w-auto')}
        >
          <Phone {...ICON} className="size-5" />
          {t('Call', 'Llamar al')} {data.careTeamPhone}
        </a>
        <Link
          to="/patient/messages"
          className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full sm:w-auto')}
        >
          <MessageCircle {...ICON} className="size-5" />
          {t('Message', 'Mensaje')}
        </Link>
      </div>
      <p className="text-base text-muted-foreground">
        {t(
          'Can’t talk on the phone? Send a message instead.',
          '¿No puede hablar por teléfono? Envíe un mensaje.',
        )}
      </p>
      <p className="text-base text-muted-foreground">
        {t('In an emergency, call 911.', 'En una emergencia, llame al 911.')}
      </p>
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
  const t = useT()
  const lang = useLanguage()
  return (
    <>
      <p className="max-w-[65ch] text-base text-foreground">
        {t(
          'A family member or friend can help with your treatment. Once you add them, they can:',
          'Un familiar o amigo puede ayudarle con su tratamiento. Cuando lo agregue, podrá:',
        )}
      </p>
      <CanList items={carePartnerCan(lang)} />
      <Button size="lg" onClick={onAdd} className="mt-1 w-full sm:w-auto">
        {t('Add a care partner', 'Agregar acompañante')}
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
  const t = useT()
  const lang = useLanguage()
  return (
    <>
      <div className="flex items-center gap-4">
        <Portrait name={carePartner.name} size="lg" />
        <p className="min-w-0 text-section font-semibold break-words text-foreground">
          {carePartnerWithRelationship(carePartner, lang)}
        </p>
      </div>
      {sharing ? (
        <>
          <p className="text-base text-foreground">{t('They can:', 'Puede:')}</p>
          <CanList items={carePartnerCan(lang)} />
        </>
      ) : (
        <p className="flex max-w-[65ch] items-start gap-2 text-base text-foreground">
          <CircleMinus {...ICON} className="mt-1 size-4 shrink-0 text-muted-foreground" />
          <span>
            {t(
              'Sharing with them is off, so they don’t see your updates.',
              'No está compartiendo con esta persona, así que no ve sus novedades.',
            )}{' '}
            <Link to="/patient/sharing" className={cn(LINK_TEXT, 'rounded-sm text-base', FOCUS)}>
              {t('Turn it on in Sharing', 'Actívelo en Compartir')}
            </Link>
          </span>
        </p>
      )}
      <div className="mt-1 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button variant="secondary" size="lg" onClick={onEdit}>
          {t('Change their details', 'Cambiar sus datos')}
        </Button>
        <Button variant="quiet" size="lg" onClick={onRemove}>
          {t('Remove care partner', 'Quitar acompañante')}
        </Button>
      </div>
    </>
  )
}

/** What a signed-in care partner sees. Only the patient can change it. */
function CarePartnerSelf({ data }: { data: CareTeamData }) {
  const t = useT()
  const lang = useLanguage()
  const first = firstName(data.patientName)
  if (!data.carePartner || !data.sharingWithCarePartner) {
    return (
      <p className="max-w-[65ch] text-base text-foreground">
        {t(
          `${first} isn’t sharing updates with you right now. If you have questions, call the care team.`,
          `${first} no está compartiendo sus novedades con usted por ahora. Si tiene preguntas, llame al equipo de atención.`,
        )}
      </p>
    )
  }
  const relation = relationshipWord(data.carePartner.relationship, lang)
  return (
    <>
      <p className="text-base break-words text-foreground">
        {t(
          `You’re listed as ${first}’s ${relation}. You can:`,
          `Usted figura como ${relation} de ${first}. Puede:`,
        )}
      </p>
      <CanList items={carePartnerCanYou(data.patientName, lang)} />
      <p className="max-w-[65ch] text-base text-muted-foreground">
        {t(`Only ${first} can change this.`, `Solo ${first} puede cambiar esto.`)}
      </p>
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
  const t = useT()
  const lang = useLanguage()

  useEffect(() => nameInput.current?.focus(), [])

  const set = (key: keyof CarePartnerDraft, value: string) => {
    const next = { ...draft, [key]: value }
    setDraft(next)
    // Once a field has been left or a save tried, its error updates as they type.
    if (touched[key]) setErrors((e) => ({ ...e, [key]: checkCarePartner(next, lang).errors[key] }))
  }

  const blur = (key: keyof CarePartnerDraft) => {
    // Leaving a field they never typed in stays quiet: an error here would push
    // the save button down mid-tap, so the tap would miss it.
    if (!touched[key] && draft[key] === '') return
    setTouched((t) => ({ ...t, [key]: true }))
    setErrors((e) => ({ ...e, [key]: checkCarePartner(draft, lang).errors[key] }))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pending) return
    const result = checkCarePartner(draft, lang)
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
        label={t('Their name', 'Su nombre')}
        value={draft.name}
        onChange={(v) => set('name', v)}
        onBlur={() => blur('name')}
        error={errors.name}
      />
      <Field
        inputRef={relationshipInput}
        label={t('How they’re related to you', 'Qué relación tiene con usted')}
        hint={t('For example, daughter, husband or friend', 'Por ejemplo, hija, esposo o amigo')}
        value={draft.relationship}
        onChange={(v) => set('relationship', v)}
        onBlur={() => blur('relationship')}
        error={errors.relationship}
      />
      {!initial && (
        <div className="flex flex-col gap-2">
          <p className="text-base text-foreground">
            {t('When you add them, they can:', 'Cuando lo agregue, podrá:')}
          </p>
          <CanList items={carePartnerCan(lang)} />
          <p className="max-w-[65ch] text-base text-muted-foreground">
            {t(
              'You can remove them here, or stop sharing with them in Sharing, at any time.',
              'Puede quitarlo aquí, o dejar de compartir con esta persona en Compartir, cuando quiera.',
            )}
          </p>
        </div>
      )}
      {failed && (
        <p role="alert" className="text-base font-medium text-risk-high">
          {saveError(lang)}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" size="lg" forward={!pending && !initial} aria-disabled={pending}>
          {pending
            ? t('Saving…', 'Guardando…')
            : initial
              ? t('Save changes', 'Guardar cambios')
              : t('Add care partner', 'Agregar acompañante')}
        </Button>
        <Button type="button" variant="secondary" size="lg" onClick={onCancel} disabled={pending}>
          {t('Cancel', 'Cancelar')}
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
