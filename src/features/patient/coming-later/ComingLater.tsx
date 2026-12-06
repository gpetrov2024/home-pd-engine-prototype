import { Link, useParams } from '@tanstack/react-router'
import { accountName } from '@/app/accounts'
import { useSession } from '@/app/session'
import { buttonVariants } from '@/ui/button'
import { useMyPDAccount } from '../shared/account'
import { MyPDPage, type MyPDTab } from '../shared/MyPDPage'

/**
 * Where MyPD links go until their screen is built (owner: Dylan). A real
 * screen at the same path replaces this automatically, because a named route
 * wins over src/routes/patient/$screen.tsx.
 *
 * Inside the MyPD frame, so the call and message buttons are here too.
 */
export function ComingLater() {
  const { screen } = useParams({ strict: false })
  const { isCarePartner } = useMyPDAccount()
  const accountId = useSession((s) => s.accountId)
  const current: MyPDTab | undefined = screen === 'treatments' ? 'treatments' : undefined
  return (
    <MyPDPage
      current={current}
      accountName={accountName(accountId) ?? undefined}
      isCarePartner={isCarePartner}
    >
      <section className="flex max-w-[65ch] flex-col items-start gap-4 rounded-2xl bg-card p-6">
        <h1 className="text-title font-semibold text-balance text-foreground">
          This part of MyPD isn’t in the demo yet
        </h1>
        <p className="text-base text-muted-foreground">
          It will be added in a later version of this prototype. Your home screen has your
          treatments and supplies.
        </p>
        <Link to="/patient" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
          Back to home
        </Link>
      </section>
    </MyPDPage>
  )
}
