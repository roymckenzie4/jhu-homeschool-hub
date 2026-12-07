/**
 * Reports the app's rendered height to the page embedding it, so the host
 * iframe can match it exactly. Without this, a fixed-height iframe either
 * clips the app or scrolls inside the page wherever the layout runs taller
 * than the iframe — notably below the two-column breakpoint, where every tab
 * stacks to roughly 1,300–1,650px.
 *
 * Posts { type: EMBED_HEIGHT_MESSAGE, height } to the parent window on load and
 * whenever #root changes height (tab switch, selection, font load, width
 * change). The host page listens and sets the iframe height; the snippet it
 * needs is in the README ("Embedding in WordPress").
 *
 * Measures #root, not the document: the document is at least as tall as the
 * iframe itself, so measuring it would let the height grow but never shrink.
 *
 * Posted with targetOrigin "*": the message carries only a pixel height, and
 * the host's domain isn't fixed (preview vs. live WordPress, future hosts).
 * The host checks that the message came from its own iframe.
 */

import { isIframed } from "./utils.js";

// Message type the host page matches on. Changing it breaks the WordPress
// listener until its snippet is updated to match.
export const EMBED_HEIGHT_MESSAGE = "homeschool-hub:height";

export function startEmbedHeightReporting() {
  if (!isIframed()) return;
  const root = document.getElementById("root");
  if (!root) return;

  let lastHeight = 0;
  const report = () => {
    const height = Math.ceil(root.getBoundingClientRect().height);
    if (height === lastHeight) return;
    lastHeight = height;
    window.parent.postMessage({ type: EMBED_HEIGHT_MESSAGE, height }, "*");
  };

  new ResizeObserver(report).observe(root);
}
