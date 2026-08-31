import { useEffect, useRef, useState } from "react";

/**
 * Returns a ref plus `inView`, which flips true once the element enters the
 * viewport and stays true. No parallax — scroll-linked movement made content
 * drift while reading.
 */
export function useScrollReveal<T extends HTMLElement = HTMLElement>(options?: {
  threshold?: number;
  rootMargin?: string;
}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true);
      },
      { threshold: options?.threshold ?? 0.1, rootMargin: options?.rootMargin ?? "0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [options?.threshold, options?.rootMargin]);

  return { ref, inView };
}
