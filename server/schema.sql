CREATE TABLE IF NOT EXISTS games(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, version TEXT NOT NULL, created BIGINT NOT NULL,
 code TEXT UNIQUE, expiry BIGINT, credential TEXT UNIQUE, until BIGINT, paused TEXT,
 seed INTEGER NOT NULL, result TEXT NOT NULL, alias TEXT, score DOUBLE PRECISION,
 spectator TEXT UNIQUE, revision INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS by_owner ON games(owner, created DESC);
CREATE INDEX IF NOT EXISTS by_score ON games(version,seed,score DESC,created,id) WHERE alias IS NOT NULL;
CREATE TABLE IF NOT EXISTS rail_limits(bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires BIGINT NOT NULL);
CREATE INDEX IF NOT EXISTS rate_expiry ON rail_limits(expires);
