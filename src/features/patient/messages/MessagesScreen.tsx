import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Check, ChevronLeft, CircleAlert, CircleCheck, Phone, Send } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useLanguage, useT } from '@/app/language'
import type { ContactPreference, MessageThread } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { fetchThread, saveContactPreference, sendCareMessage, type PreviewState } from '@/mocks/api'
import { Button } from '@/ui/button'
import { IconSwap, SuccessPulse } from '@/ui/motion'
import { useRubberBand } from '@/ui/use-interaction'
import { ErrorState, LoadingState } from '@/ui/states'
import { fetchCareTeam, type CareTeam } from '../care-team/api'
import { firstName } from '../home/content'
import { useMyPDAccount } from '../shared/account'
import { MyPDPage } from '../shared/MyPDPage'
import { CARE_TEAM_PHONE, telHref } from '../shared/phone'
import { CARD, FOCUS, ICON, LINK_TEXT } from '../shared/styles'
import {
  authorLabel,
  checkMessage,
  dayLabel,
  MESSAGE_MAX,
  messageError,
  preferenceLabel,
  preferenceOptions,
  quickStarts,
  sendFailed,
  type MessageError,
} from './content'

/**
 * MYPD MESSAGES (owner: Dylan). Answers "How do I reach my nurse when I can't
 * talk on the phone?"
 *
 * For patients who can't take or make a call: hearing or speech trouble, at
 * work, or too tired to talk. The patient or their care partner writes to the
 * care team, and the patient chooses how the team reaches them. Messages go
 * through Azure Communication Services (simulated). Not for emergencies, and it never promises a reply time.
 *
 * Phone first: the thread, then the box to write in, then the contact choice.
 * From 1024px the contact choice moves to the right of the thread.
 */
/** Id prefix for a message shown before the server has confirmed it (optimistic). */
const PENDING = 'pending-'

export function MessagesScreen({ preview }: { preview?: PreviewState }) {
  const { patientId, isCarePartner } = useMyPDAccount()
  const t = useT()

  const careTeam = useQuery({
    queryKey: ['mypd-care-team', patientId, undefined],
    queryFn: () => fetchCareTeam(patientId ?? ''),
    enabled: patientId !== null,
  })
  const thread = useQuery({
    queryKey: ['acs-thread', patientId, preview],
    queryFn: () => fetchThread(patientId ?? '', preview),
    enabled: patientId !== null,
  })

  const team = careTeam.data
  const accountName = isCarePartner ? (team?.carePartner?.name ?? undefined) : team?.patientName
  const loading = (thread.isPending || careTeam.isPending) && patientId !== null
  const failed = thread.isError || careTeam.isError || patientId === null

  return (
    <MyPDPage current="care-team" accountName={accountName} isCarePartner={isCarePartner}>
      <div className="flex flex-col gap-1.5 px-1 pt-2 pb-2">
        <Link
          to="/patient/care-team"
          className={cn(
            '-ml-1 flex min-h-11 items-center gap-1 self-start rounded-lg',
            LINK_TEXT,
            FOCUS,
          )}
        >
          <ChevronLeft {...ICON} className="size-4" />
          {t('Care team', 'Equipo de atención')}
        </Link>
        <h1 className="text-title font-semibold text-balance text-foreground">
          {isCarePartner && team
            ? t(
                `Message ${firstName(team.patientName)}’s nurse`,
                `Escribir a enfermería de ${firstName(team.patientName)}`,
              )
            : t('Message your nurse', 'Escribir a enfermería')}
        </h1>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {t('For when you can’t talk on the phone.', 'Para cuando no puede hablar por teléfono.')}
          {team
            ? t(
                ` ${team.nurseName} or someone on the care team will reply here.`,
                ` ${team.nurseName} u otra persona del equipo de atención le responderá aquí.`,
              )
            : ''}
        </p>
      </div>

      <EmergencyNote />

      {loading ? (
        <LoadingState>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="h-80 rounded-2xl bg-card" />
            <div className="h-64 rounded-2xl bg-card" />
          </div>
        </LoadingState>
      ) : failed || !thread.data || !team ? (
        <ErrorState
          title={t('We couldn’t load your messages', 'No pudimos cargar sus mensajes')}
          onRetry={() => {
            void thread.refetch()
            void careTeam.refetch()
          }}
        >
          {t(
            `Nothing was sent or lost. Try again, or call your care team at ${CARE_TEAM_PHONE}.`,
            `No se envió ni se perdió nada. Inténtelo de nuevo o llame a su equipo de atención al ${CARE_TEAM_PHONE}.`,
          )}
        </ErrorState>
      ) : isCarePartner && !team.sharingWithCarePartner ? (
        <section className={cn(CARD, 'flex flex-col gap-2 p-6')}>
          <h2 className="text-card-title font-semibold text-foreground">
            {t('Messages are paused', 'Los mensajes están en pausa')}
          </h2>
          <p className="max-w-[65ch] text-base text-foreground">
            {t(
              `${firstName(team.patientName)} has paused sharing in MyPD, so you can’t message the care team here. You can still call ${team.careTeamPhone}.`,
              `${firstName(team.patientName)} pausó la opción de compartir en MyPD, así que no puede escribir al equipo de atención aquí. Todavía puede llamar al ${team.careTeamPhone}.`,
            )}
          </p>
        </section>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <Thread thread={thread.data} viewerIs={isCarePartner ? 'care-partner' : 'patient'} />
            <Composer
              patientId={thread.data.patientId}
              from={isCarePartner ? 'care-partner' : 'patient'}
              authorName={isCarePartner ? (team.carePartner?.name ?? undefined) : team.patientName}
              preview={preview}
            />
          </div>
          <ContactChoice thread={thread.data} team={team} isCarePartner={isCarePartner} />
        </div>
      )}

      <p className="text-meta text-muted-foreground">
        {t(
          'Messages go through Azure Communication Services (simulated).',
          'Los mensajes pasan por Azure Communication Services (simulado).',
        )}
      </p>
    </MyPDPage>
  )
}

