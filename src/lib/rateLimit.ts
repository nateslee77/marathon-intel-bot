const MAX_COMMANDS = 5;
const WINDOW_MS = 10_000; // 10 seconds

interface UserBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, UserBucket>();

/**
 * Returns true if the user is within the rate limit, false if they exceeded it.
 * Call this before deferring/replying to any interaction.
 */
export function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(userId);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(userId, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }

  if (bucket.count >= MAX_COMMANDS) {
    return false;
  }

  bucket.count++;
  return true;
}

// Clean up expired buckets every 60 seconds
setInterval(() => {
  const now = Date.now();
  for (const [id, bucket] of buckets.entries()) {
    if (now > bucket.resetAt) buckets.delete(id);
  }
}, 60_000).unref();
