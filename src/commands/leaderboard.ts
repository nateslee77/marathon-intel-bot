import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { getLeaderboard } from '../lib/api';
import { cache } from '../lib/cache';
import { formatElo, getApiErrorMessage } from '../lib/format';
import { checkRateLimit } from '../lib/rateLimit';

export const data = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription('View the MarathonIntel ELO leaderboard')
  .addStringOption((opt) =>
    opt
      .setName('mode')
      .setDescription('Game mode')
      .setRequired(true)
      .addChoices({ name: 'Solo', value: 'solo' }, { name: 'Trio', value: 'trio' }),
  )
  .addIntegerOption((opt) =>
    opt
      .setName('limit')
      .setDescription('Number of players to show (10–25, default 10)')
      .setRequired(false)
      .setMinValue(10)
      .setMaxValue(25),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  // ── Rate limit ─────────────────────────────────────────────────────────────
  if (!checkRateLimit(interaction.user.id)) {
    await interaction.reply({
      content: "⏱️ You're using commands too quickly. Please wait a moment.",
      ephemeral: true,
    });
    return;
  }

  const mode = interaction.options.getString('mode', true) as 'solo' | 'trio';
  const limit = interaction.options.getInteger('limit') ?? 10;

  // ── Cache check ────────────────────────────────────────────────────────────
  const cacheKey = `leaderboard:${mode}:${limit}`;
  const cached = cache.get<EmbedBuilder>(cacheKey);
  if (cached) {
    await interaction.reply({ embeds: [cached] });
    return;
  }

  await interaction.deferReply();

  try {
    const entries = await getLeaderboard(mode, limit);

    const modeLabel = mode === 'solo' ? '🏆 Solo' : '🥇 Trio';
    const embed = new EmbedBuilder()
      .setTitle(`${modeLabel} ELO Leaderboard — Top ${limit}`)
      .setColor(mode === 'solo' ? 0xf1c40f : 0xe74c3c) // gold / red
      .setFooter({ text: 'Data: MarathonIntel' })
      .setTimestamp();

    if (!entries || entries.length === 0) {
      embed.setDescription('No leaderboard data available.');
    } else {
      const medals = ['🥇', '🥈', '🥉'];
      const lines = entries.slice(0, limit).map((entry, i) => {
        const rankLabel = medals[i] ?? `\`#${entry.rank ?? i + 1}\``;
        return `${rankLabel} **${entry.display_name}** — ${formatElo(entry.elo)} ELO`;
      });
      embed.setDescription(lines.join('\n'));
    }

    cache.set(cacheKey, embed, 30_000); // 30 s TTL
    await interaction.editReply({ embeds: [embed] });
  } catch (err) {
    await interaction.editReply({ content: `❌ ${getApiErrorMessage(err)}` });
  }
}
