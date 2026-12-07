/**
 * Layout dimensions for the fixed-frame scaffolding.
 *
 * The app is designed to live in a fixed-height WordPress iframe, so we build
 * to a target height rather than letting content dictate it. Two levels do the
 * work: TARGET_HEIGHT is a min-height on the <main> wrapper, so every tab is
 * the same overall height; the per-zone constants below hold individual rows
 * open so swapping topics or selections can't collapse a zone. Short content
 * leaves clean whitespace (not an empty box) and tables size to their rows.
 *
 * This is the single place to retune the frame.
 */

// Shared floor for every view, applied as a min-height on the <main> wrapper
// so all three tabs occupy the same height no matter what's selected. Short
// views pad with whitespace below; nothing is trimmed to fit.
//
// 940 is the measured natural ceiling (935.2 — Enrollment with 1+ states
// selected, the tallest view) rounded up for slack, and sits under the
// embed's 960 iframe height. Measured across every tab x selection state at
// 1400px, 2026-10-29. Re-measure and raise this if a view ever grows past it:
// content taller than the floor still wins and would reintroduce the uneven
// heights this prevents.
export const TARGET_HEIGHT = 940;

// Fixed height of the by-year enrollment table's scroll area. The table shows
// every reporting year (~26 rows), so it scrolls internally under a sticky
// header rather than growing the page. Fixing the height also keeps the left
// column a constant height across selections — a state with no year-by-year
// data shows a same-height placeholder instead of collapsing the layout.
//
// The data zone's trend graph is pinned to this SAME height, so the table and
// graph sit as one matched-height row (see EnrollmentPanel's data zone).
export const ENROLLMENT_TABLE_HEIGHT = 180;

// Grid placement for the shell's regions. The shell (App) lays out a two-column
// grid on lg across three rows: row 1 is the map top-left + the topic's summary
// card top-right; row 2 is the shared selection chip strip full-width; row 3 is
// the topic's data zone (table + graph, or the wide comparison table) full-width
// below. Each topic panel tags its card/data children with these so the shell's
// grid can place them without the panel owning the grid itself. On mobile the
// grid collapses to one column and these are inert — children flow map -> card
// -> chips -> data top to bottom.
export const CARD_SLOT_CLASS = "lg:col-start-2 lg:row-start-1";
export const CHIPS_SLOT_CLASS = "lg:col-span-2 lg:row-start-2";
export const DATA_SLOT_CLASS = "lg:col-span-2 lg:row-start-3";

// The 1.35:1 column ratio behind the shell's map/card row is deliberately
// reused by the Enrollment data zone's table/graph row (see EnrollmentPanel),
// so the map and the by-year table stay vertically aligned. One constant so
// the two grids can't drift apart — App.jsx adds its own margin on top.
export const TWO_COLUMN_GRID_CLASS =
  "grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]";

// State Explorer: fixed aspect-ratio box for the sub-state map slot (row 1,
// paired with a plain-text state headline — see StateExplorerPanel). Reused
// for EVERY state, whether it has a real map or not, so that row's height
// never changes when switching states — a state with no published boundaries
// renders a placeholder in the same box rather than collapsing the row.
// Deliberately the SAME aspect ratio as ChoroplethMap's national map
// (760x460, not exported from there since it's the only other consumer) —
// two reasons: it keeps this row the same height as the equivalent row on
// Enrollment/Regulation when switching tabs, and it's a wide-enough ratio to
// stay short at this column's width (a taller/more-portrait ratio, tried
// first, made row 1 noticeably taller than the rest of the app — a real
// problem given the whole tool has to fit a fixed-height iframe). The
// tradeoff is more visible letterboxing around portrait-leaning states
// (Georgia, Louisiana) than a state-tuned ratio would have — acceptable for
// a fixed, predictable frame.
export const EXPLORER_MAP_VIEW_W = 760;
export const EXPLORER_MAP_VIEW_H = 460;

