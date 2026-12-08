/**
 * Right-side card shown when 2+ states are selected on Enrollment (the emergent
 * comparison mode). Lists the cohort as a small table: each state's
 * active-year count beside its homeschool share of K–12 students.
 *
 * The two metrics cover different years (the count follows the year selector;
 * the share is a fixed-year snapshot), so each column heading names its own
 * year rather than one subtitle covering both.
 *
 * Each state name is the drill-in: it sets the shared focusedState (a lens over
 * the cohort, not a membership change), which swaps this card for that state's
 * StateDetailCard with a "Back to comparison" control. The color dot on each
 * row is the state's comparison color, shared with the multi-line trend +
 * years×states table that fill the data zone below.
 *
 * Shares StateDetailCard / NationalOverviewCard's outer frame so it drops into
 * the same panel slot at matching height. Rows come pre-shaped from
 * EnrollmentPanel; no data lookup here.
 */

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table.jsx";
import { formatNumber, formatShare } from "../lib/format.js";
import { schoolYearLabel } from "../config/theme.js";
import { BY_NAME } from "../config/states.js";
import SummaryCard, {
  CARD_HEADING_CLASS,
  CARD_DIVIDER_CLASS,
  CARD_CAVEAT_CLASS,
  ClearLink,
} from "./SummaryCard.jsx";
import { Dot } from "./ComparingChips.jsx";

// Column heading: metric name over its year, both quiet and right-aligned.
const COLUMN_HEAD_CLASS =
  "h-auto whitespace-nowrap px-0 pb-2 pl-3 text-right align-bottom font-sans text-[11px] font-normal leading-snug text-sable/70";

// Muted stand-in for a missing value, matching across both metric columns.
const MISSING_CLASS = "font-normal text-sable/70";

export default function EnrollmentComparisonCard({
  rows,
  year,
  shareYear,
  colorForState,
  onFocus,
  onClear,
}) {
  return (
    <SummaryCard>
      {(compact) => {
        // Compact card: tighter rows, so six states still fit when a long
        // name wraps to a second line.
        const rowPad = compact ? "py-1" : "py-1.5";
        return (
          <>
            <div className="flex items-baseline justify-between">
              <h3 className={CARD_HEADING_CLASS}>
                Comparing {rows.length} states
              </h3>
              <ClearLink onClick={onClear} />
            </div>

            <hr className={CARD_DIVIDER_CLASS} />

            {/* One row per selected state. Spacing (not row rules) separates rows,
          matching the overview card. */}
            <Table className="font-sans text-xs">
              {/* Light rule under the headings, same weight as the card dividers,
            to set the table structure. */}
              <TableHeader className="[&_tr]:border-sable/15">
                <TableRow className="hover:bg-transparent">
                  <TableHead className={`${COLUMN_HEAD_CLASS} pl-0 text-left`}>
                    <span className="sr-only">State</span>
                  </TableHead>
                  <TableHead className={COLUMN_HEAD_CLASS}>
                    Homeschool students
                    <br />
                    {schoolYearLabel(year)}
                  </TableHead>
                  <TableHead className={COLUMN_HEAD_CLASS}>
                    Share of K–12
                    <br />
                    {shareYear != null && schoolYearLabel(shareYear)}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const fullName = BY_NAME[row.name]?.name ?? row.name;
                  // Short form (D.C.) where one exists; the accessible name
                  // keeps the full name.
                  const label = BY_NAME[row.name]?.shortName ?? fullName;
                  return (
                    <TableRow
                      key={row.name}
                      className="border-0 hover:bg-transparent"
                    >
                      <TableCell className={`${rowPad} pl-0 pr-3`}>
                        {/* Long names (District of Columbia) wrap rather than push
                      the number columns out of the card; the dot stays on the
                      first line. */}
                        <span className="flex items-start gap-2">
                          {/* Color key shared with the trend lines + table columns. */}
                          <span className="flex h-[1lh] items-center">
                            <Dot color={colorForState(row.name)} />
                          </span>
                          {/* State name is the drill-in: heritage blue like the
                        card's other links, plus an arrow. */}
                          <button
                            type="button"
                            onClick={() => onFocus(row.name)}
                            aria-label={`View detail for ${fullName}`}
                            className="text-left font-sans text-xs font-medium tracking-[0.03em] text-heritage underline-offset-4 hover:underline"
                          >
                            {/* Non-breaking space keeps the arrow with the last word. */}
                            {label}
                            {"\u00a0"}
                            <span aria-hidden="true">→</span>
                          </button>
                        </span>
                      </TableCell>
                      <TableCell
                        className={`whitespace-nowrap ${rowPad} pl-3 pr-0 text-right font-bold tabular-nums tracking-[0.03em] text-sable`}
                      >
                        {row.value != null ? (
                          formatNumber(row.value)
                        ) : (
                          <span className={MISSING_CLASS}>not reported</span>
                        )}
                      </TableCell>
                      {/* Same dark text as the counts: in this card blue
                          is reserved for the state-name links, and there's
                          no bar segment for blue to point back to. */}
                      <TableCell
                        className={`whitespace-nowrap ${rowPad} pl-3 pr-0 text-right font-bold tabular-nums tracking-[0.03em] text-sable`}
                      >
                        {row.homeschoolShare != null ? (
                          formatShare(row.homeschoolShare)
                        ) : (
                          <span className={MISSING_CLASS}>unavailable</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <p className={CARD_CAVEAT_CLASS}>
              Compare the trend lines and year-by-year figures below, or select
              a state for its full detail.
            </p>
          </>
        );
      }}
    </SummaryCard>
  );
}
