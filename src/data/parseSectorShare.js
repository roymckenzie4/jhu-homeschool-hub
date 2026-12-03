/**
 * Parser for JHU's cross-sector comparison workbook — the share of each state's
 * K–12 students in traditional public, charter, private, and home schooling.
 *
 * Reads the workbook's "All States" tab as a 2-D grid (array of rows, header row
 * first), the same shape SheetJS's sheet_to_json({ header: 1 }) and Sheets
 * values.get both produce, so one parser serves the local build script now and
 * a Drive fetch later.
 *
 * Expected layout (as JHU publishes it):
 *   State | % TPS | % Charter | % Private | % Homeschool
 *   Arkansas | 81.82 | 8.09 | 4.98 | 5.10
 *   ...
 *   National (only states with HS data) | ...
 *
 * Values are percentages (0–100), not counts. States with no data are present
 * as rows of blanks and are dropped. Columns are matched by header text, not
 * position, so a reordered sheet still parses.
 */

import { BY_NAME, BY_POSTAL } from "../config/states.js";
import { SECTOR_KEYS } from "../config/sectorShare.js";

// Header text that identifies each sector's column.
const HEADER_PATTERNS = {
  homeschool: /homeschool/i,
  charter: /charter/i,
  private: /private/i,
  public: /\bTPS\b|traditional public/i,
};

// Row label that marks the national aggregate rather than a state.
const NATIONAL_PATTERN = /^national/i;

// Full state name for a row label: accepts a full name ("Arkansas") or a postal
// code ("DC"). Returns null for anything unrecognized.
function resolveStateName(label) {
  if (BY_NAME[label]) return label;
  return BY_POSTAL[label.toUpperCase()]?.name ?? null;
}

function toNumber(cell) {
  if (cell == null || cell === "") return null;
  const n = typeof cell === "number" ? cell : Number(String(cell).replace(/[%,]/g, ""));
  return Number.isFinite(n) ? n : null;
}

/**
 * Shapes the grid into { byState, national, unrecognized }:
 *   byState  — { "Arkansas": { homeschool, charter, private, public }, ... }
 *   national — the same four shares for the national row, or null
 *   unrecognized — row labels with data that matched no state (for the build
 *                  script to report; never silently dropped)
 * Throws if any sector column is missing from the header.
 */
export function shapeSectorShareGrid(rows) {
  const [header, ...body] = rows;
  const columns = {};
  for (const key of SECTOR_KEYS) {
    const index = header.findIndex((h) => HEADER_PATTERNS[key].test(String(h ?? "")));
    if (index < 0) throw new Error(`sector share: no "${key}" column in header`);
    columns[key] = index;
  }

  const byState = {};
  let national = null;
  const unrecognized = [];

  for (const row of body) {
    const label = String(row[0] ?? "").trim();
    if (!label) continue;
    const shares = Object.fromEntries(
      SECTOR_KEYS.map((key) => [key, toNumber(row[columns[key]])]),
    );
    // A state with no data is a row of blanks — skip it.
    if (SECTOR_KEYS.every((key) => shares[key] == null)) continue;

    if (NATIONAL_PATTERN.test(label)) {
      national = shares;
      continue;
    }
    const name = resolveStateName(label);
    if (name) byState[name] = shares;
    else unrecognized.push(label);
  }

  return { byState, national, unrecognized };
}
