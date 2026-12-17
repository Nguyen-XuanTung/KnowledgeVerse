-- Additive. Preserve every payload, tombstone, user and session from 0001.
ALTER TABLE user_sync_items ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1);
ALTER TABLE user_sync_items ADD COLUMN mutation_id TEXT;

CREATE TABLE user_sync_receipts (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mutation_id TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  revision INTEGER NOT NULL,
  PRIMARY KEY (user_id, mutation_id)
);

-- A previous Worker version must not silently write with its old client-clock protocol.
CREATE TRIGGER require_sync_mutation_on_insert
BEFORE INSERT ON user_sync_items
WHEN NEW.mutation_id IS NULL
BEGIN
  SELECT RAISE(ABORT, 'versioned sync required');
END;

CREATE TRIGGER require_sync_revision_on_update
BEFORE UPDATE ON user_sync_items
WHEN NEW.mutation_id IS NULL OR NEW.revision <> OLD.revision + 1
BEGIN
  SELECT RAISE(ABORT, 'versioned sync required');
END;
