"use client";

import type { ReactNode } from "react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { usePrefersReducedMotion } from "@/hooks/use-media-query";

type RevealDirection = "up" | "down" | "left" | "right" | "scale" | "fade";

const directionStyles: Record<RevealDirection, string> = {
  up: "translate-y-8",
  down: "-translate-y-8",
  left: "translate-x-8",
  right: "-translate-x-8",
  scale: "scale-95",
  fade: "",
};

export function ScrollReveal({
  children,
  direction = "up",
  parallaxSpeed,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  direction?: RevealDirection;
  parallaxSpeed?: number;
  delay?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const opts = parallaxSpeed !== undefined ? { parallaxSpeed } : {};
  const { ref, inView, parallaxY } = useScrollReveal<HTMLDivElement>(opts);

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${className} ${
        inView ? "opacity-100 translate-x-0 translate-y-0 scale-100" : `opacity-0 ${directionStyles[direction]}`
      }`}
      style={{
        transitionDelay: `${delay}ms`,
        transform: inView ? `translateY(${parallaxY}px)` : undefined,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Stagger container: applies incrementing delays to direct children.
 */
export function StaggerReveal({
  children,
  direction = "up",
  staggerMs = 100,
  className = "",
}: {
  children: ReactNode;
  direction?: RevealDirection;
  staggerMs?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useScrollReveal<HTMLDivElement>({ threshold: 0.1 });

  if (reduced) return <div className={className}>{children}</div>;

  const items = Array.isArray(children) ? children : [children];

  return (
    <div ref={ref} className={className}>
      {items.map((child, i) => (
        <div
          key={i}
          className={`transition-all duration-700 ease-out ${
            inView ? "opacity-100 translate-x-0 translate-y-0" : `opacity-0 ${directionStyles[direction]}`
          }`}
          style={{ transitionDelay: `${i * staggerMs}ms` }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
