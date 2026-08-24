import type {
  CompareGroup,
  MatchStat,
  PercentileRow,
  Player,
  PositionGroup,
  RadarPoint,
  SeasonSummary,
  TrendPoint,
} from "./bsd-types";

const n = (v: number | null | undefined) => (typeof v === "number" && isFinite(v) ? v : 0);
const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v));
const ratio = (part: number, whole: number) => (whole > 0 ? part / whole : 0);

/* ---------------- position grouping ---------------- */

const DEF_SPECS = new Set(["CB", "LB", "RB", "LWB", "RWB", "WB", "DEF", "DF", "SW"]);
const FWD_SPECS = new Set(["ST", "CF", "LW", "RW", "FW", "FWD", "SS"]);

export function positionGroup(
  p: Pick<Player, "position" | "specific_position">,
): PositionGroup {
  const pos = (p.position ?? "").toUpperCase();
  const spec = (p.specific_position ?? "").toUpperCase();
  if (pos === "G" || spec === "GK") return "GK";
  if (pos === "D" || DEF_SPECS.has(spec)) return "DEF";
  if (pos === "F" || FWD_SPECS.has(spec)) return "FWD";
  return "MID";
}

export function compareGroupOf(group: PositionGroup): CompareGroup {
  if (group === "GK") return "GK";
  if (group === "DEF") return "DEF";
  return "ATTACK";
}

export const GROUP_LABELS: Record<CompareGroup, string> = {
  GK: "GOALKEEPER",
  DEF: "DEFENDER",
  ATTACK: "MIDFIELD/ATTACK",
};

/* ---------------- aggregation ---------------- */

/** Aggregate per-match rows into a season-level summary. */
export function summarizeStats(rows: MatchStat[]): SeasonSummary {
  const played = rows.filter((r) => n(r.minutes_played) > 0);
  const minutes = played.reduce((a, r) => a + n(r.minutes_played), 0);
  const per90 = (total: number) => (minutes > 0 ? (total / minutes) * 90 : 0);

  const sum = (pick: (r: MatchStat) => number) => played.reduce((a, r) => a + pick(r), 0);

  const goals = sum((r) => n(r.goals));
  const assists = sum((r) => n(r.goal_assist));
  const shots = sum((r) => n(r.total_shots));
  const xg = sum((r) => n(r.expected_goals));
  const xa = sum((r) => n(r.expected_assists));
  const totalPass = sum((r) => n(r.total_pass));
  const accuratePass = sum((r) => n(r.accurate_pass));
  const dribbles = sum((r) => n(r.won_contest));
  const tackles = sum((r) => n(r.total_tackle)) + sum((r) => n(r.interception));
  const duelsWon = sum((r) => n(r.duel_won)) + sum((r) => n(r.aerial_won));
  const touches = sum((r) => n(r.touches));
  const keyPasses = sum((r) => n(r.key_pass));
  const ratings = played.map((r) => n(r.rating)).filter((v) => v > 0);

  const saves = sum((r) => n(r.saves));
  const goalsConceded = sum((r) => n(r.goals_conceded));
  const goalsPrevented = sum((r) => n(r.goals_prevented));
  const totalLongBalls = sum((r) => n(r.total_long_balls));
  const accurateLongBalls = sum((r) => n(r.accurate_long_balls));

  return {
    appearances: played.length,
    minutes,
    goals,
    assists,
    xg,
    xa,
    shots,
    keyPasses,
    passAccuracy: ratio(accuratePass, totalPass) * 100,
    passesPer90: per90(totalPass),
    dribblesPer90: per90(dribbles),
    tacklesPer90: per90(tackles),
    shotsPer90: per90(shots),
    goalsPer90: per90(goals),
    assistsPer90: per90(assists),
    xgPer90: per90(xg),
    xaPer90: per90(xa),
    duelsWonPer90: per90(duelsWon),
    touchesPer90: per90(touches),
    keyPassesPer90: per90(keyPasses),
    avgRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0,
    bigChancesCreated: sum((r) => n(r.big_chance_created)),
    // defensive
    aerialsWonPer90: per90(sum((r) => n(r.aerial_won))),
    clearancesPer90: per90(sum((r) => n(r.total_clearance))),
    interceptionsPer90: per90(sum((r) => n(r.interception))),
    blocksPer90: per90(sum((r) => n(r.blocked_scoring_attempt) + n(r.outfielder_block))),
    recoveriesPer90: per90(sum((r) => n(r.ball_recovery))),
    errorsLeadToGoal: sum((r) => n(r.error_lead_to_a_goal)),
    progCarriesPer90: per90(sum((r) => n(r.progressive_ball_carries_count))),
    // goalkeeping
    saves,
    savesPer90: per90(saves),
    goalsConceded,
    concededPer90: per90(goalsConceded),
    savePct: ratio(saves, saves + goalsConceded) * 100,
    goalsPrevented,
    goalsPreventedPer90: per90(goalsPrevented),
    cleanSheets: played.filter((r) => n(r.minutes_played) >= 60 && n(r.goals_conceded) === 0).length,
    longBallAccuracy: ratio(accurateLongBalls, totalLongBalls) * 100,
    longBallsPer90: per90(totalLongBalls),
    highClaimsPer90: per90(sum((r) => n(r.high_claims))),
    sweeperPer90: per90(sum((r) => n(r.total_keeper_sweeper))),
  };
}

