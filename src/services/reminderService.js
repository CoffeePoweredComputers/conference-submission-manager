const { EmbedBuilder } = require('discord.js');
const db = require('../db/connection');
const { REMINDER_THRESHOLDS, REMINDER_COLORS, STATUS_EMOJI } = require('../utils/constants');
const {
  nowSeconds, formatDeadline, formatAuthors, formatStatus, truncate, joinLinesWithin,
} = require('../utils/formatters');

const DAY = 24 * 60 * 60;

// For each kind of deadline: where it is stored, which papers it still
// concerns, and which thresholds apply. Decisions get a single reminder on
// the day they are due.
const DEADLINE_TYPES = [
  {
    type: 'abstract',
    column: 'abstract_deadline',
    label: 'Abstract deadline',
    statuses: ['in_prep'],
    thresholds: REMINDER_THRESHOLDS,
  },
  {
    type: 'paper',
    column: 'paper_deadline',
    label: 'Paper deadline',
    statuses: ['in_prep', 'abstract_submitted'],
    thresholds: REMINDER_THRESHOLDS,
  },
  {
    type: 'notification',
    column: 'notification_date',
    label: 'Decisions due',
    statuses: ['paper_submitted'],
    thresholds: [0],
  },
];

/**
 * The threshold a deadline is currently in: the smallest one reached. With
 * a daily check, "N days" covers the day that starts N+1 days out, so the
 * 0 threshold is the last 24 hours. Null if the deadline has passed or is
 * further away than every threshold.
 */
function currentThreshold(deadline, now, thresholds) {
  const remaining = deadline - now;
  if (remaining <= 0) return null;
  const reached = thresholds.filter(t => remaining <= (t + 1) * DAY);
  return reached.length > 0 ? Math.min(...reached) : null;
}

function timeLeftPhrase(remaining) {
  const days = Math.floor(remaining / DAY);
  if (days < 1) return 'in less than 24 hours';
  return days === 1 ? 'in 1 day' : `in ${days} days`;
}

const reminderService = {
  currentThreshold,

  /**
   * Reminders to send now: one entry per conference, covering every
   * deadline of that conference that is in a threshold not yet sent and
   * still has papers waiting on it. A threshold missed while the bot was
   * down is not sent late; only the current one is.
   */
  getDueReminders(now = nowSeconds()) {
    const wasSent = db.prepare(
      'SELECT 1 FROM sent_reminders WHERE conference_id = ? AND deadline_type = ? AND days_before = ?'
    );
    const papersFor = db.prepare(`
      SELECT p.id, p.title, s.status
      FROM submissions s
      JOIN papers p ON p.id = s.paper_id
      WHERE s.conference_id = ?
      ORDER BY p.title ASC
    `);
    const authorsFor = db.prepare('SELECT user_id FROM paper_authors WHERE paper_id = ? ORDER BY rowid');

    const reminders = [];
    const conferences = db.prepare(
      'SELECT * FROM conferences WHERE paper_deadline > ? OR notification_date > ? ORDER BY paper_deadline ASC'
    ).all(now, now);

    for (const conference of conferences) {
      const submissions = papersFor.all(conference.id);
      const deadlines = [];
      const statuses = new Set();

      for (const def of DEADLINE_TYPES) {
        const deadline = conference[def.column];
        if (deadline == null) continue;

        const threshold = currentThreshold(deadline, now, def.thresholds);
        if (threshold === null) continue;
        if (wasSent.get(conference.id, def.type, threshold)) continue;
        if (!submissions.some(s => def.statuses.includes(s.status))) continue;

        deadlines.push({ type: def.type, label: def.label, deadline, threshold });
        def.statuses.forEach(s => statuses.add(s));
      }

      if (deadlines.length === 0) continue;

      const papers = submissions
        .filter(s => statuses.has(s.status))
        .map(s => ({ ...s, authors: authorsFor.all(s.id).map(r => r.user_id) }));
      const authors = [...new Set(papers.flatMap(p => p.authors))];

      reminders.push({ conference, deadlines, papers, authors });
    }

    return reminders;
  },

  markSent(conferenceId, deadlineType, daysBefore) {
    db.prepare(
      'INSERT OR IGNORE INTO sent_reminders (conference_id, deadline_type, days_before) VALUES (?, ?, ?)'
    ).run(conferenceId, deadlineType, daysBefore);
  },

  /**
   * The message for one reminder. Mentions go in the content, since
   * mentions inside an embed do not notify anyone, and allowedMentions
   * limits the pings to exactly those authors.
   */
  buildReminderMessage({ conference, deadlines, papers, authors }, now = nowSeconds(), footerText = null) {
    // Headline: the most urgent deadline, or both when the abstract and
    // paper deadlines are equally close.
    const urgent = deadlines.reduce((a, b) => (b.deadline < a.deadline ? b : a));
    const phrase = timeLeftPhrase(urgent.deadline - now);
    const types = deadlines.map(d => d.type);
    const abstractAndPaper = types.includes('abstract') && types.includes('paper')
      && deadlines.every(d => d.type === 'notification' || timeLeftPhrase(d.deadline - now) === phrase);
    const headline = abstractAndPaper
      ? `abstract and paper deadlines ${phrase}`
      : `${urgent.label.toLowerCase()} ${phrase}`;

    // Deadlines at the same instant share a line.
    const byTime = new Map();
    for (const d of deadlines) {
      byTime.set(d.deadline, [...(byTime.get(d.deadline) ?? []), d.label]);
    }
    const deadlineLines = [...byTime].map(
      ([deadline, labels]) => `**${labels.join(' / ')}:** ${formatDeadline(deadline)}`
    );
    const paperLines = papers.map(p =>
      `- "${p.title}" [${STATUS_EMOJI[p.status]} ${formatStatus(p.status)}] — ${formatAuthors(p.authors)}`
    );
    const onlyDecisions = types.length === 1 && types[0] === 'notification';
    const listTitle = onlyDecisions ? 'Papers awaiting a decision' : 'Papers still to submit';

    const embed = new EmbedBuilder()
      .setTitle(truncate(`${conference.name}: ${headline}`, 256))
      .setColor(REMINDER_COLORS[Math.min(...deadlines.map(d => d.threshold))])
      .setDescription(
        `${deadlineLines.join('\n')}\n\n**${listTitle}:**\n${joinLinesWithin(paperLines, 3200)}`
      )
      .setTimestamp(now * 1000);

    if (/^https?:\/\//.test(conference.url)) embed.setURL(conference.url);
    if (footerText) embed.setFooter({ text: truncate(footerText, 1000) });

    // Message content is capped at 2000 characters; a mention is at most 25.
    const mentioned = authors.slice(0, 75);

    return {
      content: formatAuthors(mentioned).replace(/, /g, ' '),
      embeds: [embed],
      allowedMentions: { users: mentioned },
    };
  },
};

module.exports = reminderService;
