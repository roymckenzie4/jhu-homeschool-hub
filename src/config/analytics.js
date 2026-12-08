/**
 * Usage analytics settings: the Google Form that collects usage events, and
 * which form question holds each value. See src/lib/analytics.js for what is
 * sent and when.
 *
 * Responses land in the Google Sheet linked to the form. To stop collecting,
 * turn off "Accepting responses" in the form (no code change or redeploy), or
 * blank ANALYTICS_FORM_URL here.
 *
 * Switching to a different form: replace the URL and all five entry IDs
 * together. Entry IDs are specific to one form. Get them from the form's
 * "Get pre-filled link": each answer shows up in that link as entry.NNN=value.
 *
 * Nothing here is secret. The URL and IDs ship in the page regardless.
 */

// The form's submit address: its /viewform URL with "viewform" replaced by
// "formResponse". Empty = analytics off.
export const ANALYTICS_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSfv8Xgrwu5E0tg8VT8NqmWbLyISePc-pBlmCl_OyPGSTrZE7A/formResponse";

// Event field -> the form question's entry ID. Only these fields are ever sent.
export const ANALYTICS_FIELDS = {
  event: "entry.575996369",
  view: "entry.234969134",
  state: "entry.1787895549",
  file: "entry.1553885518",
  embedded: "entry.2031332682",
};
