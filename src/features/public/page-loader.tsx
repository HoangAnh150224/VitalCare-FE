import { useIsFetching } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import "./page-loader.css";

/** Shown at least this long, so a page whose data is already cached does not flash the loader. */
const MIN_MS = 300;

/**
 * One public page arriving: a spinner over the page until its data is in; then the page's
 * blocks lift into place. Mount it keyed by the path, so every page gets its own.
 */
export function PageArrival({ children }: { children: ReactNode }) {
  const [minPassed, setMinPassed] = useState(false);
  // The public pages read under ["public", …]; anything still in flight keeps the loader up.
  const fetching = useIsFetching({ queryKey: ["public"] }) > 0;
  const loading = !minPassed || fetching;

  useEffect(() => {
    // A new page starts at its top, wherever the last one was scrolled to.
    window.scrollTo(0, 0);
    const timer = setTimeout(() => setMinPassed(true), MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <div className="page-loader" data-done={!loading} role="status" aria-live="polite" aria-busy={loading}>
        <Loader2 className="size-10 animate-spin text-white" aria-hidden="true" />
        <p className="page-loader-text">Đang tải…</p>
      </div>
      {/* Mounted from the start so its data loads under the loader; shown once it is in. */}
      <div className={loading ? "invisible" : "screen-enter screen-enter-stagger"}>{children}</div>
    </>
  );
}
