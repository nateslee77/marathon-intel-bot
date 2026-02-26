# MarathonIntel Discord Bot

A Discord bot that exposes MarathonIntel player stats via slash commands. The bot **only** communicates with the MarathonIntel API — it never touches Supabase or any other backend directly.

---

## Commands

| Command | Description |
|---------|-------------|
| `/stats player:sushi#1234` | Solo ELO, Trio ELO, K/D, Extraction %, Last Played, Top Weapon, Top Shell |
| `/last10 player:sushi#1234` | Last 10 matches — mode, result, kills, damage, time ago |
| `/leaderboard mode:solo limit:10` | Top ELO rankings for Solo or Trio |

---

## Quick Start

### 1. Prerequisites
- Node.js 18+
- A Discord application at [discord.com/developers/applications](https://discord.com/developers/applications)
- Your MarathonIntel site URL (`https://marathonintel.com`)

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment
```bash
cp .env.example .env
```

Open `.env` and fill in:

| Variable | Where to find it |
|----------|-----------------|
| `DISCORD_TOKEN` | Developer Portal → Your App → **Bot** → **Token** |
| `CLIENT_ID` | Developer Portal → Your App → **General Information** → Application ID |
| `GUILD_ID` | Right-click your Discord server → **Copy Server ID** *(dev only)* |
| `BASE_URL` | `https://marathonintel.com` |
| `NODE_ENV` | `development` or `production` |

### 4. Register slash commands

Run this **once** after setup, and again any time you add or rename a command.

**Development** — guild-scoped, changes are instant:
```bash
npm run deploy:dev
```

**Production** — global commands, propagates to all servers within ~1 hour:
```bash
npm run deploy:prod
```

> You do **not** need to re-run this on every bot restart — only when commands change.

### 5. Start the bot

**Development (hot reload):**
```bash
npm run dev
```

**Production:**
```bash
npm run build
npm start
```

---

## Deployment

### Railway or Render

1. Push this repo to GitHub.
2. Create a new **Web Service** (Render) or **Service** (Railway), connect the repo.
3. Set all environment variables in the dashboard (`DISCORD_TOKEN`, `CLIENT_ID`, `BASE_URL`, `NODE_ENV=production`). Skip `GUILD_ID` in production.
4. Set the **start command**:
   ```
   npm run build && npm start
   ```
5. Deploy. Discord bots use the Gateway (WebSocket), so no HTTP port is needed.

> **Free tier note:** Railway and Render free plans may sleep after inactivity. Use a paid plan or a VPS for 24/7 uptime.

### VPS with PM2

```bash
# Install PM2 globally
npm install -g pm2

# Build and start
npm run build
pm2 start dist/index.js --name marathonintel-bot

# Save the process list and enable startup on reboot
pm2 save
pm2 startup   # follow the printed instructions
```

Useful PM2 commands:
```bash
pm2 logs marathonintel-bot    # tail logs
pm2 restart marathonintel-bot # restart
pm2 stop marathonintel-bot    # stop
```

---

## Architecture

```
src/
  index.ts              — Bot entrypoint, loads commands, dispatches interactions
  deploy-commands.ts    — One-time CLI script to register slash commands
  commands/
    stats.ts            — /stats
    last10.ts           — /last10
    leaderboard.ts      — /leaderboard
  lib/
    api.ts              — Axios client + typed wrappers for all API endpoints
    cache.ts            — In-memory TTL cache
    rateLimit.ts        — Per-user rate limiter
    validate.ts         — Player name validation
    format.ts           — Embed formatting helpers
```

## Limits & Caching

| Feature | Setting |
|---------|---------|
| Per-user rate limit | 5 commands per 10 seconds |
| `/stats` cache TTL | 60 seconds |
| `/last10` cache TTL | 60 seconds |
| `/leaderboard` cache TTL | 30 seconds |
| API timeout | 4 seconds |

---

## Customising Field Names

The stat field names in `src/commands/stats.ts` and the match field names in `src/lib/format.ts` match the shapes described in the API spec. If your API returns different field names (e.g. `soloElo` instead of `solo_elo`), update the references in those two files — everything else stays the same.
