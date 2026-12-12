-- 003: deadlines as full timestamps, audit columns, decision statuses,
--      and notification ("decisions due") reminders.
--
-- Run by migrate.js inside a transaction with foreign_keys OFF, which the
-- table rebuilds below rely on. Existing rows are preserved.
--
-- Deadlines change from 'YYYY-MM-DD' text to INTEGER unix seconds (UTC).
-- An existing date becomes 23:59 Anywhere on Earth (UTC-12) on that date,
-- i.e. 11:59 UTC on the following day: epoch(date 23:59 UTC) + 12 hours.
-- updated_at is unix seconds; updated_by is a Discord user id.

CREATE TABLE conferences_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  abstract_deadline INTEGER NOT NULL,
  paper_deadline INTEGER NOT NULL,
  notification_date INTEGER,
  url TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at INTEGER,
  updated_by TEXT
);

INSERT INTO conferences_new (id, name, abstract_deadline, paper_deadline, notification_date, url, created_at)
SELECT id, name,
  CAST(strftime('%s', abstract_deadline || ' 23:59:00') AS INTEGER) + 43200,
  CAST(strftime('%s', paper_deadline || ' 23:59:00') AS INTEGER) + 43200,
  CAST(strftime('%s', notification_date || ' 23:59:00') AS INTEGER) + 43200,
  url, created_at
FROM conferences;

DROP TABLE conferences;
ALTER TABLE conferences_new RENAME TO conferences;

CREATE INDEX idx_conferences_abstract_deadline ON conferences(abstract_deadline);
CREATE INDEX idx_conferences_paper_deadline ON conferences(paper_deadline);

ALTER TABLE papers ADD COLUMN updated_at INTEGER;
ALTER TABLE papers ADD COLUMN updated_by TEXT;

CREATE TABLE submissions_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  paper_id INTEGER NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
  conference_id INTEGER NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_prep'
    CHECK(status IN ('in_prep','abstract_submitted','paper_submitted',
                     'accepted','rejected','camera_ready','withdrawn')),
  submitted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at INTEGER,
  updated_by TEXT,
  UNIQUE(paper_id, conference_id)
);

INSERT INTO submissions_new (id, paper_id, conference_id, status, submitted_at, created_at)
SELECT id, paper_id, conference_id, status, submitted_at, created_at FROM submissions;

DROP TABLE submissions;
ALTER TABLE submissions_new RENAME TO submissions;

CREATE INDEX idx_submissions_paper_id ON submissions(paper_id);
CREATE INDEX idx_submissions_conference_id ON submissions(conference_id);

-- days_before 0 is the final ("day-of") reminder. Rows sent under the old
-- scheme keep their meaning.
CREATE TABLE sent_reminders_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conference_id INTEGER NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
  deadline_type TEXT NOT NULL CHECK(deadline_type IN ('abstract','paper','notification')),
  days_before INTEGER NOT NULL,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(conference_id, deadline_type, days_before)
);

INSERT INTO sent_reminders_new (id, conference_id, deadline_type, days_before, sent_at)
SELECT id, conference_id, deadline_type, days_before, sent_at FROM sent_reminders;

DROP TABLE sent_reminders;
ALTER TABLE sent_reminders_new RENAME TO sent_reminders;
