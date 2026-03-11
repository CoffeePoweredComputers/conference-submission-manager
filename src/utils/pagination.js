const { EmbedBuilder } = require('discord.js');

const EMBED_CHAR_LIMIT = 6000;
const FIELD_VALUE_LIMIT = 1024;

function paginateEmbeds(baseEmbed, fields) {
  const embeds = [];
  let current = EmbedBuilder.from(baseEmbed);
  let currentLength = (baseEmbed.data.title?.length || 0)
    + (baseEmbed.data.description?.length || 0);

  for (const field of fields) {
    const fieldLength = (field.name?.length || 0) + (field.value?.length || 0);

    if (currentLength + fieldLength > EMBED_CHAR_LIMIT && current.data.fields?.length > 0) {
      embeds.push(current);
      current = new EmbedBuilder().setColor(baseEmbed.data.color);
      currentLength = 0;
    }

    current.addFields(field);
    currentLength += fieldLength;
  }

  if (current.data.fields?.length > 0 || embeds.length === 0) {
    embeds.push(current);
  }

  if (embeds.length > 1) {
    embeds.forEach((embed, i) => {
      embed.setFooter({ text: `Page ${i + 1}/${embeds.length}` });
    });
  }

  return embeds;
}

function truncateFieldValue(text) {
  if (text.length <= FIELD_VALUE_LIMIT) return text;
  return text.slice(0, FIELD_VALUE_LIMIT - 3) + '...';
}

module.exports = { paginateEmbeds, truncateFieldValue };
