import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, CircleMinus, Phone } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { accountName } from '@/app/accounts'
import { tr, useLanguage, useT, type Language } from '@/app/language'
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
  const t = useT()
  const lang = useLanguage()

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
      setDone(doneMessage(change, query.data, lang))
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
          {t('Sharing', 'Compartir')}
        </h1>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {isCarePartner && data
            ? t(
                `${firstName(data.patientName)} chooses who sees ${firstName(data.patientName)}’s treatment data. Only ${firstName(data.patientName)} can change it.`,
                `${firstName(data.patientName)} decide quién ve sus datos de tratamiento. Solo ${firstName(data.patientName)} puede cambiarlo.`,
              )
            : t(
                'You choose who sees your treatment data. You can change this at any time.',
                'Usted decide quién ve sus datos de tratamiento. Puede cambiarlo cuando quiera.',
              )}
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
          title={t(
            'We couldn’t load your sharing settings',
            'No pudimos cargar sus opciones para compartir',
          )}
          onRetry={() => void query.refetch()}
        >
          {t(
            'Nothing has changed. Your settings are the same as before. Try again, or call your care team at (555) 010-0100.',
            'No ha cambiado nada. Sus opciones siguen igual. Inténtelo de nuevo o llame a su equipo de atención al (555) 010-0100.',
          )}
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
            title={t(
              'Stop sharing with your care team’s check?',
              '¿Dejar de compartir con la revisión de su equipo de atención?',
            )}
            confirmLabel={t('Stop sharing', 'Dejar de compartir')}
            cancelLabel={t('Keep sharing', 'Seguir compartiendo')}
            onConfirm={() => save.mutate({ shareWithEngine: false })}
            pending={save.isPending}
            error={save.isError ? saveError(lang) : undefined}
            fallbackFocusId="sharing-title"
          >
            <p>{t('If you stop sharing:', 'Si deja de compartir:')}</p>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                {t(
                  'Your nurse won’t get alerts when your treatments change.',
                  'Su equipo de enfermería no recibirá avisos cuando sus tratamientos cambien.',
                )}
              </li>
              <li>
                {t(
                  'You can still call your nurse, and they can still call you.',
                  'Usted puede seguir llamando a su equipo de enfermería, y ellos a usted.',
                )}
              </li>
              <li>
                {t(
                  'Your cycler and your treatments stay the same.',
                  'Su cicladora y sus tratamientos siguen igual.',
                )}
              </li>
              <li>
                {t(
                  `To start sharing again, call your care team at ${data.careTeamPhone}.`,
                  `Para volver a compartir, llame a su equipo de atención al ${data.careTeamPhone}.`,
                )}
              </li>
            </ul>
          </ConfirmDialog>
          {data.carePartner && (
            <ConfirmDialog
              open={asking === 'care-partner'}
              onOpenChange={(open) => !open && setAsking(null)}
              title={t(
                `Stop sharing with ${carePartnerLabel(data.carePartner).replace(/^Your /, 'your ')}?`,
                `¿Dejar de compartir con ${carePartnerLabel(data.carePartner, lang).replace(/^Su /, 'su ')}?`,
              )}
              confirmLabel={t('Stop sharing', 'Dejar de compartir')}
              cancelLabel={t('Keep sharing', 'Seguir compartiendo')}
              onConfirm={() => save.mutate({ shareWithCarePartner: false })}
              pending={save.isPending}
              error={save.isError ? saveError(lang) : undefined}
              fallbackFocusId="sharing-title"
            >
              <p>{t('If you stop sharing:', 'Si deja de compartir:')}</p>
              <ul className="flex list-disc flex-col gap-2 pl-5">
                <li>
                  {t(
                    'They won’t see your treatments in MyPD anymore.',
                    'Ya no verá sus tratamientos en MyPD.',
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
                    'You can turn this back on here at any time.',
                    'Puede volver a activarlo aquí cuando quiera.',
                  )}
                </li>
              </ul>
            </ConfirmDialog>
          )}
        </>
      )}
    </MyPDPage>
  )
}

const saveError = (lang: Language) =>
  tr(
    lang,
    'We couldn’t save this, so nothing has changed. Please try again.',
    'No pudimos guardar esto, así que no ha cambiado nada. Inténtelo de nuevo.',
  )

