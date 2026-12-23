CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY,
  owner TEXT NOT NULL,
  submission TEXT NOT NULL,
  created INTEGER NOT NULL DEFAULT (unixepoch()),
  build TEXT NOT NULL,
  simulation TEXT NOT NULL,
  scoring INTEGER NOT NULL,
  boss TEXT NOT NULL,
  name TEXT NOT NULL,
  total INTEGER NOT NULL,
  grade TEXT,
  phase INTEGER,
  ms INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  perfect INTEGER NOT NULL,
  UNIQUE(owner, submission)
);
CREATE INDEX IF NOT EXISTS per_boss ON scores(boss, owner);
