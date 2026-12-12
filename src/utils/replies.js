const { MessageFlags } = require('discord.js');

/** An error only the caller sees. */
function replyError(interaction, content) {
  return interaction.reply({ content, flags: MessageFlags.Ephemeral });
}

module.exports = { replyError };
