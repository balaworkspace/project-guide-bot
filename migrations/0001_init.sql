-- One row per counter per UTC day. Visitor keys are salted hashes, never raw IP addresses.
CREATE TABLE counters (
  day TEXT NOT NULL,
  key TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (day, key)
);

-- A random salt per day, deleted the next day, so old visitor hashes can't be traced back.
CREATE TABLE salts (
  day TEXT PRIMARY KEY,
  salt TEXT NOT NULL
);

-- Questions the info file could not answer: the to-do list for improving it.
CREATE TABLE unanswered (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  project TEXT NOT NULL,
  question TEXT NOT NULL
);
