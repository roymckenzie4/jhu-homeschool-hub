/**
 * Right-side card shown on load, before any state is selected.
 *
 * Stands in for StateDetailCard when `selectedState` is null, and mirrors its
 * layout: the national reported total as the headline (parallel to the
 * single-state card's big number), the K–12 enrollment snapshot across the
 * states with sector data, and a caveat on how to read the counts.
 *
 * The headline and the snapshot cover different years and different sets of
 * states. The snapshot names its own year and its coverage ("Enrollment shares
 * based on…"), so the share isn't read as a nationwide figure or as the
 * headline count over some total.
 *
 * Shares StateDetailCard's outer frame (SummaryCard) and its compact mode, so
 * it drops into the same detail-panel slot at matching height. Inputs come
 * pre-shaped from EnrollmentPanel.
 */

import { formatNumber } from "../lib/format.js";
import { schoolYearLabel } from "../config/theme.js";
import SectorShareBreakdown from "./SectorShareBreakdown.jsx";
import SummaryCard, {
  CARD_HEADING_CLASS,
  CARD_DIVIDER_CLASS,
  CARD_DIVIDER_COMPACT_CLASS,
} from "./SummaryCard.jsx";

// 50 states + DC — the reporting denominator for the coverage line.
const TOTAL_JURISDICTIONS = 51;

// "31 states and D.C." / "31 states": a jurisdiction count, with D.C. named
// separately when it's among them.
function jurisdictionPhrase(count, includesDc) {
  return includesDc ? `${count - 1} states and D.C.` : `${count} states`;
}

export default function NationalOverviewCard({
  nationalTotal,
  year,
  reportingCount,
  dcReported,
  sectorShares,
  sectorYear,
  sectorStateCount,
  sectorIncludesDc,
}) {
  // The reporting tally reads as a partial picture, not a complete national
  // count: how many reported, and how many didn't.
  const notReporting = TOTAL_JURISDICTIONS - reportingCount;
  const reportingPhrase = jurisdictionPhrase(reportingCount, dcReported);

  return (
    <SummaryCard>
      {(compact) => {
        // Same compact trims as StateDetailCard: tighter dividers and gaps,
        // plus the snapshot's own compact form.
        const divider = compact
          ? CARD_DIVIDER_COMPACT_CLASS
          : CARD_DIVIDER_CLASS;
        return (
          // Three blocks — headline, snapshot, caveat — spread with
          // justify-between, as in StateDetailCard, so spare height lands
          // evenly above each divider.
          <div className="flex flex-col justify-between lg:h-full">
            <div>
              <h3 className={CARD_HEADING_CLASS}>United States</h3>
              <p
                className={`${compact ? "mt-2" : "mt-3"} font-sans text-4xl font-bold leading-none text-sable`}
              >
                {formatNumber(nationalTotal)}
              </p>
              <p className="mt-2 font-sans text-xs leading-snug text-sable">
                reported homeschool students, {schoolYearLabel(year)}
              </p>
              <p className="mt-1.5 font-sans text-xs leading-snug text-sable/70">
                {reportingPhrase} reported; {notReporting} did not.
              </p>
            </div>

            <div>
              <hr className={divider} />
              <SectorShareBreakdown
                shares={sectorShares}
                year={sectorYear}
                noDataLabel="Enrollment breakdown unavailable."
                // Qualified so the share isn't read as a nationwide estimate;
                // the note above names the included states.
                statCaption="of K–12 students in included states were homeschooled"
                note={
                  sectorShares &&
                  // "D.C." already ends in a period.
                  `Based on data from ${jurisdictionPhrase(sectorStateCount, sectorIncludesDc)}${sectorIncludesDc ? "" : "."}`
                }
              />
            </div>

            {/* Caveat keeps the headline count from being read as a true,
                complete total. */}
            <div>
              <hr className={divider} />
              <p className="font-sans text-xs leading-relaxed text-sable/70">
                States report homeschool enrollment differently and many not
                at all; these counts are a floor, not a complete nationwide
                total.
              </p>
            </div>
          </div>
        );
      }}
    </SummaryCard>
  );
}
