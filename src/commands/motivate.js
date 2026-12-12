const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const motivationService = require('../services/motivationService');
const { EMBED_COLORS } = require('../utils/constants');

module.exports = {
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
          opt.setName('text').setDescription('The quote text').setRequired(true))
        .addStringOption(opt =>
          opt.setName('attribution').setDescription('Who said it (optional)')))
    .addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Remove a quote by ID')
        .addIntegerOption(opt =>
          opt.setName('id').setDescription('Quote ID to remove').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('list')
        .setDescription('List all quotes with their IDs')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'random') {
      return this.random(interaction);
    }
    if (sub === 'add') {
      return this.add(interaction);
    }
    if (sub === 'remove') {
      return this.remove(interaction);
    }
    if (sub === 'list') {
      return this.list(interaction);
    }
  },

  async random(interaction) {
    const quote = motivationService.getRandomQuote();
    if (!quote) {
      return interaction.reply({ content: 'No quotes found. Add some with `/motivate add`!', ephemeral: true });
    }
    const embed = motivationService.buildMotivationEmbed(quote);
    return interaction.reply({ embeds: [embed] });
  },

  async add(interaction) {
    const text = interaction.options.getString('text');
    const attribution = interaction.options.getString('attribution');
    const quote = motivationService.addQuote(text, attribution);
    const embed = new EmbedBuilder()
      .setTitle('Quote Added')
      .setDescription(`*"${quote.text}"*${quote.attribution ? ` — ${quote.attribution}` : ''}`)
      .setFooter({ text: `ID: ${quote.id}` })
      .setColor(EMBED_COLORS.success);
    return interaction.reply({ embeds: [embed] });
  },

  async remove(interaction) {
    const id = interaction.options.getInteger('id');
    const quote = motivationService.removeQuote(id);
    if (!quote) {
      return interaction.reply({ content: `No quote found with ID ${id}.`, ephemeral: true });
    }
    return interaction.reply({ content: `Removed quote #${id}: "${quote.text}"` });
  },

  async list(interaction) {
    const quotes = motivationService.listQuotes();
    if (quotes.length === 0) {
      return interaction.reply({ content: 'No quotes in the database.', ephemeral: true });
    }

    const pages = [];
    const perPage = 10;
    for (let i = 0; i < quotes.length; i += perPage) {
      const chunk = quotes.slice(i, i + perPage);
      const lines = chunk.map(q => {
        const attr = q.attribution ? ` — ${q.attribution}` : '';
        return `**${q.id}.** "${q.text}"${attr}`;
      });
      const embed = new EmbedBuilder()
        .setTitle('Motivational Quotes')
        .setDescription(lines.join('\n\n'))
        .setColor(EMBED_COLORS.motivation)
        .setFooter({ text: `Page ${Math.floor(i / perPage) + 1}/${Math.ceil(quotes.length / perPage)} | ${quotes.length} quotes total` });
      pages.push(embed);
    }

    return interaction.reply({ embeds: [pages[0]] });
  },
};
