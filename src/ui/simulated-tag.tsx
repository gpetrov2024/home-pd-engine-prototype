/** Marks simulated data and demo-only content (cream, never a risk color). */
function SimulatedTag({ children = 'Simulated' }: { children?: React.ReactNode }) {
  return (
    <span
      data-slot="simulated-tag"
      className="inline-flex items-center rounded-lg border border-simulated-border bg-simulated px-2 py-0.5 text-meta font-semibold text-simulated-foreground"
    >
      {children}
    </span>
  )
}

export { SimulatedTag }
