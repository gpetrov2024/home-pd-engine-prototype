import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleAlert, CircleCheck, Truck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLanguage, useT } from '@/app/language'
import type { DeliveryWindow, Order, SupplyForecast } from '@/contracts/domain'
import { emit } from '@/engine/events'
import { cn } from '@/lib/utils'
import { VantiveChevrons } from '@/ui/brand'
import { Button } from '@/ui/button'
import { SimulatedTag } from '@/ui/simulated-tag'
import { EmptyState, ErrorState, LoadingState } from '@/ui/states'
import { firstName, formatShortDate, supplySummary } from '../home/content'
import { SupplyRunway } from '../home/SupplyRunway'
import { useMyPDAccount } from '../shared/account'
import { MyPDPage } from '../shared/MyPDPage'
import { CARD, ICON } from '../shared/styles'
import { confirmReorder, fetchSupplies, type Supplies, type SuppliesPreview } from './api'
import {
  addressLine,
  itemName,
  levelLine,
  orderLine,
  windowKey,
  windowLong,
  windowOption,
} from './content'

/**
 * MYPD SUPPLIES (owner: Dylan). Answers "Do I have enough, and is more coming?"
 *
 * The app estimates what's left from cycler use, so nobody counts boxes. The
 * suggested reorder is confirmed in one tap after picking a delivery time, and
 * 'reorder.confirmed' tells the Vantive console (simulated).
 */
export function SuppliesScreen({ preview }: { preview?: SuppliesPreview }) {
  const { patientId, isCarePartner, today } = useMyPDAccount()
  const queryClient = useQueryClient()
  const [placed, setPlaced] = useState<Order | null>(null)
  const t = useT()

  const query = useQuery({
    queryKey: ['mypd-supplies', patientId, today, preview],
    queryFn: () => fetchSupplies(patientId ?? '', today, preview),
    enabled: patientId !== null,
  })

  const reorder = useMutation({
    mutationFn: (window: DeliveryWindow) => confirmReorder(patientId ?? '', window, today),
    onSuccess: (order) => {
      emit('reorder.confirmed', { orderId: order.id, patientId: order.patientId })
      setPlaced(order)
      void queryClient.invalidateQueries({ queryKey: ['mypd-supplies'] })
      void queryClient.invalidateQueries({ queryKey: ['mypd-home'] })
    },
  })

  const data = query.data
  const accountName = isCarePartner ? (data?.carePartnerName ?? undefined) : data?.patientName
  return (
    <MyPDPage current="supplies" accountName={accountName} isCarePartner={isCarePartner}>
      <div className="flex flex-col gap-1.5 px-1 pt-6 pb-2">
        <h1 className="text-title font-semibold text-balance break-words text-foreground">
          {isCarePartner && data
            ? t(
                `${firstName(data.patientName)}’s supplies`,
                `Suministros de ${firstName(data.patientName)}`,
              )
            : t('Supplies', 'Suministros')}
        </h1>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {t(
            'We estimate what’s left from the cycler, so no one needs to count boxes.',
            'Calculamos lo que queda a partir de la cicladora, así nadie tiene que contar cajas.',
          )}
        </p>
      </div>

      {query.isPending && patientId !== null ? (
        <LoadingState>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <div className="h-80 rounded-2xl bg-card" />
            <div className="h-96 rounded-2xl bg-card" />
          </div>
        </LoadingState>
      ) : query.isError || patientId === null || !data ? (
        <ErrorState
          title={t('We couldn’t load your supplies', 'No pudimos cargar sus suministros')}
          onRetry={() => void query.refetch()}
        >
          {t(
            'Nothing was ordered or changed. Try again, or call your care team at (555) 010-0100 if you’re running low.',
            'No se pidió ni cambió nada. Inténtelo de nuevo o, si le quedan pocos, llame a su equipo de atención al (555) 010-0100.',
          )}
        </ErrorState>
      ) : !data.supply ? (
        <EmptyState
          title={t(
            'Your supply estimate will show here soon',
            'El cálculo de sus suministros aparecerá aquí pronto',
          )}
        >
          {t(
            'It appears after your first delivery and a few nights of treatment.',
            'Aparece después de su primera entrega y unas cuantas noches de tratamiento.',
          )}
        </EmptyState>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <OnHandCard supply={data.supply} today={today} />
          {placed ? (
            <OrderSent order={placed} />
          ) : data.pendingOrder ? (
            <OnTheWay order={data.pendingOrder} />
          ) : (
            <ReorderCard
              data={data}
              supply={data.supply}
              onConfirm={(w) => reorder.mutate(w)}
              pending={reorder.isPending}
              failed={reorder.isError}
            />
          )}
        </div>
      )}
    </MyPDPage>
  )
}

