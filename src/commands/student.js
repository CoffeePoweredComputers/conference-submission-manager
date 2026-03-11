const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const paperService = require('../services/paperService');
const { studentPaperField } = require('../utils/embeds');
const { EMBED_COLORS } = require('../utils/constants');
const { paginateEmbeds } = require('../utils/pagination');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('student')
    .setDescription('View all papers for a student')
    .addUserOption(opt =>
      opt.setName('user').setDescription('Student to look up').setRequired(true)),

  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const submissions = paperService.getSubmissionsForUser(user.id);

    if (submissions.length === 0) {
      return interaction.reply({
        content: `${user} has no papers across any conferences.`,
        ephemeral: true,
      });
    }

    const fields = submissions.map(sub => studentPaperField(sub));

    const baseEmbed = new EmbedBuilder()
      .setTitle(`Papers for ${user.displayName}`)
      .setColor(EMBED_COLORS.student)
      .setThumbnail(user.displayAvatarURL());

    const embeds = paginateEmbeds(baseEmbed, fields);
    return interaction.reply({ embeds });
  },
};