/* ---------------- radar ---------------- */

type RadarProfile = PositionGroup | "ATTACK";

/** Normalize the summary into 0-100 radar axes against elite per-90 benchmarks. */
export function buildRadar(profile: RadarProfile, s: SeasonSummary): RadarPoint[] {
  const cap = (value: number, ceiling: number) => clamp((value / ceiling) * 100);

  const passing = Math.round(cap(s.passesPer90, 55) * 0.5 + clamp(s.passAccuracy) * 0.5);
  const shooting = Math.round(cap(s.goalsPer90, 0.7) * 0.6 + cap(s.shotsPer90, 3.5) * 0.4);
  const creation = Math.round(cap(s.keyPassesPer90, 2.5) * 0.5 + cap(s.xaPer90, 0.35) * 0.5);
  const dribbling = Math.round(cap(s.dribblesPer90, 2.5) * 0.7 + cap(s.touchesPer90, 60) * 0.3);
  const physical = Math.round(cap(s.duelsWonPer90, 8));
  const defense = Math.round(cap(s.tacklesPer90, 4));

  switch (profile) {
    case "GK":
      return [
        { axis: "SHOT_STOPPING", value: Math.round(clamp(s.savePct)) },
        {
          axis: "PREVENTION",
          value: Math.round(clamp(((s.goalsPreventedPer90 + 0.3) / 0.8) * 100)),
        },
        {
          axis: "DISTRIBUTION",
          value: Math.round(clamp(s.longBallAccuracy) * 0.5 + clamp(s.passAccuracy) * 0.5),
        },
        { axis: "COMMAND", value: Math.round(cap(s.highClaimsPer90, 1.5)) },
        { axis: "SWEEPING", value: Math.round(cap(s.sweeperPer90, 1.2)) },
      ];
    case "DEF":
      return [
        { axis: "DEFENDING", value: defense },
        { axis: "DUELS", value: physical },
        { axis: "AERIAL", value: Math.round(cap(s.aerialsWonPer90, 4)) },
        {
          axis: "RECOVERY",
          value: Math.round(cap(s.recoveriesPer90 + s.clearancesPer90, 12)),
        },
        { axis: "PASSING", value: passing },
      ];
    case "FWD":
      return [
        { axis: "FINISHING", value: Math.round(cap(s.goalsPer90, 0.8)) },
        { axis: "SHOT_VOLUME", value: Math.round(cap(s.shotsPer90, 4)) },
        { axis: "CREATION", value: creation },
        { axis: "DRIBBLING", value: Math.round(cap(s.dribblesPer90, 3)) },
        { axis: "PHYSICAL", value: physical },
      ];
    case "MID":
      return [
        { axis: "PASSING", value: passing },
        { axis: "CREATION", value: creation },
        { axis: "DEFENSE", value: defense },
        { axis: "DRIBBLING", value: dribbling },
        { axis: "SHOOTING", value: shooting },
      ];
    case "ATTACK":
      return [
        { axis: "SHOOTING", value: shooting },
        { axis: "CREATION", value: creation },
        { axis: "PASSING", value: passing },
        { axis: "DRIBBLING", value: dribbling },
        { axis: "PHYSICAL", value: physical },
      ];
  }
}

