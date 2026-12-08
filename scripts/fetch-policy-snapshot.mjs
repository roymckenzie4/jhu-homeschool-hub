/**
 * Fetches the Homeschool Hub Google Sheet and writes a bundled snapshot
 * (src/data/policy-snapshot.json) covering the two tabs the app needs:
 *
 *   - "Heat Map"    -> the 10 regulation booleans + per-cell source hyperlinks.
 *   - "Legislation" -> compulsory-schooling + legalization facts (plain
 *                      numbers) AND access/funding "State context" facts
 *                      (sports/course/extracurricular access, public funding —
 *                      these carry real per-cell source hyperlinks, same shape
 *                      as the Heat Map tab).
 *
 * Both tabs use spreadsheets.get (the full cell model) — CSV / values.get
 * strip hyperlinks, which both tabs now carry on at least some columns.
 *
 * The two tabs are merged by state into one byState map, so the app imports a
 * single snapshot synchronously — no client key, no runtime Google dependency.
 *
 * The Heat Map rows are also written out as the bundled CSV
 * (homeschool-hub-policy-data.csv), which backs Regulation's "Download data
 * (CSV)" link and the loader's fallback, so the download always matches what
 * the tool shows. Same columns as the published file; the tab's legend rows
 * under the table are dropped.
 *
 * Run locally (loads SHEETS_API_KEY from .env.local):
 *   node --env-file=.env.local scripts/fetch-policy-snapshot.mjs
 *
 * In CI the key comes from a repo secret (see the deploy workflow). On any
 * failure the script exits non-zero WITHOUT writing either file, so a
 * transient outage leaves the last known-good snapshot and CSV in place
 * rather than blanking the data.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { csvFormatRows } from "d3-dsv";
import { parseHeatMapData } from "../src/data/parseHeatMapData.js";
import { parseRegulationCsv } from "../src/data/parseRegulationCsv.js";
import { BY_POSTAL } from "../src/config/states.js";
import { parseLegislationData } from "../src/data/parseLegislationData.js";
import { fetchGrid, requireKey, writeSnapshot } from "./lib/sheets.mjs";

const SPREADSHEET_ID = "1A_FkMY7CQlIns2DP7RsTtmtiOKkyfPYSwKlzzusyrkI";

// Heat Map: cols A–M cover State + the 10 regulations + the derived Total/Level
// columns. Open-ended rows so added jurisdictions are picked up automatically.
const HEATMAP_RANGE = "Heat Map!A:M";
const HEATMAP_FIELDS =
  "sheets.data.rowData.values(formattedValue,hyperlink,textFormatRuns.format.link.uri)";

// Legislation: cols A–R cover State + the legislation + access/funding fields
// (R is "Access Notes", read but ignored by the parser); the parser reads
// only the configured columns by header, so the wide range is harmless.
const LEGISLATION_RANGE = "Legislation!A:R";
const LEGISLATION_FIELDS = "sheets.data.rowData.values(formattedValue,hyperlink)";

// Expected jurisdiction count (50 states + DC) — a mismatch on either tab means
// the sheet shape drifted, so we refuse to overwrite the good snapshot.
const EXPECTED_JURISDICTIONS = 51;

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(HERE, "../src/data/policy-snapshot.json");
const CSV_PATH = resolve(HERE, "../homeschool-hub-policy-data.csv");

/**
 * The Heat Map tab as CSV text: the header row plus one row per jurisdiction
 * (first cell a known postal code), cells as the sheet displays them, CRLF
 * line endings. Rows past the table (the tab's group legend) are dropped.
 */
function heatMapCsv(grid) {
  const rowData = grid?.sheets?.[0]?.data?.[0]?.rowData ?? [];
  const rows = rowData.map((r) =>
    (r.values ?? []).map((c) => String(c?.formattedValue ?? "").trim()),
  );
  const [header, ...body] = rows;
  const width = header.length;
  const table = body
    .filter((r) => BY_POSTAL[r[0]])
    .map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ""));
  // CRLF, like the published file.
  return [header, ...table].map((r) => csvFormatRows([r])).join("\r\n") + "\r\n";
}

/**
 * Throws unless the CSV parses (via the app's own CSV fallback parser) to
 * the same Yes/No answers, totals, and levels as the snapshot. Source links
 * aren't compared: a CSV can't carry them.
 */
function assertCsvMatchesSnapshot(csvText, byState) {
  const fromCsv = parseRegulationCsv(csvText).byState;
  const strip = (map) =>
    Object.fromEntries(
      Object.entries(map).map(([name, e]) => [
        name,
        {
          total: e.total,
          level: e.level,
          values: Object.fromEntries(
            Object.entries(e.regulations).map(([k, r]) => [k, r.value]),
          ),
        },
      ]),
    );
  if (JSON.stringify(strip(fromCsv)) !== JSON.stringify(strip(byState))) {
    throw new Error(
      "Heat Map CSV export doesn't parse back to the snapshot data — refusing to write",
    );
  }
}

// Guards a parsed tab against a shape drift before it's trusted for the merge.
function assertJurisdictionCount(tab, byState) {
  const count = Object.keys(byState).length;
  if (count !== EXPECTED_JURISDICTIONS) {
    throw new Error(
      `${tab}: parsed ${count} jurisdictions, expected ${EXPECTED_JURISDICTIONS} — refusing to overwrite snapshot`,
    );
  }
}

async function main() {
  const key = requireKey();

  // Heat Map — spreadsheets.get for the full cell model (per-cell source links).
  const heatMapGrid = await fetchGrid(SPREADSHEET_ID, HEATMAP_RANGE, HEATMAP_FIELDS, key);
  const { byState } = parseHeatMapData(heatMapGrid);

  // Legislation — full cell model, for the access/funding columns' links.
  const { byState: legByState } = parseLegislationData(
    await fetchGrid(SPREADSHEET_ID, LEGISLATION_RANGE, LEGISLATION_FIELDS, key),
  );

  assertJurisdictionCount("Heat Map", byState);
  assertJurisdictionCount("Legislation", legByState);

  // Checked before the merge below adds fields the CSV doesn't have.
  const csvText = heatMapCsv(heatMapGrid);
  assertCsvMatchesSnapshot(csvText, byState);

  // Merge the legislation + access/funding facts onto each state's entry.
  for (const [name, entry] of Object.entries(legByState)) {
    if (byState[name]) {
      byState[name].legislation = entry.legislation;
      byState[name].context = entry.context;
    }
  }

  writeSnapshot(OUT_PATH, { byState });
  writeFileSync(CSV_PATH, csvText);

  const links = Object.values(byState)
    .flatMap((s) => Object.values(s.regulations))
    .filter((r) => !r.source.includes("docs.google.com/spreadsheets")).length;
  const contextLinks = Object.values(byState)
    .flatMap((s) => Object.values(s.context ?? {}))
    .filter((f) => f.url).length;
  console.log(
    `Wrote ${OUT_PATH}\n  ${Object.keys(byState).length} jurisdictions, ` +
      `${links} real source links, legislation facts merged, ` +
      `${contextLinks} access/funding source links\nWrote ${CSV_PATH}`,
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
