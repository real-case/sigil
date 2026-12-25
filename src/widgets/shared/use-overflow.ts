import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * Whether the content of a scroll container is larger than the container. Only
 * then does it deserve a tab stop: a focusable box with nothing to scroll is
 * one more key press on the way through the widget.
 */
export function useOverflow(ref: RefObject<HTMLElement | null>): boolean {
  const [overflows, setOverflows] = useState(false);

  // After every render: new content changes the answer without resizing the box.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () =>
      setOverflows(el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  });

  return overflows;
}
