const { DEFAULT_DEADLINE_ZONE } = require('./constants');

const DEADLINE_FORMAT = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/;
const DEADLINE_HINT = 'Use `YYYY-MM-DD` or `YYYY-MM-DD HH:MM` (24-hour), e.g. `2027-01-15` or `2027-01-15 17:00`.';

// Offset of a time zone from UTC, in milliseconds, at the given instant.
function zoneOffsetMs(utcMs, zone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(new Date(utcMs));
  const p = {};
  for (const { type, value } of parts) p[type] = Number(value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - utcMs;
}

// Unix seconds for a wall-clock time in a zone, or null if that wall-clock
// time does not exist there (skipped by a daylight-saving change).
function zonedTimeToUnix(year, month, day, hour, minute, zone) {
  const wallMs = Date.UTC(year, month - 1, day, hour, minute);
  let utcMs = wallMs - zoneOffsetMs(wallMs, zone);
  utcMs = wallMs - zoneOffsetMs(utcMs, zone);
  if (utcMs + zoneOffsetMs(utcMs, zone) !== wallMs) return null;
  return Math.floor(utcMs / 1000);
}

/**
 * Parse a deadline typed by a user. A bare date means 23:59 in the zone,
 * and the zone defaults to Anywhere on Earth.
 * Returns { ts } (unix seconds) or { error }.
 */
function parseDeadline(input, zone = DEFAULT_DEADLINE_ZONE) {
  const match = DEADLINE_FORMAT.exec(String(input).trim());
  if (!match) return { error: `\`${input}\` is not a valid date. ${DEADLINE_HINT}` };

  const [year, month, day] = match.slice(1, 4).map(Number);
  const hasTime = match[4] !== undefined;
  const hour = hasTime ? Number(match[4]) : 23;
  const minute = hasTime ? Number(match[5]) : 59;

  // Date.UTC rolls impossible dates over (Feb 30 -> Mar 2), so a date is
  // real only if it survives the round trip.
  const check = new Date(Date.UTC(year, month - 1, day));
  const realDate = check.getUTCFullYear() === year
    && check.getUTCMonth() === month - 1
    && check.getUTCDate() === day;
  if (!realDate) return { error: `\`${input}\` is not a real calendar date.` };
  if (year < 2000 || year > 2100) return { error: `\`${input}\`: the year must be between 2000 and 2100.` };
  if (hour > 23 || minute > 59) return { error: `\`${input}\` does not have a valid time. ${DEADLINE_HINT}` };

  const ts = zonedTimeToUnix(year, month, day, hour, minute, zone);
  if (ts === null) {
    return { error: `\`${input}\` does not exist in that time zone (the clocks change then).` };
  }
  return { ts };
}

/** Returns an error message, or null if the deadlines are in a valid order. */
function checkDeadlineOrder({ abstractDeadline, paperDeadline, notificationDate }) {
  if (abstractDeadline > paperDeadline) {
    return 'The abstract deadline must be on or before the paper deadline.';
  }
  if (notificationDate != null && notificationDate < paperDeadline) {
    return 'The notification date must be on or after the paper deadline.';
  }
  return null;
}

/** Returns { url } (normalised) or { error }. */
function parseUrl(input) {
  let url;
  try {
    url = new URL(String(input).trim());
  } catch {
    return { error: `\`${input}\` is not a valid URL. Include the scheme, e.g. \`https://example.org/cfp\`.` };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { error: 'The URL must start with `http://` or `https://`.' };
  }
  if (!url.hostname.includes('.')) {
    return { error: `\`${input}\` is not a valid URL: the host name looks incomplete.` };
  }
  return { url: url.href };
}

module.exports = { parseDeadline, checkDeadlineOrder, parseUrl, zonedTimeToUnix };
