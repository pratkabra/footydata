# Calm down the motion layer

Keep the terminal/HUD character, remove the effects that fight with reading data. Presentation-only changes; no data or logic touched.

## Cut entirely

- **Cursor trail** — a trailing overlay that follows the pointer across every page. Removed from the app shell.
- **Scanline + scan-beam overlays** — the constantly moving lines over the whole viewport. Removed from the app shell.
- **Glitch text** — the RGB-split/skew effect on headings. Text renders clean.
- **Infinite `glow-pulse`** on numbers, KPI values, percentile ranks, trophy icons and chart wrappers — these are permanently animating page content and make figures hard to read. Replaced with a static color/soft shadow. The only pulse kept is the loading spinner.
- **`data-stream`** animated gradient behind the featured player card.
- **Infinite `border-glow`** on panels — becomes a static border treatment.

## Keep, but toned down

- **Scroll reveal**: keep a single short fade+rise (about 250ms) that runs once. Drop the directional left/right/scale variants, drop parallax offsets entirely (parallax is what makes panels drift while scrolling), and cap stagger delays at ~60ms for the first few items only, not per-row across long tables.
- **Row/tile stagger animations** in the trending list and the compare table: fade in once, no per-row translate.
- **Flicker-in** stays only on the loading label, not on content text.
- **Animated numbers**: keep the count-up on the big KPI figures, shorten it, and let the final value settle immediately on re-render so it never re-animates on hover/state changes.
- **Hover/transition affordances** on links, buttons, tiles and the form grid stay as-is — they're functional feedback.
- `prefers-reduced-motion` disables all remaining motion.

## Technical notes

- `src/components/cursor-trail.tsx` and `src/components/hacker-text.tsx` (glitch variant) get deleted; `FlickerText` usage is folded into the loading block.
- `src/styles.css`: remove the `scanline`, `scan-beam`, `glitch-*`, `data-stream`, `glow-pulse`, and `border-glow` keyframes/utilities; keep `flicker-in`, `slide-up`, `chart-draw`.
- `src/components/scroll-reveal.tsx` + `src/hooks/use-scroll-reveal.ts` simplified to one fade-up variant with an optional small delay; `direction` and `parallaxSpeed` props removed and their call sites in `index.tsx`, `player.$playerId.tsx`, `compare.tsx`, `matches.tsx` updated.
- `src/components/app-shell.tsx`, `src/components/hud.tsx`, `src/components/charts.tsx` drop the overlay/glow class names.
