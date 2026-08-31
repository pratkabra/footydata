"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/use-media-query";

/**
 * Types out `text` character-by-character like a terminal.
 */
export function TypingText({
  text,
  speed = 40,
  className = "",
  cursor = true,
  onComplete,
}: {
  text: string;
  speed?: number;
  className?: string;
  cursor?: boolean;
  onComplete?: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [displayed, setDisplayed] = useState(reduced ? text : "");
  const [done, setDone] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      onComplete?.();
      return;
    }
    setDisplayed("");
    setDone(false);
    let i = 0;
    const id = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(id);
        setDone(true);
        onComplete?.();
      }
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, reduced, onComplete]);

  return (
    <span className={className}>
      {displayed}
      {cursor && !done ? (
        <span className="ml-0.5 inline-block h-[1em] w-[2px] animate-pulse bg-primary align-middle" />
      ) : null}
    </span>
  );
}

/**
 * Glitch text effect — subtle CSS-driven distortion on hover / periodically.
 */
export function GlitchText({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();

  if (reduced) return <span className={className}>{children}</span>;

  return (
    <span className={`glitch-text relative inline-block ${className}`} data-text={typeof children === "string" ? children : undefined}>
      {children}
    </span>
  );
}

/**
 * Flicker-in effect: text fades in with a brief flicker like a screen powering on.
 */
export function FlickerIn({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = usePrefersReducedMotion();

  return (
    <span
      className={`inline-block ${reduced ? "opacity-100" : "flicker-in"} ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </span>
  );
}

/**
 * Scramble text: random characters that resolve to the final text.
 */
export function ScrambleText({
  text,
  duration = 1200,
  className = "",
}: {
  text: string;
  duration?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(reduced ? text : text.replace(/[a-zA-Z0-9]/g, "█"));

  useEffect(() => {
    if (reduced) return;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    const frames = 12;
    const interval = duration / frames;
    let frame = 0;
    const id = setInterval(() => {
      frame++;
      const progress = frame / frames;
      const result = text
        .split("")
        .map((ch, i) => {
          if (i / text.length < progress) return ch;
          return chars[Math.floor(Math.random() * chars.length)];
        })
        .join("");
      setDisplay(result);
      if (frame >= frames) clearInterval(id);
    }, interval);
    return () => clearInterval(id);
  }, [text, duration, reduced]);

  return <span className={className}>{display}</span>;
}
