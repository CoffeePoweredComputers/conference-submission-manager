const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const conferenceService = require('../services/conferenceService');
const { conferenceEmbed } = require('../utils/embeds');
const { isPast, joinLinesWithin } = require('../utils/formatters');
const { EMBED_COLORS, TIMEZONE_CHOICES, DEFAULT_DEADLINE_ZONE, LIMITS } = require('../utils/constants');
const { parseDeadline, checkDeadlineOrder, parseUrl } = require('../utils/validation');
const { conferenceChoices } = require('../utils/autocomplete');
const { requireManageServer } = require('../utils/permissions');
const { confirmAction } = require('../utils/confirm');
const { replyError } = require('../utils/replies');

const DATE_HELP = 'YYYY-MM-DD or YYYY-MM-DD HH:MM (default 23:59 AoE)';

const addTimezoneOption = sub => sub.addStringOption(opt =>
  opt.setName('timezone')
    .setDescription('Time zone of the deadlines given in this command (default: Anywhere on Earth)')
    .addChoices(...TIMEZONE_CHOICES));

const conferenceOption = opt =>
  opt.setName('conference').setDescription('Conference').setRequired(true)
    .setAutocomplete(true).setMaxLength(LIMITS.conferenceName);

function pastDeadlineWarning(conference) {
  const warnings = [];
  if (isPast(conference.abstract_deadline)) warnings.push('abstract deadline is in the past');
  if (isPast(conference.paper_deadline)) warnings.push('paper deadline is in the past');
  return warnings.length > 0 ? `⚠️ Warning: ${warnings.join(', ')}.` : null;
}

