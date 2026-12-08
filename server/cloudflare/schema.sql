CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT, country TEXT, lang TEXT, tz TEXT, plan TEXT DEFAULT 'Free', pro_until TEXT, signin TEXT, created_at TEXT NOT NULL, last_active TEXT NOT NULL, status TEXT DEFAULT 'Active');
CREATE TABLE IF NOT EXISTS sync (user_id TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, k));
CREATE TABLE IF NOT EXISTS codes (email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER DEFAULT 0, sent_count INTEGER DEFAULT 0, window_start INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS users_last_active ON users(last_active);

CREATE TABLE IF NOT EXISTS licences (
  email TEXT NOT NULL,
  code TEXT NOT NULL,
  plan TEXT NOT NULL,
  stripe_session TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS licences_email ON licences(email);

CREATE TABLE IF NOT EXISTS passwords (
  email TEXT PRIMARY KEY,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  rec_hash TEXT NOT NULL DEFAULT '',
  fails INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_usage (
  email TEXT NOT NULL,
  day TEXT NOT NULL,
  provider TEXT NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  tokens_in INTEGER NOT NULL DEFAULT 0,
  tokens_out INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (email, day, provider)
);
CREATE INDEX IF NOT EXISTS ai_usage_day ON ai_usage(day);
