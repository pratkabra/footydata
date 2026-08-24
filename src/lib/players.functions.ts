import { createServerFn } from "@tanstack/react-start";
import type { PlayerDossier, PlayerWithTeam } from "./bsd-types";
import {
  buildPercentiles,
  buildRadar,
  buildTrend,
  fuzzyScore,
  positionGroup,
  summarizeStats,
} from "./stats";

export type SearchResult = PlayerWithTeam & { score: number };

/**
 * Fuzzy player search. The upstream API only does substring matching, so we
 * fan out a few candidate queries (full term, each token, and a shortened
 * prefix of the longest token to survive misspellings) and re-rank locally.
 */
export const searchPlayers = createServerFn({ method: "GET" })
  .inputValidator((data: { query: string }) => ({ query: String(data.query ?? "").slice(0, 60) }))
  .handler(async ({ data }): Promise<SearchResult[]> => {
    const query = data.query.trim();
    if (query.length < 2) return [];

    const { fetchTeamName, searchPlayersByName } = await import("./bsd.server");

    const tokens = query.split(/\s+/).filter((t) => t.length > 2);
    const longest = [...tokens].sort((a, b) => b.length - a.length)[0] ?? query;
    const candidates = new Set<string>([query, ...tokens, longest.slice(0, Math.max(4, longest.length - 2))]);

    const settled = await Promise.allSettled(
      [...candidates].map((term) => searchPlayersByName(term, 25)),
    );

    const byId = new Map<number, PlayerWithTeam>();
    for (const outcome of settled) {
      if (outcome.status !== "fulfilled") continue;
      for (const player of outcome.value.results) {
        if (!byId.has(player.id)) byId.set(player.id, { ...player, team_name: null });
      }
    }

    const ranked = [...byId.values()]
      .map((player) => ({
        ...player,
        score: Math.max(fuzzyScore(query, player.name), fuzzyScore(query, player.short_name ?? "")),
      }))
      .filter((p) => p.score >= 0.55)
      .sort((a, b) => b.score - a.score || (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 8);

    await Promise.all(
      ranked.map(async (p) => {
        p.team_name = await fetchTeamName(p.current_team_id);
      }),
    );

    return ranked;
  });

export const getPlayerDossier = createServerFn({ method: "GET" })
  .inputValidator((data: { id: number }) => ({ id: Number(data.id) }))
  .handler(async ({ data }): Promise<PlayerDossier> => {
    const { fetchPlayer, fetchPlayerStats, fetchTeamName } = await import("./bsd.server");

    const player = await fetchPlayer(data.id);
    const [stats, teamName] = await Promise.all([
      fetchPlayerStats(data.id, 100).catch(() => ({ results: [] })),
      fetchTeamName(player.current_team_id),
    ]);

    const summary = summarizeStats(stats.results);
    const group = positionGroup(player);

    return {
      player: { ...player, team_name: teamName },
      positionGroup: group,
      summary,
      radar: buildRadar(group, summary),
      trend: buildTrend(stats.results, group),
      percentiles: buildPercentiles(group, summary),
    };
  });

/** Small hand-picked roster used for the "trending personnel" panel. */
export const getTrendingPlayers = createServerFn({ method: "GET" }).handler(
  async (): Promise<PlayerWithTeam[]> => {
    const { fetchTeamName, searchPlayersByName } = await import("./bsd.server");
    const names = [
      "Erling Haaland",
      "Vinicius Junior",
      "Kylian Mbappe",
      "Jude Bellingham",
      "Bukayo Saka",
      "Phil Foden",
      "Rodri",
      "Kevin De Bruyne",
    ];

    const settled = await Promise.allSettled(names.map((n) => searchPlayersByName(n, 3)));
    const players: PlayerWithTeam[] = [];

    for (const outcome of settled) {
      if (outcome.status !== "fulfilled") continue;
      const hit = outcome.value.results[0];
      if (hit && !players.some((p) => p.id === hit.id)) {
        players.push({ ...hit, team_name: null });
      }
    }

    await Promise.all(
      players.map(async (p) => {
        p.team_name = await fetchTeamName(p.current_team_id);
      }),
    );

    return players;
  },
);
