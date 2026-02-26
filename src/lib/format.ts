import type { Match } from './api';

// ── Number / value formatters ────────────────────────────────────────────────

export function formatElo(n?: number): string {
  if (n == null) return 'N/A';
  return Math.round(n).toLocaleString();
}

export function formatKD(n?: number): string {
  if (n == null) return 'N/A';
  return n.toFixed(2);
}

export function formatPercent(n?: number): string {
  if (n == null) return 'N/A';
  return `${n.toFixed(1)}%`;
}

// ── Time formatter ───────────────────────────────────────────────────────────

export function formatTimeAgo(dateStr?: string): string {
  if (!dateStr) return 'Unknown';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 'Unknown';

  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3_600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86_400) return `${Math.floor(diffSec / 3_600)}h ago`;
  if (diffSec < 86_400 * 30) return `${Math.floor(diffSec / 86_400)}d ago`;
  return date.toLocaleDateString();
}

// ── Match line formatter ─────────────────────────────────────────────────────

export function formatMatchLine(match: Match, index: number): string {
  const num = `\`${String(index + 1).padStart(2, ' ')}\``;
  const mode = (match.mode ?? '???').toUpperCase();

  // Prefer the boolean `extracted` field; fall back to string `result`
  let resultIcon: string;
  if (match.extracted === true) {
    resultIcon = '✅';
  } else if (match.extracted === false) {
    resultIcon = '❌';
  } else if (match.result === 'win' || match.result === 'extracted') {
    resultIcon = '✅';
  } else if (match.result === 'loss' || match.result === 'died') {
    resultIcon = '❌';
  } else {
    resultIcon = '⚪';
  }

  const kills = match.kills ?? 0;
  const dmgPart =
    match.damage != null ? ` · ${Math.round(match.damage / 1000)}k dmg` : '';
  const ago = formatTimeAgo(match.played_at);

  return `${num} **${mode}** ${resultIcon} · ${kills}K${dmgPart} · ${ago}`;
}

// ── Error message extractor ──────────────────────────────────────────────────

export function getApiErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    // Axios error with a response
    if ('response' in err) {
      const axiosErr = err as {
        response?: { status?: number; data?: { message?: string } };
      };
      const status = axiosErr.response?.status;
      const msg = axiosErr.response?.data?.message;
      if (status === 404) return 'Player not found. Check the name and try again.';
      if (status === 429) return 'The API is currently rate-limited. Try again in a moment.';
      if (status != null && status >= 500)
        return 'The MarathonIntel API returned a server error. Try again shortly.';
      if (msg) return msg;
    }

    // Timeout / network error
    if ('code' in err) {
      const code = (err as { code?: string }).code;
      if (code === 'ECONNABORTED' || code === 'ETIMEDOUT')
        return 'Request timed out. The API may be slow — try again.';
      if (code === 'ENOTFOUND' || code === 'ECONNREFUSED')
        return 'Could not reach the MarathonIntel API. Try again later.';
    }

    // Generic Error message
    if ('message' in err && typeof (err as { message?: unknown }).message === 'string') {
      return (err as { message: string }).message;
    }
  }

  return 'An unexpected error occurred. Please try again later.';
}