/* ---------------- trend ---------------- */

/** Last N matches, oldest → newest. Series `a`/`b` are position-specific. */
export function buildTrend(rows: MatchStat[], group: PositionGroup, count = 10): TrendPoint[] {
  const played = rows.filter((r) => n(r.minutes_played) > 0);
  const recent = [...played].sort((a, b) => a.id - b.id).slice(-count);

  const series = (r: MatchStat): { a: number; b: number } => {
    switch (group) {
      case "GK": {
        const saves = n(r.saves);
        const conceded = n(r.goals_conceded);
        return {
          a: Number((ratio(saves, saves + conceded) * 100).toFixed(1)),
          b: Number((ratio(n(r.accurate_long_balls), n(r.total_long_balls)) * 100).toFixed(1)),
        };
      }
      case "DEF":
        return {
          a: n(r.duel_won) + n(r.aerial_won),
          b: n(r.total_tackle) + n(r.interception),
        };
      case "FWD":
        return {
          a: Number(n(r.expected_goals).toFixed(2)),
          b: n(r.total_shots),
        };
      default:
        return {
          a: Number(n(r.expected_assists).toFixed(2)),
          b: Number((ratio(n(r.accurate_pass), n(r.total_pass)) * 100).toFixed(1)),
        };
    }
  };

  return recent.map((r, i) => ({
    label: `M${i + 1}`,
    rating: Number(n(r.rating).toFixed(1)),
    ...series(r),
  }));
}

export function trendMetricsFor(group: PositionGroup): { key: "rating" | "a" | "b"; label: string }[] {
  const base: { key: "rating" | "a" | "b"; label: string }[] = [
    { key: "rating", label: "MATCH_RATING" },
  ];
  switch (group) {
    case "GK":
      return [...base, { key: "a", label: "SAVE_%" }, { key: "b", label: "LONG_KICK_ACC" }];
    case "DEF":
      return [...base, { key: "a", label: "DUELS_WON" }, { key: "b", label: "TACKLES_INT" }];
    case "FWD":
      return [...base, { key: "a", label: "XG_VALUE" }, { key: "b", label: "SHOTS" }];
    default:
      return [...base, { key: "a", label: "XA_VALUE" }, { key: "b", label: "PASS_ACC" }];
  }
}

/* ---------------- percentiles ---------------- */

