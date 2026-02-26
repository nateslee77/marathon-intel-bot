import http from 'http';
import { ChatInputCommandInteraction, Client, Collection, GatewayIntentBits } from 'discord.js';
import dotenv from 'dotenv';

dotenv.config();

import * as leaderboard from './commands/leaderboard';
import * as last10 from './commands/last10';
import * as stats from './commands/stats';

// ── Command registry ─────────────────────────────────────────────────────────

interface BotCommand {
  data: { name: string };
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
}

const commands = new Collection<string, BotCommand>();

for (const cmd of [stats, last10, leaderboard] as BotCommand[]) {
  commands.set(cmd.data.name, cmd);
}

// ── Discord client ───────────────────────────────────────────────────────────

const client = new Client({
  // Guilds intent is all we need for slash commands
  intents: [GatewayIntentBits.Guilds],
});

client.once('ready', (c) => {
  console.log(`✅ Logged in as ${c.user.tag}`);
  console.log(`   Serving ${commands.size} slash commands.`);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = commands.get(interaction.commandName);
  if (!command) {
    console.warn(`⚠️  Unknown command received: /${interaction.commandName}`);
    return;
  }

  try {
    await command.execute(interaction);
  } catch (err) {
    console.error(`❌ Error in /${interaction.commandName}:`, err);

    const errorMsg = '❌ Something went wrong. Please try again.';
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ content: errorMsg }).catch(() => undefined);
    } else {
      await interaction
        .reply({ content: errorMsg, ephemeral: true })
        .catch(() => undefined);
    }
  }
});

// ── Start ────────────────────────────────────────────────────────────────────

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('❌ DISCORD_TOKEN is not set in environment variables.');
  process.exit(1);
}

client.login(token);

// ── Keepalive for Fly.io ──────────────────────────────────────────────────────
// Fly expects a process listening on a port. This tiny server satisfies that
// without adding any real HTTP functionality to the bot.
if (process.env.NODE_ENV === 'production') {
  const port = Number(process.env.PORT ?? 8080);
  http
    .createServer((_, res) => {
      res.writeHead(200);
      res.end('ok');
    })
    .listen(port, () => console.log(`🌐 Keepalive listening on port ${port}`));
}
