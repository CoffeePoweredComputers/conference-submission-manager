const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const conferenceService = require('../services/conferenceService');
const paperService = require('../services/paperService');
const { paperEmbed, statusUpdateEmbed, statusLabel } = require('../utils/embeds');
const { STATUS_CHOICES, EMBED_COLORS, MAX_AUTHORS, LIMITS } = require('../utils/constants');
const { conferenceChoices, paperChoices, submissionChoices } = require('../utils/autocomplete');
const { requirePaperAccess } = require('../utils/permissions');
const { confirmAction } = require('../utils/confirm');
const { replyError } = require('../utils/replies');

const AUTHOR_OPTIONS = Array.from({ length: MAX_AUTHORS }, (_, i) => `author${i + 1}`);

const paperOption = opt =>
  opt.setName('paper').setDescription('Paper title').setRequired(true)
    .setAutocomplete(true).setMaxLength(LIMITS.paperTitle);

const submissionOption = opt =>
  opt.setName('conference')
    .setDescription('Which submission, if the paper is at more than one conference')
    .setAutocomplete(true).setMaxLength(LIMITS.conferenceName);

/**
 * The submission a command applies to: the one at the conference named in
 * the `conference` option, or the paper's only one. Replies with an error
 * and returns null if that cannot be decided.
 */
async function pickSubmission(interaction, paper) {
  const submissions = paperService.getSubmissionsForPaper(paper.id);
  const conferenceInput = interaction.options.getString('conference');

  if (conferenceInput) {
    const conference = conferenceService.resolve(conferenceInput);
    if (!conference) {
      await replyError(interaction, 'Conference not found. Pick one from the suggestions.');
      return null;
    }
    const submission = submissions.find(s => s.conference_id === conference.id);
    if (!submission) {
      await replyError(interaction, `"${paper.title}" is not submitted to "${conference.name}".`);
      return null;
    }
    return submission;
  }

  if (submissions.length === 1) return submissions[0];

  const list = submissions.map(s => `- ${s.conference_name}`).join('\n');
  await replyError(
    interaction,
    `"${paper.title}" is submitted to several conferences. Say which one with the \`conference\` option:\n${list}`,
  );
  return null;
}

