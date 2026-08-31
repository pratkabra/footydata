"use client";

import type { ReactNode } from "react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { usePrefersReducedMotion } from "@/hooks/use-media-query";

const MAX_DELAY = 180;

/**
 * Single, restrained reveal: a short fade + small rise that runs once.
 * `delay` is capped so long lists never stagger into a slideshow.
 */
export function ScrollReveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useScrollReveal<HTMLDivElement>();

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-250 ease-out ${className} ${
        inView ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
      }`}
      style={{ transitionDelay: `${Math.min(delay, MAX_DELAY)}ms` }}
    >
      {children}
    </div>
  );
}

/** Stagger container: applies small incrementing delays to direct children. */
export function StaggerReveal({
  children,
  staggerMs = 60,
  className = "",
}: {
  children: ReactNode;
  staggerMs?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useScrollReveal<HTMLDivElement>();

  if (reduced) return <div className={className}>{children}</div>;

  const items = Array.isArray(children) ? children : [children];

  return (
    <div ref={ref} className={className}>
      {items.map((child, i) => (
        <div
          key={i}
          className={`transition-opacity duration-250 ease-out ${inView ? "opacity-100" : "opacity-0"}`}
          style={{ transitionDelay: `${Math.min(i * staggerMs, MAX_DELAY)}ms` }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
