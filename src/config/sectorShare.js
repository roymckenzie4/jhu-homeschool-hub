/**
 * Sector-share config: the four K–12 schooling sectors in JHU's cross-sector
 * comparison data, in display order, with their reader-facing labels.
 *
 * Homeschool leads: it's the hub's subject and usually the smallest share, so
 * putting it first keeps it at a fixed, readable spot at the bar's left end.
 * Colors live in theme.js (SECTOR_SHARE_COLORS).
 */

export const SECTOR_KEYS = ["homeschool", "charter", "private", "public"];

export const SECTOR_LABELS = {
  homeschool: "Homeschool",
  charter: "Charter",
  private: "Private",
  public: "Traditional public",
};
