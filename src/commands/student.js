const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const paperService = require('../services/paperService');
const { studentPaperField } = require('../utils/embeds');
const { EMBED_COLORS } = require('../utils/constants');
const { buildFieldPages, sendPaginated } = require('../utils/pagination');
const { replyError } = require('../utils/replies');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('student')
    .setDescription('View all papers for a student (default: you)')
    .addUserOption(opt =>
      opt.setName('user').setDescription('Student to look up (default: you)')),

  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const submissions = paperService.getSubmissionsForUser(user.id);

    if (submissions.length === 0) {
      const who = user.id === interaction.user.id ? 'You have' : `${user} has`;
      return replyError(interaction, `${who} no papers at any conference.`);
    }

    const baseEmbed = new EmbedBuilder()
      .setTitle(`Papers for ${user.displayName}`)
      .setColor(EMBED_COLORS.student)
      .setThumbnail(user.displayAvatarURL());

    return sendPaginated(interaction, buildFieldPages(baseEmbed, submissions.map(studentPaperField)));
  },
};
