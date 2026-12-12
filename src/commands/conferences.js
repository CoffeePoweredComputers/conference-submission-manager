const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const conferenceService = require('../services/conferenceService');
const paperService = require('../services/paperService');
const { conferenceEmbed, conferenceOverviewField, paperLine } = require('../utils/embeds');
const { EMBED_COLORS, LIMITS } = require('../utils/constants');
const { buildFieldPages, buildDescriptionPages, sendPaginated } = require('../utils/pagination');
const { conferenceChoices } = require('../utils/autocomplete');
const { replyError } = require('../utils/replies');

const FILTERS = {
  upcoming: { title: 'Upcoming Conferences', empty: 'No upcoming conferences. Try `/conferences show:Past` or `show:All`.' },
  past: { title: 'Past Conferences', empty: 'No past conferences.' },
  all: { title: 'All Conferences', empty: 'No conferences registered yet. Someone with Manage Server can add one with `/conference add`.' },
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('conferences')
    .setDescription('List conferences with their papers, or view one conference')
    .addStringOption(opt =>
      opt.setName('show')
        .setDescription('Which conferences to list (default: upcoming)')
        .addChoices(
          { name: 'Upcoming - paper deadline not passed', value: 'upcoming' },
          { name: 'Past', value: 'past' },
          { name: 'All', value: 'all' },
        ))
    .addStringOption(opt =>
      opt.setName('conference')
        .setDescription('View just this conference in full')
        .setAutocomplete(true).setMaxLength(LIMITS.conferenceName)),

  async execute(interaction) {
    const conferenceInput = interaction.options.getString('conference');
    if (conferenceInput) return this.view(interaction, conferenceInput);

    const filter = interaction.options.getString('show') ?? 'upcoming';
    const conferences = conferenceService.list(filter);
    if (conferences.length === 0) return replyError(interaction, FILTERS[filter].empty);

    const fields = conferences.map(conference =>
      conferenceOverviewField(conference, paperService.getSubmissionsForConference(conference.id)));

    const baseEmbed = new EmbedBuilder()
      .setTitle(FILTERS[filter].title)
      .setColor(EMBED_COLORS.conference);

    const footerNote = `${conferences.length} conference${conferences.length !== 1 ? 's' : ''}`;
    return sendPaginated(interaction, buildFieldPages(baseEmbed, fields, { footerNote }));
  },

  async view(interaction, conferenceInput) {
    const conference = conferenceService.resolve(conferenceInput);
    if (!conference) {
      return replyError(interaction, 'Conference not found. Pick one from the suggestions.');
    }

    const submissions = paperService.getSubmissionsForConference(conference.id);
    const blocks = submissions.length === 0
      ? ['*No papers yet. Add one with `/paper add`.*']
      : [`**Papers (${submissions.length})**`, ...submissions.map(sub => `- ${paperLine(sub)}`)];

    const pages = buildDescriptionPages(conferenceEmbed(conference), blocks, { separator: '\n' });
    return sendPaginated(interaction, pages);
  },

  async autocomplete(interaction) {
    await interaction.respond(conferenceChoices(interaction.options.getFocused()));
  },
};