module.exports = {
  // Discord applies default permissions to a whole command, so this one
  // holds only the Manage Server actions; viewing lives in /conferences.
  data: new SlashCommandBuilder()
    .setName('conference')
    .setDescription('Add, edit or remove conferences (Manage Server)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(sub => addTimezoneOption(
      sub.setName('add')
        .setDescription('Add a new conference')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Conference name').setRequired(true)
            .setMaxLength(LIMITS.conferenceName))
        .addStringOption(opt =>
          opt.setName('abstract_deadline').setDescription(`Abstract deadline: ${DATE_HELP}`)
            .setRequired(true).setMaxLength(LIMITS.deadline))
        .addStringOption(opt =>
          opt.setName('paper_deadline').setDescription(`Paper deadline: ${DATE_HELP}`)
            .setRequired(true).setMaxLength(LIMITS.deadline))
        .addStringOption(opt =>
          opt.setName('url').setDescription('Conference URL (https://...)').setRequired(true)
            .setMaxLength(LIMITS.url))
        .addStringOption(opt =>
          opt.setName('notification_date').setDescription(`Decision notification date: ${DATE_HELP}`)
            .setMaxLength(LIMITS.deadline))))
    .addSubcommand(sub => addTimezoneOption(
      sub.setName('edit')
        .setDescription('Change a conference; give only the fields to change')
        .addStringOption(conferenceOption)
        .addStringOption(opt =>
          opt.setName('name').setDescription('New name').setMaxLength(LIMITS.conferenceName))
        .addStringOption(opt =>
          opt.setName('abstract_deadline').setDescription(`New abstract deadline: ${DATE_HELP}`)
            .setMaxLength(LIMITS.deadline))
        .addStringOption(opt =>
          opt.setName('paper_deadline').setDescription(`New paper deadline: ${DATE_HELP}`)
            .setMaxLength(LIMITS.deadline))
        .addStringOption(opt =>
          opt.setName('notification_date')
            .setDescription('New notification date (same format), or "none" to clear it')
            .setMaxLength(LIMITS.deadline))
        .addStringOption(opt =>
          opt.setName('url').setDescription('New URL (https://...)').setMaxLength(LIMITS.url))))
    .addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Remove a conference and its submissions')
        .addStringOption(conferenceOption)),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (!await requireManageServer(interaction, `${sub} conferences`)) return;

    if (sub === 'add') return this.add(interaction);
    if (sub === 'edit') return this.edit(interaction);
    if (sub === 'remove') return this.remove(interaction);
  },

  async add(interaction) {
    const options = interaction.options;
    const zone = options.getString('timezone') ?? DEFAULT_DEADLINE_ZONE;

    const name = options.getString('name').trim();
    if (!name) return replyError(interaction, 'The conference name cannot be blank.');

    const abstract = parseDeadline(options.getString('abstract_deadline'), zone);
    if (abstract.error) return replyError(interaction, `Abstract deadline: ${abstract.error}`);

    const paper = parseDeadline(options.getString('paper_deadline'), zone);
    if (paper.error) return replyError(interaction, `Paper deadline: ${paper.error}`);

    let notificationDate = null;
    const notificationInput = options.getString('notification_date');
    if (notificationInput) {
      const notification = parseDeadline(notificationInput, zone);
      if (notification.error) return replyError(interaction, `Notification date: ${notification.error}`);
      notificationDate = notification.ts;
    }

    const orderError = checkDeadlineOrder({
      abstractDeadline: abstract.ts, paperDeadline: paper.ts, notificationDate,
    });
    if (orderError) return replyError(interaction, orderError);

    const url = parseUrl(options.getString('url'));
    if (url.error) return replyError(interaction, url.error);

    if (conferenceService.getByName(name)) {
      return replyError(
        interaction,
        `A conference named "${name}" already exists. Use \`/conference edit\` to change it.`,
      );
    }

    const conference = conferenceService.create({
      name,
      abstractDeadline: abstract.ts,
      paperDeadline: paper.ts,
      notificationDate,
      url: url.url,
      userId: interaction.user.id,
    });

    const embed = conferenceEmbed(conference).setAuthor({ name: 'Conference added' });
    const warning = pastDeadlineWarning(conference);
    if (warning) embed.setFooter({ text: warning }).setColor(EMBED_COLORS.warning);

    return interaction.reply({ embeds: [embed] });
  },

  async edit(interaction) {
    const options = interaction.options;
    const conference = conferenceService.resolve(options.getString('conference'));
    if (!conference) {
      return replyError(interaction, 'Conference not found. Pick one from the suggestions.');
    }

    const zoneInput = options.getString('timezone');
    const zone = zoneInput ?? DEFAULT_DEADLINE_ZONE;
    const changes = {};
    const changed = [];

    const nameInput = options.getString('name');
    if (nameInput !== null) {
      const name = nameInput.trim();
      if (!name) return replyError(interaction, 'The conference name cannot be blank.');
      const clash = conferenceService.getByName(name);
      if (clash && clash.id !== conference.id) {
        return replyError(interaction, `Another conference is already named "${clash.name}".`);
      }
      if (name !== conference.name) {
        changes.name = name;
        changed.push(`Name: "${conference.name}" → "${name}"`);
      }
    }

    const dateFields = [
      { option: 'abstract_deadline', label: 'Abstract deadline' },
      { option: 'paper_deadline', label: 'Paper deadline' },
      { option: 'notification_date', label: 'Notification date', clearable: true },
    ];
    let deadlineGiven = false;
    for (const { option, label, clearable } of dateFields) {
      const input = options.getString(option);
      if (input === null) continue;

      let value;
      if (clearable && /^(none|clear)$/i.test(input.trim())) {
        value = null;
      } else {
        deadlineGiven = true;
        const parsed = parseDeadline(input, zone);
        if (parsed.error) return replyError(interaction, `${label}: ${parsed.error}`);
        value = parsed.ts;
      }
      if (value !== conference[option]) {
        changes[option] = value;
        changed.push(value === null ? `${label} cleared` : `${label} changed`);
      }
    }

    if (zoneInput && !deadlineGiven) {
      return replyError(
        interaction,
        'The `timezone` option applies to deadlines given in the same command. Re-enter the deadline along with it.',
      );
    }

    const urlInput = options.getString('url');
    if (urlInput !== null) {
      const url = parseUrl(urlInput);
      if (url.error) return replyError(interaction, url.error);
      if (url.url !== conference.url) {
        changes.url = url.url;
        changed.push('URL changed');
      }
    }

    if (changed.length === 0) {
      return replyError(
        interaction,
        `Nothing to change for "${conference.name}". Give at least one field with a new value.`,
      );
    }

    const merged = { ...conference, ...changes };
    const orderError = checkDeadlineOrder({
      abstractDeadline: merged.abstract_deadline,
      paperDeadline: merged.paper_deadline,
      notificationDate: merged.notification_date,
    });
    if (orderError) return replyError(interaction, orderError);

    const updated = conferenceService.update(conference.id, changes, interaction.user.id);

    const rearmed = ['abstract_deadline', 'paper_deadline', 'notification_date']
      .some(column => column in changes);
    const embed = conferenceEmbed(updated)
      .setAuthor({ name: 'Conference updated' })
      .setDescription(
        changed.map(line => `- ${line}`).join('\n')
        + (rearmed ? '\nReminders for the changed dates will be sent again as they come due.' : ''),
      );
    const warning = pastDeadlineWarning(updated);
    if (warning) embed.setFooter({ text: warning }).setColor(EMBED_COLORS.warning);

    return interaction.reply({ embeds: [embed] });
  },

  async remove(interaction) {
    const conference = conferenceService.resolve(interaction.options.getString('conference'));
    if (!conference) {
      return replyError(interaction, 'Conference not found. Pick one from the suggestions.');
    }

    const { deletedPapers, keptPapers } = conferenceService.getRemovalImpact(conference.id);
    const titles = papers => joinLinesWithin(papers.map(p => `- "${p.title}"`), 600);

    const lines = [`Remove the conference **${conference.name}**? This cannot be undone.`];
    if (deletedPapers.length + keptPapers.length === 0) {
      lines.push('No papers are submitted to it.');
    }
    if (deletedPapers.length > 0) {
      lines.push(
        `**${deletedPapers.length} paper(s) will be deleted with it**, because they are not submitted anywhere else:`,
        titles(deletedPapers),
      );
    }
    if (keptPapers.length > 0) {
      lines.push(
        `${keptPapers.length} paper(s) will be kept, losing only this submission, because they are also submitted elsewhere:`,
        titles(keptPapers),
      );
    }

    const button = await confirmAction(interaction, {
      prompt: lines.join('\n'),
      confirmLabel: 'Remove conference',
    });
    if (!button) return;

    if (!conferenceService.getById(conference.id)) {
      return button.update({ content: 'That conference was already removed.', components: [] });
    }

    const removed = conferenceService.remove(conference.id);
    await button.update({ content: `Removed **${conference.name}**.`, components: [] });

    const embed = new EmbedBuilder()
      .setTitle('Conference Removed')
      .setColor(EMBED_COLORS.error)
      .setDescription(
        `**${conference.name}** was removed by ${interaction.user}.`
        + (removed.deletedPapers.length > 0
          ? `\n\nPapers deleted with it:\n${titles(removed.deletedPapers)}`
          : '')
        + (removed.keptPapers.length > 0
          ? `\n\nPapers kept (still at another conference):\n${titles(removed.keptPapers)}`
          : ''),
      );
    return interaction.followUp({ embeds: [embed] });
  },

  async autocomplete(interaction) {
    await interaction.respond(conferenceChoices(interaction.options.getFocused()));
  },
};
