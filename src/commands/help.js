const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { EMBED_COLORS, MAX_AUTHORS } = require('../utils/constants');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show how to use the Conference Submission Manager'),

  async execute(interaction) {
    const reminderChannel = config.reminderChannelId
      ? `<#${config.reminderChannelId}>`
      : 'the reminder channel (not configured yet)';

    const embed = new EmbedBuilder()
      .setTitle('Conference Submission Manager')
      .setColor(EMBED_COLORS.conference)
      .setDescription('Track paper submissions across conferences.')
      .addFields(
        {
          name: '\u{1F4C5} Conferences',
          value: [
            '`/conferences` — List conferences with their papers. `show:` upcoming (default), past or all; `conference:` to view one in full',
            '`/deadlines` — Upcoming deadlines and how many papers are still to submit',
            '`/conference add` — Register a conference (name, deadlines, URL) *',
            '`/conference edit` — Change a conference\'s name, deadlines or URL *',
            '`/conference remove` — Remove a conference and its submissions, after confirming *',
          ].join('\n'),
        },
        {
          name: '\u{1F4C4} Papers',
          value: [
            `\`/paper add\` — Add a paper to a conference with 1–${MAX_AUTHORS} authors`,
            '`/paper status` — Set the status: in prep → abstract submitted → paper submitted → accepted / rejected → camera ready, or withdrawn',
            '`/paper edit` — Change the title, add or remove an author, set the status, or move it to another conference',
            '`/paper resubmit` — Also submit an existing paper to another conference',
            '`/paper remove` — Remove a paper, or only one of its submissions, after confirming',
            '`/student` — All papers for you, or for the student you pick',
            'Anyone can add a paper. Changing or removing one is for its authors and members with Manage Server.',
          ].join('\n'),
        },
        {
          name: '\u{1F4C6} Entering deadlines',
          value: [
            'Type `YYYY-MM-DD`, or `YYYY-MM-DD HH:MM` for a specific time.',
            'A date alone means 23:59 Anywhere on Earth (UTC-12). Pick another zone with the `timezone` option.',
            'Deadlines are shown in your own time zone.',
          ].join('\n'),
        },
        {
          name: '\u{1F514} Reminders',
          value: [
            `Posted in ${reminderChannel} at 9:00 AM US Eastern, and whenever the bot comes back online.`,
            'Abstract and paper deadlines: 7, 3 and 1 day(s) before, and on the last day. Authors of papers not yet submitted are pinged.',
            'Decisions: on the notification date, pinging authors of submitted papers.',
            'Updating a paper\'s status stops its reminders.',
          ].join('\n'),
        },
        {
          name: '\u{2728} Motivation',
          value: [
            '`/motivate random` — A random quote',
            '`/motivate add` — Add a quote to the pool',
            '`/motivate list` — Browse all quotes with their IDs',
            '`/motivate remove` — Remove a quote by ID, after confirming *',
          ].join('\n'),
        },
      )
      .setFooter({ text: '* Requires the Manage Server permission.' });

    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
