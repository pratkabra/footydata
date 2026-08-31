import { useEffect, useRef, useState } from "react";

/**
 * Returns a ref and motion values for scroll-triggered reveal.
 * - `inView`: true once element enters viewport (stays true)
 * - `parallaxY`: pixel offset based on scroll position (negative = moves up)
 */
export function useScrollReveal<T extends HTMLElement = HTMLElement>(options?: {
  threshold?: number;
  parallaxSpeed?: number;
  rootMargin?: string;
}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const [parallaxY, setParallaxY] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true);
      },
      { threshold: options?.threshold ?? 0.15, rootMargin: options?.rootMargin ?? "0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [options?.threshold, options?.rootMargin]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const speed = options?.parallaxSpeed ?? 0.15;
    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const viewCenter = window.innerHeight / 2;
      setParallaxY((center - viewCenter) * speed);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [options?.parallaxSpeed]);

  return { ref, inView, parallaxY };
}
