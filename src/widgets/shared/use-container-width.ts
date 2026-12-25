import { useLayoutEffect, useState, type RefObject } from "react";

/** The content width of an element in pixels, kept up to date; 0 before the first layout. */
export function useContainerWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);

  // Before paint, so that a label is never seen at a width it does not have, and
  // after every render, since an empty state can give way to a chart.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Only the first time: the observer reports fractions of a pixel, and taking
    // turns with this rounded value would render for ever.
    setWidth((known) => known || el.clientWidth);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  });

  return width;
}
