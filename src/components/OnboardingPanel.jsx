/**
 * OnboardingPanel — the 0-selected introduction shown in the data zone.
 *
 * Stands in for the table/trend row (Enrollment) or the comparison table
 * (Regulation) before any state is picked, so the empty state reads as a
 * deliberate welcome, not blank scaffolding. Context first (what this tool is),
 * then the how-to steps — matching the "context before instructions" review
 * note.
 *
 * Shared verbatim by both topic panels: the copy is general to the whole tool,
 * and it lives in the data zone (already a reserved height) so it costs no extra
 * frame height and vanishes on first selection.
 *
 * Optional `suggestions` (Enrollment only, [{ name, value }]) add a third
 * column, "Highest enrollment": a button per state that selects it via
 * `onSuggest`. An entry point for exploring, not a ranking: the national card
 * carries no leaderboard. `suggestionsYear` is the school-year label they were
 * picked for. Layout on lg: About | How to use | Highest; stacked in that
 * order on mobile.
 *
 * The panel's height is capped by the 940px page at 1280/1100/1024, so the
 * column widths are tuned to keep the About copy short enough to fit.
 */

import { formatNumber } from "../lib/format.js";

const EYEBROW = "font-sans text-[11px] font-semibold uppercase tracking-widest";

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-heritage focus-visible:ring-offset-1";

// Name of the searchable add-state control in the chip row, styled to match how
// it reads on screen so the step points at a real affordance.
function AddStateControl() {
  return <span className="font-medium text-sable/80">+ select state</span>;
}

// How-to steps. Titles are the instruction (bold in render); the detail line
// under each is the quiet elaboration. Order tracks a first-run path: pick a
// state (either way), add more, then move between topics.
const STEPS = [
  {
    title: "Select a state",
    detail: (
      <>
        Click it on the map, or use <AddStateControl /> to search by name.
      </>
    ),
  },
  {
    title: "Add more to compare",
    detail: "Line up to six states side by side, the same two ways.",
  },
  {
    title: "Switch topics with the tabs",
    detail: "Move between enrollment counts and state regulation.",
  },
];

// Vertical rule on lg, horizontal on mobile.
function Divider() {
  return <div className="border-t border-sable/10 lg:border-l lg:border-t-0" />;
}

// Stacked full-width buttons: state name left, its count right.
function SuggestionList({ suggestions, onSuggest }) {
  return (
    <ul className="space-y-1.5">
      {suggestions.map(({ name, value }) => (
        <li key={name}>
          <button
            type="button"
            onClick={() => onSuggest(name)}
            className={`flex w-full items-baseline justify-between gap-3 rounded border border-sable/15 px-3 py-1.5 text-left font-sans transition-colors hover:border-heritage hover:bg-heritage/5 ${FOCUS_RING}`}
          >
            <span className="whitespace-nowrap text-sm font-semibold text-heritage">
              {name}
            </span>
            <span className="text-xs tabular-nums text-sable/70">
              {formatNumber(value)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function OnboardingPanel({
  suggestions = [],
  suggestionsYear,
  onSuggest,
}) {
  const hasSuggestions = suggestions.length > 0;

  return (
    <div className="flex h-full min-h-full flex-col justify-center gap-6 py-2 lg:flex-row lg:items-stretch lg:gap-6">
      {/* About — reads first. Narrower when the Highest column is present. */}
      <div className={hasSuggestions ? "lg:w-[40%]" : "lg:w-[55%]"}>
        <p className={`${EYEBROW} text-heritage`}>About this tool</p>
        <p className="mt-2.5 font-sans text-[15px] leading-relaxed text-sable">
          The most comprehensive homeschooling data available — now in one
          place. This interactive dashboard provides state, county, and
          district-level data on homeschool participation, trends, and policy.
          Explore decades of data, compare states side by side, and create and
          download customizable charts and figures. Developed by the Johns
          Hopkins Homeschool Research Lab.
        </p>
      </div>

      <Divider />

      {/* How to use — the bold instructions, as a numbered mini-walkthrough. */}
      <div className="lg:flex-1">
        <p className={`${EYEBROW} text-sable/70`}>How to use it</p>
        <ol className="mt-3 space-y-2.5">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-heritage font-sans text-[11px] font-bold leading-none text-white"
              >
                {i + 1}
              </span>
              <span className="font-sans text-sm leading-snug">
                <span className="font-semibold text-sable">{step.title}</span>
                <span className="mt-0.5 block text-xs text-sable/70">
                  {step.detail}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      {hasSuggestions && (
        <>
          <Divider />
          <div className="lg:w-[17%] lg:min-w-44 lg:shrink-0">
            <p className={`${EYEBROW} text-sable/70`}>Highest enrollment</p>
            <p className="mt-0.5 mb-2.5 font-sans text-xs text-sable/70">
              Reported homeschool students, {suggestionsYear}
            </p>
            <SuggestionList suggestions={suggestions} onSuggest={onSuggest} />
          </div>
        </>
      )}
    </div>
  );
}
