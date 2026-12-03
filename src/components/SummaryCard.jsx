/**
 * Shared frame + spacing tokens for the four summary cards that sit top-right
 * beside the map (NationalOverview / StateDetail / EnrollmentComparison on
 * Enrollment, RegulationCard on Regulation). One source so their internal rhythm —
 * padding, top-space above the headline, divider margins, list and eyebrow
 * spacing — stays identical across selection modes and tab switches. The frame
 * string was copy-pasted across all four before, drifting between three
 * paddings; retune the rhythm here and every card follows.
 *
 * SummaryCard owns the outer frame (border + heritage left bar + padding + the
 * shared selection transition) and measures it for compact mode
 * (useCardCompact). The CARD_* class constants are applied by each
 * card to its own heading / hr / eyebrow / list / caveat so those match too.
 */

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { TRANSITION_MS, HOMESCHOOL_HUB_BASE } from "../config/theme.js";
import {
  CARD_COMPACT_BELOW_HEIGHT,
  TWO_COLUMN_MEDIA_QUERY,
} from "../config/layout.js";

// Section heading — state name / "Comparing N states" / "State regulation".
export const CARD_HEADING_CLASS = "font-sans text-lg font-semibold text-sable";

// Divider between the headline block and the list/tally below it. Kept tight
// (my-3) so the tallest card — Regulation single-state, with two eyebrow+list
// blocks — still fits under the map height; row spacing carries the breathing.
export const CARD_DIVIDER_CLASS = "my-3 border-t border-sable/15";

// Compact-mode divider: same rule, less space around it.
export const CARD_DIVIDER_COMPACT_CLASS = "my-2 border-t border-sable/15";

// Whether the enclosing card is short enough for compact mode (see
// CARD_COMPACT_BELOW_HEIGHT). Cards and their children opt in by reading it;
// anything that ignores it renders as usual.
const CardCompactContext = createContext(false);
export function useCardCompact() {
  return useContext(CardCompactContext);
}

// Tracks the frame's height against CARD_COMPACT_BELOW_HEIGHT, in the
// two-column layout only (see TWO_COLUMN_MEDIA_QUERY for why).
function useCompactFrame(frameRef) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const twoColumn = window.matchMedia(TWO_COLUMN_MEDIA_QUERY);
    const update = () =>
      setCompact(
        twoColumn.matches && frame.clientHeight < CARD_COMPACT_BELOW_HEIGHT,
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    twoColumn.addEventListener("change", update);
    return () => {
      observer.disconnect();
      twoColumn.removeEventListener("change", update);
    };
  }, [frameRef]);
  return compact;
}

// Small uppercase label over a list (e.g. "State policy context", "Regulations").
export const CARD_EYEBROW_CLASS =
  "font-sans text-[11px] font-semibold uppercase tracking-widest text-sable/70";

// Eyebrow-to-list gap + vertical rhythm between list rows.
export const CARD_LIST_CLASS = "mt-2 space-y-2";

// Trailing caveat/prompt that fills the card's remaining height.
export const CARD_CAVEAT_CLASS =
  "mt-4 flex-1 font-sans text-xs leading-relaxed text-sable/70";

// Outer frame: border + heritage left bar, white fill, padding, and the shared
// selection transition. lg:h-full pins it to the map's height; it scrolls
// internally only if a mode would overflow.
const FRAME_CLASS =
  "flex flex-col border border-l-4 border-sable/10 border-l-heritage bg-white px-6 py-3 lg:h-full lg:overflow-y-auto";

// Per-state "Read more about homeschool context in [State] →" external link,
// shared by StateDetailCard and RegulationCard's Detail. Each caller wraps it
// in its own bottom-of-card container, since that markup differs slightly
// between the two.
//
// `short` drops the state name from the visible text ("Read more →") for
// compact cards, where the name is already the card's heading; the accessible
// name keeps it, so the link still makes sense out of context.
export function ReadMoreLink({ stateName, slug, short = false }) {
  return (
    <a
      href={`${HOMESCHOOL_HUB_BASE}/${slug}/`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={short ? `Read more about ${stateName}` : undefined}
      className="block font-sans text-xs font-medium text-heritage underline-offset-4 hover:underline"
    >
      {short ? "Read more →" : `Read more about ${stateName} →`}
    </a>
  );
}

// Cross-link to State Explorer's own page for this state, shown beside
// ReadMoreLink (same row, not stacked below it) rather than on its own line —
// the card's bottom block is already tight (Regulation's single-state Detail
// has two eyebrow+list blocks to fit under the map height), so adding a
// second stacked link risked growing the card past the fixed-height iframe
// budget. Only rendered by the caller when the state is one of State
// Explorer's covered states (see config/stateExplorerCoverage.js) — an
// in-app tab/state switch (onClick), not an external link like ReadMoreLink.
export function ExplorerCrossLink({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 whitespace-nowrap font-sans text-xs font-medium text-heritage underline-offset-4 hover:underline"
    >
      View in State Explorer →
    </button>
  );
}

// "Clear" text button for a comparison card header (StateDetailCard's sibling
// comparison cards). Distinct from ComparingChips' dashed-underline Clear,
// which sits in the shared chip row rather than a card heading.
export function ClearLink({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-sans text-xs text-sable/70 underline-offset-4 hover:text-heritage hover:underline"
    >
      Clear
    </button>
  );
}

// `children` may be a function of `compact`, for cards that need the flag at
// their own level (the context only reaches components rendered inside).
export default function SummaryCard({ children }) {
  const frameRef = useRef(null);
  const compact = useCompactFrame(frameRef);
  return (
    <aside
      ref={frameRef}
      className={FRAME_CLASS}
      style={{ transitionDuration: `${TRANSITION_MS}ms` }}
    >
      <CardCompactContext.Provider value={compact}>
        {typeof children === "function" ? children(compact) : children}
      </CardCompactContext.Provider>
    </aside>
  );
}
