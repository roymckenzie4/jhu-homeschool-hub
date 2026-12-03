/**
 * Summary card for the selected state — sits top-right beside the map, at the
 * map's height.
 *
 * Layout top→bottom:
 *   1. State name
 *   2. Big headline number + two-line subtitle
 *   3. YoY chip (green for positive, brick for negative) + national rank
 *   4. "Read more about homeschool context in [State] →" external link + back
 *
 * The state's trend graph and by-year table live in the shell's full-width data
 * zone (see EnrollmentPanel), not in this card — the card is a compact summary.
 *
 * A state with no value for the active year takes one of two no-data paths,
 * distinguished by whether it has reported in ANY year (both computed upstream
 * in EnrollmentPanel and passed in):
 *   - Has history (reported some other year): a "not reported this year" note
 *     with the last reported figure, so its record stays visible while a year
 *     it skipped is selected. Its trend still shows in the data zone.
 *   - Never reported: collapse to a single "does not publicly report" message.
 * Every state on the map is clickable, so both paths are reachable.
 *
 * Inputs come pre-shaped from EnrollmentPanel; the card does no data lookup
 * itself beyond YoY computation.
 */

import { computeYoY } from '../data/derive.js';
import {
  formatNumber,
  formatYoY,
  isFlatYoY,
  yoyToneClass,
  ordinal,
} from '../lib/format.js';
import { schoolYearLabel } from '../config/theme.js';
import { BY_NAME } from '../config/states.js';
import { STATE_EXPLORER_CODES } from '../config/stateExplorerCoverage.js';
import SummaryCard, {
  CARD_HEADING_CLASS,
  CARD_DIVIDER_CLASS,
  CARD_DIVIDER_COMPACT_CLASS,
  ReadMoreLink,
  ExplorerCrossLink,
} from './SummaryCard.jsx';
import SectorShareBreakdown from './SectorShareBreakdown.jsx';

