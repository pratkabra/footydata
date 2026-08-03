## What I verified first

- Downloaded all 3 Stitch HTML exports: **Dashboard/search**, **Player Comparison**, **Player Detail** (dark "HUD" theme, red `#ff3b3b` accent, Inter + JetBrains Mono, Material Symbols icons, scanlines/tech-corner borders).
- Tested the BSD Sports API with your token. Findings that change the spec:
  - The endpoints in your brief (`/football/api/v2/players/search/?query=`) return **404**. The working ones are:
    - `GET /api/v2/players/?name=de%20bruyne` — partial, accent-insensitive name match
    - `GET /api/v2/players/{id}/` — profile (rating, market value, position, nationality, contract)
    - `GET /api/v2/players/{id}/stats/` — **per-match rows** (goals, assists, xG, passes, tackles, duels, rating…), not season totals
    - plus `/career/`, `/transfers/` if useful
  - Auth header must be `Authorization: Token <key>` (Bearer and X-API-Key both 401).
  - Confirmed live data returns e.g. Kevin De Bruyne (id 4374) and Erling Haaland (id 852, 76 stat rows).

Two deviations I'll make deliberately: this project is **TanStack Start (React), not Next.js/CRA**, so the key is stored as a Lovable secret and read server-side (`REACT_APP_*` would expose it in the browser); and season stats are **aggregated client-side** from per-match rows since the API has no season-summary endpoint.

## Pages

```
/                 Dashboard  — hero, terminal-style fuzzy search, featured player card, trending list
/player/$id       Player detail — header, 4 KPI tiles, radar, percentile feed, form line chart
/compare          Comparison — 2-3 player slots, stat table w/ winner highlight, radar overlay, index panel
```

## Design system

Port the Stitch tokens into `src/styles.css` as oklch semantic tokens (background `#0a0a0a`, surfaces, `primary #ff3b3b`, outline-variant, on-surface-variant), Inter + JetBrains Mono loaded via `<link>` in `__root.tsx`. Recreate `hud-border` corner brackets, `glass-panel`, `data-viz-bg` grid and the scanline animation as utilities. Icons: swap Material Symbols for equivalent **lucide-react** icons as requested. Responsive: sidebar collapses to bottom nav on mobile (page 3 already ships one), comparison cards stack, tables scroll horizontally.

## Data layer

- Server functions (`src/lib/players.functions.ts`) wrap the API so the token never reaches the browser: `searchPlayers`, `getPlayer`, `getPlayerStats`.
- Fuzzy search: query the API with the raw term plus a trimmed prefix, then re-rank/repair misspellings client-side with a small Levenshtein/Fuse-style scorer so "de bryne" → "Kevin De Bruyne".
- Aggregation helper turns match rows into: appearances, minutes, goals, assists, xG, xA, pass accuracy %, passes/90, dribbles/90, tackles/90, avg rating, and last-10-match trend series.
- Radar axes (0-100, normalized against sensible per-90 caps): Passing, Shooting, Physical, Defense, Dribbling.
- TanStack Query throughout: route loaders prime the cache, components use suspense queries; skeleton loaders in the HUD style, error panels with retry, empty/no-results states.

## Charts

recharts: `RadarChart` (single on detail, multi-series overlay on compare) and `LineChart` for the match-rating / xA / pass-accuracy trend toggle, themed to the design tokens.

## Technical notes

- Secret `BSD_API_KEY` stored via Lovable secrets, read inside handlers.
- Search input debounced with results dropdown; selecting navigates to `/player/$id`; a "compare" action pushes into `/compare?ids=...` so comparisons are shareable via URL search params.
- Team names resolved via the teams endpoint and cached, since players only carry `current_team_id`.
- Each route gets its own `head()` metadata (title, description, og/twitter).
- No backend/database needed — pure API consumption.
