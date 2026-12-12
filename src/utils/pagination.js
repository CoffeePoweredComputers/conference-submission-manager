const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags,
} = require('discord.js');
const { truncate } = require('./formatters');

// Discord's embed limits: 6000 characters across an embed, 25 fields,
// 256 per field name, 1024 per field value, 4096 per description. Pages
// stay well inside them.
const FIELD_NAME_LIMIT = 256;
const FIELD_VALUE_LIMIT = 1024;
const PAGE_CHAR_BUDGET = 5000;
const PAGE_FIELD_LIMIT = 8;
const PAGE_DESCRIPTION_BUDGET = 3500;
const PAGINATION_TIMEOUT_MS = 10 * 60 * 1000;

function withPageFooters(pages, footerNote) {
  pages.forEach((embed, i) => {
    const parts = [];
    if (pages.length > 1) parts.push(`Page ${i + 1}/${pages.length}`);
    if (footerNote) parts.push(footerNote);
    if (parts.length > 0) embed.setFooter({ text: parts.join(' | ') });
  });
  return pages;
}

/** Split fields over as many copies of baseEmbed as it takes. */
function buildFieldPages(baseEmbed, fields, { footerNote } = {}) {
  const baseLength = (baseEmbed.data.title?.length || 0) + (baseEmbed.data.description?.length || 0);
  const pages = [];
  let current = null;
  let currentLength = 0;

  for (const raw of fields) {
    const field = {
      ...raw,
      name: truncate(raw.name, FIELD_NAME_LIMIT),
      value: truncate(raw.value, FIELD_VALUE_LIMIT),
    };
    const fieldLength = field.name.length + field.value.length;
    const full = current && (
      current.data.fields.length >= PAGE_FIELD_LIMIT
      || currentLength + fieldLength > PAGE_CHAR_BUDGET
    );
    if (!current || full) {
      current = EmbedBuilder.from(baseEmbed).setFields();
      currentLength = baseLength;
      pages.push(current);
    }
    current.addFields(field);
    currentLength += fieldLength;
  }

  if (pages.length === 0) pages.push(EmbedBuilder.from(baseEmbed));
  return withPageFooters(pages, footerNote);
}

/** Split text blocks over the descriptions of as many copies of baseEmbed as it takes. */
function buildDescriptionPages(baseEmbed, blocks, { separator = '\n\n', footerNote } = {}) {
  const chunks = [];
  let current = [];
  let currentLength = 0;

  for (const raw of blocks) {
    const block = truncate(raw, PAGE_DESCRIPTION_BUDGET);
    if (current.length > 0 && currentLength + separator.length + block.length > PAGE_DESCRIPTION_BUDGET) {
      chunks.push(current);
      current = [];
      currentLength = 0;
    }
    current.push(block);
    currentLength += block.length + separator.length;
  }
  if (current.length > 0) chunks.push(current);

  const pages = chunks.map(chunk => EmbedBuilder.from(baseEmbed).setDescription(chunk.join(separator)));
  if (pages.length === 0) pages.push(EmbedBuilder.from(baseEmbed));
  return withPageFooters(pages, footerNote);
}

function navigationRow(index, total, disabled = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('page:prev')
      .setLabel('Previous')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(disabled || index === 0),
    new ButtonBuilder()
      .setCustomId('page:next')
      .setLabel('Next')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(disabled || index === total - 1),
  );
}

/**
 * Reply with one page at a time. With more than one page, Previous/Next
 * buttons work for the person who ran the command until the timeout, after
 * which they are disabled.
 */
async function sendPaginated(interaction, pages, { ephemeral = false } = {}) {
  const flags = ephemeral ? MessageFlags.Ephemeral : undefined;

  if (pages.length <= 1) {
    return interaction.reply({ embeds: [pages[0]], flags });
  }

  let index = 0;
  const response = await interaction.reply({
    embeds: [pages[0]],
    components: [navigationRow(0, pages.length)],
    flags,
    withResponse: true,
  });

  const collector = response.resource.message.createMessageComponentCollector({
    time: PAGINATION_TIMEOUT_MS,
  });

  collector.on('collect', async (button) => {
    try {
      if (button.user.id !== interaction.user.id) {
        await button.reply({
          content: 'Only the person who ran this command can turn its pages. Run it yourself to browse.',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      index += button.customId === 'page:next' ? 1 : -1;
      index = Math.max(0, Math.min(pages.length - 1, index));
      await button.update({
        embeds: [pages[index]],
        components: [navigationRow(index, pages.length)],
      });
    } catch (error) {
      console.error('Pagination button error:', error);
    }
  });

  collector.on('end', () => {
    interaction.editReply({ components: [navigationRow(index, pages.length, true)] })
      .catch(() => {}); // the message may be gone or the token expired
  });
}

module.exports = { buildFieldPages, buildDescriptionPages, sendPaginated };
