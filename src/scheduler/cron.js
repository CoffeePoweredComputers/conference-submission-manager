const cron = require('node-cron');
const reminderService = require('../services/reminderService');
const motivationService = require('../services/motivationService');
const config = require('../config');
const { REMINDER_CRON, REMINDER_TIMEZONE } = require('../utils/constants');

let running = false;

/**
 * Send every reminder that is due. Safe to call at any time: a reminder is
 * recorded once sent, so running again sends nothing twice, and a reminder
 * that fails to send is retried on the next run without holding up the rest.
 */
async function runReminderCheck(client) {
  if (running) return;
  running = true;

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

    for (const reminder of reminderService.getDueReminders()) {
      const summary = reminder.deadlines
        .map(d => `${d.type} (${d.threshold}d)`)
        .join(' + ');

      try {
        const quote = motivationService.getRandomQuote();
        const footer = quote ? motivationService.formatQuoteFooter(quote) : null;
        await channel.send(reminderService.buildReminderMessage(reminder, undefined, footer));

        for (const d of reminder.deadlines) {
          reminderService.markSent(reminder.conference.id, d.type, d.threshold);
        }
        console.log(`Sent reminder for ${reminder.conference.name}: ${summary}`);
      } catch (err) {
        console.error(`Failed to send reminder for ${reminder.conference.name}: ${summary}`, err);
      }
    }
  } catch (err) {
    console.error('Error in deadline reminder check:', err);
  } finally {
    running = false;
  }
}

function startCron(client) {
  cron.schedule(REMINDER_CRON, () => runReminderCheck(client), { timezone: REMINDER_TIMEZONE });
  console.log(`Cron scheduler started (${REMINDER_CRON}, ${REMINDER_TIMEZONE})`);

  // Catch up on anything that came due while the bot was offline.
  runReminderCheck(client);
}

module.exports = { startCron, runReminderCheck };