export function buildPercentiles(group: PositionGroup, s: SeasonSummary): PercentileRow[] {
  const pct = (value: number, ceiling: number) => Math.round(clamp((value / ceiling) * 100, 1, 99));

  switch (group) {
    case "GK":
      return [
        { metric: "Save %", value: `${s.savePct.toFixed(1)}%`, rank: pct(s.savePct, 85) },
        {
          metric: "Goals Prevented",
          value: s.goalsPrevented.toFixed(2),
          rank: pct(s.goalsPreventedPer90 + 0.3, 0.8),
        },
        {
          metric: "Long-Kick Acc",
          value: `${s.longBallAccuracy.toFixed(1)}%`,
          rank: pct(s.longBallAccuracy, 65),
        },
        {
          metric: "High Claims",
          value: `${s.highClaimsPer90.toFixed(2)} / 90`,
          rank: pct(s.highClaimsPer90, 1.5),
        },
      ];
    case "DEF":
      return [
        {
          metric: "Tackles + INT",
          value: `${s.tacklesPer90.toFixed(1)} / 90`,
          rank: pct(s.tacklesPer90, 4),
        },
        {
          metric: "Duels Won",
          value: `${s.duelsWonPer90.toFixed(1)} / 90`,
          rank: pct(s.duelsWonPer90, 8),
        },
        {
          metric: "Clearances",
          value: `${s.clearancesPer90.toFixed(1)} / 90`,
          rank: pct(s.clearancesPer90, 6),
        },
        {
          metric: "Ball Recoveries",
          value: `${s.recoveriesPer90.toFixed(1)} / 90`,
          rank: pct(s.recoveriesPer90, 8),
        },
      ];
    case "FWD":
      return [
        { metric: "Goals", value: `${s.goalsPer90.toFixed(2)} / 90`, rank: pct(s.goalsPer90, 0.8) },
        { metric: "xG", value: `${s.xgPer90.toFixed(2)} / 90`, rank: pct(s.xgPer90, 0.7) },
        { metric: "Shots", value: `${s.shotsPer90.toFixed(2)} / 90`, rank: pct(s.shotsPer90, 4) },
        {
          metric: "Dribbles",
          value: `${s.dribblesPer90.toFixed(1)} / 90`,
          rank: pct(s.dribblesPer90, 3),
        },
      ];
    default:
      return [
        {
          metric: "Key Passes",
          value: `${s.keyPassesPer90.toFixed(1)} / 90`,
          rank: pct(s.keyPassesPer90, 3.2),
        },
        {
          metric: "Prog Carries",
          value: `${s.progCarriesPer90.toFixed(1)} / 90`,
          rank: pct(s.progCarriesPer90, 8),
        },
        {
          metric: "Pass Accuracy",
          value: `${s.passAccuracy.toFixed(1)}%`,
          rank: pct(s.passAccuracy, 95),
        },
        {
          metric: "Duels Won",
          value: `${s.duelsWonPer90.toFixed(1)} / 90`,
          rank: pct(s.duelsWonPer90, 11),
        },
      ];
  }
}

/* ---------------- KPI tiles ---------------- */

export type KpiTile = { key: string; label: string; value: string; note: string };

export function kpiTiles(group: PositionGroup, s: SeasonSummary): KpiTile[] {
  const apps: KpiTile = {
    key: "apps",
    label: "Appearances",
    value: String(s.appearances),
    note: `${s.minutes} MIN`,
  };
  switch (group) {
    case "GK":
      return [
        apps,
        {
          key: "savePct",
          label: "Save %",
          value: s.savePct.toFixed(1),
          note: `${s.saves} SAVES`,
        },
        {
          key: "prevented",
          label: "Goals Prevented",
          value: s.goalsPrevented.toFixed(2),
          note: `${s.cleanSheets} CLEAN_SHEETS`,
        },
        {
          key: "longKick",
          label: "Long-Kick Acc",
          value: `${s.longBallAccuracy.toFixed(1)}%`,
          note: `${s.longBallsPer90.toFixed(1)}_/90`,
        },
      ];
    case "DEF":
      return [
        apps,
        {
          key: "duels",
          label: "Duels Won /90",
          value: s.duelsWonPer90.toFixed(1),
          note: `${s.aerialsWonPer90.toFixed(1)} AERIAL`,
        },
        {
          key: "tackles",
          label: "Tackles+INT /90",
          value: s.tacklesPer90.toFixed(1),
          note: `${s.blocksPer90.toFixed(1)} BLOCKS`,
        },
        {
          key: "clearances",
          label: "Clearances /90",
          value: s.clearancesPer90.toFixed(1),
          note: `${s.recoveriesPer90.toFixed(1)} RECOV`,
        },
      ];
    default:
      return [
        apps,
        {
          key: "goals",
          label: "Goals",
          value: String(s.goals),
          note: `${s.goalsPer90.toFixed(2)}_/90`,
        },
        {
          key: "assists",
          label: "Assists",
          value: String(s.assists),
          note: `${s.xa.toFixed(2)} xA`,
        },
        {
          key: "xg",
          label: "xG Value",
          value: s.xg.toFixed(2),
          note: `AVG_RT ${s.avgRating.toFixed(2)}`,
        },
      ];
  }
}

/* ---------------- comparison duel rows ---------------- */

export type DuelRow = {
  key: string;
  label: string;
  get: (s: SeasonSummary) => number;
  digits: number;
  lowerBetter?: boolean;
};

