/**
 * Sector-share breakdown for a summary card: how a state's (or the nation's)
 * K–12 students split across homeschool, charter, private, and traditional
 * public schooling.
 *
 * Layout top→bottom:
 *   1. Eyebrow heading, led by the data's school year
 *   2. Homeschool's share as a stat (the card's own big-number + caption idiom),
 *      in heritage blue, matching the bar's homeschool segment below it
 *   3. Segmented bar, homeschool first at the left end
 *   4. Legend for all four sectors, in bar order
 *
 * Fixed to the data's own school year, independent of the Enrollment year
 * selector. The year leads the section heading so the share isn't read as
 * belonging to the card's headline count. Values print as text rather than on hover (no tooltips in this app);
 * the bar is decorative to screen readers since the text carries every number.
 *
 * Hovering a segment or a legend item highlights that sector in both places:
 * the other bar segments fade slightly and the legend item gets a soft background. The
 * legend's text never dims, so sweeping across it doesn't flash. One wrapper
 * around bar + legend clears the highlight, so crossing the gap between them
 * doesn't flicker. That's purely visual reinforcement: it reveals nothing the text doesn't
 * already show and performs no action, so it adds no tab stops or ARIA roles.
 * Pointer events cover mouse and touch (a tap highlights until the next one).
 *
 * In a compact card (useCardCompact), or with the `compact` prop, the
 * standalone stat drops out (the legend's heritage-blue homeschool share
 * still carries it), the bar thins, and the legend rows tighten: less space,
 * same information. State Explorer's headline passes `compact`, since it sits
 * outside any SummaryCard and has no room for the stat line.
 *
 * `note` is an optional small line under the heading, for methodology the
 * reader needs before the shares (the national card's coverage line), so the
 * year and population come first and the chart ends on the legend. `statCaption`
 * overrides the stat's caption (the national card qualifies whose students).
 *
 * A null `shares` keeps the heading and shows `noDataLabel` in a slot the same
 * height as the full section, so the section lines up across states.
 */

import { useState } from "react";
import { SECTOR_KEYS, SECTOR_LABELS } from "../config/sectorShare.js";
import {
  SECTOR_SHARE_COLORS,
  SECTOR_DIM_OPACITY,
  HIGHLIGHT_TRANSITION_MS,
  schoolYearLabel,
} from "../config/theme.js";
import { CARD_EYEBROW_CLASS, useCardCompact } from "./SummaryCard.jsx";
import { formatShare } from "../lib/format.js";

// Opacity for a bar segment given the highlighted sector: full when nothing is
// highlighted or when it's the highlighted sector, lightly dimmed otherwise.
function sectorOpacity(sector, activeSector) {
  return activeSector && activeSector !== sector ? SECTOR_DIM_OPACITY : 1;
}

const FADE_STYLE = {
  transition: `opacity ${HIGHLIGHT_TRANSITION_MS}ms ease-out`,
};

function Swatch({ sector }) {
  return (
    <span
      className="inline-block size-2.5 shrink-0 rounded-sm"
      style={{ backgroundColor: SECTOR_SHARE_COLORS[sector] }}
      aria-hidden="true"
    />
  );
}

// Segmented bar: one flex segment per sector, grown in proportion to its share,
// separated by a 2px white gap. Zero-share sectors draw nothing. The highlight
// props are optional, so the bar also works standalone; clearing the highlight
// on pointer-leave is the caller's job (see SectorShareBreakdown's wrapper).
export function SectorShareBar({
  shares,
  activeSector = null,
  onHighlight,
  thin = false,
}) {
  return (
    <div
      className={`flex ${thin ? "h-3" : "h-4"} gap-[2px] overflow-hidden rounded`}
      aria-hidden="true"
    >
      {SECTOR_KEYS.filter((key) => shares[key] > 0).map((key) => (
        <div
          key={key}
          onPointerEnter={() => onHighlight?.(key)}
          style={{
            ...FADE_STYLE,
            flexGrow: shares[key],
            flexBasis: 0,
            backgroundColor: SECTOR_SHARE_COLORS[key],
            opacity: sectorOpacity(key, activeSector),
          }}
        />
      ))}
    </div>
  );
}

