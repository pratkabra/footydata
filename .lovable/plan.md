# Match Centre → Player Match Log

Replace the global fixtures/results feed with a player-centric match log: pick one player, see their last 5 matches with ratings and per-match stats — position-aware, like the rest of the app.

## What changes

### 1. New data function: `getPlayerForm`
New file `src/lib/form.functions.ts` (thin server-function wrapper):
- Input: player ID.
- Fetches the player + their match stats (stats API returns newest-first — verified against live data).
- Filters out 0-minute appearances (unused sub), takes the 5 most recent.
- Resolves each match's event details (date, home/away team, score, round) via `/events/{id}/` in parallel, with the same caching pattern as `fetchTeamName`.
- Returns: player info, position group (GK / DEF / MID / FWD), and 5 match entries (event details + full stat line).

`src/lib/bsd.server.ts` gains a small `fetchEvent(id)` helper with an in-memory cache.

### 2. Rewritten `/matches` page
`src/routes/matches.tsx` becomes the Player Match Log:
- Terminal-style player search at top (reuses the existing `PlayerSearch` component with fuzzy matching).
- Selected player stored in the URL (`?player=<id>`) so the view is shareable and loads via the route loader.
- Player header strip: name, team, position.
- Five match cards, each showing:
  - Date, round, matchup (player's team highlighted), final score
  - Minutes played + a prominent rating badge (color-coded: green ≥ 7.5, amber ≥ 6.5, red below)
  - A stat grid that adapts to position:
    - **GK:** saves, goals conceded, save %, goals prevented, long-ball accuracy, high claims
    - **DEF:** tackles won, interceptions, clearances, duels won, aerials won, pass accuracy
    - **MID/FWD:** goals, assists, xG, shots on target, key passes, pass accuracy (plus big chances created)
- Empty state before a player is picked ("Select a player to load their match log"), loading and error states matching the existing HUD style.
- New head() metadata for the page.

### 3. Cleanup
- Delete `src/lib/matches.functions.ts` (the old fixtures feed function) and remove now-unused `fetchEvents` / `MatchEvent` types.
- Nav label in the app shell stays "Matches" (same slot, new purpose).

## Technical notes
- Verified live: `/players/{id}/stats/` returns newest matches first; `/events/{id}/` returns teams, score, date, round, and status.
- Reuses existing `positionGroup` logic from `src/lib/stats.ts` — no changes needed there.
- No new dependencies; styling stays on existing design tokens.
- Old `/matches` URLs with `?status=…&page=…` params will just render the new page (params ignored).
