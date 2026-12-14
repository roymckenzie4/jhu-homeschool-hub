/**
 * State Explorer topic — footer content for the selected state (the same
 * About / Download / Last updated row the other two tabs use).
 *
 * The CSV is the selected state's county/district/town counts in long
 * format: one row per region per year, with the region names as the app
 * shows them (Census boundary names, which can differ from the names in
 * JHU's workbook). First draft; JHU hasn't settled what this download holds.
 */

import { LAST_UPDATED } from "../config/theme.js";
import { formatUpdatedDate } from "../lib/format.js";

// Quotes a CSV field when it holds a comma, quote, or line break.
function csvField(value) {
  const text = value == null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// "2024–25" (State Explorer's en-dash label) → "2024-25", so spreadsheets
// don't mangle the year column.
function plainYear(label) {
  return label.replace("–", "-");
}

/**
 * Long-format CSV for one state: School Year, <Unit>, Students. A suppressed
 * cell keeps its verbatim code ("<10"); a region with no value or code for a
 * year gets no row. Sorted by year, then by region name.
 */
function regionCsvText(state) {
  const unit = state.geoUnit
    ? state.geoUnit[0].toUpperCase() + state.geoUnit.slice(1)
    : "Region";
  const rows = [];
  for (const region of state.regions ?? []) {
    const years = new Set([
      ...Object.keys(region.values ?? {}),
      ...Object.keys(region.codes ?? {}),
    ]);
    for (const year of years) {
      const students = region.values?.[year] ?? region.codes?.[year] ?? null;
      if (students == null) continue;
      rows.push([year, region.displayName ?? region.name, students]);
    }
  }
  rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  return [
    ["School Year", unit, "Students"],
    ...rows.map(([year, name, students]) => [plainYear(year), name, students]),
  ]
    .map((row) => row.map(csvField).join(","))
    .join("\n");
}

// "arkansas-homeschool-enrollment-by-county.csv"
function regionCsvFilename(state) {
  const stateSlug = state.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `${stateSlug}-homeschool-enrollment-by-${state.geoUnit ?? "region"}.csv`;
}

/**
 * Footer props for the selected State Explorer state. `generatedAt` is the
 * snapshot's ISO fetch time. A state with no sub-state breakdown has no CSV,
 * so the download link is left out (csvText null).
 */
export function buildExplorerFooter(state, generatedAt) {
  const hasRegions = (state.regions ?? []).length > 0;
  return {
    about: (
      <>
        County, district, and town counts come from each state&apos;s own
        published homeschool reports, compiled by the Homeschool Hub. Map
        boundaries and names are US Census geography, so a name can differ
        from the state&apos;s own spelling. The headline total matches the
        Enrollment tab, so a state&apos;s regions don&apos;t always add up to
        it. Each state&apos;s map colors split its counts across all years
        into five groups of about equal size (rounded quintiles), so a color
        means the same count in every year.
      </>
    ),
    // Built on click (see Footer): Massachusetts alone is ~7,000 rows.
    csvText: hasRegions ? () => regionCsvText(state) : null,
    downloadFilename: regionCsvFilename(state),
    downloadState: state.name,
    lastUpdated: formatUpdatedDate(generatedAt, LAST_UPDATED),
  };
}
