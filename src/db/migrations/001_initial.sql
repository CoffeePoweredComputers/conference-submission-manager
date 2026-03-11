CREATE TABLE conferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  abstract_deadline TEXT NOT NULL,
  paper_deadline TEXT NOT NULL,
  notification_date TEXT,
  url TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE papers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE paper_authors (
  paper_id INTEGER NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  PRIMARY KEY (paper_id, user_id)
);

CREATE TABLE submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  paper_id INTEGER NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
  conference_id INTEGER NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_prep'
    CHECK(status IN ('in_prep','abstract_submitted','paper_submitted','withdrawn')),
  submitted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(paper_id, conference_id)
);

CREATE TABLE sent_reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conference_id INTEGER NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
  deadline_type TEXT NOT NULL CHECK(deadline_type IN ('abstract','paper')),
  days_before INTEGER NOT NULL,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(conference_id, deadline_type, days_before)
);

CREATE INDEX idx_conferences_abstract_deadline ON conferences(abstract_deadline);
CREATE INDEX idx_conferences_paper_deadline ON conferences(paper_deadline);
CREATE INDEX idx_conferences_name ON conferences(name);
CREATE INDEX idx_papers_title ON papers(title);
CREATE INDEX idx_paper_authors_user_id ON paper_authors(user_id);
CREATE INDEX idx_submissions_paper_id ON submissions(paper_id);
CREATE INDEX idx_submissions_conference_id ON submissions(conference_id);
