const { EmbedBuilder } = require('discord.js');
const { EMBED_COLORS, STATUS_EMOJI } = require('./constants');
const { formatDeadline, formatAuthors, formatStatus, truncate, joinLinesWithin } = require('./formatters');

function statusLabel(status) {
  return `${STATUS_EMOJI[status]} ${formatStatus(status)}`;
}

function deadlineLines(conference) {
  const lines = [
    `Abstract: ${formatDeadline(conference.abstract_deadline)}`,
    `Paper: ${formatDeadline(conference.paper_deadline)}`,
  ];
  if (conference.notification_date != null) {
    lines.push(`Decisions: ${formatDeadline(conference.notification_date)}`);
  }
  return lines;
}

function conferenceEmbed(conference) {
  const embed = new EmbedBuilder()
    .setTitle(truncate(conference.name, 256))
    .setColor(EMBED_COLORS.conference)
    .addFields(
      { name: 'Abstract Deadline', value: formatDeadline(conference.abstract_deadline) },
      { name: 'Paper Deadline', value: formatDeadline(conference.paper_deadline) },
    );

  if (conference.notification_date != null) {
    embed.addFields({ name: 'Notification Date', value: formatDeadline(conference.notification_date) });
  }

  embed.addFields({ name: 'URL', value: truncate(conference.url, 1024) });

  if (conference.updated_by) {
    embed.addFields({
      name: 'Last Changed',
      value: `<@${conference.updated_by}> <t:${conference.updated_at}:R>`,
    });
  }

  return embed;
}

/** A paper with its authors and every conference it is submitted to. */
function paperEmbed(paper, submissions, authors, heading = null) {
  const submissionLines = submissions.map(s => `${s.conference_name} — ${statusLabel(s.status)}`);
  const embed = new EmbedBuilder()
    .setTitle(truncate(paper.title, 256))
    .setColor(EMBED_COLORS.paper)
    .addFields(
      { name: submissions.length === 1 ? 'Conference' : 'Conferences', value: joinLinesWithin(submissionLines, 1024) || '*None*' },
      { name: 'Authors', value: formatAuthors(authors) || '*None*' },
    );
  if (heading) embed.setAuthor({ name: heading });
  return embed;
}

function statusUpdateEmbed(paper, conferenceName, oldStatus, newStatus) {
  const embed = new EmbedBuilder()
    .setTitle(truncate(paper.title, 256))
    .setColor(EMBED_COLORS.status)
    .addFields(
      { name: 'Conference', value: conferenceName, inline: true },
      { name: 'Status Change', value: `${statusLabel(oldStatus)} → ${statusLabel(newStatus)}` },
    );

  if (newStatus === 'paper_submitted' || newStatus === 'accepted' || newStatus === 'camera_ready') {
    const motivationService = require('../services/motivationService');
    const quote = motivationService.getRandomQuote();
    if (quote) {
      embed.setFooter({
        text: truncate(`Congratulations! ${motivationService.formatQuoteFooter(quote)}`, 2048),
      });
    }
  }

  return embed;
}

function paperLine(sub) {
  return `"${sub.paper_title}" [${statusLabel(sub.status)}] — ${formatAuthors(sub.authors)}`;
}

/** One conference in the /conferences list: deadlines, then its papers. */
function conferenceOverviewField(conference, submissions) {
  const header = deadlineLines(conference).join('\n');
  const papers = submissions.length === 0
    ? ['*No papers yet*']
    : submissions.map(sub => `- ${paperLine(sub)}`);
  const body = joinLinesWithin(
    papers,
    1024 - header.length - 1,
    n => `…and ${n} more (see \`/conferences conference:\`)`,
  );
  return { name: conference.name, value: `${header}\n${body}` };
}

function studentPaperField(sub) {
  return {
    name: `"${sub.paper_title}" — ${sub.conference_name}`,
    value: [
      `Status: ${statusLabel(sub.status)}`,
      `Abstract: ${formatDeadline(sub.abstract_deadline)}`,
      `Paper: ${formatDeadline(sub.paper_deadline)}`,
    ].join('\n'),
  };
}

/** One conference in /deadlines: its deadlines and how far along its papers are. */
function deadlineField(conf) {
  let paperNote;
  if (conf.paper_count === 0) {
    paperNote = 'No papers yet';
  } else {
    const waiting = [];
    if (conf.in_prep_count > 0) waiting.push(`${conf.in_prep_count} in prep`);
    if (conf.abstract_submitted_count > 0) {
      waiting.push(`${conf.abstract_submitted_count} with only the abstract submitted`);
    }
    const total = `${conf.paper_count} paper${conf.paper_count !== 1 ? 's' : ''}`;
    paperNote = waiting.length > 0
      ? `${total}: ${waiting.join(', ')}`
      : `${total}: all submitted`;
  }
  return {
    name: conf.name,
    value: `${deadlineLines(conf).join('\n')}\n${paperNote}`,
  };
}

module.exports = {
  statusLabel,
  conferenceEmbed,
  paperEmbed,
  paperLine,
  statusUpdateEmbed,
  conferenceOverviewField,
  studentPaperField,
  deadlineField,
};
