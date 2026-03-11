const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const conferenceService = require('../services/conferenceService');
const paperService = require('../services/paperService');
const { conferenceOverviewField } = require('../utils/embeds');
const { EMBED_COLORS } = require('../utils/constants');
const { paginateEmbeds } = require('../utils/pagination');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('conferences')
    .setDescription('List all conferences with their papers'),

  async execute(interaction) {
    const conferences = conferenceService.getAll();

    if (conferences.length === 0) {
      return interaction.reply({ content: 'No conferences registered yet.', ephemeral: true });
    }

    const withPapers = [];
    const withoutPapers = [];

    for (const conf of conferences) {
      const submissions = paperService.getSubmissionsForConference(conf.id);
      if (submissions.length > 0) {
        withPapers.push({ conference: conf, submissions });
      } else {
        withoutPapers.push(conf);
      }
    }

    const fields = [];

    for (const { conference, submissions } of withPapers) {
      fields.push(conferenceOverviewField(conference, submissions));
    }

    if (withoutPapers.length > 0) {
      const names = withoutPapers.map(c => c.name).join(', ');
      fields.push({
        name: 'Conferences with no papers',
        value: names,
      });
    }

    const baseEmbed = new EmbedBuilder()
      .setTitle('All Conferences')
      .setColor(EMBED_COLORS.conference);

    const embeds = paginateEmbeds(baseEmbed, fields);
    return interaction.reply({ embeds });
  },
};
