import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Activity, Crosshair, Shield, Star, UserSearch } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ErrorBlock, LoadingBlock, Panel, PanelHeader } from "@/components/hud";
import { PlayerSearch } from "@/components/player-search";
import { ScrollReveal } from "@/components/scroll-reveal";
import { FlickerIn, ScrambleText } from "@/components/hacker-text"
import { getPlayerForm } from "@/lib/form.functions";
import type { FormGridEntry, FormMatchDetail, PositionGroup } from "@/lib/bsd-types";

const formQuery = (playerId: number) =>
  queryOptions({
    queryKey: ["player-form", playerId],
    queryFn: () => getPlayerForm({ data: { id: playerId } }),
    staleTime: 5 * 60_000,
  });

export const Route = createFileRoute("/matches")({
  validateSearch: (search: Record<string, unknown>): { player?: number } => {
    const id = Number(search["player"]);
    return Number.isFinite(id) && id > 0 ? { player: id } : {};
  },
  loaderDeps: ({ search }) => ({ player: search.player }),
  loader: ({ deps, context }) =>
    deps.player
      ? context.queryClient.ensureQueryData(formQuery(deps.player))
      : Promise.resolve(),
  head: () => ({
    meta: [
      { title: "Match Log — Player Form & Ratings | Analyst Pro" },
      {
        name: "description",
        content:
          "Pick a player and inspect their season form grid and last five matches with ratings, scores and position-specific stat lines.",
      },
      { property: "og:title", content: "Player Match Log — Analyst Pro" },
      {
        property: "og:description",
        content: "Match-by-match player form: ratings heatmap and detailed stat lines for the last five appearances.",
      },
    ],
  }),
  pendingComponent: () => (
    <AppShell>
      <LoadingBlock label="Compiling match log" />
    </AppShell>
  ),
  errorComponent: () => (
    <AppShell>
      <ErrorBlock message="Match log unavailable" />
    </AppShell>
  ),
  component: MatchesPage,
});

// Manual UTC formatting — Intl output differs between server and client locales.
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBD";
  return `${DAYS[d.getUTCDay()]} ${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]}`;
}

function ratingTone(rating: number | null) {
  if (rating === null) return "border-outline-variant/30 bg-surface-container/60";
  if (rating < 6.0) return "border-primary/20 bg-primary/15";
  if (rating < 7.0) return "border-primary/30 bg-primary/30";
  if (rating < 8.0) return "border-primary/50 bg-primary/55";
  if (rating < 8.5) return "border-primary/70 bg-primary/80";
  return "border-primary bg-primary shadow-[0_0_12px_2px] shadow-primary/50";
}

function ratingBadgeTone(rating: number | null) {
  if (rating === null) return "border-outline-variant/40 text-on-surface-variant/50";
  if (rating >= 7.5) return "border-primary bg-primary/15 text-primary";
  if (rating >= 6.5) return "border-on-surface-variant/40 text-on-surface";
  return "border-outline-variant/40 text-on-surface-variant/60";
}

function FormTile({ entry, highlight }: { entry: FormGridEntry; highlight: boolean }) {
  return (
    <div className="group relative">
      <div
        className={`h-6 w-6 border transition-transform group-hover:scale-110 sm:h-7 sm:w-7 ${ratingTone(entry.rating)} ${
          highlight ? "ring-1 ring-on-surface ring-offset-1 ring-offset-background" : ""
        }`}
      />
      <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-44 -translate-x-1/2 border border-primary/40 bg-surface-lowest p-2 font-mono text-[10px] uppercase tracking-widest shadow-2xl group-hover:block">
        <p className="text-on-surface">
          {entry.home ? "VS" : "AT"} {entry.opponent}
        </p>
        <p className="mt-1 text-on-surface-variant/60">
          {formatDate(entry.date)} · {entry.minutes}&prime;
        </p>
        <p className="mt-1 text-on-surface-variant/60">
          SCORE{" "}
          <span className="text-on-surface">
            {entry.scoreFor ?? "–"}–{entry.scoreAgainst ?? "–"}
          </span>
          {entry.result ? (
            <span className={entry.result === "W" ? " text-primary" : ""}> · {entry.result}</span>
          ) : null}
        </p>
        <p className="mt-1 text-on-surface-variant/60">
          RATING <span className="text-primary">{entry.rating?.toFixed(1) ?? "N/A"}</span>
        </p>
      </div>
    </div>
  );
}

function pct(num: number | null, den: number | null) {
  if (!num || !den) return "—";
  return `${Math.round((num / den) * 100)}%`;
}

function num(v: number | null, digits = 1) {
  return v === null ? "—" : v.toFixed(digits);
}

function int(v: number | null) {
  return v === null ? "—" : String(v);
}

function matchStats(group: PositionGroup, m: FormMatchDetail): [string, string][] {
  const s = m.stat;
  if (group === "GK") {
    return [
      ["SAVES", int(s.saves)],
      ["CONCEDED", int(s.goals_conceded)],
      ["GOALS_PREVENTED", num(s.goals_prevented, 2)],
      ["HIGH_CLAIMS", int(s.high_claims)],
      ["LONG_BALL_ACC", pct(s.accurate_long_balls, s.total_long_balls)],
      ["PASS_ACC", pct(s.accurate_pass, s.total_pass)],
    ];
  }
  if (group === "DEF") {
    return [
      ["TACKLES_WON", int(s.won_tackle)],
      ["INTERCEPTIONS", int(s.interception)],
      ["CLEARANCES", int(s.total_clearance)],
      ["DUELS_WON", int(s.duel_won)],
      ["AERIALS_WON", int(s.aerial_won)],
      ["PASS_ACC", pct(s.accurate_pass, s.total_pass)],
    ];
  }
  const base: [string, string][] = [
    ["GOALS", int(s.goals)],
    ["ASSISTS", int(s.goal_assist)],
    ["XG", num(s.expected_goals, 2)],
    ["SHOTS_ON_TARGET", int(s.shots_on_target)],
    ["KEY_PASSES", int(s.key_pass)],
    ["PASS_ACC", pct(s.accurate_pass, s.total_pass)],
  ];
  if (group === "MID") base[3] = ["BIG_CHANCES", int(s.big_chance_created)];
  return base;
}

