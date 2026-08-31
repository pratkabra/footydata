import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQueries } from "@tanstack/react-query";
import { Plus, ShieldAlert, Swords, Trophy, X } from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { AttributeRadar, SERIES_COLORS } from "@/components/charts";
import { ErrorBlock, LoadingBlock, Panel, PanelHeader } from "@/components/hud";
import { PlayerSearch } from "@/components/player-search";
import { ScrollReveal } from "@/components/scroll-reveal";
import { ScrambleText } from "@/components/hacker-text"
import { getPlayerDossier, type SearchResult } from "@/lib/players.functions";
import {
  buildRadar,
  compareGroupOf,
  duelRowsFor,
  GROUP_LABELS,
  positionGroup,
} from "@/lib/stats";
import type { PlayerDossier } from "@/lib/bsd-types";

const dossierQuery = (id: number) =>
  queryOptions({
    queryKey: ["dossier", id],
    queryFn: () => getPlayerDossier({ data: { id } }),
    staleTime: 5 * 60_000,
  });

export const Route = createFileRoute("/compare")({
  validateSearch: (search: Record<string, unknown>): { ids?: string } =>
    search["ids"] !== undefined && search["ids"] !== null && search["ids"] !== ""
      ? { ids: String(search["ids"]) }
      : {},
  head: () => ({
    meta: [
      { title: "Compare Players Head-to-Head — Analyst Pro" },
      {
        name: "description",
        content:
          "Line up footballers of the same position class and compare position-specific metrics on a shared radar profile.",
      },
      { property: "og:title", content: "Compare Players Head-to-Head — Analyst Pro" },
      {
        property: "og:description",
        content:
          "Position-aware football comparison: goalkeepers, defenders and attackers measured on the metrics that matter for their class.",
      },
    ],
  }),
  component: ComparePage,
});

