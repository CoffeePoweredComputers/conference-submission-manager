const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const paperService = require('../services/paperService');
const { deadlineField } = require('../utils/embeds');
const { EMBED_COLORS } = require('../utils/constants');
const { paginateEmbeds } = require('../utils/pagination');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('deadlines')
    .setDescription('Show upcoming conference deadlines'),

  async execute(interaction) {
    const conferences = paperService.getConferencesWithInPrepCount();

    if (conferences.length === 0) {
      return interaction.reply({
        content: 'No upcoming deadlines.',
        ephemeral: true,
      });
    }

    const fields = conferences.map(conf => deadlineField(conf));

    const baseEmbed = new EmbedBuilder()
      .setTitle('Upcoming Deadlines')
      .setColor(EMBED_COLORS.deadline);

    const embeds = paginateEmbeds(baseEmbed, fields);
    return interaction.reply({ embeds });
  },
};
