const path = require('path');
require('dotenv').config();

module.exports = {
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.DISCORD_CLIENT_ID,
  guildId: process.env.DISCORD_GUILD_ID,
  reminderChannelId: process.env.REMINDER_CHANNEL_ID,
  // Optional override, mainly for testing against a copy of the database.
  dbPath: process.env.DB_PATH || path.join(__dirname, '..', 'conference-manager.db'),
};