function doneMessage(change: SharingChange, data: Sharing | undefined, lang: Language): string {
  if (change.shareWithEngine === false) {
    return tr(
      lang,
      'Sharing with your care team’s check is off. Keep doing your treatments as usual. Your nurse is still there if you need them.',
      'Ya no comparte con la revisión de su equipo de atención. Siga haciendo sus tratamientos como siempre. Su equipo de enfermería sigue disponible si lo necesita.',
    )
  }
  const who = data?.carePartner
    ? carePartnerLabel(data.carePartner, lang)
    : tr(lang, 'Your care partner', 'Su acompañante')
  return change.shareWithCarePartner
    ? tr(lang, `${who} can see your updates again.`, `${who} puede ver sus novedades otra vez.`)
    : tr(
        lang,
        `${who} no longer sees your updates. You can turn this back on here at any time.`,
        `${who} ya no ve sus novedades. Puede volver a activarlo aquí cuando quiera.`,
      )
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
  const t = useT()
  const sharing = t('Sharing', 'Compartiendo')
  const notSharing = t('Not sharing', 'No comparte')
  return (
    <section
      aria-labelledby="shared-with-you-title"
      className={cn(CARD, 'flex max-w-[65ch] min-w-0 flex-col items-start gap-4 p-6')}
    >
      <h2 id="shared-with-you-title" className="text-card-title font-semibold text-foreground">
        {t(`What ${name} shares`, `Lo que ${name} comparte`)}
      </h2>
      <div className="flex flex-col gap-1">
        <p className="text-base text-foreground">{t('With you', 'Con usted')}</p>
        <Status on={data.consent.shareWithCarePartner}>
          {data.consent.shareWithCarePartner ? sharing : notSharing}
        </Status>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-base text-foreground">
          {t('With the care team’s check', 'Con la revisión del equipo de atención')}
        </p>
        <Status on={data.consent.shareWithEngine}>
          {data.consent.shareWithEngine ? sharing : notSharing}
        </Status>
      </div>
      <SimulatedTag>{t('Simulated in this demo', 'Simulado en esta demostración')}</SimulatedTag>
      <a
        href={telHref(data.careTeamPhone)}
        className={cn('flex min-h-11 flex-wrap items-center gap-x-2 rounded-lg', FOCUS)}
      >
        <Phone {...ICON} className="size-4 text-primary" />
        <span className={LINK_TEXT}>
          {t('Questions? Call the care team', '¿Preguntas? Llame al equipo de atención')}
        </span>
        <span className="text-base text-muted-foreground tabular-nums">{data.careTeamPhone}</span>
      </a>
    </section>
  )
}

function EngineCard({ data, onStop }: { data: Sharing; onStop: () => void }) {
  const on = data.consent.shareWithEngine
  const t = useT()
  const lang = useLanguage()
  return (
    <section
      aria-labelledby="engine-title"
      className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
    >
      <h2 id="engine-title" className="text-card-title font-semibold text-foreground">
        {t('Your care team’s check', 'La revisión de su equipo de atención')}
      </h2>
      <Status on={on}>
        {on
          ? t('Sharing', 'Compartiendo')
          : t(
              `Not sharing since ${formatLongDate(data.consent.updatedOn)}`,
              `No comparte desde el ${formatLongDate(data.consent.updatedOn, lang).toLowerCase()}`,
            )}
      </Status>
      <p className="max-w-[65ch] text-base text-foreground">
        {t(
          'Each night, a computer program looks at the treatment data from your cycler. If something changes, like treatments ending early, it lets your nurse know so they can check on you. It suggests. Your nurse decides.',
          'Cada noche, un programa de computadora revisa los datos de tratamiento de su cicladora. Si algo cambia, por ejemplo si los tratamientos terminan antes de tiempo, avisa a su equipo de enfermería para que le pregunten cómo está. El programa sugiere. Su equipo de enfermería decide.',
        )}
      </p>
      <SimulatedTag>{t('Simulated in this demo', 'Simulado en esta demostración')}</SimulatedTag>
      {on ? (
        <Button
          variant="secondary"
          size="lg"
          onClick={onStop}
          aria-describedby="engine-title"
          className="mt-1 w-full sm:w-auto"
        >
          {t('Stop sharing', 'Dejar de compartir')}
        </Button>
      ) : (
        <a
          href={telHref(data.careTeamPhone)}
          className={cn('flex min-h-11 flex-wrap items-center gap-x-2 rounded-lg', FOCUS)}
        >
          <Phone {...ICON} className="size-4 text-primary" />
          <span className={LINK_TEXT}>
            {t('Call to start sharing again', 'Llame para volver a compartir')}
          </span>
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
  const t = useT()
  const lang = useLanguage()
  return (
    <section
      aria-labelledby="care-partner-title"
      className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
    >
      <h2 id="care-partner-title" className="text-card-title font-semibold text-foreground">
        {t('Your care partner', 'Su acompañante')}
      </h2>
      {!carePartner ? (
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {t(
            'No one else sees your updates. Later, you’ll be able to add a family member or friend to get delivery and trip alerts.',
            'Nadie más ve sus novedades. Más adelante podrá agregar a un familiar o amigo para que reciba avisos de entregas y viajes.',
          )}
        </p>
      ) : (
        <>
          <Status on={on}>
            {on ? t('Sharing', 'Compartiendo') : t('Not sharing', 'No comparte')}
          </Status>
          <p className="max-w-[65ch] text-base break-words text-foreground">
            {on
              ? t(
                  `${carePartnerLabel(carePartner)} sees your treatments and gets delivery and trip alerts.`,
                  `${carePartnerLabel(carePartner, lang)} ve sus tratamientos y recibe avisos de entregas y viajes.`,
                )
              : t(
                  `${carePartnerLabel(carePartner)} doesn’t see your updates.`,
                  `${carePartnerLabel(carePartner, lang)} no ve sus novedades.`,
                )}
          </p>
          {on ? (
            <Button
              variant="secondary"
              size="lg"
              onClick={onStop}
              aria-describedby="care-partner-title"
              className="mt-1 w-full sm:w-auto"
            >
              {t('Stop sharing', 'Dejar de compartir')}
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="lg"
              onClick={onStart}
              disabled={starting}
              className="mt-1 w-full sm:w-auto"
            >
              {starting
                ? t('Saving…', 'Guardando…')
                : t('Start sharing again', 'Volver a compartir')}
            </Button>
          )}
        </>
      )}
    </section>
  )
}
