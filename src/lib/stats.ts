import type { MatchStat, RadarPoint, SeasonSummary, TrendPoint } from "./bsd-types";

const n = (v: number | null | undefined) => (typeof v === "number" && isFinite(v) ? v : 0);
const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v));
const ratio = (part: number, whole: number) => (whole > 0 ? part / whole : 0);

/** Aggregate per-match rows into a season-level summary. */
export function summarizeStats(rows: MatchStat[]): SeasonSummary {
  const played = rows.filter((r) => n(r.minutes_played) > 0);
  const minutes = played.reduce((a, r) => a + n(r.minutes_played), 0);
  const per90 = (total: number) => (minutes > 0 ? (total / minutes) * 90 : 0);

  const sum = (pick: (r: MatchStat) => number) => played.reduce((a, r) => a + pick(r), 0);

  const goals = sum((r) => n(r.goals));
  const assists = sum((r) => n(r.goal_assist));
  const shots = sum((r) => n(r.total_shots));
  const totalPass = sum((r) => n(r.total_pass));
  const accuratePass = sum((r) => n(r.accurate_pass));
  const dribbles = sum((r) => n(r.won_contest));
  const tackles = sum((r) => n(r.total_tackle)) + sum((r) => n(r.interception));
  const duelsWon = sum((r) => n(r.duel_won)) + sum((r) => n(r.aerial_won));
  const touches = sum((r) => n(r.touches));
  const keyPasses = sum((r) => n(r.key_pass));
  const ratings = played.map((r) => n(r.rating)).filter((v) => v > 0);

  return {
    appearances: played.length,
    minutes,
    goals,
    assists,
    xg: sum((r) => n(r.expected_goals)),
    xa: sum((r) => n(r.expected_assists)),
    shots,
    keyPasses,
    passAccuracy: ratio(accuratePass, totalPass) * 100,
    passesPer90: per90(totalPass),
    dribblesPer90: per90(dribbles),
    tacklesPer90: per90(tackles),
    shotsPer90: per90(shots),
    goalsPer90: per90(goals),
    duelsWonPer90: per90(duelsWon),
    touchesPer90: per90(touches),
    keyPassesPer90: per90(keyPasses),
    avgRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0,
    bigChancesCreated: sum((r) => n(r.big_chance_created)),
  };
}

/** Normalize the summary into 0-100 radar axes against elite per-90 benchmarks. */
export function buildRadar(s: SeasonSummary): RadarPoint[] {
  const cap = (value: number, ceiling: number) => clamp((value / ceiling) * 100);
  return [
    {
      axis: "PASSING",
      value: Math.round(cap(s.passesPer90, 55) * 0.5 + clamp(s.passAccuracy) * 0.5),
    },
    {
      axis: "SHOOTING",
      value: Math.round(cap(s.goalsPer90, 0.7) * 0.6 + cap(s.shotsPer90, 3.5) * 0.4),
    },
    { axis: "PHYSICAL", value: Math.round(cap(s.duelsWonPer90, 8)) },
    { axis: "DEFENSE", value: Math.round(cap(s.tacklesPer90, 4)) },
    {
      axis: "DRIBBLING",
      value: Math.round(cap(s.dribblesPer90, 2.5) * 0.7 + cap(s.touchesPer90, 60) * 0.3),
    },
  ];
}

/** Last N matches, oldest → newest, for the trend module. */
export function buildTrend(rows: MatchStat[], count = 10): TrendPoint[] {
  const played = rows.filter((r) => n(r.minutes_played) > 0);
  const recent = [...played].sort((a, b) => a.id - b.id).slice(-count);
  return recent.map((r, i) => ({
    label: `M${i + 1}`,
    rating: Number(n(r.rating).toFixed(1)),
    xa: Number(n(r.expected_assists).toFixed(2)),
    passAcc: Number((ratio(n(r.accurate_pass), n(r.total_pass)) * 100).toFixed(1)),
  }));
}

export function buildPercentiles(s: SeasonSummary) {
  const pct = (value: number, ceiling: number) => Math.round(clamp((value / ceiling) * 100, 1, 99));
  return [
    {
      metric: "Key Passes",
      value: `${s.keyPassesPer90.toFixed(1)} / 90`,
      rank: pct(s.keyPassesPer90, 3.2),
    },
    {
      metric: "Shot Creators",
      value: `${(s.keyPassesPer90 + s.shotsPer90).toFixed(1)} / 90`,
      rank: pct(s.keyPassesPer90 + s.shotsPer90, 7),
    },
    {
      metric: "Prog Carries",
      value: `${s.dribblesPer90.toFixed(1)} / 90`,
      rank: pct(s.dribblesPer90, 4),
    },
    {
      metric: "Duels Won",
      value: `${s.duelsWonPer90.toFixed(1)} / 90`,
      rank: pct(s.duelsWonPer90, 11),
    },
  ];
}

/* ---------------- fuzzy matching ---------------- */

const normalize = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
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