// Reserved height for the map legend's own box under EXPLORER_MAP_VIEW_W/H —
// always held open in row 1's left column, whether the legend renders
// (Georgia, Louisiana — real boundaries) or not (Hawaii, Delaware —
// NoMapPlaceholder). Excludes the wrapping div's mt-4 top margin (16px),
// which still applies on its own regardless of this height — the combined
// 41px (16 margin + 25 box) is what was measured (getBoundingClientRect)
// as the actual gap between states with and without a legend before this
// fix existed; this constant is just the box's share of that 41px.
export const EXPLORER_LEGEND_SLOT_HEIGHT = 25;

// Reserved height for the headline's "State policy context" block (divider +
// eyebrow + up to 4 rows), held open whether a state has context data or
// not. Now populated for essentially every state (sourced live from the
// Legislation sheet via regulationLoader.js) — the reserved slot still
// matters for any state the sheet doesn't cover, so the headline doesn't
// shift, centered against the map via lg:items-center, when switching to/
// from one. Computed from the CARD_DIVIDER/EYEBROW/LIST classes (my-3
// divider + one eyebrow line + 4 rows at space-y-2), not yet confirmed
// against a real render — nudge this if it's visibly off by a few px.
export const EXPLORER_CONTEXT_SLOT_HEIGHT = 152;

// Min-height the data zone reserves regardless of content, so switching topics
// (or selecting a single state on Regulation, where the table is one short
// row) doesn't collapse the zone and resize the tool. Sized to the Enrollment
// data zone's natural height (an eyebrow heading + ENROLLMENT_TABLE_HEIGHT
// body), so Regulation's shorter table reserves the same space with
// whitespace below rather than fake rows. Provisional alongside
// TARGET_HEIGHT until real iframe dims.
export const DATA_ZONE_MIN_HEIGHT = ENROLLMENT_TABLE_HEIGHT + 28;

// RegulationComparisonTable's own fixed scroll-container height — shorter
// than ENROLLMENT_TABLE_HEIGHT by design. That table carries a trailing
// caveat line below it ("Score = regulations in force, of N tracked.") that
// Enrollment's equivalent data zone has no counterpart for; DATA_ZONE_MIN_
// HEIGHT's budget (heading + ENROLLMENT_TABLE_HEIGHT) never accounted for
// it. A real bug this caused, found 2026-10-28: comparing states on
// Regulation grew the whole page ~37px taller than Enrollment for the same
// selection, before the table itself even had a fixed height — fixing just
// the table to ENROLLMENT_TABLE_HEIGHT closed most of that gap but still
// left ~22.5px of overflow from the caveat line's own height + margin. This
// constant reserves that space up front so [heading + table + caveat]
// together land on DATA_ZONE_MIN_HEIGHT exactly, same as Enrollment's zone.
export const REGULATION_TABLE_HEIGHT = ENROLLMENT_TABLE_HEIGHT - 23;

// Summary-card compact mode. The card beside the map is pinned to the map's
// height, which shrinks with the window while text doesn't, so below this
// card height the cards that support it switch to a compact layout (tighter
// spacing, shorter link text, the sector snapshot without its standalone
// stat) instead of scrolling internally. Keyed to the card's measured height,
// not the viewport, so every state gets the same layout at a given width.
//
// 400 sits just under the card's full-width height (404px at the 1200px max
// layout): the full layout fits only there. Measured 2026-12-03, overflow in
// the full layout was 41px at a 1100px window (long state names wrap the
// links row) and 67px at 1024px, the narrowest two-column width.
export const CARD_COMPACT_BELOW_HEIGHT = 400;

// The two-column (lg) layout, where the card's height is fixed by the map.
// Compact mode only applies here: in the single-column layout the card sizes
// to its content, so a height-keyed switch would feed back on itself.
// Matches Tailwind's lg breakpoint.
export const TWO_COLUMN_MEDIA_QUERY = "(min-width: 64rem)";

// Year selector: the full row (dropdown + five recent-year pills, ~545px) only
// fits from Tailwind's sm breakpoint up. Below it, the row keeps the newest
// COMPACT_RECENT_YEAR_COUNT pills and moves the rest into the dropdown, so the
// active year is never scrolled out of view on a phone.
export const FULL_YEAR_ROW_MEDIA_QUERY = "(min-width: 40rem)";
export const COMPACT_RECENT_YEAR_COUNT = 3;
