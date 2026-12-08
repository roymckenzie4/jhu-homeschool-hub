/**
 * RegulationComparisonTable — the side-by-side regulation comparison.
 *
 * A plain table (same shape as the Enrollment table): states are rows, the 10
 * tracked regulations are columns grouped into Registration / Instruction /
 * Assessment bands, followed by a Homeschooled (latest-year enrollment)
 * column. Fixed-height, internally-scrolling body with a sticky two-row
 * header (same ENROLLMENT_TABLE_HEIGHT + containerStyle pattern as
 * EnrollmentTable/State Explorer's RegionTable) — a real cross-tab bug found
 * 2026-10-28: without this, comparing states grew the whole page ~37px taller
 * than Enrollment's fixed height for the same selection, violating the
 * app-wide "same height regardless of what's selected" principle. Each
 * regulation cell shows "Yes" (in force, in heritage) or a muted "No"; either
 * links to that rule's source statute when the sheet provides one. The STATE
 * cell anchors the name, with the Low/Med/High badge and regulation count as
 * right-aligned metadata; removal is via the chips.
 *
 * In the single-column (phone/tablet) layout the fixed height is dropped: the
 * page there sizes to content anyway, and a ~150px box scrolling both ways
 * showed only about three states. The table then grows to fit its rows and
 * scrolls sideways only.
 *
 * Column widths are pinned so a long state name or "not reported" can never
 * reflow the grid. When nothing is selected, a prompt stands in for the table.
 * The "About this data" copy lives in the shared footer (see topics/regulationTopic).
 *
 * Source links come from the Google Sheet snapshot via the loader. Cells the
 * sheet has no link for (source is the placeholder) render as plain text rather
 * than linking to the raw spreadsheet.
 *
 * Props:
 *   - selectedStates string[]   states to show as rows, in selection order.
 *   - regulationByState   object     shaped regulation data.
 *   - enrollmentLatestYear   number   most recent enrollment year, for the
 *                                     Homeschooled column header. Passed down
 *                                     from RegulationPanel rather than imported
 *                                     from enrollmentLoader here directly, so
 *                                     the cross-topic dependency stays visible
 *                                     at the topic layer (see RegulationPanel).
 *   - enrollmentInLatestYear function(name) -> number|null, same reasoning.
 *   - forExport       boolean    render for the static PNG snapshot: the
 *                                interactive affordances (source-link cells,
 *                                tooltip-trigger column headers) drop their
 *                                dotted underlines and render as plain text,
 *                                since nothing is clickable in a flat image.
 */

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "./ui/table.jsx";
import {
  REGULATION_GROUPS,
  REGULATION_COUNT,
  LEVELS,
  PLACEHOLDER_SOURCE_URL,
} from "../config/regulation.js";
import { COLORS, levelColor, schoolYearLabel } from "../config/theme.js";
import { formatNumber } from "../lib/format.js";
import {
  REGULATION_TABLE_HEIGHT,
  TWO_COLUMN_MEDIA_QUERY,
} from "../config/layout.js";
import { useMediaQuery } from "../lib/useMediaQuery.js";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "./ui/tooltip.jsx";

