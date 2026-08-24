import { createServerFn } from "@tanstack/react-start";
import type { FormGridEntry, PlayerForm } from "./bsd-types";

const GRID_SIZE = 40;
const DETAIL_COUNT = 5;

export const getPlayerForm = createServerFn({ method: "GET" })
  .inputValidator((data: { id: number }) => ({ id: Number(data.id) }))
  .handler(async ({ data }): Promise<PlayerForm> => {
    const { fetchEvent, fetchPlayer, fetchPlayerStats, fetchTeamName } = await import(
      "./bsd.server"
    );
    const { positionGroup } = await import("./stats");

    const player = await fetchPlayer(data.id);
    // Fetch extra rows so filtering out unused-sub (0 minute) entries still
    // leaves enough played matches for the grid.
    const [stats, teamName] = await Promise.all([
      fetchPlayerStats(data.id, GRID_SIZE * 3).catch(() => ({ results: [] })),
      fetchTeamName(player.current_team_id),
    ]);

    // Stats arrive newest-first.
    const played = stats.results.filter((s) => (s.minutes_played ?? 0) > 0).slice(0, GRID_SIZE);
    const events = await Promise.all(played.map((s) => fetchEvent(s.event_id)));

    const entries = played.map((stat, i): FormGridEntry | null => {
      const event = events[i];
      if (!event) return null;
      const home = stat.team_id !== null && stat.team_id === event.home_team_id;
      const scoreFor = home ? event.home_score : event.away_score;
      const scoreAgainst = home ? event.away_score : event.home_score;
      const result =
        scoreFor === null || scoreAgainst === null
          ? null
          : scoreFor > scoreAgainst
            ? ("W" as const)
            : scoreFor < scoreAgainst
              ? ("L" as const)
              : ("D" as const);
      return {
        eventId: event.id,
        date: event.event_date,
        opponent: (home ? event.away_team : event.home_team) ?? "TBD",
        home,
        scoreFor,
        scoreAgainst,
        result,
        minutes: stat.minutes_played ?? 0,
        rating: stat.rating,
      };
    });

    const grid = entries
      .filter((e): e is FormGridEntry => e !== null)
      .reverse();

    const recent = played.slice(0, DETAIL_COUNT).flatMap((stat) => {
      const entry = entries[played.indexOf(stat)];
      return entry ? [{ ...entry, round: events[played.indexOf(stat)]?.round_number ?? null, stat }] : [];
    });

    return {
      player: { ...player, team_name: teamName },
      positionGroup: positionGroup(player),
      grid,
      recent,
    };
  });
