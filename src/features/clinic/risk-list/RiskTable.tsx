import { RiskBadge } from '@/ui/risk-badge'
import type { IsoDate } from '@/contracts/domain'
import { NightStrip } from './NightStrip'
import { OpenTaskArrow, ReasonsList, RowClock, type RankedRow } from './row-parts'
import { patientContext } from './rows'

/**
 * The risk list as a table, for screens 768px and wider (see the "Screen sizes"
 * note next to the hero screen in Figma):
 * - 1280px and wider: every column.
 * - Below 1280px: no "Suggested next step" column. The suggestion sits under the
 *   reasons in the same row, with its label.
 * - Below 1024px: the risk badge sits under the patient's name, not in its own column.
 */
export function RiskTable({
  shown,
  today,
  emptyMessage,
}: {
  shown: RankedRow[]
  today: IsoDate
  emptyMessage: string
}) {
  const th = 'px-3 py-3 font-medium'
  return (
    <table className="w-full border-collapse text-left text-sm">
      <caption className="sr-only">
        Flagged patients, ranked by risk, with why each was flagged and the suggested next step
      </caption>
      <thead className="border-b bg-muted/50 text-meta text-muted-foreground">
        <tr>
          <th scope="col" className="w-12 px-4 py-3 text-right font-medium">
            #
          </th>
          <th scope="col" className={th}>
            Patient
          </th>
          <th scope="col" className={`hidden lg:table-cell ${th}`}>
            Risk
          </th>
          <th scope="col" className={th}>
            Why it was flagged
          </th>
          <th scope="col" className={th}>
            Last 14 nights
          </th>
          <th scope="col" className={`hidden xl:table-cell ${th}`}>
            Suggested next step
          </th>
          <th scope="col" className={th}>
            5-day clock
          </th>
          <th scope="col" className="w-14 px-3 py-3">
            <span className="sr-only">Open</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {shown.length === 0 && (
          <tr>
            <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
              {emptyMessage}
            </td>
          </tr>
        )}
        {shown.map(({ row, rank }) => (
          <tr key={row.task.id} className="border-b align-top">
            <td className="px-4 py-4 text-right text-muted-foreground tabular-nums">{rank}</td>
            <th scope="row" className="px-3 py-4 text-left font-normal">
              <span className="block text-base font-medium">{row.patient.name}</span>
              <span className="mt-1 block text-meta whitespace-nowrap text-muted-foreground">
                {patientContext(row, today)}
              </span>
              <span className="mt-2 block whitespace-nowrap lg:hidden">
                <RiskBadge level={row.score.level} />
              </span>
            </th>
            <td className="hidden px-3 py-4 whitespace-nowrap lg:table-cell">
              <RiskBadge level={row.score.level} />
            </td>
            <td className="px-3 py-4">
              <ReasonsList row={row} />
              <div className="mt-3 xl:hidden">
                <p className="text-meta text-muted-foreground">Suggested next step</p>
                <p>{row.task.suggestedNextStep.text}</p>
              </div>
            </td>
            <td className="px-3 py-4">
              <NightStrip nights={row.nights} />
            </td>
            <td className="hidden px-3 py-4 xl:table-cell">{row.task.suggestedNextStep.text}</td>
            <td className="px-3 py-4">
              <RowClock row={row} today={today} />
            </td>
            <td className="px-2 py-3 text-right">
              <OpenTaskArrow row={row} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
