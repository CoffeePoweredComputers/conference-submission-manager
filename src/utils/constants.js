const { Colors } = require('discord.js');

const STATUS_CHOICES = [
  { name: 'In Prep', value: 'in_prep' },
  { name: 'Abstract Submitted', value: 'abstract_submitted' },
  { name: 'Paper Submitted', value: 'paper_submitted' },
  { name: 'Accepted', value: 'accepted' },
  { name: 'Rejected', value: 'rejected' },
  { name: 'Camera Ready', value: 'camera_ready' },
  { name: 'Withdrawn', value: 'withdrawn' },
];

const STATUS_EMOJI = {
  in_prep: '\u{1F4DD}',
  abstract_submitted: '\u{1F4E8}',
  paper_submitted: '\u{1F4EC}',
  accepted: '\u{2705}',
  rejected: '\u{274C}',
  camera_ready: '\u{1F4F8}',
  withdrawn: '\u{1F6AB}',
};

const EMBED_COLORS = {
  conference: Colors.Blue,
  paper: Colors.Green,
  status: Colors.Orange,
  deadline: Colors.Red,
  student: Colors.Purple,
  success: Colors.Green,
  warning: Colors.Yellow,
  error: Colors.Red,
  motivation: Colors.Gold,
};

// Days before a deadline at which a reminder goes out; 0 is the final
// reminder, sent in the last 24 hours.
const REMINDER_THRESHOLDS = [7, 3, 1, 0];

const REMINDER_COLORS = {
  7: Colors.Blue,
  3: Colors.Yellow,
  1: Colors.Orange,
  0: Colors.Red,
};

// When the daily reminder check runs.
const REMINDER_CRON = '0 9 * * *';
const REMINDER_TIMEZONE = 'America/New_York';

// Zones a deadline can be entered in. Anywhere on Earth is UTC-12, which
// IANA spells Etc/GMT+12 (the sign is inverted in Etc/ names).
const DEFAULT_DEADLINE_ZONE = 'Etc/GMT+12';
const TIMEZONE_CHOICES = [
  { name: 'Anywhere on Earth (AoE, UTC-12) - default', value: 'Etc/GMT+12' },
  { name: 'UTC', value: 'UTC' },
  { name: 'US Eastern', value: 'America/New_York' },
  { name: 'US Central', value: 'America/Chicago' },
  { name: 'US Mountain', value: 'America/Denver' },
  { name: 'US Pacific', value: 'America/Los_Angeles' },
  { name: 'Hawaii', value: 'Pacific/Honolulu' },
  { name: 'UK / Ireland', value: 'Europe/London' },
  { name: 'Central Europe', value: 'Europe/Paris' },
  { name: 'Eastern Europe', value: 'Europe/Helsinki' },
  { name: 'India', value: 'Asia/Kolkata' },
  { name: 'China / Singapore', value: 'Asia/Shanghai' },
  { name: 'Japan / Korea', value: 'Asia/Tokyo' },
  { name: 'Australia Eastern', value: 'Australia/Sydney' },
];

const MAX_AUTHORS = 5;

// Input caps, chosen to keep every embed inside Discord's limits.
const LIMITS = {
  conferenceName: 100,
  paperTitle: 200,
  url: 500,
  deadline: 16,
  quoteText: 1000,
  quoteAttribution: 100,
};

module.exports = {
  STATUS_CHOICES,
  STATUS_EMOJI,
  EMBED_COLORS,
  REMINDER_THRESHOLDS,
  REMINDER_COLORS,
  REMINDER_CRON,
  REMINDER_TIMEZONE,
  DEFAULT_DEADLINE_ZONE,
  TIMEZONE_CHOICES,
  MAX_AUTHORS,
  LIMITS,
};