module.exports = {
  data: (() => {
    const builder = new SlashCommandBuilder()
      .setName('paper')
      .setDescription('Manage papers');

    builder.addSubcommand(sub => {
      sub.setName('add')
        .setDescription('Add a new paper')
        .addStringOption(opt =>
          opt.setName('title').setDescription('Paper title').setRequired(true)
            .setMaxLength(LIMITS.paperTitle))
        .addStringOption(opt =>
          opt.setName('conference').setDescription('Conference to submit to').setRequired(true)
            .setAutocomplete(true).setMaxLength(LIMITS.conferenceName));
      AUTHOR_OPTIONS.forEach((name, i) => sub.addUserOption(opt =>
        opt.setName(name)
          .setDescription(i === 0 ? 'First author' : `Author ${i + 1} (optional)`)
          .setRequired(i === 0)));
      return sub;
    });

    builder.addSubcommand(sub =>
      sub.setName('edit')
        .setDescription('Change a paper; give only the fields to change')
        .addStringOption(paperOption)
        .addStringOption(opt =>
          opt.setName('title').setDescription('New title').setMaxLength(LIMITS.paperTitle))
        .addUserOption(opt =>
          opt.setName('add_author').setDescription('Author to add'))
        .addUserOption(opt =>
          opt.setName('remove_author').setDescription('Author to remove'))
        .addStringOption(opt =>
          opt.setName('status').setDescription('New status').addChoices(...STATUS_CHOICES))
        .addStringOption(opt =>
          opt.setName('move_to').setDescription('Move the submission to this conference instead')
            .setAutocomplete(true).setMaxLength(LIMITS.conferenceName))
        .addStringOption(submissionOption));

    builder.addSubcommand(sub =>
      sub.setName('status')
        .setDescription('Update paper submission status')
        .addStringOption(paperOption)
        .addStringOption(opt =>
          opt.setName('status').setDescription('New status').setRequired(true)
            .addChoices(...STATUS_CHOICES))
        .addStringOption(submissionOption));

    builder.addSubcommand(sub =>
      sub.setName('resubmit')
        .setDescription('Also submit an existing paper to another conference')
        .addStringOption(paperOption)
        .addStringOption(opt =>
          opt.setName('conference').setDescription('Target conference').setRequired(true)
            .setAutocomplete(true).setMaxLength(LIMITS.conferenceName)));

    builder.addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Remove a paper, or only its submission to one conference')
        .addStringOption(paperOption)
        .addStringOption(opt =>
          opt.setName('conference').setDescription('Remove only the submission to this conference')
            .setAutocomplete(true).setMaxLength(LIMITS.conferenceName)));

    return builder;
  })(),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'add') return this.add(interaction);
    if (sub === 'edit') return this.edit(interaction);
    if (sub === 'status') return this.status(interaction);
    if (sub === 'resubmit') return this.resubmit(interaction);
    if (sub === 'remove') return this.remove(interaction);
  },

  /** The paper named in the `paper` option, or null after replying with an error. */
  async findPaper(interaction) {
    const paper = paperService.resolve(interaction.options.getString('paper'));
    if (!paper) await replyError(interaction, 'Paper not found. Pick one from the suggestions.');
    return paper ?? null;
  },

  async add(interaction) {
    const title = interaction.options.getString('title').trim();
    if (!title) return replyError(interaction, 'The paper title cannot be blank.');

    const conference = conferenceService.resolve(interaction.options.getString('conference'));
    if (!conference) {
      return replyError(
        interaction,
        'Conference not found. Pick one from the suggestions; someone with Manage Server can add a new one with `/conference add`.',
      );
    }

    if (paperService.getByTitle(title)) {
      return replyError(
        interaction,
        `A paper titled "${title}" already exists. Use \`/paper resubmit\` to submit it to another conference.`,
      );
    }

    const authors = AUTHOR_OPTIONS.map(name => interaction.options.getUser(name)).filter(Boolean);
    const bot = authors.find(user => user.bot);
    if (bot) return replyError(interaction, `${bot} is a bot and cannot be an author.`);
    const authorIds = [...new Set(authors.map(user => user.id))];

    const paper = paperService.create({
      title, conferenceId: conference.id, authorIds, userId: interaction.user.id,
    });
    const embed = paperEmbed(
      paper, paperService.getSubmissionsForPaper(paper.id), authorIds, 'Paper added',
    );
    return interaction.reply({ embeds: [embed] });
  },

  async edit(interaction) {
    const options = interaction.options;
    const paper = await this.findPaper(interaction);
    if (!paper) return;
    if (!await requirePaperAccess(interaction, paper, 'edit it')) return;

    const changes = {};
    const changed = [];

    const titleInput = options.getString('title');
    if (titleInput !== null) {
      const title = titleInput.trim();
      if (!title) return replyError(interaction, 'The paper title cannot be blank.');
      const clash = paperService.getByTitle(title);
      if (clash && clash.id !== paper.id) {
        return replyError(interaction, `Another paper is already titled "${clash.title}".`);
      }
      if (title !== paper.title) {
        changes.title = title;
        changed.push(`Title: "${paper.title}" → "${title}"`);
      }
    }

    const authorIds = paperService.getAuthors(paper.id);
    const addAuthor = options.getUser('add_author');
    const removeAuthor = options.getUser('remove_author');

    if (addAuthor && removeAuthor && addAuthor.id === removeAuthor.id) {
      return replyError(interaction, 'The same person cannot be both added and removed.');
    }
    if (removeAuthor) {
      if (!authorIds.includes(removeAuthor.id)) {
        return replyError(interaction, `${removeAuthor} is not an author of "${paper.title}".`);
      }
      changes.removeAuthorId = removeAuthor.id;
      changed.push(`Author removed: ${removeAuthor}`);
    }
    if (addAuthor) {
      if (addAuthor.bot) return replyError(interaction, `${addAuthor} is a bot and cannot be an author.`);
      if (authorIds.includes(addAuthor.id)) {
        return replyError(interaction, `${addAuthor} is already an author of "${paper.title}".`);
      }
      changes.addAuthorId = addAuthor.id;
      changed.push(`Author added: ${addAuthor}`);
    }
    const authorCount = authorIds.length + (addAuthor ? 1 : 0) - (removeAuthor ? 1 : 0);
    if (authorCount > MAX_AUTHORS) {
      return replyError(
        interaction,
        `A paper can have at most ${MAX_AUTHORS} authors. Remove one with \`remove_author\` in the same command.`,
      );
    }
    if (authorCount < 1) {
      return replyError(
        interaction,
        'A paper needs at least one author. Add another with `add_author` in the same command, or use `/paper remove`.',
      );
    }

    const newStatus = options.getString('status');
    const moveInput = options.getString('move_to');
    if (newStatus || moveInput) {
      const submission = await pickSubmission(interaction, paper);
      if (!submission) return;
      changes.submissionId = submission.id;

      if (moveInput) {
        const target = conferenceService.resolve(moveInput);
        if (!target) {
          return replyError(interaction, 'Conference to move to not found. Pick one from the suggestions.');
        }
        if (target.id !== submission.conference_id) {
          if (paperService.getSubmission(paper.id, target.id)) {
            return replyError(interaction, `"${paper.title}" is already submitted to "${target.name}".`);
          }
          changes.conferenceId = target.id;
          changed.push(`Conference: ${submission.conference_name} → ${target.name}`);
        }
      }
      if (newStatus && newStatus !== submission.status) {
        changes.status = newStatus;
        changed.push(`Status: ${statusLabel(submission.status)} → ${statusLabel(newStatus)}`);
      }
    } else if (options.getString('conference')) {
      return replyError(
        interaction,
        'The `conference` option only picks which submission `status` or `move_to` applies to. To change the conference, use `move_to`.',
      );
    }

    if (changed.length === 0) {
      return replyError(
        interaction,
        `Nothing to change for "${paper.title}". Give at least one field with a new value.`,
      );
    }

    paperService.edit(paper.id, changes, interaction.user.id);

    const updated = paperService.getById(paper.id);
    const embed = paperEmbed(
      updated,
      paperService.getSubmissionsForPaper(paper.id),
      paperService.getAuthors(paper.id),
      'Paper updated',
    ).setDescription(changed.map(line => `- ${line}`).join('\n'));
    return interaction.reply({ embeds: [embed] });
  },

  async status(interaction) {
    const paper = await this.findPaper(interaction);
    if (!paper) return;
    if (!await requirePaperAccess(interaction, paper, 'change its status')) return;

    const submission = await pickSubmission(interaction, paper);
    if (!submission) return;

    const newStatus = interaction.options.getString('status');
    if (newStatus === submission.status) {
      return replyError(
        interaction,
        `"${paper.title}" is already ${statusLabel(newStatus)} at ${submission.conference_name}.`,
      );
    }

    paperService.updateStatus(submission.id, newStatus, interaction.user.id);

    const embed = statusUpdateEmbed(paper, submission.conference_name, submission.status, newStatus);
    return interaction.reply({ embeds: [embed] });
  },

  async resubmit(interaction) {
    const paper = await this.findPaper(interaction);
    if (!paper) return;
    if (!await requirePaperAccess(interaction, paper, 'resubmit it')) return;

    const conference = conferenceService.resolve(interaction.options.getString('conference'));
    if (!conference) {
      return replyError(
        interaction,
        'Conference not found. Pick one from the suggestions; someone with Manage Server can add a new one with `/conference add`.',
      );
    }

    if (paperService.getSubmission(paper.id, conference.id)) {
      return replyError(interaction, `"${paper.title}" is already submitted to "${conference.name}".`);
    }

    paperService.resubmit(paper.id, conference.id, interaction.user.id);

    const embed = paperEmbed(
      paper,
      paperService.getSubmissionsForPaper(paper.id),
      paperService.getAuthors(paper.id),
      `Paper resubmitted to ${conference.name}`,
    );
    return interaction.reply({ embeds: [embed] });
  },

  async remove(interaction) {
    const paper = await this.findPaper(interaction);
    if (!paper) return;
    if (!await requirePaperAccess(interaction, paper, 'remove it')) return;

    // With a conference, only that submission goes, unless it is the last one.
    let conference = null;
    if (interaction.options.getString('conference')) {
      const submission = await pickSubmission(interaction, paper);
      if (!submission) return;
      conference = { id: submission.conference_id, name: submission.conference_name };
    }

    const submissionCount = paperService.getSubmissionsForPaper(paper.id).length;
    const deletesPaper = !conference || submissionCount <= 1;
    let prompt;
    if (!conference) {
      prompt = `Remove the paper **"${paper.title}"** and all ${submissionCount} of its submission(s)? This cannot be undone.`;
    } else if (deletesPaper) {
      prompt = `Remove **"${paper.title}"** from **${conference.name}**? That is its only submission, so the paper itself will be deleted. This cannot be undone.`;
    } else {
      prompt = `Remove **"${paper.title}"** from **${conference.name}**? Its other submissions are kept.`;
    }

    const button = await confirmAction(interaction, {
      prompt,
      confirmLabel: deletesPaper ? 'Remove paper' : 'Remove submission',
    });
    if (!button) return;

    const stillThere = paperService.getById(paper.id)
      && (!conference || paperService.getSubmission(paper.id, conference.id));
    if (!stillThere) {
      return button.update({ content: 'That was already removed.', components: [] });
    }

    const paperDeleted = paperService.remove(paper.id, conference?.id ?? null);
    await button.update({ content: 'Removed.', components: [] });

    let description;
    if (!conference) {
      description = `The paper and all its submissions were removed by ${interaction.user}.`;
    } else if (paperDeleted) {
      description = `Removed from **${conference.name}** by ${interaction.user}. It had no other submissions, so the paper was deleted.`;
    } else {
      description = `Removed from **${conference.name}** by ${interaction.user}. Its other submissions are kept.`;
    }

    const embed = new EmbedBuilder()
      .setTitle('Paper Removed')
      .setColor(EMBED_COLORS.error)
      .setDescription(`**"${paper.title}"**\n${description}`);
    return interaction.followUp({ embeds: [embed] });
  },

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused(true);
    const sub = interaction.options.getSubcommand();

    if (focused.name === 'paper') {
      return interaction.respond(paperChoices(focused.value));
    }

    // `conference` picks one of the paper's own submissions, except where
    // it names a conference to submit to.
    if (focused.name === 'conference' && sub !== 'add' && sub !== 'resubmit') {
      const paper = paperService.resolve(interaction.options.getString('paper'));
      if (paper) return interaction.respond(submissionChoices(paper, focused.value));
    }

    return interaction.respond(conferenceChoices(focused.value));
  },
};