// Stand-in shares for the missing-data layout spacer (see below). Values don't
// matter; only the layout's height does.
const PLACEHOLDER_SHARES = {
  homeschool: 25,
  charter: 25,
  private: 25,
  public: 25,
};

export default function SectorShareBreakdown({
  shares,
  year,
  noDataLabel,
  note,
  statCaption = "of K–12 students were homeschooled",
  compact: forceCompact = false,
}) {
  // Sector under the pointer, shared by the bar and the legend.
  const [activeSector, setActiveSector] = useState(null);
  // Compact card: no standalone stat, a thinner bar, tighter legend rows.
  const compact = useCardCompact() || forceCompact;

  // Stat + bar + legend for a set of shares.
  const body = (values) => (
    <>
      {/* Homeschool stat, left-aligned over the bar's homeschool segment;
          the shared heritage blue ties the two together. Full mode only; the
          legend's homeschool entry carries the same number in compact. */}
      {!compact && (
        <p className="mt-2.5 mb-2.5 flex items-baseline gap-2">
          <span className="font-sans text-xl font-semibold leading-none tabular-nums text-heritage">
            {formatShare(values.homeschool)}
          </span>
          <span className="font-sans text-[11px] text-sable/70">
            {statCaption}
          </span>
        </p>
      )}
      {/* One pointer-leave for bar + legend together. */}
      <div
        className={compact ? "mt-2" : undefined}
        onPointerLeave={() => setActiveSector(null)}
      >
        <SectorShareBar
          shares={values}
          activeSector={activeSector}
          onHighlight={setActiveSector}
          thin={compact}
        />
        {/* Legend lists every sector, homeschool included, in bar order.
            A 2×2 grid keeps it reading as a list rather than as labels
            positioned under particular segments. Homeschool's share is
            heritage blue to match its segment. */}
        <ul
          className={`mt-1.5 grid grid-cols-2 gap-x-4 ${compact ? "gap-y-0.5" : "gap-y-1"}`}
        >
          {SECTOR_KEYS.map((key) => (
            <li
              key={key}
              onPointerEnter={() => setActiveSector(key)}
              // -mx-1 + px-1 lets the background pad out past the text
              // without shifting the swatch off the bar's left edge.
              className={`-mx-1 flex w-fit items-center gap-1.5 whitespace-nowrap rounded-sm px-1 font-sans text-[11px] text-sable/70 ${
                activeSector === key ? "bg-sable/[0.07]" : ""
              }`}
            >
              <Swatch sector={key} />
              {SECTOR_LABELS[key]}
              <span
                className={`tabular-nums ${
                  key === "homeschool"
                    ? "font-bold text-heritage"
                    : "font-semibold text-sable"
                }`}
              >
                {formatShare(values[key])}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );

  return (
    <section>
      {/* The year leads the heading, framing the whole section as a fixed
          historical snapshot. Same wording whatever year is selected, since
          the underlying data don't change. Kept for missing data too, so the
          gap still has its year. */}
      <p className={CARD_EYEBROW_CLASS}>
        {year != null && `${schoolYearLabel(year)} `}K–12 enrollment snapshot
      </p>
      {note && (
        <p className="mt-0.5 font-sans text-[10px] leading-snug text-sable/70">
          {note}
        </p>
      )}
      {shares ? (
        body(shares)
      ) : (
        // Missing data: the real layout renders invisibly as a spacer (hidden
        // from screen readers and the pointer) with the note over it, so the
        // section is the same height as everyone else's and the heading lines
        // up across states.
        <div className="relative">
          <div className="invisible" aria-hidden="true">
            {body(PLACEHOLDER_SHARES)}
          </div>
          <p className="absolute inset-x-0 top-0 mt-2 font-sans text-xs leading-snug text-sable/70">
            {noDataLabel}
          </p>
        </div>
      )}
    </section>
  );
}
