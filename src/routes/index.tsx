import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import {
  Axe,
  CalendarDays,
  Crosshair,
  Eraser,
  GitCompareArrows,
  Goal,
  Handshake,
  Send,
  Shield,
  ShieldCheck,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { ErrorBlock, LoadingBlock, Panel, SectionLabel, StatTile } from "@/components/hud";
import { PlayerSearch } from "@/components/player-search";
import { getPlayerDossier, getTrendingPlayers } from "@/lib/players.functions";
import { kpiTiles } from "@/lib/stats";
import { ScrollReveal } from "@/components/scroll-reveal";
import { TypingText, ScrambleText, FlickerIn } from "@/components/hacker-text";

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

const trendingQuery = queryOptions({
  queryKey: ["trending"],
  queryFn: () => getTrendingPlayers(),
  staleTime: 5 * 60_000,
});

const featuredQuery = queryOptions({
  queryKey: ["dossier", 4374],
  queryFn: () => getPlayerDossier({ data: { id: 4374 } }),
  staleTime: 5 * 60_000,
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Analyst Pro — Football Intelligence & Player Analytics" },
      {
        name: "description",
        content:
          "Search 90,000+ footballers with fuzzy matching, inspect per-90 performance dossiers and compare players side by side on live match data.",
      },
      { property: "og:title", content: "Analyst Pro — Football Intelligence Terminal" },
      {
        property: "og:description",
        content:
          "Live football player analytics: fuzzy search, radar profiles, form trends and multi-player comparison.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const trending = useQuery(trendingQuery);
  const featured = useQuery(featuredQuery);
  const [headerReady, setHeaderReady] = useState(false);

  return (
    <AppShell>
      <section className="relative mx-auto max-w-[1280px] border-l border-r border-outline-variant/10 px-gutter pb-lg pt-xl">
        <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <div className="flex flex-col justify-between gap-md md:flex-row md:items-end">
          <div className="min-w-0">
            <SectionLabel>
              <ScrambleText text="System Status: Active" duration={800} />
            </SectionLabel>
            <h1 className="font-display text-4xl font-black uppercase italic tracking-tight text-on-surface md:text-5xl">
              <FlickerIn delay={200}>Football Analytics</FlickerIn>
            </h1>
            <p className="mt-1 font-mono text-sm uppercase tracking-wider text-on-surface-variant/60">
              <TypingText
                text="Professional Intelligence & Performance Analysis Node v2.4.0"
                speed={25}
                onComplete={() => setHeaderReady(true)}
              />
            </p>
          </div>
          <div className="hidden text-right md:block">
            <p className="font-mono text-[10px] uppercase tracking-widest text-primary/40">
              Live Feed: BSD_SPORTS_V2
            </p>
            <p className="font-mono text-[10px] uppercase tracking-widest text-primary/40">
              Index: 92,365 Personnel
            </p>
          </div>
        </div>
      </section>

      <ScrollReveal direction="scale" className="relative z-30 mx-auto mt-md max-w-[1280px] px-gutter">
        <Panel className="p-lg shadow-2xl border-glow">
          <PlayerSearch />
        </Panel>
      </ScrollReveal>

      <section className="mx-auto mt-lg max-w-[1280px] px-gutter">
        <div className="grid grid-cols-1 gap-lg md:grid-cols-2">
          <ScrollReveal direction="left" delay={100}>
            <Link
              to="/compare"
              className="glass-panel group flex h-[140px] flex-col items-center justify-center gap-2 border-b-4 border-b-transparent transition-all hover:border-b-primary hover:bg-primary-container/10"
            >
              <GitCompareArrows className="h-8 w-8 text-primary transition-transform group-hover:scale-110 group-hover:drop-shadow-[0_0_8px_oklch(0.655_0.231_26.4)]" />
              <span className="font-mono text-sm font-bold uppercase tracking-[0.2em] text-on-surface">
                Compare Players
              </span>
              <span className="font-mono text-[9px] text-primary/40">DUAL_NODE_EVALUATION</span>
            </Link>
          </ScrollReveal>
          <ScrollReveal direction="right" delay={200}>
            <Link
              to="/matches"
              className="glass-panel group flex h-[140px] flex-col items-center justify-center gap-2 border-b-4 border-b-transparent transition-all hover:border-b-primary hover:bg-primary-container/10"
            >
              <CalendarDays className="h-8 w-8 text-primary transition-transform group-hover:scale-110 group-hover:drop-shadow-[0_0_8px_oklch(0.655_0.231_26.4)]" />
              <span className="font-mono text-sm font-bold uppercase tracking-[0.2em] text-on-surface">
                Match Log
              </span>
              <span className="font-mono text-[9px] text-primary/40">PLAYER_FORM_TRACKER</span>
            </Link>
          </ScrollReveal>
        </div>
      </section>

      <section className="mx-auto mt-xl max-w-[1280px] px-gutter pb-xl">
        <div className="grid grid-cols-1 gap-lg lg:grid-cols-12">
          <ScrollReveal direction="left" parallaxSpeed={0.08} className="lg:col-span-4">
            <Panel className="overflow-hidden">
              {featured.isPending ? <LoadingBlock label="Loading featured node" /> : null}
              {featured.isError ? (
                <ErrorBlock message="Featured profile unavailable" onRetry={() => featured.refetch()} />
              ) : null}
              {featured.data ? (
                <>
                  <div className="relative h-[120px] overflow-hidden bg-gradient-to-br from-primary-container/40 to-black data-stream">
                    <div className="data-viz-bg absolute inset-0 opacity-20" />
                  </div>
                  <div className="relative px-lg pb-lg">
                    <div className="relative z-10 -mt-[60px] flex h-[120px] w-[120px] items-center justify-center border border-primary/50 bg-black shadow-[0_0_20px_rgba(255,59,59,0.2)] border-glow">
                      <span className="font-display text-4xl font-black text-primary glow-pulse">
                        {featured.data.player.short_name?.slice(0, 2).toUpperCase() ?? "??"}
                      </span>
                    </div>
                    <div className="mt-md">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-primary">
                        ID: {featured.data.player.id} / {featured.data.player.position ?? "N/A"}
                      </span>
                      <h3 className="font-display text-2xl font-black uppercase italic text-on-surface">
                        <FlickerIn delay={400}>{featured.data.player.name}</FlickerIn>
                      </h3>
                      <p className="mt-1 font-mono text-xs uppercase tracking-widest text-primary/70">
                        {featured.data.player.team_name ?? "FREE_AGENT"} /{" "}
                        {featured.data.player.specific_position ?? "N/A"}
                      </p>
                      <Link
                        to="/player/$playerId"
                        params={{ playerId: String(featured.data.player.id) }}
                        className="mt-lg block w-full border border-primary/40 py-3 text-center font-mono text-xs uppercase tracking-[0.3em] text-primary transition-all hover:bg-primary/10 hover:shadow-[0_0_15px_oklch(0.655_0.231_26.4_/_0.2)]"
                      >
                        Initialize Profile
                      </Link>
                    </div>
                  </div>
                </>
              ) : null}
            </Panel>
          </ScrollReveal>

          <div className="lg:col-span-8">
            {featured.data ? (
              <>
                <div className="grid grid-cols-2 gap-lg lg:grid-cols-4">
                  {kpiTiles(featured.data.positionGroup, featured.data.summary).map((tile, i) => (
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
                <ScrollReveal direction="up" delay={400}>
                  <div className="mt-lg flex items-start gap-3 border border-primary/20 bg-primary-container/10 p-md">
                    <Zap className="mt-0.5 h-4 w-4 shrink-0 text-primary glow-pulse" />
                    <p className="font-mono text-xs leading-relaxed text-on-surface-variant/80">
                      <span className="font-bold text-primary">ANALYSIS:</span>{" "}
                      {featured.data.summary.appearances} logged appearances ·{" "}
                      {featured.data.summary.avgRating.toFixed(2)} average match rating ·{" "}
                      {featured.data.summary.keyPassesPer90.toFixed(2)} key passes per 90.
                    </p>
                  </div>
                </ScrollReveal>
              </>
            ) : null}

            <ScrollReveal direction="up" delay={200}>
              <Panel className="mt-lg" bracket={false}>
                <div className="flex items-center justify-between border-b border-outline-variant/40 px-lg py-md">
                  <h2 className="font-mono text-sm font-bold uppercase tracking-[0.2em]">
                    Trending Personnel
                  </h2>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-primary/50">
                    TOP_ROSTER
                  </span>
                </div>
                {trending.isPending ? <LoadingBlock label="Indexing roster" /> : null}
                {trending.isError ? (
                  <ErrorBlock message="Roster feed offline" onRetry={() => trending.refetch()} />
                ) : null}
                <ul className="divide-y divide-outline-variant/20">
                  {(trending.data ?? []).map((player, i) => (
                    <li
                      key={player.id}
                      className="opacity-0 animate-slide-up"
                      style={{ animationDelay: `${i * 60}ms` }}
                    >
                      <Link
                        to="/player/$playerId"
                        params={{ playerId: String(player.id) }}
                        className="flex items-center justify-between gap-4 px-lg py-3 transition-colors hover:bg-primary/5"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-display text-sm font-bold uppercase text-on-surface">
                            {player.name}
                          </span>
                          <span className="block truncate font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
                            {player.team_name ?? "FREE_AGENT"}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-primary/60">
                          {player.specific_position ?? player.position ?? "—"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
