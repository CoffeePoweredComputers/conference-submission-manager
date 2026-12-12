function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

/** Discord timestamp, shown to each reader in their own time zone. */
function formatDeadline(ts) {
  return `<t:${ts}:F> (<t:${ts}:R>)`;
}

function relativeTime(ts) {
  return `<t:${ts}:R>`;
}

function isPast(ts, now = nowSeconds()) {
  return ts < now;
}

function formatAuthors(userIds) {
  return userIds.map(id => `<@${id}>`).join(', ');
}

function formatStatus(status) {
  return status.replace(/_/g, ' ');
}

function truncate(text, max) {
  const str = String(text);
  if (str.length <= max) return str;
  return str.slice(0, max - 1) + '…';
}

/**
 * Join lines into a block of at most `max` characters, dropping whole lines
 * from the end and saying how many were left out.
 */
function joinLinesWithin(lines, max, moreText = n => `…and ${n} more`) {
  const full = lines.join('\n');
  if (full.length <= max) return full;

  const kept = [];
  let length = 0;
  for (const line of lines) {
    const reserve = moreText(lines.length - kept.length).length + 1;
    if (length + line.length + 1 + reserve > max) break;
    kept.push(line);
    length += line.length + 1;
  }
  return [...kept, moreText(lines.length - kept.length)].join('\n');
}

module.exports = {
  nowSeconds,
  formatDeadline,
  relativeTime,
  isPast,
  formatAuthors,
  formatStatus,
  truncate,
  joinLinesWithin,
};