// Flattened column model: each regulation with its group + a flag for the
// first column of each group (which gets the left divider that separates bands).
// `headerId` slugifies `key` (which holds spaces, e.g. "Parent Notice") into a
// valid HTML id for the <th>/<td> headers association below — an id can't
// contain whitespace, and `key` as-is would silently split into several
// unmatched tokens inside a `headers="..."` attribute.
const COLUMNS = REGULATION_GROUPS.flatMap((group) =>
  group.regulations.map((reg, i) => ({
    ...reg,
    groupId: group.id,
    isGroupStart: i === 0,
    headerId: `col-reg-${reg.key.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  })),
);

// Subtle left divider between regulation bands (and before Homeschooled).
const DIVIDER = "border-l border-sable/10";

// Pinned column widths so the grid never shifts with content — a long state
// name ("District of Columbia") or "not reported" can't reflow the table.
// Narrower on phones, where every px of the state column is sideways scroll.
const STATE_COL = "w-[200px] sm:w-[272px]";
const HS_COL = "w-[104px]";

// Neutral shade behind the State + Homeschooled header cells, so the whole
// header band reads as one shaded strip alongside the tinted group cells.
const HEADER_TINT = "bg-sable/[0.03]";

// Brand-derived band tints behind each group's header, so the three regulation
// categories read as distinct column groups.
const GROUP_TINT = {
  registration: "bg-heritage/[0.06]",
  instruction: "bg-gold/[0.09]",
  assessment: "bg-sable/[0.05]",
};

/** Low/Med/High pill. Sable text across all levels — the warm ramp (gold →
 * orange → red-orange) is light enough that dark text clears WCAG AA on each. */
function LevelBadge({ level }) {
  if (!level) return null;
  return (
    <span
      className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide"
      style={{
        backgroundColor: levelColor(level),
        color: COLORS.sable,
      }}
    >
      {LEVELS[level].label}
    </span>
  );
}

// Shown in place of the table when no states are selected yet. Fills the data
// zone's reserved height (flex-1 in the panel's flex column) so it reads as a
// deliberate empty state rather than a short box floating above whitespace.
function EmptyPrompt() {
  return (
    <div className="flex flex-1 items-center justify-center rounded border border-dashed border-sable/25 px-6 py-10 text-center font-sans text-sm text-sable/70">
      <p>
        Select states on the map — or use{" "}
        <span className="font-medium text-sable/70">+ select state</span> — to
        compare their regulations side by side.
      </p>
    </div>
  );
}

export default function RegulationComparisonTable({
  selectedStates,
  regulationByState,
  enrollmentLatestYear,
  enrollmentInLatestYear,
  forExport = false,
}) {
  const twoColumn = useMediaQuery(TWO_COLUMN_MEDIA_QUERY);
  if (selectedStates.length === 0) return <EmptyPrompt />;

  return (
    <TooltipProvider delayDuration={150}>
      <Table
        className="text-xs"
        containerClassName="border-b border-sable/15"
        // An empty style still marks the container as a scroll region (tab
        // stop + label) for the single-column layout's sideways scroll.
        containerStyle={twoColumn ? { height: REGULATION_TABLE_HEIGHT } : {}}
        containerLabel="Regulations compared"
      >
        <TableHeader>
          {/* Band row: STATE + the three regulation groups + Homeschooled.
              Scrolls with the body rather than sticking. Tried sticky twice
              more (2026-10-28, after the first failed attempt below in git
              history) — pixel-exact top offsets measured live via DevTools
              fixed the row-to-row positioning, then opaque inline-style
              backgrounds fixed the transparency bleed-through, but a THIRD,
              different bug then surfaced on the rowSpan cells specifically
              (State, Homeschooled): their sticky "frozen" box visually
              detached from their real dimensions mid-scroll (background
              stopping short of the cell's true height, the bottom border
              landing in the wrong place) — caught live by Roy, not by any
              amount of measuring beforehand. `position: sticky` combined
              with `rowSpan` on table cells is a genuinely unreliable browser
              combination, not a one-off mistake to patch again — not
              reattempting this without a fundamentally different technique
              (e.g. two column-aligned tables, one fixed header-only and one
              scrolling body-only, rather than sticky positioning at all). */}
          <TableRow className="border-b border-sable/15 hover:bg-transparent">
            <TableHead
              id="col-state"
              scope="col"
              rowSpan={2}
              className={`h-auto ${STATE_COL} py-1.5 pl-3 pr-2 align-bottom text-[11px] font-semibold uppercase tracking-widest text-sable/70 ${HEADER_TINT}`}
            >
              State
            </TableHead>
            {REGULATION_GROUPS.map((group) => (
              <TableHead
                key={group.id}
                id={`col-group-${group.id}`}
                scope="colgroup"
                colSpan={group.regulations.length}
                className={`h-auto px-2 py-1.5 text-center text-[11px] font-semibold uppercase tracking-widest text-sable/70 ${DIVIDER} ${GROUP_TINT[group.id]}`}
              >
                {group.label}
              </TableHead>
            ))}
            <TableHead
              id="col-hs"
              scope="col"
              rowSpan={2}
              className={`h-auto ${HS_COL} px-2 py-1.5 text-right align-bottom text-[11px] font-semibold uppercase tracking-widest text-sable/70 ${DIVIDER} ${HEADER_TINT}`}
            >
              Homeschooled
              <span className="block text-[9px] font-normal tracking-normal text-sable/70">
                {schoolYearLabel(enrollmentLatestYear)}
              </span>
            </TableHead>
          </TableRow>
          {/* Regulation row: one column per tracked regulation, each `id`-ed so
              body cells can point back to both this and their band header via
              `headers` — a plain `scope="col"` isn't enough once a table has
              two header levels (axe/HTML_CodeSniffer flags it: the th/td
              relationship is ambiguous without an explicit headers/id link).
              Each label carries a definition tooltip (hover or keyboard focus). */}
          <TableRow className="border-b border-sable/15 hover:bg-transparent">
            {COLUMNS.map((col) => (
              <TableHead
                key={col.key}
                id={col.headerId}
                scope="col"
                className={`h-auto w-[64px] px-1 py-1.5 text-center align-bottom text-[10px] font-medium leading-tight text-sable/70 ${
                  col.isGroupStart ? DIVIDER : ""
                }`}
              >
                {forExport ? (
                  <span>{col.label}</span>
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        tabIndex={0}
                        className="cursor-help underline decoration-dotted decoration-sable/40 underline-offset-2 outline-none focus-visible:ring-1 focus-visible:ring-heritage"
                      >
                        {col.label}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>{col.definition}</TooltipContent>
                  </Tooltip>
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {selectedStates.map((name) => {
            const entry = regulationByState[name];
            const enrollment = enrollmentInLatestYear(name);
            return (
              <TableRow
                key={name}
                className="border-b border-sable/10 hover:bg-sable/[0.04]"
              >
                <TableCell headers="col-state" className={`${STATE_COL} py-1.5 pl-3 pr-2`}>
                  {/* Name flush-left fills the row (flex-1), pushing the badge +
                      score metadata flush to the right edge as one tight unit
                      (score close to the badge). */}
                  <span className="flex items-center whitespace-nowrap">
                    <span className="flex-1 font-sans font-semibold text-sable">
                      {name}
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      <LevelBadge level={entry?.level} />
                      {entry && (
                        <span className="font-sans text-[10px] tabular-nums tracking-normal text-sable/70">
                          {entry.total}/{REGULATION_COUNT}
                        </span>
                      )}
                    </span>
                  </span>
                </TableCell>

                {COLUMNS.map((col) => {
                  const cell = entry?.regulations[col.key];
                  const inForce = cell?.value;
                  const hasSource =
                    cell?.source && cell.source !== PLACEHOLDER_SOURCE_URL;
                  const label = inForce ? "Yes" : "No";
                  // In force reads in heritage (medium, not bold); not-in-force
                  // stays muted. Whether the cell links to a source is carried by
                  // the dotted underline below (<a> vs. plain <span>), not by tone.
                  const tone = inForce ? "font-medium text-heritage" : "text-sable/70";
                  return (
                    <TableCell
                      key={col.key}
                      headers={`col-group-${col.groupId} ${col.headerId}`}
                      className={`px-1 py-1.5 text-center ${
                        col.isGroupStart ? DIVIDER : ""
                      }`}
                    >
                      {hasSource && !forExport ? (
                        <a
                          href={cell.source}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${col.label} ${inForce ? "in place" : "not in place"} in ${name} — view source`}
                          className={`font-sans text-xs underline decoration-dotted underline-offset-2 outline-none transition focus-visible:ring-2 focus-visible:ring-heritage ${tone} ${
                            inForce
                              ? "decoration-heritage/40 hover:decoration-heritage"
                              : "decoration-sable/30 hover:decoration-sable/50"
                          }`}
                        >
                          {label}
                        </a>
                      ) : (
                        <span className={`font-sans text-xs ${tone}`}>
                          {label}
                        </span>
                      )}
                    </TableCell>
                  );
                })}

                <TableCell
                  headers="col-hs"
                  className={`${HS_COL} px-2 py-1.5 text-right font-sans tabular-nums text-sable ${DIVIDER}`}
                >
                  {enrollment == null ? (
                    <span className="text-sable/70">not reported</span>
                  ) : (
                    formatNumber(enrollment)
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {/* Clarifies the "n/10" score shown beside each state's level badge. */}
      <p className="mt-1.5 pl-3 font-sans text-[11px] text-sable/70">
        Score = regulations in force, of {REGULATION_COUNT} tracked.
      </p>
    </TooltipProvider>
  );
}
