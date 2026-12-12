const { Colors } = require('discord.js');

const STATUS_CHOICES = [
  { name: 'In Prep', value: 'in_prep' },
  { name: 'Abstract Submitted', value: 'abstract_submitted' },
  { name: 'Paper Submitted', value: 'paper_submitted' },
  { name: 'Withdrawn', value: 'withdrawn' },
];

const STATUS_EMOJI = {
  in_prep: '\u{1F4DD}',
  abstract_submitted: '\u{1F4E8}',
  paper_submitted: '\u{1F4EC}',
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

const REMINDER_THRESHOLDS = [7, 3, 1];

const REMINDER_COLORS = {
  7: Colors.Blue,
  3: Colors.Yellow,
  1: Colors.Red,
};

module.exports = {
  STATUS_CHOICES,
  STATUS_EMOJI,
  EMBED_COLORS,
  REMINDER_THRESHOLDS,
  REMINDER_COLORS,
};
