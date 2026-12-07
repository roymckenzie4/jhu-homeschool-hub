/**
 * Custom x-axis tick for the enrollment trend charts (Sparkline,
 * ComparisonTrend). Renders the school-year label, and dims the COVID reference
 * year so its dashed marker line carries the emphasis rather than the text.
 *
 * Edge ticks anchor inward (first -> start, last -> end) so the outer labels
 * don't clip against the plot edges; the COVID year centers on its position.
 *
 * On a narrow chart (phones) the COVID label would run into an edge label, so
 * it's dropped when it sits closer than MIN_LABEL_SPACING to either end; the
 * dashed marker line still shows the year.
 *
 * Recharts clones this element per tick, injecting x / y / payload and the
 * axis `width`; the firstYear / lastYear / covidYear props are supplied by
 * the chart.
 *
 * `formatYear` defaults to Enrollment's own label style; State Explorer
 * passes its own (en dash, not Enrollment's figure dash — the two topics'
 * year-label formats predate this shared component and don't match).
 */

import { COLORS, schoolYearLabel } from "../config/theme.js";

// Minimum px between the COVID tick and an edge tick for its label to show:
// half a centered "2020-21" (~20px) plus a full edge-anchored one (~40px),
// plus breathing room.
const MIN_LABEL_SPACING = 70;

// Pixel distance from `year` to the nearer end of the axis.
function distanceToEdge(year, firstYear, lastYear, axisWidth) {
  const span = lastYear - firstYear;
  if (!span || !axisWidth) return Infinity;
  return (Math.min(year - firstYear, lastYear - year) / span) * axisWidth;
}

export default function YearAxisTick({
  x,
  y,
  payload,
  firstYear,
  lastYear,
  covidYear,
  width,
  formatYear = schoolYearLabel,
}) {
  const { value } = payload;
  if (
    value === covidYear &&
    value !== firstYear &&
    value !== lastYear &&
    distanceToEdge(value, firstYear, lastYear, width) < MIN_LABEL_SPACING
  ) {
    return null;
  }
  const anchor =
    value === firstYear ? "start" : value === lastYear ? "end" : "middle";
  const isCovid = value === covidYear;
  return (
    <text
      x={x}
      y={y}
      dy={10}
      textAnchor={anchor}
      fontSize={10}
      fill={COLORS.sable}
      fillOpacity={isCovid ? 0.3 : 0.5}
    >
      {formatYear(value)}
    </text>
  );
}
