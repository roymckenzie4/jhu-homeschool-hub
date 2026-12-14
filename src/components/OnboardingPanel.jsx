/**
 * OnboardingPanel — the 0-selected introduction shown in the data zone.
 *
 * Stands in for the table/trend row (Enrollment) or the comparison table
 * (Regulation) before any state is picked, so the empty state reads as a
 * deliberate welcome, not blank scaffolding. Context first (what this tool is
 * and why the picture is partial), then the how-to steps — matching the
 * "context before instructions" review note.
 *
 * Shared verbatim by both topic panels: the copy is general to the whole tool,
 * and it lives in the data zone (already a reserved height) so it costs no extra
 * frame height and vanishes on first selection. All wording here is placeholder
 * pending JHU's own copy.
 *
 * Optional `suggestions` (Enrollment only) add a "Start with" row under the
 * About text: a few states to click into, each selecting that state via
 * `onSuggest`. An entry point for exploring, not a ranking: the national
 * card carries no leaderboard. `suggestionsLabel` says what picked them.
 */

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

export default function OnboardingPanel({
  suggestions = [],
  suggestionsLabel,
  onSuggest,
}) {
  return (
    <div className="flex h-full min-h-full flex-col justify-center gap-6 py-2 lg:flex-row lg:items-stretch lg:gap-10">
      {/* Context — reads first (left on lg, top on mobile). Wider than the
          how-to column: the About copy is the longer of the two. */}
      <div className="lg:w-[55%]">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-widest text-heritage">
          About this tool
        </p>
        <p className="mt-2.5 font-sans text-[15px] leading-relaxed text-sable">
          The most comprehensive homeschooling data available — now in one
          place. This interactive dashboard provides state, county, and
          district-level data on homeschool participation, trends, and policy.
          Explore decades of data, compare states side by side, and create and
          download customizable charts and figures. Developed by the Johns
          Hopkins Homeschool Research Lab.
        </p>
        {suggestions.length > 0 && (
          // Spacing alone sets the names apart. The names stay together, so a
          // narrow column breaks between the label and the names, never
          // leaving one name on a line of its own.
          <p className="mt-4 flex flex-wrap items-baseline gap-x-3 font-sans text-xs leading-relaxed text-sable/70">
            <span>{suggestionsLabel}</span>
            <span className="flex gap-x-3">
              {suggestions.map((name) => (
                // Heritage blue like the app's other links; no arrow, to keep
                // the row on one line beside a descriptive label.
                <button
                  key={name}
                  type="button"
                  onClick={() => onSuggest(name)}
                  className="whitespace-nowrap font-medium text-heritage underline-offset-4 hover:underline"
                >
                  {name}
                </button>
              ))}
            </span>
          </p>
        )}
      </div>

      {/* Divider — vertical rule on lg, horizontal on mobile. */}
      <div className="border-t border-sable/10 lg:border-l lg:border-t-0" />

      {/* How to use — the bold instructions, as a numbered mini-walkthrough. */}
      <div className="lg:flex-1">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-widest text-sable/70">
          How to use it
        </p>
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
    </div>
  );
}
