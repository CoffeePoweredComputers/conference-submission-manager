const db = require('../db/connection');

const conferenceService = {
  create({ name, abstractDeadline, paperDeadline, notificationDate, url }) {
    const stmt = db.prepare(`
      INSERT INTO conferences (name, abstract_deadline, paper_deadline, notification_date, url)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(name, abstractDeadline, paperDeadline, notificationDate || null, url);
    return this.getById(result.lastInsertRowid);
  },

  getById(id) {
    return db.prepare('SELECT * FROM conferences WHERE id = ?').get(id);
  },

  getByName(name) {
    return db.prepare('SELECT * FROM conferences WHERE name = ? COLLATE NOCASE').get(name);
  },

  getAll() {
    return db.prepare('SELECT * FROM conferences ORDER BY abstract_deadline ASC').all();
  },

  getUpcoming() {
    return db.prepare(`
      SELECT * FROM conferences
      WHERE paper_deadline >= date('now')
      ORDER BY abstract_deadline ASC
    `).all();
  },

  search(query) {
    return db.prepare(`
      SELECT name FROM conferences
      WHERE name LIKE ?
      ORDER BY abstract_deadline ASC
      LIMIT 25
    `).all(`%${query}%`);
  },
};

module.exports = conferenceService;
