const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');

const CONFIRM_TIMEOUT_MS = 60 * 1000;

function confirmRow(confirmLabel, disabled = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('confirm:yes')
      .setLabel(confirmLabel)
      .setStyle(ButtonStyle.Danger)
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId('confirm:no')
      .setLabel('Cancel')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(disabled),
  );
}

/**
 * Ask the caller to confirm a destructive action, in an ephemeral reply
 * with Confirm/Cancel buttons that only they can use.
 *
 * Resolves to the button interaction if they confirmed; the caller must
 * then answer it (button.update). Resolves to null if they cancelled or
 * let it time out, in which case the prompt has already been updated.
 */
async function confirmAction(interaction, { prompt, confirmLabel = 'Confirm' }) {
  const response = await interaction.reply({
    content: `${prompt}\n\n-# This prompt expires in 60 seconds.`,
    components: [confirmRow(confirmLabel)],
    flags: MessageFlags.Ephemeral,
    withResponse: true,
  });

  let button;
  try {
    button = await response.resource.message.awaitMessageComponent({
      filter: i => i.user.id === interaction.user.id,
      time: CONFIRM_TIMEOUT_MS,
    });
  } catch {
    await interaction.editReply({
      content: `${prompt}\n\n**Timed out. Nothing was changed.**`,
      components: [confirmRow(confirmLabel, true)],
    }).catch(() => {});
    return null;
  }

  if (button.customId !== 'confirm:yes') {
    await button.update({ content: 'Cancelled. Nothing was changed.', components: [] });
    return null;
  }
  return button;
}

module.exports = { confirmAction };
