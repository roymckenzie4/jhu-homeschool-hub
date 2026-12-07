/**
 * Year selector — a segmented control of connected buttons. A leading
 * "More years" dropdown sits on the left and lists every older reporting
 * year; the remaining segments are the five most-recent years. Together
 * the row reads left-to-right chronologically (older → newer).
 *
 * When the user picks a year from the dropdown, the leading segment
 * relabels to that year and takes the active style. Clicking a recent-year
 * pill returns the leading segment to its "More years ▾" idle state.
 *
 * Borders overlap via `-ml-px` so adjacent segments share a single border
 * line, matching the mockup's connected look.
 *
 * Below FULL_YEAR_ROW_MEDIA_QUERY (phones) only the newest
 * COMPACT_RECENT_YEAR_COUNT pills show; the recent years they drop join the
 * dropdown, so every year stays reachable and the row fits the screen.
 */

import { ChevronDown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select.jsx";
import { schoolYearLabel } from "../config/theme.js";
import { cn } from "../lib/utils.js";
import { useMediaQuery } from "../lib/useMediaQuery.js";
import {
  COMPACT_RECENT_YEAR_COUNT,
  FULL_YEAR_ROW_MEDIA_QUERY,
} from "../config/layout.js";

// Uniform width + padding on every segment so the row reads as a balanced
// strip and the dropdown trigger doesn't reflow when its label flips between
// "More" and a year like "2010-11". Sized to fit a school-year label alongside
// the dropdown chevron; phones get a tighter 70px so four segments fit a
// 390px screen.
const SEGMENT_SIZE = "w-[70px] px-1 sm:w-[84px] sm:px-2.5";

export default function YearSelector({
  recentYears,
  olderYears,
  activeYear,
  onChange,
}) {
  const fullRow = useMediaQuery(FULL_YEAR_ROW_MEDIA_QUERY);
  const pillYears = fullRow
    ? recentYears
    : recentYears.slice(-COMPACT_RECENT_YEAR_COUNT);
  const activeIsRecent = pillYears.includes(activeYear);
  // Every year without a pill, most-recent-first so the years closest to the
  // visible pill row sit at the top, minimizing eye travel.
  const dropdownYears = [...olderYears, ...recentYears]
    .filter((year) => !pillYears.includes(year))
    .sort((a, b) => b - a);

  return (
    <div className="flex items-center">
      <span className="mr-2 font-sans sm:mr-3 text-[11px] font-medium uppercase tracking-widest text-sable/70">
        Year
      </span>
      <div className="flex">
        {/* Leading dropdown segment. Stays in the connected row; its label
            and style flip depending on whether the active year is recent. */}
        <Select
          value={activeIsRecent ? "" : String(activeYear)}
          onValueChange={(v) => onChange(Number(v))}
        >
          <SelectTrigger
            aria-label="Choose an older year"
            className={cn(
              SEGMENT_SIZE,
              "whitespace-nowrap rounded-l border border-sable/20 py-0.5 font-sans text-xs tabular-nums transition",
              !activeIsRecent
                ? "z-10 border-heritage bg-heritage text-white"
                : "bg-white text-sable hover:bg-sable/5 justify-left",
            )}
          >
            <SelectValue placeholder="More">
              {!activeIsRecent && schoolYearLabel(activeYear)}
            </SelectValue>
            <ChevronDown className="h-3 w-3 opacity-70" aria-hidden />
          </SelectTrigger>
          <SelectContent align="start">
            {dropdownYears.map((year) => (
              <SelectItem key={year} value={String(year)}>
                {schoolYearLabel(year)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {pillYears.map((year, i) => {
          const active = year === activeYear;
          const last = i === pillYears.length - 1;
          return (
            <button
              key={year}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(year)}
              className={cn(
                SEGMENT_SIZE,
                "-ml-px border border-sable/20 py-0.5 text-center font-sans text-xs tabular-nums transition",
                last && "rounded-r",
                active
                  ? "z-10 border-heritage bg-heritage text-white"
                  : "bg-white text-sable hover:bg-sable/5",
              )}
            >
              {schoolYearLabel(year)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
