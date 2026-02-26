import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { getPlayerSummary, resolvePlayer } from '../lib/api';
import { cache } from '../lib/cache';
import {
  formatElo,
  formatKD,
  formatPercent,
  formatTimeAgo,
  getApiErrorMessage,
} from '../lib/format';
import { checkRateLimit } from '../lib/rateLimit';
import { validatePlayerName } from '../lib/validate';

export const data = new SlashCommandBuilder()
  .setName('stats')
  .setDescription("View a player's MarathonIntel stats")
  .addStringOption((opt) =>
    opt
      .setName('player')
      .setDescription('Bungie global name — e.g. sushi#1234')
      .setRequired(true)
      .setMaxLength(64),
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

  const playerName = interaction.options.getString('player', true).trim();

  // ── Validate ───────────────────────────────────────────────────────────────
  const validation = validatePlayerName(playerName);
  if (!validation.valid) {
    await interaction.reply({ content: `❌ ${validation.error}`, ephemeral: true });
    return;
  }

  // ── Cache check ────────────────────────────────────────────────────────────
  const cacheKey = `stats:${playerName.toLowerCase()}`;
  const cached = cache.get<EmbedBuilder>(cacheKey);
  if (cached) {
    await interaction.reply({ embeds: [cached] });
    return;
  }

  await interaction.deferReply();

  try {
    const player = await resolvePlayer(playerName);
    const summary = await getPlayerSummary(player.player_id);

    const embed = new EmbedBuilder()
      .setTitle(`📊 ${player.display_name}`)
      .setColor(0x5865f2) // Discord blurple
      .setFooter({ text: 'Data: MarathonIntel' })
      .setTimestamp();

    const fields: { name: string; value: string; inline: boolean }[] = [];

    if (summary.solo_elo != null) {
      fields.push({ name: '🏆 Solo ELO', value: formatElo(summary.solo_elo), inline: true });
    }
    if (summary.trio_elo != null) {
      fields.push({ name: '🥇 Trio ELO', value: formatElo(summary.trio_elo), inline: true });
    }
    if (summary.kd != null) {
      fields.push({ name: '⚔️ K/D', value: formatKD(summary.kd), inline: true });
    }
    if (summary.extraction_percent != null) {
      fields.push({
        name: '📦 Extraction %',
        value: formatPercent(summary.extraction_percent),
        inline: true,
      });
    }
    if (summary.last_played) {
      fields.push({
        name: '🕐 Last Played',
        value: formatTimeAgo(summary.last_played),
        inline: true,
      });
    }
    if (summary.top_weapon) {
      fields.push({ name: '🔫 Top Weapon', value: String(summary.top_weapon), inline: true });
    }
    if (summary.top_shell) {
      fields.push({ name: '🐚 Top Shell', value: String(summary.top_shell), inline: true });
    }

    if (fields.length === 0) {
      embed.setDescription('No stats available for this player yet.');
    } else {
      embed.addFields(fields);
    }

    cache.set(cacheKey, embed, 60_000); // 60 s TTL
    await interaction.editReply({ embeds: [embed] });
  } catch (err) {
    await interaction.editReply({ content: `❌ ${getApiErrorMessage(err)}` });
  }
}
