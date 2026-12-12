const db = require('../db/connection');
const { nowSeconds } = require('../utils/formatters');

function touchPaper(paperId, userId) {
  db.prepare('UPDATE papers SET updated_at = ?, updated_by = ? WHERE id = ?')
    .run(nowSeconds(), userId ?? null, paperId);
}

const paperService = {
  create({ title, conferenceId, authorIds, userId }) {
    const run = db.transaction(() => {
      const now = nowSeconds();
      const { lastInsertRowid: paperId } = db.prepare(
        'INSERT INTO papers (title, updated_at, updated_by) VALUES (?, ?, ?)'
      ).run(title, now, userId ?? null);
      for (const authorId of authorIds) {
        db.prepare('INSERT INTO paper_authors (paper_id, user_id) VALUES (?, ?)').run(paperId, authorId);
      }
      db.prepare(
        'INSERT INTO submissions (paper_id, conference_id, updated_at, updated_by) VALUES (?, ?, ?, ?)'
      ).run(paperId, conferenceId, now, userId ?? null);
      return paperId;
    });
    return this.getById(run());
  },

  getById(id) {
    return db.prepare('SELECT * FROM papers WHERE id = ?').get(id);
  },

  getByTitle(title) {
    return db.prepare('SELECT * FROM papers WHERE title = ? COLLATE NOCASE').get(title);
  },

  /** Resolve a command option: an id from autocomplete, or a typed title. */
  resolve(value) {
    const text = String(value ?? '').trim();
    if (!text) return undefined;
    if (/^\d{1,15}$/.test(text)) {
      const byId = this.getById(Number(text));
      if (byId) return byId;
    }
    return this.getByTitle(text);
  },

  getAuthors(paperId) {
    return db.prepare('SELECT user_id FROM paper_authors WHERE paper_id = ? ORDER BY rowid')
      .all(paperId)
      .map(r => r.user_id);
  },

  isAuthor(paperId, userId) {
    return !!db.prepare('SELECT 1 FROM paper_authors WHERE paper_id = ? AND user_id = ?')
      .get(paperId, userId);
  },

  getSubmission(paperId, conferenceId) {
    return db.prepare(
      'SELECT * FROM submissions WHERE paper_id = ? AND conference_id = ?'
    ).get(paperId, conferenceId);
  },

  getSubmissionsForPaper(paperId) {
    return db.prepare(`
      SELECT s.*, c.name AS conference_name, c.abstract_deadline, c.paper_deadline
      FROM submissions s
      JOIN conferences c ON c.id = s.conference_id
      WHERE s.paper_id = ?
      ORDER BY c.paper_deadline ASC
    `).all(paperId);
  },

  getSubmissionsForConference(conferenceId) {
    return db.prepare(`
      SELECT s.*, p.title AS paper_title
      FROM submissions s
      JOIN papers p ON p.id = s.paper_id
      WHERE s.conference_id = ?
      ORDER BY p.title ASC
    `).all(conferenceId).map(sub => {
      sub.authors = this.getAuthors(sub.paper_id);
      return sub;
    });
  },

  updateStatus(submissionId, newStatus, userId) {
    const submittedAt = newStatus === 'paper_submitted' ? ", submitted_at = datetime('now')" : '';
    db.prepare(
      `UPDATE submissions SET status = ?, updated_at = ?, updated_by = ?${submittedAt} WHERE id = ?`
    ).run(newStatus, nowSeconds(), userId ?? null, submissionId);
  },

  rename(paperId, title, userId) {
    db.prepare('UPDATE papers SET title = ? WHERE id = ?').run(title, paperId);
    touchPaper(paperId, userId);
  },

  addAuthor(paperId, authorId, userId) {
    db.prepare('INSERT OR IGNORE INTO paper_authors (paper_id, user_id) VALUES (?, ?)')
      .run(paperId, authorId);
    touchPaper(paperId, userId);
  },

  removeAuthor(paperId, authorId, userId) {
    db.prepare('DELETE FROM paper_authors WHERE paper_id = ? AND user_id = ?')
      .run(paperId, authorId);
    touchPaper(paperId, userId);
  },

  /** Point an existing submission at a different conference, keeping its status. */
  moveSubmission(submissionId, conferenceId, userId) {
    db.prepare('UPDATE submissions SET conference_id = ?, updated_at = ?, updated_by = ? WHERE id = ?')
      .run(conferenceId, nowSeconds(), userId ?? null, submissionId);
  },

  /**
   * Apply an edit as one unit. Every part is optional:
   * { title, addAuthorId, removeAuthorId, submissionId, status, conferenceId }
   * where status and conferenceId (a move) apply to submissionId.
   */
  edit(paperId, changes, userId) {
    const run = db.transaction(() => {
      if (changes.title != null) this.rename(paperId, changes.title, userId);
      if (changes.addAuthorId) this.addAuthor(paperId, changes.addAuthorId, userId);
      if (changes.removeAuthorId) this.removeAuthor(paperId, changes.removeAuthorId, userId);
      if (changes.conferenceId) this.moveSubmission(changes.submissionId, changes.conferenceId, userId);
      if (changes.status) this.updateStatus(changes.submissionId, changes.status, userId);
    });
    run();
  },

  /**
   * Remove a paper's submission to one conference, or (no conferenceId) the
   * whole paper. Returns true if the paper itself was deleted, which also
   * happens when its last submission goes.
   */
  remove(paperId, conferenceId) {
    const run = db.transaction(() => {
      if (conferenceId) {
        db.prepare('DELETE FROM submissions WHERE paper_id = ? AND conference_id = ?')
          .run(paperId, conferenceId);
        const { count } = db.prepare('SELECT COUNT(*) AS count FROM submissions WHERE paper_id = ?')
          .get(paperId);
        if (count > 0) return false;
      }
      // submissions and paper_authors go with it (ON DELETE CASCADE).
      db.prepare('DELETE FROM papers WHERE id = ?').run(paperId);
      return true;
    });
    return run();
  },

  resubmit(paperId, conferenceId, userId) {
    db.prepare(
      'INSERT INTO submissions (paper_id, conference_id, updated_at, updated_by) VALUES (?, ?, ?, ?)'
    ).run(paperId, conferenceId, nowSeconds(), userId ?? null);
  },

  getSubmissionsForUser(userId) {
    return db.prepare(`
      SELECT s.status, s.submitted_at, p.title AS paper_title,
             c.name AS conference_name, c.abstract_deadline, c.paper_deadline
      FROM paper_authors pa
      JOIN papers p ON p.id = pa.paper_id
      JOIN submissions s ON s.paper_id = p.id
      JOIN conferences c ON c.id = s.conference_id
      WHERE pa.user_id = ?
      ORDER BY c.paper_deadline ASC
    `).all(userId);
  },

  search(query, limit = 25) {
    return db.prepare(`
      SELECT id, title FROM papers
      WHERE title LIKE ?
      ORDER BY title ASC
      LIMIT ?
    `).all(`%${query}%`, limit);
  },

  /** Conferences whose paper deadline has not passed, with paper counts by stage. */
  getUpcomingWithCounts(now = nowSeconds()) {
    return db.prepare(`
      SELECT c.*,
        COUNT(CASE WHEN s.status != 'withdrawn' THEN 1 END) AS paper_count,
        COUNT(CASE WHEN s.status = 'in_prep' THEN 1 END) AS in_prep_count,
        COUNT(CASE WHEN s.status = 'abstract_submitted' THEN 1 END) AS abstract_submitted_count
      FROM conferences c
      LEFT JOIN submissions s ON s.conference_id = c.id
      WHERE c.paper_deadline >= ?
      GROUP BY c.id
      ORDER BY c.abstract_deadline ASC, c.name ASC
    `).all(now);
  },
};

module.exports = paperService;
