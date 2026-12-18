// Regression test for the admin inbox visibility bug.
//
// The unified inbox query previously wrapped each SELECT of the UNION ALL
// in parentheses, which is a syntax error in SQLite/D1. /api/admin/inbox
// therefore always returned 500 and the admin UI showed "No emails yet"
// even though received mail was stored (stats showed emails = 1).
//
// Run with: npm test   (Node >= 22, uses the built-in node:sqlite)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { ADMIN_INBOX_QUERY } from '../src/inboxQuery.ts';

function seedDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE email_addresses (id TEXT PRIMARY KEY, user_id TEXT, address TEXT);
    CREATE TABLE emails (
      id TEXT PRIMARY KEY, address_id TEXT, from_address TEXT,
      to_address TEXT, subject TEXT, received_at INTEGER
    );
    CREATE TABLE sent_emails (
      id TEXT PRIMARY KEY, address_id TEXT, from_address TEXT,
      to_address TEXT, subject TEXT, sent_at INTEGER
    );
    INSERT INTO email_addresses VALUES ('a1', 'admin', 'elevenlabs-1@example.com');
    INSERT INTO emails VALUES
      ('e1', 'a1', 'noreply@elevenlabs.io', 'elevenlabs-1@example.com', 'Verify your email', 200);
    INSERT INTO sent_emails VALUES
      ('s1', 'a1', 'elevenlabs-1@example.com', 'someone@example.org', 'Hello', 100);
  `);
  return db;
}

test('admin inbox query returns stored received mail (bulk-generated address)', () => {
  const db = seedDb();
  const rows = db.prepare(ADMIN_INBOX_QUERY).all(100, 0);
  assert.equal(rows.length, 2);
  // Newest first: the received verification email leads.
  assert.equal(rows[0].id, 'e1');
  assert.equal(rows[0].direction, 'received');
  assert.equal(rows[0].to_address, 'elevenlabs-1@example.com');
  assert.equal(rows[1].direction, 'sent');
});

test('admin inbox query paginates', () => {
  const db = seedDb();
  const page = db.prepare(ADMIN_INBOX_QUERY).all(1, 1);
  assert.equal(page.length, 1);
  assert.equal(page[0].id, 's1');
});

test('address lookup is case-insensitive with COLLATE NOCASE', () => {
  const db = seedDb();
  const row = db
    .prepare('SELECT id FROM email_addresses WHERE address = ? COLLATE NOCASE')
    .get('ElevenLabs-1@Example.COM');
  assert.equal(row.id, 'a1');
});
