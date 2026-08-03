import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { queryOptions } from "@tanstack/react-query";
import { Plus, Swords, Trophy, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AttributeRadar, SERIES_COLORS } from "@/components/charts";
import { ErrorBlock, LoadingBlock, Panel, PanelHeader } from "@/components/hud";
import { PlayerSearch } from "@/components/player-search";
import { getPlayerDossier } from "@/lib/players.functions";
import type { PlayerDossier } from "@/lib/bsd-types";

const dossierQuery = (id: number) =>
  queryOptions({
    queryKey: ["dossier", id],
    queryFn: () => getPlayerDossier({ data: { id } }),
    staleTime: 5 * 60_000,
  });

export const Route = createFileRoute("/compare")({
  validateSearch: (search: Record<string, unknown>): { ids?: string } =>
    search['ids'] !== undefined && search['ids'] !== null && search['ids'] !== ""
      ? { ids: String(search['ids']) }
      : {},
  head: () => ({
    meta: [
      { title: "Compare Players Head-to-Head — Analyst Pro" },
      {
        name: "description",
        content:
          "Line up two or three footballers and compare goals, assists, xG, passing and duel metrics on a shared radar profile.",
      },
      { property: "og:title", content: "Compare Players Head-to-Head — Analyst Pro" },
      {
        property: "og:description",
        content: "Multi-player football comparison with radar profiles and per-90 metric duels.",
      },
    ],
  }),
  component: ComparePage,
});

type Row = { key: string; label: string; get: (d: PlayerDossier) => number; digits: number };

const rows: Row[] = [
  { key: "goals", label: "GOALS", get: (d) => d.summary.goals, digits: 0 },
  { key: "assists", label: "ASSISTS", get: (d) => d.summary.assists, digits: 0 },
  { key: "xg", label: "XG", get: (d) => d.summary.xg, digits: 2 },
  { key: "xa", label: "XA", get: (d) => d.summary.xa, digits: 2 },
  { key: "g90", label: "GOALS_/90", get: (d) => d.summary.goalsPer90, digits: 2 },
  { key: "kp90", label: "KEY_PASS_/90", get: (d) => d.summary.keyPassesPer90, digits: 2 },
  { key: "pass", label: "PASS_ACC_%", get: (d) => d.summary.passAccuracy, digits: 1 },
  { key: "duel", label: "DUELS_WON_/90", get: (d) => d.summary.duelsWonPer90, digits: 2 },
  { key: "tackle", label: "TACKLES_/90", get: (d) => d.summary.tacklesPer90, digits: 2 },
  { key: "rating", label: "AVG_RATING", get: (d) => d.summary.avgRating, digits: 2 },
];

function ComparePage() {
  const { ids } = Route.useSearch() as { ids?: string };
  const navigate = useNavigate();

  const idList: number[] = String(ids ?? "")
    .split(",")
    .map((v: string) => Number(v))
    .filter((v: number) => Number.isFinite(v) && v > 0)
    .slice(0, 3);

  const setIds = (next: number[]) =>
    navigate({ to: "/compare", search: { ids: next.join(",") } });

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

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-gutter py-lg">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-black uppercase italic text-on-surface md:text-4xl">
              Comparison Matrix
            </h1>
            <p className="mt-1 font-mono text-xs uppercase tracking-widest text-on-surface-variant/60">
              Load 2–3 personnel nodes for differential analysis
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-primary/50">
            SLOTS_USED: {idList.length}/3
          </span>
        </div>

        {/* Slots */}
        <div className="mt-lg grid grid-cols-1 gap-lg md:grid-cols-3">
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
                    onSelect={(p) => setIds([...idList, p.id])}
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
                        {q.data.player.specific_position ?? "N/A"}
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

        {idList.length < 2 ? (
          <Panel className="mt-lg p-xl text-center">
            <Swords className="mx-auto h-6 w-6 text-primary" />
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-on-surface-variant/60">
              Load at least two players to run the differential
            </p>
          </Panel>
        ) : null}

        {idList.length >= 2 && isPending ? <LoadingBlock label="Synchronising nodes" /> : null}
        {failed ? <ErrorBlock message="One or more nodes failed to load" /> : null}

        {loaded.length >= 2 ? (
          <div className="mt-lg grid grid-cols-1 gap-lg lg:grid-cols-2">
            <Panel>
              <PanelHeader title="Overlay_Radar" meta="NORMALISED" />
              <div className="p-md">
                <AttributeRadar
                  height={340}
                  series={loaded.map((d) => ({
                    name: d.player.short_name ?? d.player.name,
                    data: d.radar,
                  }))}
                />
              </div>
            </Panel>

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
                    {rows.map((row) => {
                      const values = loaded.map((d) => row.get(d));
                      const max = Math.max(...values);
                      return (
                        <tr key={row.key} className="border-b border-outline-variant/20 last:border-0">
                          <td className="px-md py-3 font-mono text-[11px] uppercase text-on-surface-variant/70">
                            {row.label}
                          </td>
                          {values.map((v, i) => (
                            <td
                              key={i}
                              className={`px-md py-3 font-mono text-xs tabular-nums ${
                                v === max && max > 0
                                  ? "font-bold text-primary"
                                  : "text-on-surface-variant/70"
                              }`}
                            >
                              <span className="flex items-center gap-1.5">
                                {v.toFixed(row.digits)}
                                {v === max && max > 0 ? <Trophy className="h-3 w-3" /> : null}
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
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
