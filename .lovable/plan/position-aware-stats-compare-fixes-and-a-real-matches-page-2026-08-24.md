# Position-aware stats, compare fixes, and a real Matches page

## What I verified

- The BSD API returns rich per-match fields we're currently ignoring: GK (`saves`, `goals_conceded`, `goals_prevented`, `keeper_save_value`, `high_claims`, `total/accurate_keeper_sweeper`, `total/accurate_long_balls`, `saved_shots_from_inside_the_box`) and defensive/advanced (`interception`, `total_clearance`, `blocked_scoring_attempt`, `outfielder_block`, `clearance_off_line`, `last_man_tackle`, `ball_recovery`, `challenge_lost`, `error_lead_to_a_goal`, progressive carries, opposition-half passes, `*_value_normalized`).
- Players carry `position` (single letter: G/M/...) and `specific_position` (`GK`, `LW`, `MID`...). Note: wingers can be position `M` with specific `LW`, so grouping must consider both fields.
- `GET /api/v2/events/` works (408k rows): home/away team names, `event_date`, `status` (`notstarted`/finished), scores, and `head_to_head` history — enough for a real Matches page.
- The compare bug in your screenshot: the search dropdown inside a slot panel is painted over by the "load at least two players" panel below it, because `glass-panel`'s backdrop blur creates a stacking context and the later panel wins. It's a stacking-order bug, not a data bug.

## 1. Position-aware data layer

**`src/lib/bsd-types.ts`** — extend `MatchStat` with the GK/defensive fields above; add `PositionGroup = "GK" | "DEF" | "MID" | "FWD"`; add `positionGroup` to `PlayerDossier`; make `TrendPoint` carry generic position-specific series.

**`src/lib/stats.ts`**
- `positionGroup(player)`: G/GK → GK; D/CB/LB/RB/WB/DEF → DEF; F/ST/CF/LW/RW/FW → FWD (even if position letter is M); everything else → MID.
- `summarizeStats` extended with new aggregates (saves, conceded, goals prevented, long-ball accuracy, high claims, sweeper actions, blocks, clearances, recoveries, aerials, errors, progressive carries...).
- `buildRadar(group, summary)` — group-specific axes:
  - GK: SHOT_STOPPING (save %), PREVENTION (goals prevented), DISTRIBUTION (long-kick + pass accuracy), COMMAND (high claims), SWEEPING (sweeper actions)
  - DEF: DEFENDING (tackles+interceptions), DUELS, AERIAL, RECOVERY (recoveries+clearances), PASSING
  - MID: PASSING, CREATION (xA/key passes), DEFENSE, DRIBBLING, SHOOTING
  - FWD: FINISHING (goals/90 vs xG), SHOT_VOLUME, CREATION, DRIBBLING, PHYSICAL
- `buildTrend(rows, group)` — rating plus two group-relevant series: GK {save %, long-kick acc}, DEF {duels won, tackles+INT}, MID {xA, pass acc}, FWD {xG, shots}.
- `buildPercentiles(group, summary)` — group-relevant metric rows.

## 2. Player page (`src/routes/player.$playerId.tsx`)

- KPI tiles per group — GK: Appearances / Save % / Goals Prevented / Long-Kick Acc; DEF: Appearances / Duels Won /90 / Tackles+INT /90 / Clearances /90; MID+FWD keep the attacking set (goals, assists, xG...).
- Trend toggle buttons adapt to the group series; insight line adapts (e.g. GK shows save % and clean sheets instead of pass acc).
- Percentile feed renders the group-specific metrics.
- Dashboard featured-player card (`index.tsx`) reuses the same group-aware tiles.

## 3. Comparison page (`src/routes/compare.tsx`)

- **Bug fix:** give the slots section a raised stacking context (`relative z-30`) and the prompt/results panels `z-0`, so the search dropdown always paints above neighboring panels.
- **Position gating (per your choice: GK-only, DEF-only, MID+FWD together):** when a search result's group is incompatible with already-loaded slots, block the add with an inline HUD error (e.g. `INCOMPATIBLE_CLASS: ATTACKER vs DEFENDER — no shared metric basis`). MID and FWD compare together under a shared "attacking" metric set.
- **Metric duel rows per group** — GK rows (save %, goals prevented, conceded/90, long-kick acc, high claims, rating), DEF rows (tackles+INT/90, duels/90, aerials/90, clearances/90, recoveries/90, blocks, pass acc, rating), MID/FWD rows (current attacking set + progressive carries). Winner highlight logic unchanged.
- Radar overlay uses the group axes automatically since all compared players share a group.

## 4. Matches page (`src/routes/matches.tsx`, new)

- Server function `getMatches({ status, page })` wrapping `/events/` (newest upcoming first for `notstarted`, most recent first for finished), mapped to plain DTOs (teams, date, status, score, round).
- HUD-style page: status toggle (UPCOMING / RESULTS), fixture list panels with date, teams, score or countdown-style date, and the head-to-head mini summary on expandable/selected rows; loading + error states as elsewhere.
- Wire MATCHES into the desktop nav and mobile tab bar (replacing the dead SCOUT placeholder); add route `head()` metadata.

## Technical notes

- No new dependencies; recharts components already support arbitrary series.
- Server functions stay thin wrappers — helpers live in `bsd.server.ts` / `stats.ts`.
- All changes are additive to types; existing attacker views keep working.
- Verify at the end: GK (Courtois 585), DEF (Rúben Dias), MID/FWD pages render group-correct modules; compare blocks a cross-group add and the dropdown no longer clips; matches page loads real fixtures.
