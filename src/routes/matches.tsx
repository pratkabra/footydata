import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  History,
  Swords,
} from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { ErrorBlock, LoadingBlock, Panel, PanelHeader } from "@/components/hud";
import { getMatches } from "@/lib/matches.functions";
import type { MatchEvent } from "@/lib/bsd-types";

type MatchStatus = "upcoming" | "results";

const matchesQuery = (status: MatchStatus, page: number) =>
  queryOptions({
    queryKey: ["matches", status, page],
    queryFn: () => getMatches({ data: { status, page } }),
    staleTime: 5 * 60_000,
  });

export const Route = createFileRoute("/matches")({
  validateSearch: (search: Record<string, unknown>): { status: MatchStatus; page: number } => ({
    status: search["status"] === "results" ? "results" : "upcoming",
    page: Math.max(0, Number(search["page"]) || 0),
  }),
  loaderDeps: ({ search }) => ({ status: search.status, page: search.page }),
  loader: ({ deps, context }) =>
    context.queryClient.ensureQueryData(matchesQuery(deps.status, deps.page)),
  head: () => ({
    meta: [
      { title: "Match Centre — Fixtures & Results | Analyst Pro" },
      {
        name: "description",
        content:
          "Upcoming fixtures and latest results from competitions worldwide, with head-to-head history for every matchup.",
      },
      { property: "og:title", content: "Match Centre — Analyst Pro" },
      {
        property: "og:description",
        content: "Live fixture feed: upcoming matches, final scores and head-to-head records.",
      },
    ],
  }),
  pendingComponent: () => (
    <AppShell>
      <LoadingBlock label="Syncing fixture feed" />
    </AppShell>
  ),
  errorComponent: () => (
    <AppShell>
      <ErrorBlock message="Fixture feed offline" />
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
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${DAYS[d.getUTCDay()]} ${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]} · ${hh}:${mm} UTC`;
}

function MatchRow({
  match,
  open,
  onToggle,
}: {
  match: MatchEvent;
  open: boolean;
  onToggle: () => void;
}) {
  const finished = match.status === "finished";
  return (
    <li className="border-b border-outline-variant/20 last:border-0">
      <button
        onClick={onToggle}
        className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-md px-lg py-4 text-left transition-colors hover:bg-primary/5"
      >
        <span className="w-[130px] shrink-0 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
          {formatDate(match.date)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-display text-sm font-bold uppercase text-on-surface">
            {match.homeTeam} <span className="text-primary/60">vs</span> {match.awayTeam}
          </span>
          <span className="block font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/40">
            {match.round ? `ROUND_${match.round} · ` : ""}
            {finished ? "FULL_TIME" : "SCHEDULED"}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          {finished && match.homeScore !== null && match.awayScore !== null ? (
            <span className="border border-primary/40 px-2 py-1 font-mono text-sm font-bold tabular-nums text-primary">
              {match.homeScore}–{match.awayScore}
            </span>
          ) : (
            <span className="border border-outline-variant/40 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
              VS
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-on-surface-variant/40 transition-transform ${open ? "rotate-180 text-primary" : ""}`}
          />
        </span>
      </button>
      {open ? (
        <div className="border-t border-outline-variant/20 bg-surface-lowest/60 px-lg py-md">
          {match.h2h && match.h2h.total > 0 ? (
            <div className="flex flex-wrap items-center gap-x-lg gap-y-2 font-mono text-[11px] uppercase tracking-widest">
              <span className="flex items-center gap-2 text-on-surface-variant/60">
                <History className="h-3.5 w-3.5 text-primary/70" /> HEAD_TO_HEAD [{match.h2h.total}{" "}
                GAMES]
              </span>
              <span className="text-on-surface">
                {match.homeTeam}: <span className="text-primary">{match.h2h.homeWins}W</span>
              </span>
              <span className="text-on-surface-variant/70">DRAWS: {match.h2h.draws}</span>
              <span className="text-on-surface">
                {match.awayTeam}: <span className="text-primary">{match.h2h.awayWins}W</span>
              </span>
              <span className="text-on-surface-variant/50">AVG_GOALS: {match.h2h.avgGoals}</span>
            </div>
          ) : (
            <p className="font-mono text-[11px] uppercase tracking-widest text-on-surface-variant/50">
              No head-to-head history on record
            </p>
          )}
        </div>
      ) : null}
    </li>
  );
}

function MatchesPage() {
  const { status, page } = Route.useSearch();
  const navigate = useNavigate({ from: "/matches" });
  const { data } = useSuspenseQuery(matchesQuery(status, page));
  const [openId, setOpenId] = useState<number | null>(null);

  const totalPages = Math.max(1, Math.ceil(data.count / 25));

  const setFilter = (next: MatchStatus) =>
    navigate({ search: { status: next, page: 0 }, replace: true });
  const setPage = (next: number) =>
    navigate({ search: { status, page: next }, replace: true });

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-gutter py-lg">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-black uppercase italic text-on-surface md:text-4xl">
              Match Centre
            </h1>
            <p className="mt-1 font-mono text-xs uppercase tracking-widest text-on-surface-variant/60">
              Global fixture feed // {data.count.toLocaleString()} events indexed
            </p>
          </div>
          <div className="flex gap-2">
            {(["upcoming", "results"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                  status === s
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-outline-variant/40 text-on-surface-variant/60 hover:text-on-surface"
                }`}
              >
                {s === "upcoming" ? "Upcoming" : "Results"}
              </button>
            ))}
          </div>
        </div>

        <Panel className="mt-lg" bracket={false}>
          <PanelHeader
            title={status === "upcoming" ? "Scheduled_Fixtures" : "Final_Results"}
            meta={`PAGE_${page + 1}/${totalPages}`}
          />
          {data.matches.length === 0 ? (
            <div className="flex flex-col items-center gap-3 p-xl text-center">
              <CalendarDays className="h-6 w-6 text-primary" />
              <p className="font-mono text-xs uppercase tracking-widest text-on-surface-variant/60">
                No events in this window
              </p>
            </div>
          ) : (
            <ul>
              {data.matches.map((m) => (
                <MatchRow
                  key={m.id}
                  match={m}
                  open={openId === m.id}
                  onToggle={() => setOpenId(openId === m.id ? null : m.id)}
                />
              ))}
            </ul>
          )}
        </Panel>

        <div className="mt-lg flex items-center justify-between">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page <= 0}
            className="flex items-center gap-2 border border-outline-variant/40 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/70 transition-colors enabled:hover:border-primary enabled:hover:text-primary disabled:opacity-30"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Prev_Page
          </button>
          <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/40">
            <Swords className="h-3 w-3 text-primary/50" /> FEED: BSD_EVENTS_V2
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page + 1 >= totalPages}
            className="flex items-center gap-2 border border-outline-variant/40 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/70 transition-colors enabled:hover:border-primary enabled:hover:text-primary disabled:opacity-30"
          >
            Next_Page <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </AppShell>
  );
}
