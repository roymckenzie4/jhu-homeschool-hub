/**
 * True while the given CSS media query matches; updates as the window resizes.
 * For layout switches that change what renders (not just how it's styled),
 * where a Tailwind breakpoint class alone can't do the job.
 */
import { useEffect, useState } from "react";

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}