function OnHandCard({ supply, today }: { supply: SupplyForecast; today: string }) {
  const t = useT()
  const lang = useLanguage()
  const s = supplySummary(supply, lang)
  const ok = s.status === 'ok'
  const StatusIcon = ok ? CircleCheck : CircleAlert
  return (
    <section
      aria-labelledby="on-hand-title"
      className={cn(CARD, 'flex min-w-0 flex-col gap-1 p-6')}
    >
      <h2 id="on-hand-title" className="text-base text-muted-foreground">
        {t('At home now', 'En casa ahora')}
      </h2>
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
      <div className="pt-3">
        <SupplyRunway supply={supply} today={today} />
      </div>
      <ul className="mt-4 flex flex-col border-t border-border">
        {supply.items.map((item) => (
          <li
            key={item.sku}
            className="flex flex-col gap-0.5 border-b border-border py-3 last:border-b-0"
          >
            <span className="text-base font-medium text-foreground first-letter:uppercase">
              {itemName(item.name, lang)}
            </span>
            <span className="text-base text-muted-foreground tabular-nums">
              {levelLine(item, lang)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ReorderCard({
  data,
  supply,
  onConfirm,
  pending,
  failed,
}: {
  data: Supplies
  supply: SupplyForecast
  onConfirm: (window: DeliveryWindow) => void
  pending: boolean
  failed: boolean
}) {
  const t = useT()
  const lang = useLanguage()
  // No time is picked for her: one press must never order supplies by accident.
  const [chosen, setChosen] = useState<DeliveryWindow | undefined>(undefined)
  const due = supply.reorderSuggested && !supply.nextDeliveryOn
  // A delivery is already booked, so the order stays folded away until she asks for it.
  const [open, setOpen] = useState(due)

  if (!open && supply.nextDeliveryOn) {
    return (
      <section
        aria-labelledby="reorder-title"
        className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
      >
        <h2 id="reorder-title" className="text-card-title font-semibold text-foreground">
          {t('Your next delivery is booked', 'Su próxima entrega está programada')}
        </h2>
        <p className="max-w-[65ch] text-base text-foreground">
          {t(
            `It arrives ${formatShortDate(supply.nextDeliveryOn)}. You don’t need to do anything.`,
            `Llega el ${formatShortDate(supply.nextDeliveryOn, lang).toLowerCase()}. No necesita hacer nada.`,
          )}
        </p>
        <Button variant="secondary" size="lg" onClick={() => setOpen(true)}>
          {t('Need supplies sooner?', '¿Necesita suministros antes?')}
        </Button>
      </section>
    )
  }

  return (
    <section
      aria-labelledby="reorder-title"
      className={cn(CARD, 'flex min-w-0 flex-col gap-5 p-6')}
    >
      <div className="flex flex-col gap-1">
        <h2 id="reorder-title" className="text-card-title font-semibold text-foreground">
          {due
            ? t('Time to reorder', 'Es hora de pedir más')
            : t('Order extra supplies', 'Pedir suministros extra')}
        </h2>
        <p className="max-w-[65ch] text-base text-muted-foreground">
          {due
            ? t(
                'Suggested order, sized from your prescription. Check it, pick a delivery time and send it.',
                'Pedido sugerido, calculado según su receta. Revíselo, elija una hora de entrega y envíelo.',
              )
            : t(
                'This is an extra order on top of your booked delivery. Suggested amounts are sized from your prescription. Check them before you send.',
                'Este es un pedido extra, además de su entrega programada. Las cantidades sugeridas se calculan según su receta. Revíselas antes de enviarlo.',
              )}
        </p>
      </div>

      <ul className="flex flex-col gap-1 text-base text-foreground tabular-nums">
        {data.suggested.map((line) => (
          <li key={line.sku}>{orderLine(line, lang)}</li>
        ))}
      </ul>

      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="pb-3 text-base font-medium text-foreground">
          {t('Pick a delivery time', 'Elija una hora de entrega')}
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {data.windows.map((w) => {
            const { day, slot } = windowOption(w, lang)
            const id = `window-${windowKey(w)}`
            const on = chosen !== undefined && windowKey(chosen) === windowKey(w)
            return (
              <label
                key={id}
                htmlFor={id}
                className={cn(
                  'flex min-h-11 cursor-pointer flex-col justify-center rounded-lg border-2 px-3 py-2 text-base has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2',
                  on ? 'border-primary bg-selected' : 'border-input hover:bg-accent',
                )}
              >
                <input
                  id={id}
                  type="radio"
                  name="delivery-window"
                  className="sr-only"
                  checked={on}
                  onChange={() => setChosen(w)}
                />
                <span className="font-medium text-foreground">{day}</span>
                <span className="text-muted-foreground">{slot}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <p className="text-base break-words text-muted-foreground">
        {t(
          `Delivered to ${addressLine(data.deliverTo)}.`,
          `Se entrega en ${addressLine(data.deliverTo)}.`,
        )}
      </p>

      {failed && (
        <p role="alert" className="text-base font-medium text-risk-high">
          {t(
            'We couldn’t send your order, so nothing was ordered. Please try again.',
            'No pudimos enviar su pedido, así que no se pidió nada. Inténtelo de nuevo.',
          )}
        </p>
      )}

      <Button
        size="lg"
        className="w-full"
        disabled={pending || chosen === undefined}
        onClick={() => chosen && onConfirm(chosen)}
      >
        {pending
          ? t('Sending…', 'Enviando…')
          : due
            ? t('Send order', 'Enviar pedido')
            : t('Send extra order', 'Enviar pedido extra')}
        {!pending && <VantiveChevrons />}
      </Button>
      <div className="-mt-2 flex flex-wrap items-center gap-2 text-meta text-muted-foreground">
        {t('Goes to the Vantive supply team.', 'Va al equipo de suministros de Vantive.')}{' '}
        <SimulatedTag>{t('Simulated', 'Simulado')}</SimulatedTag>
      </div>
    </section>
  )
}

/** The calm ending after confirming. Focus moves here so a screen reader hears it. */
function OrderSent({ order }: { order: Order }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const t = useT()
  const lang = useLanguage()
  useEffect(() => heading.current?.focus(), [])
  return (
    <section
      aria-labelledby="sent-title"
      className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
    >
      <CircleCheck {...ICON} className="size-6 text-risk-ok" />
      <h2
        id="sent-title"
        ref={heading}
        tabIndex={-1}
        className="text-section font-semibold text-foreground outline-none"
      >
        {t(
          `Order sent. Arrives ${windowLong(order.deliveryWindow)}.`,
          `Pedido enviado. Llega el ${windowLong(order.deliveryWindow, lang).toLowerCase()}.`,
        )}
      </h2>
      <p className="max-w-[65ch] text-base break-words text-muted-foreground">
        {t(
          `It goes to ${addressLine(order.deliverTo)}. We’ll let you know if anything changes.`,
          `Va a ${addressLine(order.deliverTo)}. Le avisaremos si algo cambia.`,
        )}
      </p>
      <ul className="flex flex-col gap-1 text-base text-foreground tabular-nums">
        {order.lines.map((line) => (
          <li key={line.sku}>{orderLine(line, lang)}</li>
        ))}
      </ul>
    </section>
  )
}

function OnTheWay({ order }: { order: Order }) {
  const t = useT()
  const lang = useLanguage()
  return (
    <section
      aria-labelledby="on-the-way-title"
      className={cn(CARD, 'flex min-w-0 flex-col items-start gap-3 p-6')}
    >
      <Truck {...ICON} className="size-6 text-foreground" />
      <h2 id="on-the-way-title" className="text-section font-semibold text-foreground">
        {t('Your order is on the way', 'Su pedido va en camino')}
      </h2>
      <p className="max-w-[65ch] text-base text-muted-foreground">
        {t(
          `It arrives ${windowLong(order.deliveryWindow)}. Nothing else to do for now.`,
          `Llega el ${windowLong(order.deliveryWindow, lang).toLowerCase()}. Por ahora no tiene que hacer nada más.`,
        )}
      </p>
    </section>
  )
}
