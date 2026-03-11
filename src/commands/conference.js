const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const conferenceService = require('../services/conferenceService');
const paperService = require('../services/paperService');
const { conferenceEmbed, conferenceOverviewField } = require('../utils/embeds');
const { isPast } = require('../utils/formatters');
const { EMBED_COLORS } = require('../utils/constants');
const { truncateFieldValue } = require('../utils/pagination');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('conference')
    .setDescription('Manage conferences')
    .addSubcommand(sub =>
      sub.setName('add')
        .setDescription('Add a new conference')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Conference name').setRequired(true))
        .addStringOption(opt =>
          opt.setName('abstract_deadline').setDescription('Abstract deadline (YYYY-MM-DD)').setRequired(true))
        .addStringOption(opt =>
          opt.setName('paper_deadline').setDescription('Paper deadline (YYYY-MM-DD)').setRequired(true))
        .addStringOption(opt =>
          opt.setName('url').setDescription('Conference URL').setRequired(true))
        .addStringOption(opt =>
          opt.setName('notification_date').setDescription('Notification date (YYYY-MM-DD)')))
    .addSubcommand(sub =>
      sub.setName('view')
        .setDescription('View a conference and its papers')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Conference name').setRequired(true).setAutocomplete(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'add') {
      return this.add(interaction);
    }
    if (sub === 'view') {
      return this.view(interaction);
    }
  },

  async add(interaction) {
    const name = interaction.options.getString('name');
    const abstractDeadline = interaction.options.getString('abstract_deadline');
    const paperDeadline = interaction.options.getString('paper_deadline');
    const url = interaction.options.getString('url');
    const notificationDate = interaction.options.getString('notification_date');

    const dateFormat = /^\d{4}-\d{2}-\d{2}$/;

    if (!dateFormat.test(abstractDeadline)) {
      return interaction.reply({ content: 'Invalid abstract deadline format. Use YYYY-MM-DD.', ephemeral: true });
    }

    if (!dateFormat.test(paperDeadline)) {
      return interaction.reply({ content: 'Invalid paper deadline format. Use YYYY-MM-DD.', ephemeral: true });
    }

    if (notificationDate && !dateFormat.test(notificationDate)) {
      return interaction.reply({ content: 'Invalid notification date format. Use YYYY-MM-DD.', ephemeral: true });
    }

    if (abstractDeadline > paperDeadline) {
      return interaction.reply({ content: 'Abstract deadline must be before or equal to paper deadline.', ephemeral: true });
    }

    const existing = conferenceService.getByName(name);
    if (existing) {
      return interaction.reply({ content: `A conference named "${name}" already exists.`, ephemeral: true });
    }

    const conference = conferenceService.create({ name, abstractDeadline, paperDeadline, notificationDate, url });
    const embed = conferenceEmbed(conference);

    const warnings = [];
    if (isPast(abstractDeadline)) warnings.push('abstract deadline is in the past');
    if (isPast(paperDeadline)) warnings.push('paper deadline is in the past');

    if (warnings.length > 0) {
      embed.setFooter({ text: `\u26A0\uFE0F Warning: ${warnings.join(', ')}.` });
      embed.setColor(EMBED_COLORS.warning);
    }

    return interaction.reply({ embeds: [embed] });
  },

  async view(interaction) {
    const name = interaction.options.getString('name');
    const conference = conferenceService.getByName(name);

    if (!conference) {
      return interaction.reply({ content: 'Conference not found.', ephemeral: true });
    }

    const submissions = paperService.getSubmissionsForConference(conference.id);
    const embed = conferenceEmbed(conference);

    if (submissions.length === 0) {
      embed.addFields({ name: 'Papers', value: '*No papers submitted yet*' });
    } else {
      const field = conferenceOverviewField(conference, submissions);
      embed.addFields({ name: 'Papers', value: truncateFieldValue(field.value) });
    }

    return interaction.reply({ embeds: [embed] });
  },

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused();
    const results = conferenceService.search(focused);
    await interaction.respond(
      results.map(r => ({ name: r.name, value: r.name }))
    );
  },
};