function MatchCard({ match, group, index }: { match: FormMatchDetail; group: PositionGroup; index: number }) {
  return (
    <ScrollReveal direction="up" delay={index * 120}>
    <Panel bracket={false} className="p-lg">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
            MATCH_{index + 1} · {formatDate(match.date)}
            {match.round ? ` · ROUND_${match.round}` : ""}
          </p>
          <p className="mt-1 truncate font-display text-base font-bold uppercase text-on-surface">
            {match.home ? "vs" : "at"} {match.opponent}
          </p>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
            {match.scoreFor ?? "–"}–{match.scoreAgainst ?? "–"}
            {match.result ? ` · ${match.result === "W" ? "WIN" : match.result === "L" ? "LOSS" : "DRAW"}` : ""}
            {` · ${match.minutes} MIN`}
          </p>
        </div>
        <span
          className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-sm font-bold tabular-nums ${ratingBadgeTone(match.rating)}`}
        >
          <Star className="h-3.5 w-3.5" />
          {match.rating?.toFixed(1) ?? "N/A"}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {matchStats(group, match).map(([label, value]) => (
          <div key={label} className="border border-outline-variant/20 bg-surface-lowest/50 p-2">
            <p className="font-mono text-[9px] uppercase tracking-widest text-on-surface-variant/50">
              {label}
            </p>
            <p className="mt-1 font-display text-lg font-black tabular-nums text-on-surface">
              {value}
            </p>
          </div>
        ))}
          </div>
        </Panel>
    </ScrollReveal>
  );
}

function MatchLog({ playerId }: { playerId: number }) {
  const { data } = useSuspenseQuery(formQuery(playerId));
  const { player, positionGroup, grid, recent } = data;
  const groupIcon =
    positionGroup === "GK" ? <Shield className="h-3 w-3" /> : positionGroup === "DEF" ? <Shield className="h-3 w-3" /> : <Crosshair className="h-3 w-3" />;

  return (
    <>
      <div className="mt-lg flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-display text-2xl font-black uppercase italic text-on-surface">
            {player.name}
          </h2>
          <p className="mt-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/60">
            {groupIcon}
            {player.team_name ?? "FREE_AGENT"} / {player.specific_position ?? player.position ?? "N/A"}
            {player.nationality ? ` / ${player.nationality}` : ""}
          </p>
        </div>
        <span className="border border-outline-variant/40 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-primary/70">
          GROUP: {positionGroup}
        </span>
      </div>

      <Panel className="mt-md" bracket={false}>
        <PanelHeader title="Season_Form_Grid" meta={`LAST_${grid.length}_APPEARANCES`} />
        <div className="p-lg">
          <div className="flex flex-wrap gap-1.5">
            {grid.map((entry, i) => (
              <FormTile key={entry.eventId} entry={entry} highlight={i >= grid.length - 5} />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[9px] uppercase tracking-widest text-on-surface-variant/50">
            <span>OLD → NEW</span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-primary/15" /> &lt;6.0
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-primary/30" /> 6.0+
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-primary/55" /> 7.0+
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-primary/80" /> 8.0+
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-primary shadow-[0_0_8px_1px] shadow-primary/50" /> 8.5+
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 border border-on-surface/60" /> DETAILED_BELOW
            </span>
          </div>
        </div>
      </Panel>

      <Panel className="mt-lg" bracket={false}>
        <PanelHeader title="Last_5_Matches" meta="FULL_STAT_LINES" />
        <div className="grid gap-md p-lg">
          {recent.length === 0 ? (
            <p className="py-4 text-center font-mono text-xs uppercase tracking-widest text-on-surface-variant/50">
              No recorded appearances
            </p>
          ) : (
            recent.map((m, i) => <MatchCard key={m.eventId} match={m} group={positionGroup} index={i} />)
          )}
        </div>
      </Panel>
    </>
  );
}

function MatchesPage() {
  const { player } = Route.useSearch();
  const navigate = useNavigate({ from: "/matches" });

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-gutter py-lg">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-black uppercase italic text-on-surface md:text-4xl">
            <ScrambleText text="Match Log" duration={700} className="inline-block" />
          </h1>
          <p className="mt-1 font-mono text-xs uppercase tracking-widest text-on-surface-variant/60">
            Select one player // form grid + last 5 match breakdowns
          </p>
        </div>

        <div className="relative z-30 mt-lg">
          <PlayerSearch
            placeholder="TARGET_PLAYER_FOR_MATCH_LOG..."
            onSelect={(p) => navigate({ search: { player: p.id }, replace: true })}
          />
        </div>

        {player ? (
          <MatchLog playerId={player} />
        ) : (
          <Panel className="mt-lg" bracket={false}>
            <div className="flex flex-col items-center gap-3 p-xl text-center">
              <UserSearch className="h-6 w-6 text-primary" />
              <p className="font-mono text-xs uppercase tracking-widest text-on-surface-variant/60">
                Select a player to load their match log
              </p>
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/40">
                <Activity className="h-3 w-3 text-primary/50" />
                Ratings heatmap + position-aware stat lines
              </p>
            </div>
          </Panel>
        )}
      </div>
    </AppShell>
  );
}
