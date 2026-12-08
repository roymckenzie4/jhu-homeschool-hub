/**
 * Anonymous usage counts, posted to a Google Form whose responses fill a
 * private Google Sheet (settings in src/config/analytics.js).
 *
 * Events:
 *   page_view   once per page load
 *   tab_switch  { view }          a different tab was opened
 *   state_view  { view, state }   a state was added on Enrollment/Regulation,
 *                                 or picked in State Explorer
 *   download    { file, state? }  a CSV or PNG was saved; state is the state(s)
 *                                 it covers, when it isn't a national download
 * Every event also carries `embedded` (yes/no): whether the tool was inside a
 * frame (the WordPress page) or opened at its own URL.
 *
 * Privacy: no cookies, no identifiers, nothing stored on the visitor's device.
 * Only the fields in ANALYTICS_FIELDS are sent; anything else passed in is
 * dropped. The request goes out with credentials omitted, so the visitor's own
 * Google cookies aren't attached. The form adds its own timestamp.
 *
 * Sends only from a production build on a real host. `npm run dev` and
 * `npm run preview` (localhost) never send; dev prints each event to the
 * console instead. VITE_ANALYTICS_FORCE=true in .env.local overrides this for
 * a deliberate end-to-end test.
 */

import { ANALYTICS_FIELDS, ANALYTICS_FORM_URL } from "../config/analytics.js";
import { isIframed } from "./utils.js";

const LOCAL_HOSTNAMES = ["localhost", "127.0.0.1", "[::1]"];

const FORCE_SEND = import.meta.env.VITE_ANALYTICS_FORCE === "true";

function shouldSend() {
  if (!ANALYTICS_FORM_URL) return false;
  if (FORCE_SEND) return true;
  return import.meta.env.PROD && !LOCAL_HOSTNAMES.includes(window.location.hostname);
}

// Lists (e.g. the states in a comparison) go in one cell, comma-separated.
function formatValue(value) {
  return Array.isArray(value) ? value.join(", ") : String(value);
}

// Logs one event. Fire-and-forget: the form's response is unreadable
// cross-origin, and a failed send is dropped silently, so callers never need
// to guard or await it.
export function trackEvent(name, props = {}) {
  const row = { ...props, event: name, embedded: isIframed() ? "yes" : "no" };

  if (!shouldSend()) {
    if (import.meta.env.DEV) console.debug("[analytics]", row);
    return;
  }

  const body = new URLSearchParams();
  for (const [field, entryId] of Object.entries(ANALYTICS_FIELDS)) {
    const value = row[field];
    if (entryId && value != null && value !== "") body.append(entryId, formatValue(value));
  }

  // no-cors: Google Forms sends no CORS headers; the post still goes through.
  // keepalive: the request survives the page being closed or navigated away.
  fetch(ANALYTICS_FORM_URL, {
    method: "POST",
    mode: "no-cors",
    credentials: "omit",
    keepalive: true,
    body,
  }).catch(() => {});
}
