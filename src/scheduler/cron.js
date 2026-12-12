const cron = require('node-cron');
const reminderService = require('../services/reminderService');
const motivationService = require('../services/motivationService');
const config = require('../config');

function startCron(client) {
  // Run daily at 9:00 AM
  cron.schedule('0 9 * * *', async () => {
    try {
      console.log('Running deadline reminder check...');

      const channelId = config.reminderChannelId;
      if (!channelId) {
        console.warn('REMINDER_CHANNEL_ID not set, skipping reminders.');
        return;
      }

      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (!channel) {
        console.error(`Could not fetch reminder channel ${channelId}`);
        return;
      }

      const reminders = reminderService.getDueReminders();

      for (const reminder of reminders) {
        const embed = reminderService.buildReminderEmbed(reminder);
        const quote = motivationService.getRandomQuote();
        if (quote) {
          embed.setFooter({ text: motivationService.formatQuoteFooter(quote) });
        }
        await channel.send({ embeds: [embed] });
        reminderService.markSent(reminder.conference.id, reminder.deadlineType, reminder.threshold);
        console.log(`Sent ${reminder.threshold}-day ${reminder.deadlineType} reminder for ${reminder.conference.name}`);
      }
    } catch (err) {
      console.error('Error in deadline reminder cron:', err);
    }
  });

  console.log('Cron scheduler started (daily at 9:00 AM)');
}

module.exports = { startCron };
