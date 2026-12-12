const conferenceService = require('../services/conferenceService');
const paperService = require('../services/paperService');
const { truncate } = require('./formatters');

// Choice names must be 1-100 characters and at most 25 choices are allowed,
// so names are truncated and the value is always the row id.
const CHOICE_NAME_LIMIT = 100;

function conferenceChoices(query) {
  return conferenceService.search(query).map(c => ({
    name: truncate(c.name, CHOICE_NAME_LIMIT),
    value: String(c.id),
  }));
}

function paperChoices(query) {
  return paperService.search(query).map(p => ({
    name: truncate(p.title, CHOICE_NAME_LIMIT),
    value: String(p.id),
  }));
}

/** Conferences a given paper is submitted to, for options that pick one of its submissions. */
function submissionChoices(paper, query) {
  const needle = query.toLowerCase();
  return paperService.getSubmissionsForPaper(paper.id)
    .filter(s => s.conference_name.toLowerCase().includes(needle))
    .slice(0, 25)
    .map(s => ({
      name: truncate(s.conference_name, CHOICE_NAME_LIMIT),
      value: String(s.conference_id),
    }));
}

module.exports = { conferenceChoices, paperChoices, submissionChoices };