export default function StateDetailCard({
  stateName,
  currentValue,
  previousValue,
  year,
  rank,
  reportingCount,
  // Whether the state has reported in any year, and its last reported point —
  // drive the no-data copy. Derived upstream from the same trend series the
  // data-zone graph uses.
  hasHistory,
  lastReported,
  // Back control at the card foot. Label + handler vary by mode: single detail
  // returns to the national overview (clears the cohort); a drill-in from a
  // comparison returns to the comparison (clears focus, cohort intact).
  backLabel,
  onBack,
  // Switches the shell to the State Explorer tab on this state. Only called
  // from the cross-link below, which only renders when the state is covered.
  onExploreState,
  // This state's K–12 sector shares (null if JHU has no sector data for it)
  // and their school year, which is fixed and independent of `year`.
  sectorShares,
  sectorYear,
}) {
  // Rank 1 = most reported homeschoolers that year. Show "Nth of M" so it reads
  // as a rank out of the reporting jurisdictions, with the caption naming the
  // metric (student count) so it isn't mistaken for some other ranking.
  const stateRankValue = `${ordinal(rank)} of ${reportingCount}`;
  const stateRankLabel = 'by reported enrollment';
  const slug = BY_NAME[stateName]?.slug ?? '';
  const isReporting = currentValue != null;
  const yoy = computeYoY(currentValue, previousValue);
  const explorerCode = BY_NAME[stateName]?.postal;
  const isExplorerCovered =
    explorerCode && STATE_EXPLORER_CODES.has(explorerCode);

  return (
    <SummaryCard>
      {(compact) => {
        // Compact mode (short card, see CARD_COMPACT_BELOW_HEIGHT) trims space,
        // never content: tighter dividers and gaps, "Read more →" without the
        // state name, and the sector snapshot's own compact form.
        const divider = compact
          ? CARD_DIVIDER_COMPACT_CLASS
          : CARD_DIVIDER_CLASS;
        return (
          /*
        Content keyed by stateName so React remounts the subtree on every
        selection swap; tw-animate-css plays a brief fade so the swap reads
        as deliberate rather than as a flash of new numerals. The card frame
        (border + left bar) stays mounted to avoid double-animating it.
        h-full is scoped to lg: so the card sizes to its content in
        single-column mode — otherwise the height carries over from the
        desktop row span and only corrects on the next selection.
      */
          /*
        Four blocks — headline, stat row, sector snapshot, links — spread with
        justify-between, so any spare card height lands evenly above each
        divider instead of pooling in one gap. Every state with enrollment
        history has the same block heights (the snapshot reserves its full
        height even when its data is missing), so the dividers line up across
        states at a given card size.
      */
          <div
            key={stateName}
            className="flex flex-col justify-between animate-fade-in lg:h-full"
          >
            <div>
              <h3 className={CARD_HEADING_CLASS}>{stateName}</h3>

              {isReporting ? (
                <>
                  <p
                    className={`${compact ? 'mt-2' : 'mt-3'} font-sans text-4xl font-bold leading-none text-sable`}
                  >
                    {formatNumber(currentValue)}
                  </p>
                  <p className="mt-2 font-sans text-xs leading-snug text-sable">
                    reported homeschool students, {schoolYearLabel(year)}
                  </p>
                </>
              ) : hasHistory ? (
                // Reported in other years, just not this one. No headline figure — a
                // current count would be misleading — just a short lead line and a
                // dated "last reported" caption. The trend still renders in the data
                // zone, so the record stays visible.
                <>
                  <p className="mt-4 font-sans text-sm leading-snug text-sable">
                    Not reported for {schoolYearLabel(year)}.
                  </p>
                  <p className="mt-1 font-sans text-xs leading-snug text-sable/70">
                    Last reported{' '}
                    <span className="font-semibold text-sable">
                      {formatNumber(lastReported.value)}
                    </span>{' '}
                    in {schoolYearLabel(lastReported.year)}.
                  </p>
                </>
              ) : (
                <p className="mt-6 font-sans text-sm leading-relaxed text-sable/70">
                  {stateName} does not publicly report homeschool enrollment.
                </p>
              )}
            </div>

            {isReporting && (
              <div>
                <hr className={divider} />

                {/* Two-column stat row: YoY chip + national rank. */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p
                      className={`font-sans text-xl font-semibold ${yoyToneClass(yoy)}`}
                    >
                      {isFlatYoY(yoy) ? 'No change' : formatYoY(yoy)}
                    </p>
                    <p className="mt-1 font-sans text-[11px] text-sable/70">
                      since {schoolYearLabel(year - 1)}
                    </p>
                  </div>
                  <div>
                    <p className="whitespace-nowrap font-sans text-xl font-semibold text-sable">
                      {stateRankValue}
                    </p>
                    <p className="mt-1 whitespace-nowrap font-sans text-[11px] text-sable/70">
                      {stateRankLabel}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Sector snapshot — a fixed-year snapshot that names its own year, so
          it ignores the year selector. Shown only for states with some
          enrollment history; a state that never reported keeps just its "does
          not publicly report" line. */}
            {(isReporting || hasHistory) && (
              <div>
                <hr className={divider} />
                <SectorShareBreakdown
                  shares={sectorShares}
                  year={sectorYear}
                  noDataLabel={`Enrollment breakdown unavailable for ${stateName}.`}
                />
              </div>
            )}

            {/* Bottom block: hr + links, last of the spread blocks so it sits at
          the card bottom. */}
            <div>
              <hr className={divider} />
              {/* Cross-link sits beside ReadMoreLink, not stacked under it — see
            ExplorerCrossLink's own comment for why. */}
              <div className="flex items-baseline justify-between gap-3">
                <ReadMoreLink
                  stateName={stateName}
                  slug={slug}
                  short={compact}
                />
                {isExplorerCovered && (
                  <ExplorerCrossLink
                    onClick={() => onExploreState(explorerCode)}
                  />
                )}
              </div>
              {/* Back control. Muted so it reads as secondary to the heritage
            "Read more" link above it. Label + target set by the caller. */}
              <button
                type="button"
                onClick={onBack}
                className={`${compact ? 'mt-1' : 'mt-2'} block font-sans text-xs text-sable/70 underline-offset-4 hover:text-heritage hover:underline`}
              >
                ← {backLabel}
              </button>
            </div>
          </div>
        );
      }}
    </SummaryCard>
  );
}
