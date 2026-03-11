const { SlashCommandBuilder } = require('discord.js');
const conferenceService = require('../services/conferenceService');
const paperService = require('../services/paperService');
const { paperEmbed, statusUpdateEmbed } = require('../utils/embeds');
const { STATUS_CHOICES, EMBED_COLORS } = require('../utils/constants');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('paper')
    .setDescription('Manage papers')
    .addSubcommand(sub =>
      sub.setName('add')
        .setDescription('Add a new paper')
        .addStringOption(opt =>
          opt.setName('title').setDescription('Paper title').setRequired(true))
        .addStringOption(opt =>
          opt.setName('conference').setDescription('Conference name').setRequired(true).setAutocomplete(true))
        .addStringOption(opt =>
          opt.setName('authors').setDescription('Mention authors: @alice @bob @carol ...').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('status')
        .setDescription('Update paper submission status')
        .addStringOption(opt =>
          opt.setName('title').setDescription('Paper title').setRequired(true).setAutocomplete(true))
        .addStringOption(opt =>
          opt.setName('status').setDescription('New status').setRequired(true)
            .addChoices(...STATUS_CHOICES))
        .addStringOption(opt =>
          opt.setName('conference').setDescription('Conference (if paper has multiple submissions)').setAutocomplete(true)))
    .addSubcommand(sub =>
      sub.setName('resubmit')
        .setDescription('Resubmit a paper to a new conference')
        .addStringOption(opt =>
          opt.setName('title').setDescription('Paper title').setRequired(true).setAutocomplete(true))
        .addStringOption(opt =>
          opt.setName('conference').setDescription('Target conference').setRequired(true).setAutocomplete(true)))
    .addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Remove a paper (or just its submission to a specific conference)')
        .addStringOption(opt =>
          opt.setName('title').setDescription('Paper title').setRequired(true).setAutocomplete(true))
        .addStringOption(opt =>
          opt.setName('conference').setDescription('Remove only from this conference').setAutocomplete(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'add') return this.add(interaction);
    if (sub === 'status') return this.status(interaction);
    if (sub === 'resubmit') return this.resubmit(interaction);
    if (sub === 'remove') return this.remove(interaction);
  },

  async add(interaction) {
    const title = interaction.options.getString('title');
    const conferenceName = interaction.options.getString('conference');

    const conference = conferenceService.getByName(conferenceName);
    if (!conference) {
      return interaction.reply({
        content: 'Conference not found. Use `/conference add` to register one first.',
        ephemeral: true,
      });
    }

    const existing = paperService.getByTitle(title);
    if (existing) {
      return interaction.reply({
        content: `A paper titled "${title}" already exists. Use \`/paper resubmit\` to submit it to another conference.`,
        ephemeral: true,
      });
    }

    const authorsRaw = interaction.options.getString('authors');
    const authorIds = [...new Set(authorsRaw.match(/\d{17,20}/g) || [])];

    if (authorIds.length === 0) {
      return interaction.reply({
        content: 'No valid mentions found. Use @mentions to tag authors, e.g. `@alice @bob`.',
        ephemeral: true,
      });
    }

    const paperId = paperService.create({ title, conferenceId: conference.id, authorIds });
    const paper = paperService.getByTitle(title);
    const embed = paperEmbed(paper, conference, authorIds);

    return interaction.reply({ embeds: [embed] });
  },

  async status(interaction) {
    const title = interaction.options.getString('title');
    const newStatus = interaction.options.getString('status');
    const conferenceName = interaction.options.getString('conference');

    const paper = paperService.getByTitle(title);
    if (!paper) {
      return interaction.reply({ content: 'Paper not found.', ephemeral: true });
    }

    const submissions = paperService.getSubmissionsForPaper(paper.id);

    if (submissions.length === 0) {
      return interaction.reply({ content: 'This paper has no submissions.', ephemeral: true });
    }

    let submission;

    if (conferenceName) {
      const conference = conferenceService.getByName(conferenceName);
      if (!conference) {
        return interaction.reply({ content: 'Conference not found.', ephemeral: true });
      }
      submission = submissions.find(s => s.conference_id === conference.id);
      if (!submission) {
        return interaction.reply({
          content: `Paper "${title}" is not submitted to "${conferenceName}".`,
          ephemeral: true,
        });
      }
    } else if (submissions.length === 1) {
      submission = submissions[0];
    } else {
      const confList = submissions.map(s => `- ${s.conference_name}`).join('\n');
      return interaction.reply({
        content: `This paper is submitted to multiple conferences. Please specify one with the \`conference\` option:\n${confList}`,
        ephemeral: true,
      });
    }

    const oldStatus = submission.status;
    paperService.updateStatus(submission.id, newStatus);

    const embed = statusUpdateEmbed(paper, submission.conference_name, oldStatus, newStatus);
    return interaction.reply({ embeds: [embed] });
  },

  async resubmit(interaction) {
    const title = interaction.options.getString('title');
    const conferenceName = interaction.options.getString('conference');

    const paper = paperService.getByTitle(title);
    if (!paper) {
      return interaction.reply({ content: 'Paper not found.', ephemeral: true });
    }

    const conference = conferenceService.getByName(conferenceName);
    if (!conference) {
      return interaction.reply({
        content: 'Conference not found. Use `/conference add` to register one first.',
        ephemeral: true,
      });
    }

    const existing = paperService.getSubmission(paper.id, conference.id);
    if (existing) {
      return interaction.reply({
        content: `Paper "${title}" is already submitted to "${conference.name}".`,
        ephemeral: true,
      });
    }

    paperService.resubmit(paper.id, conference.id);
    const authors = paperService.getAuthors(paper.id);

    const embed = new EmbedBuilder()
      .setTitle('Paper Resubmitted')
      .setColor(EMBED_COLORS.success)
      .addFields(
        { name: 'Paper', value: paper.title },
        { name: 'New Conference', value: conference.name },
        { name: 'Status', value: '\u{1F4DD} in prep' },
      );

    return interaction.reply({ embeds: [embed] });
  },

  async remove(interaction) {
    const title = interaction.options.getString('title');
    const conferenceName = interaction.options.getString('conference');

    const paper = paperService.getByTitle(title);
    if (!paper) {
      return interaction.reply({ content: 'Paper not found.', ephemeral: true });
    }

    let conferenceId = null;
    if (conferenceName) {
      const conference = conferenceService.getByName(conferenceName);
      if (!conference) {
        return interaction.reply({ content: 'Conference not found.', ephemeral: true });
      }
      const sub = paperService.getSubmission(paper.id, conference.id);
      if (!sub) {
        return interaction.reply({
          content: `Paper "${title}" is not linked to "${conferenceName}".`,
          ephemeral: true,
        });
      }
      conferenceId = conference.id;
    }

    const paperDeleted = paperService.remove(paper.id, conferenceId);

    const embed = new EmbedBuilder()
      .setTitle('Paper Removed')
      .setColor(EMBED_COLORS.error)
      .addFields({ name: 'Paper', value: paper.title });

    if (conferenceName && !paperDeleted) {
      embed.setDescription(`Removed from **${conferenceName}**. Paper still linked to other conferences.`);
    } else if (conferenceName && paperDeleted) {
      embed.setDescription(`Removed from **${conferenceName}**. No remaining submissions — paper deleted.`);
    } else {
      embed.setDescription('Paper and all its submissions have been deleted.');
    }

    return interaction.reply({ embeds: [embed] });
  },

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused(true);

    if (focused.name === 'conference') {
      const results = conferenceService.search(focused.value);
      return interaction.respond(
        results.map(r => ({ name: r.name, value: r.name }))
      );
    }

    if (focused.name === 'title') {
      const results = paperService.searchTitles(focused.value);
      return interaction.respond(
        results.map(r => ({ name: r.title, value: r.title }))
      );
    }
  },
};
