const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const motivationService = require('../services/motivationService');
const { EMBED_COLORS, LIMITS } = require('../utils/constants');
const { truncate } = require('../utils/formatters');
const { buildDescriptionPages, sendPaginated } = require('../utils/pagination');
const { requireManageServer } = require('../utils/permissions');
const { confirmAction } = require('../utils/confirm');
const { replyError } = require('../utils/replies');

function quoteLine(quote) {
  return `"${quote.text}"${quote.attribution ? ` — ${quote.attribution}` : ''}`;
}

module.exports = {
  // No setDefaultMemberPermissions here: Discord applies it to the whole
  // command, which would hide random/add/list from everyone else. `remove`
  // checks for Manage Server in its handler instead.
  data: new SlashCommandBuilder()
    .setName('motivate')
    .setDescription('Get a motivational quote for your writing journey')
    .addSubcommand(sub =>
      sub.setName('random')
        .setDescription('Display a random motivational quote'))
    .addSubcommand(sub =>
      sub.setName('add')
        .setDescription('Add a custom quote to the pool')
        .addStringOption(opt =>
          opt.setName('text').setDescription('The quote text').setRequired(true)
            .setMaxLength(LIMITS.quoteText))
        .addStringOption(opt =>
          opt.setName('attribution').setDescription('Who said it (optional)')
            .setMaxLength(LIMITS.quoteAttribution)))
    .addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Remove a quote by ID (Manage Server)')
        .addIntegerOption(opt =>
          opt.setName('id').setDescription('Quote ID, from /motivate list').setRequired(true)
            .setMinValue(1)))
    .addSubcommand(sub =>
      sub.setName('list')
        .setDescription('List all quotes with their IDs')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'random') return this.random(interaction);
    if (sub === 'add') return this.add(interaction);
    if (sub === 'remove') return this.remove(interaction);
    if (sub === 'list') return this.list(interaction);
  },

  async random(interaction) {
    const quote = motivationService.getRandomQuote();
    if (!quote) {
      return replyError(interaction, 'No quotes found. Add some with `/motivate add`!');
    }
    return interaction.reply({ embeds: [motivationService.buildMotivationEmbed(quote)] });
  },

  async add(interaction) {
    const text = interaction.options.getString('text').trim();
    const attribution = interaction.options.getString('attribution')?.trim();
    if (!text) return replyError(interaction, 'The quote text cannot be blank.');

    const quote = motivationService.addQuote(text, attribution);
    const embed = new EmbedBuilder()
      .setTitle('Quote Added')
      .setDescription(`*"${quote.text}"*${quote.attribution ? ` — ${quote.attribution}` : ''}`)
      .setFooter({ text: `ID: ${quote.id}` })
      .setColor(EMBED_COLORS.success);
    return interaction.reply({ embeds: [embed] });
  },

  async remove(interaction) {
    if (!await requireManageServer(interaction, 'remove quotes')) return;

    const id = interaction.options.getInteger('id');
    const quote = motivationService.getQuote(id);
    if (!quote) {
      return replyError(interaction, `No quote found with ID ${id}. See \`/motivate list\` for the IDs.`);
    }

    const button = await confirmAction(interaction, {
      prompt: `Remove quote #${id}? This cannot be undone.\n> ${truncate(quoteLine(quote), 1500)}`,
      confirmLabel: 'Remove quote',
    });
    if (!button) return;

    if (!motivationService.removeQuote(id)) {
      return button.update({ content: `Quote #${id} was already removed.`, components: [] });
    }
    return button.update({ content: `Removed quote #${id}.`, components: [] });
  },

  async list(interaction) {
    const quotes = motivationService.listQuotes();
    if (quotes.length === 0) {
      return replyError(interaction, 'No quotes yet. Add some with `/motivate add`!');
    }

    const baseEmbed = new EmbedBuilder()
      .setTitle('Motivational Quotes')
      .setColor(EMBED_COLORS.motivation);
    const blocks = quotes.map(q => `**${q.id}.** ${quoteLine(q)}`);
    const pages = buildDescriptionPages(baseEmbed, blocks, { footerNote: `${quotes.length} quotes total` });

    return sendPaginated(interaction, pages, { ephemeral: true });
  },
};
