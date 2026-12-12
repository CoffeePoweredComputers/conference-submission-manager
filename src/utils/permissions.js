const { MessageFlags, PermissionFlagsBits } = require('discord.js');
const paperService = require('../services/paperService');

function canManageServer(interaction) {
  return interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
}

/** Replies with an error and returns false unless the caller has Manage Server. */
async function requireManageServer(interaction, action) {
  if (canManageServer(interaction)) return true;
  await interaction.reply({
    content: `You need the **Manage Server** permission to ${action}.`,
    flags: MessageFlags.Ephemeral,
  });
  return false;
}

/** Replies with an error and returns false unless the caller is an author of the paper or has Manage Server. */
async function requirePaperAccess(interaction, paper, action) {
  if (canManageServer(interaction) || paperService.isAuthor(paper.id, interaction.user.id)) return true;
  await interaction.reply({
    content: `Only the authors of "${paper.title}" or members with **Manage Server** can ${action}.`,
    flags: MessageFlags.Ephemeral,
  });
  return false;
}

module.exports = { canManageServer, requireManageServer, requirePaperAccess };
