const db = require('../db/connection');
const { REMINDER_THRESHOLDS, REMINDER_COLORS } = require('../utils/constants');
const { formatDeadline, daysUntil, formatAuthors } = require('../utils/formatters');
const { EmbedBuilder } = require('discord.js');

const reminderService = {
  getDueReminders() {
    const reminders = [];
    const deadlineTypes = [
      { type: 'abstract', column: 'abstract_deadline' },
      { type: 'paper', column: 'paper_deadline' },
    ];

    for (const threshold of REMINDER_THRESHOLDS) {
      for (const { type, column } of deadlineTypes) {
        const conferences = db.prepare(`
          SELECT c.* FROM conferences c
          WHERE c.${column} = date('now', '+' || ? || ' days')
          AND NOT EXISTS (
            SELECT 1 FROM sent_reminders sr
            WHERE sr.conference_id = c.id AND sr.deadline_type = ? AND sr.days_before = ?
          )
        `).all(threshold, type, threshold);

        for (const conf of conferences) {
          const plannedAuthors = db.prepare(`
            SELECT DISTINCT pa.user_id
            FROM submissions s
            JOIN paper_authors pa ON pa.paper_id = s.paper_id
            WHERE s.conference_id = ? AND s.status IN ('in_prep', 'abstract_submitted')
          `).all(conf.id).map(r => r.user_id);

          if (plannedAuthors.length === 0) continue;

          const plannedPapers = db.prepare(`
            SELECT p.title FROM submissions s
            JOIN papers p ON p.id = s.paper_id
            WHERE s.conference_id = ? AND s.status IN ('in_prep', 'abstract_submitted')
          `).all(conf.id).map(r => r.title);

          reminders.push({
            conference: conf,
            deadlineType: type,
            threshold,
            authors: plannedAuthors,
            papers: plannedPapers,
          });
        }
      }
    }

    return reminders;
  },

  markSent(conferenceId, deadlineType, daysBefore) {
    db.prepare(
      'INSERT OR IGNORE INTO sent_reminders (conference_id, deadline_type, days_before) VALUES (?, ?, ?)'
    ).run(conferenceId, deadlineType, daysBefore);
  },

  buildReminderEmbed({ conference, deadlineType, threshold, authors, papers }) {
    const urgency = threshold === 1 ? 'URGENT' : threshold === 3 ? 'SOON' : 'UPCOMING';
    const label = deadlineType === 'abstract' ? 'Abstract deadline' : 'Paper deadline';
    const deadlineDate = deadlineType === 'abstract'
      ? conference.abstract_deadline
      : conference.paper_deadline;
    const paperList = papers.map(t => `- "${t}"`).join('\n');

    return new EmbedBuilder()
      .setTitle(`${urgency}: ${conference.name} ${label.toLowerCase()} ${threshold === 1 ? 'tomorrow' : `in ${threshold} days`}`)
      .setColor(REMINDER_COLORS[threshold])
      .setDescription(
        `**${label}:** ${formatDeadline(deadlineDate)}\n\n` +
        `**Papers not yet submitted:**\n${paperList}\n\n` +
        `**Authors:** ${formatAuthors(authors)}`
      )
      .setTimestamp();
  },
};

module.exports = reminderService;
