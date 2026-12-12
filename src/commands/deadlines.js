const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const paperService = require('../services/paperService');
const { deadlineField } = require('../utils/embeds');
const { EMBED_COLORS } = require('../utils/constants');
const { buildFieldPages, sendPaginated } = require('../utils/pagination');
const { replyError } = require('../utils/replies');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('deadlines')
    .setDescription('Show upcoming conference deadlines'),

  async execute(interaction) {
    const conferences = paperService.getUpcomingWithCounts();
    if (conferences.length === 0) return replyError(interaction, 'No upcoming deadlines.');

    const baseEmbed = new EmbedBuilder()
      .setTitle('Upcoming Deadlines')
      .setColor(EMBED_COLORS.deadline);

    return sendPaginated(interaction, buildFieldPages(baseEmbed, conferences.map(deadlineField)));
  },
};
