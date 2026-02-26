/**
 * deploy-commands.ts
 *
 * Registers slash commands with Discord. Run this script once whenever
 * commands are added or changed — you don't need to restart the bot itself.
 *
 *   npm run deploy:dev    → guild commands (instant, for testing)
 *   npm run deploy:prod   → global commands (up to 1 hour to propagate)
 */

import { REST, Routes } from 'discord.js';
import dotenv from 'dotenv';

dotenv.config();

import * as leaderboard from './commands/leaderboard';
import * as last10 from './commands/last10';
import * as stats from './commands/stats';

const commands = [stats.data, last10.data, leaderboard.data].map((cmd) => cmd.toJSON());

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token) {
  console.error('❌ DISCORD_TOKEN is not set.');
  process.exit(1);
}
if (!clientId) {
  console.error('❌ CLIENT_ID is not set.');
  process.exit(1);
}

const isGlobal = process.argv.includes('--global');

if (!isGlobal && !guildId) {
  console.error(
    '❌ GUILD_ID is required for guild (dev) registration.\n' +
      '   Add it to .env, or use --global for global commands.',
  );
  process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(token);

async function deploy(): Promise<void> {
  const scope = isGlobal ? 'GLOBAL' : 'GUILD';
  console.log(`🔄 Registering ${commands.length} slash commands (${scope})…`);

  if (isGlobal) {
    await rest.put(Routes.applicationCommands(clientId!), { body: commands });
    console.log('✅ Global commands registered. Changes may take up to 1 hour to appear.');
  } else {
    await rest.put(Routes.applicationGuildCommands(clientId!, guildId!), { body: commands });
    console.log(`✅ Guild commands registered to guild ${guildId} (changes are instant).`);
  }
}

deploy().catch((err) => {
  console.error('❌ Failed to register commands:', err);
  process.exit(1);
});