function EmergencyNote() {
  const t = useT()
  return (
    <p
      className={cn(
        CARD,
        'flex items-start gap-3 border border-border p-5 text-base text-foreground',
      )}
    >
      <CircleAlert {...ICON} className="mt-0.5 size-5 shrink-0 text-risk-high" />
      <span>
        {t(
          'Messages are not for emergencies. If you feel very unwell, call 911. If something about your treatment can’t wait, call',
          'Los mensajes no son para emergencias. Si se siente muy mal, llame al 911. Si algo de su tratamiento no puede esperar, llame al',
        )}{' '}
        <a
          href={telHref(CARE_TEAM_PHONE)}
          className={cn('rounded-sm whitespace-nowrap', LINK_TEXT, FOCUS)}
        >
          {CARE_TEAM_PHONE}
        </a>
        .
      </span>
    </p>
  )
}

function Thread({
  thread,
  viewerIs,
}: {
  thread: MessageThread
  viewerIs: 'patient' | 'care-partner'
}) {
  const { today } = useMyPDAccount()
  const t = useT()
  const lang = useLanguage()
  return (
    <section aria-labelledby="thread-title" className={cn(CARD, 'flex flex-col gap-4 p-5 sm:p-6')}>
      <h2 id="thread-title" className="text-card-title font-semibold text-foreground">
        {t('Messages', 'Mensajes')}
      </h2>
      {thread.messages.length === 0 ? (
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {t(
            'No messages yet. What you send and your care team’s replies will show here.',
            'Todavía no hay mensajes. Lo que usted envíe y las respuestas de su equipo de atención aparecerán aquí.',
          )}
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {thread.messages.map((m) => {
            const mine = m.from === viewerIs
            const sending = m.id.startsWith(PENDING)
            return (
              <li
                key={m.id}
                className={cn(
                  'flex max-w-[85%] min-w-0 origin-bottom-right flex-col gap-1 rounded-xl px-4 py-3',
                  mine
                    ? 'self-end bg-selected text-selected-foreground'
                    : 'self-start border bg-background',
                  sending && 'animate-rise',
                )}
              >
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {authorLabel(m, viewerIs, lang)}
                  </span>
                  {', '}
                  {sending ? t('sending…', 'enviando…') : dayLabel(m.sentOn, today, lang)}
                </p>
                {/* The clinic writes in English, so a Spanish screen reader switches voice for it.
                    What the patient or care partner typed could be either, so it carries no tag. */}
                <p
                  lang={m.from === 'nurse' ? 'en' : undefined}
                  className="text-base break-words whitespace-pre-line"
                >
                  {m.body}
                </p>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

function Composer({
  patientId,
  from,
  authorName,
  preview,
}: {
  patientId: string
  from: 'patient' | 'care-partner'
  authorName?: string
  preview?: PreviewState
}) {
  const queryClient = useQueryClient()
  const { today } = useMyPDAccount()
  const quick = useRubberBand<HTMLDivElement>()
  const [body, setBody] = useState('')
  const [error, setError] = useState<MessageError | null>(null)
  const [sent, setSent] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  const ids = { box: useId(), hint: useId(), error: useId() }
  const t = useT()
  const lang = useLanguage()

  const key = ['acs-thread', patientId, preview]
  // Optimistic update: the message shows in the thread the moment it's sent, marked
  // "sending…", and the box clears. If the send fails, it comes out of the thread and
  // the words go back in the box, so nothing typed is lost.
  const send = useMutation({
    mutationFn: (text: string) => sendCareMessage(patientId, { from, authorName, body: text }),
    onMutate: async (text: string) => {
      await queryClient.cancelQueries({ queryKey: key })
      const before = queryClient.getQueryData<MessageThread>(key)
      if (before) {
        const seq = Math.max(0, ...before.messages.map((m) => m.seq)) + 1
        queryClient.setQueryData<MessageThread>(key, {
          ...before,
          messages: [
            ...before.messages,
            {
              id: `${PENDING}${seq}`,
              patientId,
              from,
              authorName: authorName ?? 'You',
              body: text,
              sentOn: today,
              seq,
              readByNurse: false,
            },
          ],
        })
      }
      setBody('')
      return { before, text }
    },
    onError: (_error, _text, context) => {
      if (context?.before) queryClient.setQueryData(key, context.before)
      if (context) setBody(context.text)
    },
    onSuccess: (thread) => {
      queryClient.setQueryData(key, thread)
      setSent(true)
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    const problem = checkMessage(body)
    setError(problem)
    setSent(false)
    if (problem) {
      box.current?.focus()
      return
    }
    send.mutate(body)
  }

  const describedBy = [ids.hint, error ? ids.error : null].filter(Boolean).join(' ')

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby="compose-title"
      className={cn(CARD, 'flex flex-col gap-4 p-5 sm:p-6')}
    >
      <h2 id="compose-title" className="text-card-title font-semibold text-foreground">
        {t('Write a message', 'Escriba un mensaje')}
      </h2>

      <div className="flex flex-col gap-2">
        <p id="quick-label" className="text-base text-muted-foreground">
          {t(
            'Start with one of these, or write your own:',
            'Empiece con uno de estos o escriba el suyo:',
          )}
        </p>
        {/* On a phone the starters sit in one row that scrolls sideways (and stretches past
            its ends) instead of a tall stack; from 640px they wrap. */}
        <div
          ref={quick}
          className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0"
        >
          <ul aria-labelledby="quick-label" className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            {quickStarts(lang).map((text) => (
              <li key={text} className="shrink-0 sm:shrink">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-auto min-h-11 py-2 text-left sm:whitespace-normal"
                  onClick={() => {
                    setBody(text)
                    setError(null)
                    setSent(false)
                    box.current?.focus()
                  }}
                >
                  {text}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.box} className="text-base font-medium text-foreground">
          {t('Your message', 'Su mensaje')}
        </label>
        <textarea
          id={ids.box}
          ref={box}
          rows={4}
          value={body}
          maxLength={MESSAGE_MAX}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            setBody(e.target.value)
            setSent(false)
          }}
          className={cn(
            'min-h-28 w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground',
            FOCUS,
            error && 'border-destructive',
          )}
        />
        <p id={ids.hint} className="text-sm text-muted-foreground">
          {t(
            `${body.length} of ${MESSAGE_MAX} characters`,
            `${body.length} de ${MESSAGE_MAX} caracteres`,
          )}
        </p>
        {error && (
          <p id={ids.error} className="text-base text-destructive">
            {messageError(error, lang)}
          </p>
        )}
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={send.isPending}
        className="w-full sm:w-auto sm:self-start"
      >
        {/* The paper plane turns into a check once the care team's server has the message. */}
        <IconSwap swapKey={sent && !send.isPending ? 'sent' : 'send'}>
          {sent && !send.isPending ? (
            <Check aria-hidden="true" strokeWidth={2} className="size-5" />
          ) : (
            <Send aria-hidden="true" strokeWidth={1.75} className="size-5" />
          )}
        </IconSwap>
        {send.isPending ? t('Sending…', 'Enviando…') : t('Send message', 'Enviar mensaje')}
      </Button>

      <p role="status" aria-live="polite" className="empty:hidden">
        {send.isError ? (
          <span className="flex items-start gap-2 text-base text-destructive">
            <CircleAlert {...ICON} className="mt-0.5 size-5 shrink-0" />
            {sendFailed(lang)}
          </span>
        ) : sent ? (
          <span className="flex items-start gap-2 text-base text-foreground">
            <SuccessPulse pulseKey={send.submittedAt} className="mt-0.5">
              <CircleCheck {...ICON} className="size-5 text-risk-ok" />
            </SuccessPulse>
            {t('Sent to your care team.', 'Enviado a su equipo de atención.')}
          </span>
        ) : null}
      </p>
    </form>
  )
}

/** How the care team should reach the patient. Only the patient can change it. */
function ContactChoice({
  thread,
  team,
  isCarePartner,
}: {
  thread: MessageThread
  team: CareTeam
  isCarePartner: boolean
}) {
  const queryClient = useQueryClient()
  const [saved, setSaved] = useState(false)
  const name = useId()
  const t = useT()
  const lang = useLanguage()

  const save = useMutation({
    mutationFn: (preference: ContactPreference) =>
      saveContactPreference(thread.patientId, preference),
    onMutate: () => setSaved(false),
    onSuccess: (next) => {
      queryClient.setQueriesData({ queryKey: ['acs-thread', thread.patientId] }, next)
      setSaved(true)
    },
  })

  if (isCarePartner) {
    return (
      <section className={cn(CARD, 'flex flex-col gap-2 p-5 sm:p-6')}>
        <h2 className="text-card-title font-semibold text-foreground">
          {t(
            `How the care team reaches ${firstName(team.patientName)}`,
            `Cómo el equipo de atención se comunica con ${firstName(team.patientName)}`,
          )}
        </h2>
        <p className="text-base text-foreground">{preferenceLabel(thread.preference, lang)}</p>
        <p className="text-base text-muted-foreground">
          {t(
            `Only ${firstName(team.patientName)} can change this.`,
            `Solo ${firstName(team.patientName)} puede cambiar esto.`,
          )}
        </p>
      </section>
    )
  }

  const current = save.isPending ? save.variables : thread.preference

  return (
    <section className={cn(CARD, 'flex flex-col gap-3 p-5 sm:p-6')}>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-card-title font-semibold text-foreground">
          {t(
            'How should your care team reach you?',
            '¿Cómo prefiere que su equipo de atención se comunique con usted?',
          )}
        </legend>
        {preferenceOptions(lang).map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={current === option.value}
              disabled={save.isPending}
              onChange={() => save.mutate(option.value)}
              className="mt-1 size-5 shrink-0 accent-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-base font-medium text-foreground">
                {option.value === 'call' ? (
                  <span className="inline-flex items-center gap-2">
                    <Phone {...ICON} className="size-4" />
                    {option.label}
                  </span>
                ) : (
                  option.label
                )}
              </span>
              <span className="text-sm text-muted-foreground">{option.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p role="status" aria-live="polite" className="text-base empty:hidden">
        {save.isError
          ? t(
              'We couldn’t save your choice, so nothing changed. Please try again.',
              'No pudimos guardar su elección, así que no cambió nada. Inténtelo de nuevo.',
            )
          : saved
            ? t(
                `Saved. Your care team will see “${preferenceLabel(thread.preference)}”.`,
                `Guardado. Su equipo de atención verá “${preferenceLabel(thread.preference, lang)}”.`,
              )
            : null}
      </p>
    </section>
  )
}
