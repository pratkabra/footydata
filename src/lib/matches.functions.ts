import { createServerFn } from "@tanstack/react-start";
import type { MatchEvent } from "./bsd-types";

export type MatchesPage = { count: number; page: number; matches: MatchEvent[] };

const PAGE_SIZE = 25;

export const getMatches = createServerFn({ method: "GET" })
  .inputValidator((data: { status?: string; page?: number }) => ({
    status: data.status === "results" ? ("results" as const) : ("upcoming" as const),
    page: Math.max(0, Math.min(50, Number(data.page) || 0)),
  }))
  .handler(async ({ data }): Promise<MatchesPage> => {
    const { fetchEvents } = await import("./bsd.server");

    const upcoming = data.status === "upcoming";
    const today = new Date().toISOString().slice(0, 10);

    const res = await fetchEvents({
      status: upcoming ? "notstarted" : "finished",
      ordering: upcoming ? "event_date" : "-event_date",
      limit: PAGE_SIZE,
      offset: data.page * PAGE_SIZE,
      ...(upcoming ? { date_from: today } : { date_to: today }),
    });

    return {
      count: res.count,
      page: data.page,
      matches: res.results.map((e) => ({
        id: e.id,
        date: e.event_date,
        status: e.status,
        homeTeam: e.home_team ?? "TBD",
        awayTeam: e.away_team ?? "TBD",
        homeScore: e.home_score,
        awayScore: e.away_score,
        round: e.round_number,
        leagueId: e.league_id,
        h2h: e.head_to_head
          ? {
              total: e.head_to_head.total_matches ?? 0,
              homeWins: e.head_to_head.home_wins ?? 0,
              draws: e.head_to_head.draws ?? 0,
              awayWins: e.head_to_head.away_wins ?? 0,
              avgGoals: e.head_to_head.avg_total_goals ?? 0,
            }
          : null,
      })),
    };
  });
