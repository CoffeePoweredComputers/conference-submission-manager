const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { EMBED_COLORS } = require('../utils/constants');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show how to use the Conference Submission Manager'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle('Conference Submission Manager')
      .setColor(EMBED_COLORS.conference)
      .setDescription('Track paper submissions across conferences. Here are all available commands:')
      .addFields(
        {
          name: '\u{1F4C5} Conferences',
          value: [
            '`/conference add` — Register a new conference (name, deadlines, URL)',
            '`/conference view` — View a conference and its papers',
            '`/conferences` — List all conferences with papers and statuses',
          ].join('\n'),
        },
        {
          name: '\u{1F4C4} Papers',
          value: [
            '`/paper add` — Add a paper to a conference (up to 5 authors)',
            '`/paper status` — Update status: in prep \u2192 abstract submitted \u2192 paper submitted',
            '`/paper resubmit` — Link an existing paper to a new conference',
            '`/paper remove` — Remove a paper (optionally from just one conference)',
          ].join('\n'),
        },
        {
          name: '\u{1F4CA} Views',
          value: [
            '`/student` — See all papers for a specific student',
            '`/deadlines` — Upcoming deadlines with prep counts',
          ].join('\n'),
        },
        {
          name: '\u{1F514} Reminders',
          value: 'Automatic reminders post to this channel at 7, 3, and 1 day(s) before each deadline, tagging authors with papers still in prep.',
        },
      );

    return interaction.reply({ embeds: [embed] });
  },
};
