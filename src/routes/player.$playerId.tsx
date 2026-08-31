import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Axe,
  Crosshair,
  Eraser,
  Gauge,
  Globe,
  Goal,
  Handshake,
  Radar as RadarIcon,
  Send,
  Shield,
  ShieldCheck,
  Swords,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { AttributeRadar, TrendChart, type TrendMetric } from "@/components/charts";
import { ErrorBlock, LoadingBlock, Panel, PanelHeader, StatTile } from "@/components/hud";
import { getPlayerDossier } from "@/lib/players.functions";
import { kpiTiles, trendMetricsFor } from "@/lib/stats";
import { ScrollReveal } from "@/components/scroll-reveal";
import { FlickerIn, ScrambleText } from "@/components/hacker-text"

const dossierQuery = (id: number) =>
  queryOptions({
    queryKey: ["dossier", id],
    queryFn: () => getPlayerDossier({ data: { id } }),
    staleTime: 5 * 60_000,
  });

export const Route = createFileRoute("/player/$playerId")({
  loader: async ({ params, context }) => {
    const id = Number(params.playerId);
    if (!Number.isFinite(id)) throw notFound();
    const dossier = await context.queryClient.ensureQueryData(dossierQuery(id));
    return { name: dossier.player.name, team: dossier.player.team_name };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Player dossier unavailable — Analyst Pro" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const title = `${loaderData.name} — Player Dossier | Analyst Pro`;
    const description = `Per-90 performance profile, attribute radar and form trend for ${loaderData.name}${
      loaderData.team ? ` of ${loaderData.team}` : ""
    }, built on live match data.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  pendingComponent: () => (
    <AppShell>
      <LoadingBlock label="Decrypting player dossier" />
    </AppShell>
  ),
  errorComponent: ({ error }) => (
    <AppShell>
      <ErrorBlock message={error.message === "NOT_FOUND" ? "Player not found" : "Dossier feed error"} />
    </AppShell>
  ),
  notFoundComponent: () => (
    <AppShell>
      <ErrorBlock message="No personnel record for this ID" />
    </AppShell>
  ),
  component: PlayerPage,
});

const tileIcons: Record<string, ReactNode> = {
  apps: <Trophy className="h-3 w-3 text-primary" />,
  goals: <Goal className="h-3 w-3 text-primary" />,
  assists: <Handshake className="h-3 w-3 text-primary" />,
  xg: <Crosshair className="h-3 w-3 text-primary" />,
  savePct: <Shield className="h-3 w-3 text-primary" />,
  prevented: <ShieldCheck className="h-3 w-3 text-primary" />,
  longKick: <Send className="h-3 w-3 text-primary" />,
  duels: <Swords className="h-3 w-3 text-primary" />,
  tackles: <Axe className="h-3 w-3 text-primary" />,
  clearances: <Eraser className="h-3 w-3 text-primary" />,
};

function PlayerPage() {
  const { playerId } = Route.useParams();
  const { data } = useSuspenseQuery(dossierQuery(Number(playerId)));
  const [metric, setMetric] = useState<TrendMetric>("rating");
  const { player, summary, radar, trend, percentiles, positionGroup } = data;

  const metrics = trendMetricsFor(positionGroup);
  const tiles = kpiTiles(positionGroup, summary);

  const best = trend.reduce(
    (acc, p) => (p.rating > acc.rating ? p : acc),
    trend[0] ?? { label: "—", rating: 0, a: 0, b: 0 },
  );

  const insightDetail =
    positionGroup === "GK"
      ? `SAVE_${summary.savePct.toFixed(1)}% · ${summary.cleanSheets} CLEAN_SHEETS`
      : positionGroup === "DEF"
        ? `${summary.duelsWonPer90.toFixed(1)} DUELS/90 · ${summary.tacklesPer90.toFixed(1)} TKL+INT/90`
        : `${summary.passAccuracy.toFixed(1)}% PASS_ACC`;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-gutter py-lg">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-on-surface-variant/70 transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> [ BACK_TO_DATABASE ]
          </Link>
          <Link
            to="/compare"
            search={{ ids: String(player.id) }}
            className="border border-primary/40 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary transition-colors hover:bg-primary/10"
          >
            Cross_Reference
          </Link>
        </div>

        {/* Identity block */}
        <ScrollReveal direction="up">
        <Panel className="mt-lg p-lg">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="truncate font-display text-3xl font-black uppercase italic text-on-surface md:text-4xl">
                  <FlickerIn>{player.name}</FlickerIn>
                </h1>
                <span className="border border-primary/40 px-2 py-1 font-mono text-[9px] uppercase tracking-widest text-primary">
                  {player.availability === "available" ? "LOCKED_IN" : (player.availability ?? "UNKNOWN")}
                </span>
                <span className="border border-outline-variant/40 px-2 py-1 font-mono text-[9px] uppercase tracking-widest text-on-surface-variant/70">
                  CLASS: {positionGroup}
                </span>
              </div>
              <p className="mt-2 font-mono text-xs uppercase tracking-widest text-on-surface-variant/70">
                {player.specific_position ?? player.position ?? "N/A"} // ORG:{" "}
                {player.team_name ?? "FREE_AGENT"}
              </p>
              <p className="mt-1 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary/60">
                <Globe className="h-3 w-3" /> ORIGIN: {player.nationality ?? "UNDISCLOSED"}
                {player.jersey_number ? ` // #${player.jersey_number}` : ""}
              </p>
            </div>
            <div className="shrink-0 text-right font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
              {player.rating ? <p className="text-primary">RATING: {player.rating}</p> : null}
              {player.market_value_eur ? (
                <p>VALUE: €{(player.market_value_eur / 1_000_000).toFixed(1)}M</p>
              ) : null}
              {player.contract_until ? <p>CONTRACT: {player.contract_until}</p> : null}
            </div>
          </div>
        </Panel>
        </ScrollReveal>

        {/* KPI tiles */}
        <div className="mt-lg grid grid-cols-2 gap-lg lg:grid-cols-4">
          {tiles.map((tile, i) => (
            <ScrollReveal key={tile.key} direction="up" delay={i * 80}>
              <StatTile
                label={tile.label}
                value={tile.value}
                note={tile.note}
                icon={tileIcons[tile.key]}
              />
            </ScrollReveal>
          ))}
        </div>

        {/* Radar + percentiles */}
        <div className="mt-lg grid grid-cols-1 gap-lg lg:grid-cols-2">
          <ScrollReveal direction="left" parallaxSpeed={0.06}>
          <Panel>
            <PanelHeader
              title={`Performance Radar [${positionGroup}_v2.4]`}
              meta="SENSORS_ONLINE"
            />
            <div className="p-md">
              <AttributeRadar series={[{ name: player.short_name ?? player.name, data: radar }]} />
            </div>
          </Panel>
          </ScrollReveal>

          <ScrollReveal direction="right" parallaxSpeed={0.06}>
          <Panel>
            <PanelHeader title="Detailed_Percentile_Feed" meta={`CLASS_${positionGroup}`} />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[380px] text-left">
                <thead>
                  <tr className="border-b border-outline-variant/40 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
                    <th className="px-lg py-3">Metric</th>
                    <th className="px-lg py-3">Data</th>
                    <th className="px-lg py-3">Rank</th>
                  </tr>
                </thead>
                <tbody>
                  {percentiles.map((row, i) => (
                    <tr key={row.metric} className="border-b border-outline-variant/20 last:border-0">
                      <td className="px-lg py-3 font-mono text-xs uppercase text-on-surface">
                        {row.metric}
                      </td>
                      <td className="px-lg py-3 font-mono text-xs tabular-nums text-on-surface-variant/80">
                        {row.value}
                      </td>
                      <td className="px-lg py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1 w-24 bg-surface-highest overflow-hidden">
                            <div
                              className="h-1 bg-primary transition-all duration-1000 ease-out"
                              style={{ width: `${row.rank}%`, transitionDelay: `${i * 60}ms` }}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-primary glow-pulse" style={{ animationDelay: `${i * 150}ms` }}>{row.rank}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          </ScrollReveal>
        </div>

        {/* Trend */}
        <ScrollReveal direction="up" parallaxSpeed={0.04}>
        <Panel className="mt-lg">
          <div className="flex flex-col gap-3 border-b border-outline-variant/40 px-lg py-md sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="font-mono text-sm font-bold uppercase tracking-[0.2em]">
                Performance_Trend_Module
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
                TEMPORAL_RESOLUTION: LAST_{trend.length}_CYCLES
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {metrics.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMetric(m.key)}
                  className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                    metric === m.key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-outline-variant/40 text-on-surface-variant/60 hover:text-on-surface"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="p-md">
            {trend.length ? (
              <TrendChart data={trend} metric={metric} />
            ) : (
              <p className="p-lg text-center font-mono text-xs uppercase tracking-widest text-on-surface-variant/50">
                No match telemetry logged
              </p>
            )}
          </div>
          <div className="flex items-start gap-3 border-t border-outline-variant/40 px-lg py-md">
            <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-primary glow-pulse" />
            <p className="font-mono text-xs text-on-surface-variant/80">
              <span className="font-bold text-primary">[INSIGHT]:</span> PEAK_OUTPUT{" "}
              {best.rating.toFixed(1)} AT {best.label} · AVG_RT {summary.avgRating.toFixed(2)} ·{" "}
              {insightDetail} ACROSS {summary.appearances} CYCLES.
            </p>
          </div>
        </Panel>
        </ScrollReveal>

        <div className="mt-lg flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/40">
          <Gauge className="h-3 w-3" /> DATA_SOURCE: BSD_SPORTS_API_V2
          <RadarIcon className="ml-auto h-3 w-3" />
        </div>
      </div>
    </AppShell>
  );
}
