-- Reshape shipsite_contact_messages so each row carries an opaque id
-- ("msg_" + 16 hex) and the full form payload as JSON.
CREATE TABLE shipsite_contact_messages_v2 (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL DEFAULT '',
  payload TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO shipsite_contact_messages_v2 (id, path, payload, created_at)
SELECT 'msg_' || lower(hex(randomblob(8))),
       path,
       json_object('name', '', 'email', email, 'message', message),
       created_at
FROM shipsite_contact_messages;
DROP TABLE shipsite_contact_messages;
ALTER TABLE shipsite_contact_messages_v2 RENAME TO shipsite_contact_messages;