function ComparePage() {
  const { ids } = Route.useSearch() as { ids?: string };
  const navigate = useNavigate();
  const [gateError, setGateError] = useState<string | null>(null);

  const idList: number[] = String(ids ?? "")
    .split(",")
    .map((v: string) => Number(v))
    .filter((v: number) => Number.isFinite(v) && v > 0)
    .slice(0, 3);

  const setIds = (next: number[]) => {
    setGateError(null);
    navigate({ to: "/compare", search: next.length ? { ids: next.join(",") } : {} });
  };

  const queries = useQueries({ queries: idList.map((id: number) => dossierQuery(id)) }) as {
    data?: PlayerDossier;
    isPending: boolean;
    isError: boolean;
  }[];
  const loaded = queries
    .map((q) => q.data)
    .filter((d): d is PlayerDossier => Boolean(d));

  const isPending = queries.some((q) => q.isPending);
  const failed = queries.some((q) => q.isError);

  // Comparison bucket of the loaded players: GK vs GK, DEF vs DEF, MID+FWD together.
  const activeGroup = loaded[0] ? compareGroupOf(loaded[0].positionGroup) : null;
  const duelRows = duelRowsFor(activeGroup ?? "ATTACK");

  const tryAdd = (p: SearchResult) => {
    const candidate = compareGroupOf(positionGroup(p));
    if (activeGroup && candidate !== activeGroup) {
      setGateError(
        `INCOMPATIBLE_CLASS: ${GROUP_LABELS[candidate]} cannot be measured against ${GROUP_LABELS[activeGroup]} — no shared metric basis`,
      );
      return;
    }
    if (idList.includes(p.id)) {
      setGateError("NODE_ALREADY_LOADED: player is already in the matrix");
      return;
    }
    setIds([...idList, p.id]);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-gutter py-lg">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-black uppercase italic text-on-surface md:text-4xl">
              <ScrambleText text="Comparison Matrix" duration={900} className="inline-block" />
            </h1>
            <p className="mt-1 font-mono text-xs uppercase tracking-widest text-on-surface-variant/60">
              Load 2–3 personnel nodes of the same class for differential analysis
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-primary/50">
            SLOTS_USED: {idList.length}/3
            {activeGroup ? ` · CLASS: ${GROUP_LABELS[activeGroup]}` : ""}
          </span>
        </div>

        {/* Slots — raised stacking context so search dropdowns paint over panels below */}
        <div className="relative z-30 mt-lg grid grid-cols-1 gap-lg md:grid-cols-3">
          {[0, 1, 2].map((slot) => {
            const q = queries[slot];
            const id = idList[slot];
            if (id === undefined) {
              return (
                <Panel key={slot} className="flex min-h-[150px] flex-col justify-center p-md" bracket={false}>
                  <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/40">
                    <Plus className="h-3 w-3" /> Add Player {slot + 1}
                  </div>
                  <PlayerSearch
                    placeholder="SEARCH_TO_ADD..."
                    onSelect={tryAdd}
                  />
                </Panel>
              );
            }
            return (
              <Panel key={slot} className="min-h-[150px] p-md">
                {q?.isPending ? <LoadingBlock label="Loading node" /> : null}
                {q?.isError ? <ErrorBlock message={`Node ${id} failed to load`} /> : null}
                {q?.data ? (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className="mb-2 block h-1 w-10"
                        style={{ backgroundColor: SERIES_COLORS[slot] }}
                      />
                      <Link
                        to="/player/$playerId"
                        params={{ playerId: String(q.data.player.id) }}
                        className="block truncate font-display text-xl font-black uppercase italic text-on-surface hover:text-primary"
                      >
                        {q.data.player.name}
                      </Link>
                      <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
                        {q.data.player.team_name ?? "FREE_AGENT"} /{" "}
                        {q.data.player.specific_position ?? "N/A"} / {q.data.positionGroup}
                      </p>
                      <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-primary/60">
                        {q.data.summary.appearances} APPS · AVG {q.data.summary.avgRating.toFixed(2)}
                      </p>
                    </div>
                    <button
                      aria-label={`Remove ${q.data.player.name}`}
                      onClick={() => setIds(idList.filter((v) => v !== id))}
                      className="shrink-0 border border-outline-variant/40 p-1.5 text-on-surface-variant/60 transition-colors hover:border-primary hover:text-primary"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </Panel>
            );
          })}
        </div>

        {gateError ? (
          <div className="relative z-0 mt-lg flex items-center gap-3 border border-primary/50 bg-primary-container/10 px-md py-3">
            <ShieldAlert className="h-4 w-4 shrink-0 text-primary" />
            <p className="font-mono text-[11px] uppercase tracking-widest text-primary">
              {gateError}
            </p>
          </div>
        ) : null}

        {idList.length < 2 ? (
          <Panel className="relative z-0 mt-lg p-xl text-center">
            <Swords className="mx-auto h-6 w-6 text-primary" />
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-on-surface-variant/60">
              Load at least two players to run the differential
            </p>
          </Panel>
        ) : null}

        {idList.length >= 2 && isPending ? <LoadingBlock label="Synchronising nodes" /> : null}
        {failed ? <ErrorBlock message="One or more nodes failed to load" /> : null}

        {loaded.length >= 2 ? (
          <div className="relative z-0 mt-lg grid grid-cols-1 gap-lg lg:grid-cols-2">
            <ScrollReveal direction="left" parallaxSpeed={0.05}>
            <Panel>
              <PanelHeader
                title="Overlay_Radar"
                meta={`${GROUP_LABELS[activeGroup ?? "ATTACK"]}_NORMALISED`}
              />
              <div className="p-md">
                <AttributeRadar
                  height={340}
                  series={loaded.map((d) => ({
                    name: d.player.short_name ?? d.player.name,
                    data: buildRadar(activeGroup ?? "ATTACK", d.summary),
                  }))}
                />
              </div>
            </Panel>
            </ScrollReveal>

            <ScrollReveal direction="right" parallaxSpeed={0.05}>
            <Panel>
              <PanelHeader title="Metric_Duel" meta="WINNER_HIGHLIGHTED" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left">
                  <thead>
                    <tr className="border-b border-outline-variant/40 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
                      <th className="px-md py-3">Metric</th>
                      {loaded.map((d) => (
                        <th key={d.player.id} className="px-md py-3">
                          {d.player.short_name ?? d.player.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {duelRows.map((row, i) => {
                      const values = loaded.map((d) => row.get(d.summary));
                      const best = row.lowerBetter
                        ? Math.min(...values)
                        : Math.max(...values);
                      const hasWinner = row.lowerBetter
                        ? values.some((v) => v > 0)
                        : best > 0;
                      return (
                        <tr
                          key={row.key}
                          className="border-b border-outline-variant/20 last:border-0 opacity-0 animate-slide-up"
                          style={{ animationDelay: `${i * 50}ms` }}
                        >
                          <td className="px-md py-3 font-mono text-[11px] uppercase text-on-surface-variant/70">
                            {row.label}
                            {row.lowerBetter ? (
                              <span className="ml-1 text-[9px] text-primary/40">▼</span>
                            ) : null}
                          </td>
                          {values.map((v, i2) => (
                            <td
                              key={i2}
                              className={`px-md py-3 font-mono text-xs tabular-nums ${
                                v === best && hasWinner
                                  ? "font-bold text-primary"
                                  : "text-on-surface-variant/70"
                              }`}
                            >
                              <span className="flex items-center gap-1.5">
                                {v.toFixed(row.digits)}
                                {v === best && hasWinner ? <Trophy className="h-3 w-3 glow-pulse" /> : null}
                              </span>
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
            </ScrollReveal>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