export function duelRowsFor(group: CompareGroup): DuelRow[] {
  switch (group) {
    case "GK":
      return [
        { key: "saves", label: "SAVES_/90", get: (s) => s.savesPer90, digits: 2 },
        { key: "savePct", label: "SAVE_%", get: (s) => s.savePct, digits: 1 },
        { key: "prevented", label: "GOALS_PREVENTED", get: (s) => s.goalsPrevented, digits: 2 },
        {
          key: "conceded",
          label: "CONCEDED_/90",
          get: (s) => s.concededPer90,
          digits: 2,
          lowerBetter: true,
        },
        { key: "longKick", label: "LONG_KICK_ACC_%", get: (s) => s.longBallAccuracy, digits: 1 },
        { key: "claims", label: "HIGH_CLAIMS_/90", get: (s) => s.highClaimsPer90, digits: 2 },
        { key: "rating", label: "AVG_RATING", get: (s) => s.avgRating, digits: 2 },
      ];
    case "DEF":
      return [
        { key: "tackle", label: "TACKLES_INT_/90", get: (s) => s.tacklesPer90, digits: 2 },
        { key: "duel", label: "DUELS_WON_/90", get: (s) => s.duelsWonPer90, digits: 2 },
        { key: "aerial", label: "AERIALS_WON_/90", get: (s) => s.aerialsWonPer90, digits: 2 },
        { key: "clear", label: "CLEARANCES_/90", get: (s) => s.clearancesPer90, digits: 2 },
        { key: "recov", label: "RECOVERIES_/90", get: (s) => s.recoveriesPer90, digits: 2 },
        { key: "blocks", label: "BLOCKS_/90", get: (s) => s.blocksPer90, digits: 2 },
        { key: "pass", label: "PASS_ACC_%", get: (s) => s.passAccuracy, digits: 1 },
        { key: "rating", label: "AVG_RATING", get: (s) => s.avgRating, digits: 2 },
      ];
    default:
      return [
        { key: "goals", label: "GOALS", get: (s) => s.goals, digits: 0 },
        { key: "assists", label: "ASSISTS", get: (s) => s.assists, digits: 0 },
        { key: "xg", label: "XG", get: (s) => s.xg, digits: 2 },
        { key: "xa", label: "XA", get: (s) => s.xa, digits: 2 },
        { key: "g90", label: "GOALS_/90", get: (s) => s.goalsPer90, digits: 2 },
        { key: "kp90", label: "KEY_PASS_/90", get: (s) => s.keyPassesPer90, digits: 2 },
        { key: "drib", label: "DRIBBLES_/90", get: (s) => s.dribblesPer90, digits: 2 },
        { key: "carries", label: "PROG_CARRIES_/90", get: (s) => s.progCarriesPer90, digits: 2 },
        { key: "pass", label: "PASS_ACC_%", get: (s) => s.passAccuracy, digits: 1 },
        { key: "rating", label: "AVG_RATING", get: (s) => s.avgRating, digits: 2 },
      ];
  }
}

/* ---------------- fuzzy matching ---------------- */

const normalize = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row: number[] = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = row;
  }
  return prev[b.length] ?? 0;
}

/** 0..1 similarity that tolerates misspellings and partial/last-name queries. */
export function fuzzyScore(query: string, candidate: string): number {
  const q = normalize(query);
  const c = normalize(candidate);
  if (!q || !c) return 0;
  if (c === q) return 1;
  if (c.startsWith(q)) return 0.96;
  if (c.includes(q)) return 0.9;

  const qTokens = q.split(" ");
  const cTokens = c.split(" ");

  const tokenScores = qTokens.map((qt) => {
    let best = 0;
    for (const ct of cTokens) {
      const dist = levenshtein(qt, ct);
      const sim = 1 - dist / Math.max(qt.length, ct.length);
      const prefixBonus = ct.startsWith(qt.slice(0, Math.min(3, qt.length))) ? 0.08 : 0;
      best = Math.max(best, sim + prefixBonus);
    }
    return Math.min(best, 1);
  });

  const tokenAvg = tokenScores.reduce((a, b) => a + b, 0) / tokenScores.length;
  const whole = 1 - levenshtein(q, c) / Math.max(q.length, c.length);
  return Math.max(tokenAvg * 0.85, whole);
}
