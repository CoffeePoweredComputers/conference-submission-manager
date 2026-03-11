const db = require('../db/connection');

const paperService = {
  create({ title, conferenceId, authorIds }) {
    const insertPaper = db.prepare('INSERT INTO papers (title) VALUES (?)');
    const insertAuthor = db.prepare('INSERT INTO paper_authors (paper_id, user_id) VALUES (?, ?)');
    const insertSubmission = db.prepare(
      'INSERT INTO submissions (paper_id, conference_id) VALUES (?, ?)'
    );

    const createTransaction = db.transaction(() => {
      const { lastInsertRowid: paperId } = insertPaper.run(title);
      for (const userId of authorIds) {
        insertAuthor.run(paperId, userId);
      }
      insertSubmission.run(paperId, conferenceId);
      return paperId;
    });

    return createTransaction();
  },

  getByTitle(title) {
    return db.prepare('SELECT * FROM papers WHERE title = ? COLLATE NOCASE').get(title);
  },

  getAuthors(paperId) {
    return db.prepare('SELECT user_id FROM paper_authors WHERE paper_id = ?')
      .all(paperId)
      .map(r => r.user_id);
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
      sub.authors = db.prepare('SELECT user_id FROM paper_authors WHERE paper_id = ?')
        .all(sub.paper_id)
        .map(r => r.user_id);
      return sub;
    });
  },

  updateStatus(submissionId, newStatus) {
    const stmt = newStatus === 'paper_submitted'
      ? db.prepare("UPDATE submissions SET status = ?, submitted_at = datetime('now') WHERE id = ?")
      : db.prepare('UPDATE submissions SET status = ? WHERE id = ?');
    stmt.run(newStatus, submissionId);
  },

  remove(paperId, conferenceId) {
    if (conferenceId) {
      db.prepare('DELETE FROM submissions WHERE paper_id = ? AND conference_id = ?')
        .run(paperId, conferenceId);
    } else {
      db.prepare('DELETE FROM submissions WHERE paper_id = ?').run(paperId);
    }

    const remaining = db.prepare('SELECT COUNT(*) AS count FROM submissions WHERE paper_id = ?')
      .get(paperId);
    if (remaining.count === 0) {
      db.prepare('DELETE FROM paper_authors WHERE paper_id = ?').run(paperId);
      db.prepare('DELETE FROM papers WHERE id = ?').run(paperId);
      return true; // paper deleted entirely
    }
    return false; // paper still has other submissions
  },

  resubmit(paperId, conferenceId) {
    db.prepare(
      'INSERT INTO submissions (paper_id, conference_id) VALUES (?, ?)'
    ).run(paperId, conferenceId);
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

  searchTitles(query) {
    return db.prepare(`
      SELECT title FROM papers
      WHERE title LIKE ?
      ORDER BY title ASC
      LIMIT 25
    `).all(`%${query}%`);
  },

  getConferencesWithInPrepCount() {
    return db.prepare(`
      SELECT c.*,
        COUNT(CASE WHEN s.status = 'in_prep' THEN 1 END) AS in_prep_count
      FROM conferences c
      LEFT JOIN submissions s ON s.conference_id = c.id
      WHERE c.paper_deadline >= date('now')
      GROUP BY c.id
      ORDER BY c.abstract_deadline ASC
    `).all();
  },
};

module.exports = paperService;
