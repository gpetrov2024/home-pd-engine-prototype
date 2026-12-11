import { Link } from '@tanstack/react-router'
import { accountName } from '@/app/accounts'
import { useT } from '@/app/language'
import { useSession } from '@/app/session'
import { buttonVariants } from '@/ui/button'
import { useMyPDAccount } from '../shared/account'
import { MyPDPage } from '../shared/MyPDPage'

/**
 * Where MyPD links go until their screen is built (owner: Dylan). A real
 * screen at the same path replaces this automatically, because a named route
 * wins over src/routes/patient/$screen.tsx.
 *
 * Inside the MyPD frame, so the call and message buttons are here too.
 */
export function ComingLater() {
  const { isCarePartner } = useMyPDAccount()
  const accountId = useSession((s) => s.accountId)
  const t = useT()
  return (
    <MyPDPage accountName={accountName(accountId) ?? undefined} isCarePartner={isCarePartner}>
      <section className="flex max-w-[65ch] flex-col items-start gap-4 rounded-2xl bg-card p-6">
        <h1 className="text-title font-semibold text-balance text-foreground">
          {t(
            'This part of MyPD isn’t in the demo yet',
            'Esta parte de MyPD todavía no está en la demostración',
          )}
        </h1>
        <p className="text-base text-muted-foreground">
          {t(
            'It will be added in a later version of this prototype. Your home screen has your treatments and supplies.',
            'Se agregará en una versión futura de este prototipo. Su pantalla de inicio tiene sus tratamientos y suministros.',
          )}
        </p>
        <Link to="/patient" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
          {t('Back to home', 'Volver al inicio')}
        </Link>
      </section>
    </MyPDPage>
  )
}
