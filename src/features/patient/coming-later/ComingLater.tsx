import { Link } from '@tanstack/react-router'
import { buttonVariants } from '@/ui/button'

/**
 * Where MyPD links go until their screen is built (owner: Dylan). A real
 * screen at the same path replaces this automatically, because a named route
 * wins over src/routes/patient/$screen.tsx.
 */
export function ComingLater() {
  return (
    <div className="min-h-dvh bg-muted px-4 pt-12 md:px-8 dark:bg-background">
      <section className="mx-auto flex max-w-[65ch] flex-col items-start gap-4 rounded-2xl bg-card p-6">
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
    </div>
  )
}
