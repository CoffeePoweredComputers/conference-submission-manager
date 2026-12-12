const db = require('../db/connection');
const { EmbedBuilder } = require('discord.js');
const { EMBED_COLORS } = require('../utils/constants');

const motivationService = {
  getRandomQuote() {
    return db.prepare('SELECT * FROM motivational_quotes ORDER BY RANDOM() LIMIT 1').get();
  },

  addQuote(text, attribution) {
    const result = db.prepare(
      'INSERT INTO motivational_quotes (text, attribution) VALUES (?, ?)'
    ).run(text, attribution || null);
    return db.prepare('SELECT * FROM motivational_quotes WHERE id = ?').get(result.lastInsertRowid);
  },

  getQuote(id) {
    return db.prepare('SELECT * FROM motivational_quotes WHERE id = ?').get(id);
  },

  removeQuote(id) {
    const quote = this.getQuote(id);
    if (!quote) return null;
    db.prepare('DELETE FROM motivational_quotes WHERE id = ?').run(id);
    return quote;
  },

  listQuotes() {
    return db.prepare('SELECT * FROM motivational_quotes ORDER BY id').all();
  },

  buildMotivationEmbed(quote) {
    const attribution = quote.attribution ? ` — ${quote.attribution}` : '';
    return new EmbedBuilder()
      .setDescription(`*"${quote.text}"*${attribution}`)
      .setColor(EMBED_COLORS.motivation);
  },

  formatQuoteFooter(quote) {
    const attribution = quote.attribution ? ` — ${quote.attribution}` : '';
    return `"${quote.text}"${attribution}`;
  },
};

module.exports = motivationService;
