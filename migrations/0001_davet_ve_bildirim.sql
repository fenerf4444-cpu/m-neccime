-- Relationship invitations. Both boxes are encrypted on the phone; the key is only in the link.
CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  owner_hash TEXT NOT NULL,
  box TEXT NOT NULL,
  reply TEXT,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS invites_expiry ON invites (expires_at);

-- Daily notes: the browser's address and the sentences to send. No birth data.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  notes TEXT NOT NULL,
  next_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS push_next ON push_subscriptions (next_at);
