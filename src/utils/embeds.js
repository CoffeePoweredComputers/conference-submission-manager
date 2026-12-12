const { EmbedBuilder } = require('discord.js');
const { EMBED_COLORS, STATUS_EMOJI } = require('./constants');
const { formatDeadline, relativeTime, formatAuthors, formatStatus } = require('./formatters');

function conferenceEmbed(conference) {
  const embed = new EmbedBuilder()
    .setTitle(conference.name)
    .setColor(EMBED_COLORS.conference)
    .addFields(
      {
        name: 'Abstract Deadline',
        value: `${formatDeadline(conference.abstract_deadline)} (${relativeTime(conference.abstract_deadline)})`,
        inline: true,
      },
      {
        name: 'Paper Deadline',
        value: `${formatDeadline(conference.paper_deadline)} (${relativeTime(conference.paper_deadline)})`,
        inline: true,
      },
    );

  if (conference.notification_date) {
    embed.addFields({
      name: 'Notification Date',
      value: formatDeadline(conference.notification_date),
      inline: true,
    });
  }

  embed.addFields({ name: 'URL', value: conference.url });

  return embed;
}

function paperEmbed(paper, conference, authors) {
  return new EmbedBuilder()
    .setTitle(paper.title)
    .setColor(EMBED_COLORS.paper)
    .addFields(
      { name: 'Conference', value: conference.name, inline: true },
      { name: 'Status', value: `${STATUS_EMOJI.in_prep} ${formatStatus('in_prep')}`, inline: true },
      { name: 'Authors', value: formatAuthors(authors) },
    );
}

function statusUpdateEmbed(paper, conferenceName, oldStatus, newStatus) {
  const embed = new EmbedBuilder()
    .setTitle(paper.title)
    .setColor(EMBED_COLORS.status)
    .addFields(
      { name: 'Conference', value: conferenceName, inline: true },
      {
        name: 'Status Change',
        value: `${STATUS_EMOJI[oldStatus]} ${formatStatus(oldStatus)} \u2192 ${STATUS_EMOJI[newStatus]} ${formatStatus(newStatus)}`,
      },
    );

  if (newStatus === 'paper_submitted') {
    const motivationService = require('../services/motivationService');
    const quote = motivationService.getRandomQuote();
    if (quote) {
      embed.setFooter({ text: `Congratulations! ${motivationService.formatQuoteFooter(quote)}` });
    }
  }

  return embed;
}

function conferenceOverviewField(conference, submissions) {
  const abstractStr = `${formatDeadline(conference.abstract_deadline)} (${relativeTime(conference.abstract_deadline)})`;
  const paperStr = `${formatDeadline(conference.paper_deadline)} (${relativeTime(conference.paper_deadline)})`;
  const name = `${conference.name} \u2014 Abstract: ${abstractStr} | Paper: ${paperStr}`;

  if (submissions.length === 0) {
    return { name, value: '*No papers submitted*' };
  }

  const lines = submissions.map((sub, i) => {
    const prefix = i === submissions.length - 1 ? '\u2514' : '\u251C';
    const statusStr = `${STATUS_EMOJI[sub.status]} ${formatStatus(sub.status)}`;
    const authors = formatAuthors(sub.authors);
    return `${prefix} "${sub.paper_title}" [${statusStr}] \u2014 ${authors}`;
  });

  return { name, value: lines.join('\n') };
}

function studentPaperField(sub) {
  const statusStr = `${STATUS_EMOJI[sub.status]} ${formatStatus(sub.status)}`;
  const abstractStr = `${formatDeadline(sub.abstract_deadline)} (${relativeTime(sub.abstract_deadline)})`;
  const paperStr = `${formatDeadline(sub.paper_deadline)} (${relativeTime(sub.paper_deadline)})`;
  return {
    name: `"${sub.paper_title}" \u2014 ${sub.conference_name}`,
    value: `Status: ${statusStr}\nAbstract: ${abstractStr}\nPaper: ${paperStr}`,
  };
}

function deadlineField(conf) {
  const abstractStr = `${formatDeadline(conf.abstract_deadline)} (${relativeTime(conf.abstract_deadline)})`;
  const paperStr = `${formatDeadline(conf.paper_deadline)} (${relativeTime(conf.paper_deadline)})`;
  const inPrepCount = conf.in_prep_count || 0;
  const paperNote = inPrepCount > 0
    ? `${inPrepCount} paper${inPrepCount !== 1 ? 's' : ''} still in prep`
    : 'All papers submitted';
  return {
    name: conf.name,
    value: `Abstract: ${abstractStr}\nPaper: ${paperStr}\n${paperNote}`,
  };
}

module.exports = {
  conferenceEmbed,
  paperEmbed,
  statusUpdateEmbed,
  conferenceOverviewField,
  studentPaperField,
  deadlineField,
};
