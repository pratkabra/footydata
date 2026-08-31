"use client";

import { useEffect, useRef, useState } from "react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { usePrefersReducedMotion } from "@/hooks/use-media-query";

export function AnimatedNumber({
  value,
  duration = 600,
  prefix = "",
  suffix = "",
  decimals = 0,
  className = "",
}: {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useScrollReveal<HTMLSpanElement>();
  const [display, setDisplay] = useState(reduced ? value : 0);
  // Count up only the first time this value scrolls into view; later renders
  // (hover, refetch, tab switches) show the final figure immediately.
  const played = useRef(false);

  useEffect(() => {
    if (reduced || !inView) return;
    if (played.current) {
      setDisplay(value);
      return;
    }
    played.current = true;

    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [inView, value, duration, reduced]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}
