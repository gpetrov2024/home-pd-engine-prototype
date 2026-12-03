/**
 * Clinic home for the transitional care nurse (owner: Theo). The nurse and
 * clinic manager never see it: /clinic sends them to Today's calls.
 * Referrals to transitional care (J1-B2-e) are Phase 2 and not built yet.
 */
export function ClinicHome() {
  return (
    <section className="mx-auto max-w-344 px-4 py-6 md:px-8">
      <h1 className="text-title font-semibold text-balance">Transitional care</h1>
      <p className="mt-2 max-w-[65ch] text-muted-foreground">
        Referrals of high-risk new patients to your team come in Phase 2, after the pilot. They
        aren’t in this demo yet.
      </p>
      <p className="mt-2 max-w-[65ch] text-muted-foreground">
        To see the pilot, switch to the clinic PD nurse account.
      </p>
    </section>
  )
}
