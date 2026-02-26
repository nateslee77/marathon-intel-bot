import axios, { type AxiosInstance } from 'axios';

// Lazy singleton — created on first use so dotenv has time to load.
let _client: AxiosInstance | null = null;

function getClient(): AxiosInstance {
  if (!_client) {
    const BASE_URL = process.env.BASE_URL;
    if (!BASE_URL) throw new Error('BASE_URL environment variable is not set.');
    _client = axios.create({
      baseURL: BASE_URL,
      timeout: 4000,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return _client;
}

// ── Response types ──────────────────────────────────────────────────────────

// Shape returned by GET /api/search?q=<query>
interface SearchResult {
  id: string;
  name: string;
  tag: string;         // e.g. "#1234"
  platform: string;
  rank: number;
  kd: number;
  winRate: number;
  competitiveRank: string;
}

export interface PlayerResolution {
  player_id: string;
  display_name: string;
}

export interface PlayerSummary {
  solo_elo?: number;
  trio_elo?: number;
  kd?: number;
  extraction_percent?: number;
  last_played?: string;
  top_weapon?: string;
  top_shell?: string;
  [key: string]: unknown;
}

export interface Match {
  mode?: string;
  result?: string;
  extracted?: boolean;
  kills?: number;
  damage?: number;
  played_at?: string;
  [key: string]: unknown;
}

export interface LeaderboardEntry {
  rank?: number;
  display_name: string;
  elo: number;
  player_id?: string;
}

// ── API calls ───────────────────────────────────────────────────────────────

/**
 * Resolve a Bungie name (e.g. "sushi#1234") to a player_id + display_name
 * by calling GET /api/search?q=<name> and finding the exact match.
 */
export async function resolvePlayer(name: string): Promise<PlayerResolution> {
  const { data } = await getClient().get<SearchResult[]>('/api/search', {
    params: { q: name },
  });

  if (!data || data.length === 0) {
    throw Object.assign(new Error('Player not found'), { response: { status: 404 } });
  }

  // Prefer an exact match (case-insensitive) on the full "name#tag" string.
  // Fall back to the first result if no exact match (partial search).
  const input = name.toLowerCase().replace(/\s/g, '');
  const exact = data.find(
    (r) => `${r.name}${r.tag}`.toLowerCase().replace(/\s/g, '') === input,
  );
  const match = exact ?? data[0];

  return {
    player_id: match.id,
    display_name: `${match.name}${match.tag}`,
  };
}

/** GET /api/player/{player_id}/summary */
export async function getPlayerSummary(playerId: string): Promise<PlayerSummary> {
  const { data } = await getClient().get<PlayerSummary>(
    `/api/player/${encodeURIComponent(playerId)}/summary`,
  );
  return data;
}

/** GET /api/player/{player_id}/matches?limit=10 */
export async function getPlayerMatches(playerId: string, limit: number): Promise<Match[]> {
  const { data } = await getClient().get<Match[]>(
    `/api/player/${encodeURIComponent(playerId)}/matches`,
    { params: { limit } },
  );
  return data;
}

/** GET /api/leaderboard?mode=<mode>&limit=<limit> */
export async function getLeaderboard(
  mode: string,
  limit: number,
): Promise<LeaderboardEntry[]> {
  const { data } = await getClient().get<LeaderboardEntry[]>('/api/leaderboard', {
    params: { mode, limit },
  });
  return data;
}
