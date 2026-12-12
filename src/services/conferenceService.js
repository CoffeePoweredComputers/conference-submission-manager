const db = require('../db/connection');
const { nowSeconds } = require('../utils/formatters');

// Which reminders to re-arm when a given column changes.
const REMINDER_TYPE_FOR_COLUMN = {
  abstract_deadline: 'abstract',
  paper_deadline: 'paper',
  notification_date: 'notification',
};

const EDITABLE_COLUMNS = ['name', 'abstract_deadline', 'paper_deadline', 'notification_date', 'url'];

const conferenceService = {
  /** Deadlines are unix seconds. */
  create({ name, abstractDeadline, paperDeadline, notificationDate, url, userId }) {
    const result = db.prepare(`
      INSERT INTO conferences
        (name, abstract_deadline, paper_deadline, notification_date, url, updated_at, updated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, abstractDeadline, paperDeadline, notificationDate ?? null, url, nowSeconds(), userId ?? null);
    return this.getById(result.lastInsertRowid);
  },

  getById(id) {
    return db.prepare('SELECT * FROM conferences WHERE id = ?').get(id);
  },

  getByName(name) {
    return db.prepare('SELECT * FROM conferences WHERE name = ? COLLATE NOCASE').get(name);
  },

  /**
   * Resolve a command option: autocomplete sends the id, but a user who
   * does not pick a suggestion sends whatever they typed.
   */
  resolve(value) {
    const text = String(value ?? '').trim();
    if (!text) return undefined;
    if (/^\d{1,15}$/.test(text)) {
      const byId = this.getById(Number(text));
      if (byId) return byId;
    }
    return this.getByName(text);
  },

  /** filter: 'upcoming' (paper deadline not yet passed), 'past' or 'all'. */
  list(filter = 'all', now = nowSeconds()) {
    if (filter === 'upcoming') {
      return db.prepare(
        'SELECT * FROM conferences WHERE paper_deadline >= ? ORDER BY abstract_deadline ASC, name ASC'
      ).all(now);
    }
    if (filter === 'past') {
      return db.prepare(
        'SELECT * FROM conferences WHERE paper_deadline < ? ORDER BY paper_deadline DESC, name ASC'
      ).all(now);
    }
    return db.prepare('SELECT * FROM conferences ORDER BY abstract_deadline ASC, name ASC').all();
  },

  search(query, limit = 25) {
    return db.prepare(`
      SELECT id, name FROM conferences
      WHERE name LIKE ?
      ORDER BY paper_deadline DESC
      LIMIT ?
    `).all(`%${query}%`, limit);
  },

  /**
   * Apply changes ({ column: value }) and record who made them. Reminders
   * already sent for a deadline that moved are forgotten so they fire again.
   */
  update(id, changes, userId) {
    const columns = Object.keys(changes).filter(c => EDITABLE_COLUMNS.includes(c));
    if (columns.length === 0) return this.getById(id);

    const run = db.transaction(() => {
      const before = this.getById(id);
      const assignments = columns.map(c => `${c} = ?`).join(', ');
      db.prepare(`UPDATE conferences SET ${assignments}, updated_at = ?, updated_by = ? WHERE id = ?`)
        .run(...columns.map(c => changes[c]), nowSeconds(), userId ?? null, id);

      for (const column of columns) {
        const type = REMINDER_TYPE_FOR_COLUMN[column];
        if (type && before[column] !== changes[column]) {
          db.prepare('DELETE FROM sent_reminders WHERE conference_id = ? AND deadline_type = ?')
            .run(id, type);
        }
      }
    });
    run();
    return this.getById(id);
  },

  /** What removing a conference would take with it. */
  getRemovalImpact(id) {
    const papers = db.prepare(`
      SELECT p.id, p.title,
        (SELECT COUNT(*) FROM submissions other WHERE other.paper_id = p.id) AS submission_count
      FROM submissions s
      JOIN papers p ON p.id = s.paper_id
      WHERE s.conference_id = ?
      ORDER BY p.title ASC
    `).all(id);
    return {
      // Papers submitted only here: removed along with the conference.
      deletedPapers: papers.filter(p => p.submission_count === 1),
      // Papers also at another conference: only this submission is removed.
      keptPapers: papers.filter(p => p.submission_count > 1),
    };
  },

  /** Remove a conference, its submissions and reminders, and papers left with no submission. */
  remove(id) {
    const run = db.transaction(() => {
      const impact = this.getRemovalImpact(id);
      // submissions and sent_reminders go with it (ON DELETE CASCADE).
      db.prepare('DELETE FROM conferences WHERE id = ?').run(id);
      for (const paper of impact.deletedPapers) {
        db.prepare('DELETE FROM papers WHERE id = ?').run(paper.id);
      }
      return impact;
    });
    return run();
  },
};

module.exports = conferenceService;
