/**
 * Builds the sector-share snapshot (src/data/sector-share-snapshot.json) from
 * JHU's cross-sector comparison workbook: the share of each state's K–12
 * students in traditional public, charter, private, and home schooling.
 *
 * Reads a local copy of the workbook for now:
 *   node scripts/build-sector-share-snapshot.mjs path/to/cross-sector.xlsx
 *
 * Once the workbook lives in Drive this becomes a fetch like
 * fetch-enrollment-snapshot.mjs: swap the local read for fetchDriveFile (or
 * fetchValues, if it's a native Sheet). The parsing, guard, and output shape
 * stay the same.
 *
 * Only the "All States" tab is read. It carries full-precision shares for one
 * school year; the year isn't in the tab itself (the workbook's chart titles
 * name it), so it's set here as SCHOOL_YEAR. Update it when JHU publishes a
 * newer year.
 *
 * Refuses to write on a shape-drifted source (too few states, shares that don't
 * sum to ~100, unrecognized state labels), leaving the last good snapshot.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import * as XLSX from "xlsx";
import { shapeSectorShareGrid } from "../src/data/parseSectorShare.js";
import { SECTOR_KEYS } from "../src/config/sectorShare.js";
import { writeSnapshot } from "./lib/sheets.mjs";

const TAB = "All States";

// School year of the shares, as a start-year integer (2023 = 2023–24), matching
// the enrollment snapshot's year keys.
const SCHOOL_YEAR = 2023;

// Guard thresholds. The 2023–24 workbook has 31 states + DC; a fetch well below
// that is treated as truncated. Shares are rounded in the source, so each row
// may miss 100 by a hair.
const MIN_STATES = 30;
const SUM_TOLERANCE = 0.5;

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(HERE, "../src/data/sector-share-snapshot.json");

function assertShape({ byState, national, unrecognized }) {
  if (unrecognized.length > 0) {
    throw new Error(`sector share: unrecognized state labels: ${unrecognized.join(", ")}`);
  }
  const count = Object.keys(byState).length;
  if (count < MIN_STATES) {
    throw new Error(`sector share: parsed ${count} states, below floor of ${MIN_STATES}`);
  }
  const rows = national ? { ...byState, National: national } : byState;
  for (const [name, shares] of Object.entries(rows)) {
    if (SECTOR_KEYS.some((key) => shares[key] == null)) {
      throw new Error(`sector share: ${name} is missing a sector value`);
    }
    const sum = SECTOR_KEYS.reduce((total, key) => total + shares[key], 0);
    if (Math.abs(sum - 100) > SUM_TOLERANCE) {
      throw new Error(`sector share: ${name} shares sum to ${sum.toFixed(2)}, not 100`);
    }
  }
}

function main() {
  const sourcePath = process.argv[2];
  if (!sourcePath) {
    throw new Error("usage: node scripts/build-sector-share-snapshot.mjs <workbook.xlsx>");
  }

  const workbook = XLSX.read(readFileSync(sourcePath), { type: "buffer" });
  const sheet = workbook.Sheets[TAB];
  if (!sheet) {
    throw new Error(
      `sector share: tab "${TAB}" not found; tabs: ${workbook.SheetNames.join(", ")}`,
    );
  }
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false });

  const shaped = shapeSectorShareGrid(rows);
  assertShape(shaped);

  const { byState, national } = shaped;
  writeSnapshot(OUT_PATH, { year: SCHOOL_YEAR, sectors: SECTOR_KEYS, byState, national });
  console.log(
    `Wrote ${OUT_PATH}\n  ${Object.keys(byState).length} states, ` +
      `national row ${national ? "present" : "missing"}, school year ${SCHOOL_YEAR}`,
  );
}

try {
  main();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
