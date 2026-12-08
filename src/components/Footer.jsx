/**
 * Page footer.
 *
 * Two utility links (About this data, Download data) plus the last-updated
 * meta line.
 *
 * The About disclosure is a small controlled popover: a button toggles it,
 * outside-click and Escape close it. Native <details> doesn't close on
 * outside click, which felt broken. Could swap to shadcn Popover in Phase 2
 * for hover/keyboard niceties; the markup contract here is intentionally
 * compatible.
 */

import { useEffect, useRef, useState } from 'react';
import { downloadCsv } from '../lib/download.js';
import { trackEvent } from '../lib/analytics.js';

/**
 * Shared view footer. All three tabs render this same row so "About this data /
 * Download data / Last updated" stays identical across tabs; only the content
 * differs, passed in via props.
 *
 * Props:
 *   - about            ReactNode  the "About this data" disclosure copy.
 *   - csvText          string | () => string | null
 *                                 CSV to download; a function is called on
 *                                 click (for CSVs built from the selection).
 *                                 null leaves the download link out.
 *   - downloadFilename string     suggested filename for the download.
 *   - downloadState    string     state the CSV covers, logged with the
 *                                 download; omitted for national CSVs.
 *   - lastUpdated      string     formatted date the active topic's snapshot
 *                                 was last fetched (see enrollmentTopic.jsx,
 *                                 regulationTopic.jsx, stateExplorerTopic.jsx).
 */
export default function Footer({ about, csvText, downloadFilename, downloadState, lastUpdated }) {
  return (
    <footer className="mt-3 border-t border-sable/10 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <AboutDisclosure>{about}</AboutDisclosure>

          {csvText && (
            <button
              type="button"
              onClick={() => {
                const text = typeof csvText === 'function' ? csvText() : csvText;
                downloadCsv(text, downloadFilename);
                // Filename differs per view, so it identifies which dataset went out.
                trackEvent("download", { file: downloadFilename, state: downloadState });
              }}
              className="font-sans text-xs text-sable/70 underline decoration-dashed decoration-sable/30 underline-offset-4 hover:text-sable hover:decoration-sable/60"
            >
              Download data (CSV)
            </button>
          )}
        </div>
        <p className="font-sans text-[10px] uppercase tracking-widest text-sable/70">
          Last updated {lastUpdated}
        </p>
      </div>
    </footer>
  );
}

/**
 * Click-to-open popover anchored above the trigger. Closes on outside click
 * or Escape. The disclosure copy is passed in as children so each view supplies
 * its own.
 */
function AboutDisclosure({ children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onMouseDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`font-sans text-xs underline decoration-dashed underline-offset-4 ${
          open
            ? 'text-sable decoration-sable/60'
            : 'text-sable/70 decoration-sable/30 hover:text-sable hover:decoration-sable/60'
        }`}
      >
        About this data
      </button>
      {open && (
        <div
          role="dialog"
          className="absolute bottom-full left-0 z-10 mb-2 w-96 max-w-[90vw] rounded border border-sable/15 bg-white p-3 font-sans text-xs leading-relaxed text-sable/80 shadow-md"
        >
          {children}
        </div>
      )}
    </div>
  );
}
