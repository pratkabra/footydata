import type { MatchStat, Player } from "./bsd-types";

const BASE = "https://sports.bzzoiro.com/api/v2";

type Paginated<T> = { count: number; next: string | null; results: T[] };

async function bsd<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const key = process.env["BSD_API_KEY"];
  if (!key) throw new Error("BSD_API_KEY is not configured");

  const url = new URL(`${BASE}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

  const res = await fetch(url, {
    headers: { Authorization: `Token ${key}`, Accept: "application/json" },
  });

  if (!res.ok) {
    console.error(`[BSD] ${res.status} ${url.pathname}`);
    if (res.status === 404) throw new Error("NOT_FOUND");
    throw new Error(`Sports data service returned ${res.status}`);
  }
  return (await res.json()) as T;
}

export function searchPlayersByName(name: string, limit = 25) {
  return bsd<Paginated<Player>>("/players/", { name, limit });
}

export function fetchPlayer(id: number) {
  return bsd<Player>(`/players/${id}/`);
}

export function fetchPlayerStats(id: number, limit = 100) {
  return bsd<Paginated<MatchStat>>(`/players/${id}/stats/`, { limit });
}

export type BsdEvent = {
  id: number;
  league_id: number | null;
  home_team_id: number | null;
  away_team_id: number | null;
  home_team: string | null;
  away_team: string | null;
  event_date: string;
  status: string;
  round_number: number | null;
  home_score: number | null;
  away_score: number | null;
};

const eventCache = new Map<number, BsdEvent | null>();

export async function fetchEvent(id: number): Promise<BsdEvent | null> {
  if (eventCache.has(id)) return eventCache.get(id) ?? null;
  try {
    const event = await bsd<BsdEvent>(`/events/${id}/`);
    eventCache.set(id, event);
    return event;
  } catch {
    eventCache.set(id, null);
    return null;
  }
}

const teamCache = new Map<number, string | null>();

export async function fetchTeamName(id: number | null): Promise<string | null> {
  if (!id) return null;
  if (teamCache.has(id)) return teamCache.get(id) ?? null;
  try {
    const team = await bsd<{ name: string; short_name?: string }>(`/teams/${id}/`);
    const name = team.short_name || team.name || null;
    teamCache.set(id, name);
    return name;
  } catch {
    teamCache.set(id, null);
    return null;
  }
}
