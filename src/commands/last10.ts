import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { getPlayerMatches, resolvePlayer } from '../lib/api';
import { cache } from '../lib/cache';
import { formatMatchLine, getApiErrorMessage } from '../lib/format';
import { checkRateLimit } from '../lib/rateLimit';
import { validatePlayerName } from '../lib/validate';

export const data = new SlashCommandBuilder()
  .setName('last10')
  .setDescription("View a player's last 10 matches")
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
  const cacheKey = `last10:${playerName.toLowerCase()}`;
  const cached = cache.get<EmbedBuilder>(cacheKey);
  if (cached) {
    await interaction.reply({ embeds: [cached] });
    return;
  }

  await interaction.deferReply();

  try {
    const player = await resolvePlayer(playerName);
    const matches = await getPlayerMatches(player.player_id, 10);

    const embed = new EmbedBuilder()
      .setTitle(`🕹️ ${player.display_name} — Last 10 Matches`)
      .setColor(0x2ecc71) // green
      .setFooter({ text: 'Data: MarathonIntel' })
      .setTimestamp();

    if (!matches || matches.length === 0) {
      embed.setDescription('No recent matches found for this player.');
    } else {
      const lines = matches.slice(0, 10).map((match, i) => formatMatchLine(match, i));
      embed.setDescription(lines.join('\n'));
    }

    cache.set(cacheKey, embed, 60_000); // 60 s TTL
    await interaction.editReply({ embeds: [embed] });
  } catch (err) {
    await interaction.editReply({ content: `❌ ${getApiErrorMessage(err)}` });
  }
}
