// Regression tests for the admin inbox visibility/archive bugs.
//
// 1. The unified inbox query previously wrapped each SELECT of the UNION ALL
//    in parentheses, which is a syntax error in SQLite/D1. /api/admin/inbox
//    therefore always returned 500 and the admin UI showed "No emails yet"
//    even though received mail was stored (stats showed emails = 1).
// 2. The inbox used INNER JOIN email_addresses, so mail whose address row
//    was deleted (orphaned mail) never appeared anywhere in the admin UI.
// 3. The UI only ever loaded the newest 100 rows and searched client-side,
//    so older mail was unreachable once the archive grew past one page.
//
// Run with: npm test   (Node >= 22, uses the built-in node:sqlite)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { ADMIN_INBOX_QUERY, buildAdminInboxQueries } from '../src/inboxQuery.ts';

function seedDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE email_addresses (id TEXT PRIMARY KEY, user_id TEXT, address TEXT);
    CREATE TABLE emails (
      id TEXT PRIMARY KEY, address_id TEXT, from_address TEXT,
      to_address TEXT, subject TEXT, received_at INTEGER, is_read INTEGER DEFAULT 0
    );
    CREATE TABLE sent_emails (
      id TEXT PRIMARY KEY, address_id TEXT, from_address TEXT,
      to_address TEXT, subject TEXT, sent_at INTEGER
    );
    INSERT INTO email_addresses VALUES ('a1', 'admin', 'elevenlabs-1@example.com');
    INSERT INTO emails VALUES
      ('e1', 'a1', 'noreply@elevenlabs.io', 'elevenlabs-1@example.com', 'Verify your email', 200, 0),
      ('e-old', 'a1', 'old@example.org', 'elevenlabs-1@example.com', 'Ancient archive mail', 50, 1),
      ('e-orphan', 'deleted-address', 'ghost@example.org', 'gone@example.com', '100% orphaned_now', 150, 0);
    INSERT INTO sent_emails VALUES
      ('s1', 'a1', 'elevenlabs-1@example.com', 'someone@example.org', 'Hello', 100),
      ('s-orphan', 'deleted-address', 'gone@example.com', 'someone@example.org', 'Sent long ago', 25);
  `);
  return db;
}

function runInbox(db, filters = {}, limit = 100, offset = 0) {
  const { query, countQuery, params } = buildAdminInboxQueries(filters);
  return {
    rows: db.prepare(query).all(...params, limit, offset),
    total: db.prepare(countQuery).get(...params).total,
  };
}

test('admin inbox query returns stored received mail (bulk-generated address)', () => {
  const db = seedDb();
  const rows = db.prepare(ADMIN_INBOX_QUERY).all(100, 0);
  assert.equal(rows[0].id, 'e1');
  assert.equal(rows[0].direction, 'received');
  assert.equal(rows[0].to_address, 'elevenlabs-1@example.com');
});

test('orphaned mail (address deleted) stays visible and flagged', () => {
  const db = seedDb();
  const { rows, total } = runInbox(db);
  assert.equal(total, 5);
  const orphan = rows.find((r) => r.id === 'e-orphan');
  assert.ok(orphan, 'orphaned received mail must appear in the admin inbox');
  assert.equal(orphan.user_id, null);
  assert.equal(orphan.is_orphan, 1);
  const sentOrphan = rows.find((r) => r.id === 's-orphan');
  assert.ok(sentOrphan, 'orphaned sent mail must appear in the admin inbox');
  assert.equal(sentOrphan.is_orphan, 1);
  assert.equal(rows.find((r) => r.id === 'e1').is_orphan, 0);
});

test('pagination walks the whole archive with a matching total', () => {
  const db = seedDb();
  const seen = [];
  for (let offset = 0; offset < 5; offset += 2) {
    const { rows, total } = runInbox(db, {}, 2, offset);
    assert.equal(total, 5);
    seen.push(...rows.map((r) => r.id));
  }
  assert.deepEqual(seen, ['e1', 'e-orphan', 's1', 'e-old', 's-orphan']);
});

test('server-side search matches from/to/subject and escapes LIKE wildcards', () => {
  const db = seedDb();
  assert.deepEqual(runInbox(db, { q: 'elevenlabs' }).rows.map((r) => r.id), ['e1', 's1', 'e-old']);
  // "%" and "_" in the query are literals, not wildcards.
  assert.deepEqual(runInbox(db, { q: '100%' }).rows.map((r) => r.id), ['e-orphan']);
  assert.deepEqual(runInbox(db, { q: 'orphaned_now' }).rows.map((r) => r.id), ['e-orphan']);
  assert.equal(runInbox(db, { q: '100_' }).total, 0);
  assert.equal(runInbox(db, { q: 'no-such-mail' }).total, 0);
});

test('direction and date-range filters apply to rows and total', () => {
  const db = seedDb();
  assert.deepEqual(
    runInbox(db, { direction: 'received' }).rows.map((r) => r.id),
    ['e1', 'e-orphan', 'e-old']
  );
  assert.deepEqual(
    runInbox(db, { direction: 'sent' }).rows.map((r) => r.id),
    ['s1', 's-orphan']
  );
  const ranged = runInbox(db, { from: 100, to: 200 });
  assert.deepEqual(ranged.rows.map((r) => r.id), ['e1', 'e-orphan', 's1']);
  assert.equal(ranged.total, 3);
});

test('address lookup is case-insensitive with COLLATE NOCASE', () => {
  const db = seedDb();
  const row = db
    .prepare('SELECT id FROM email_addresses WHERE address = ? COLLATE NOCASE')
    .get('ElevenLabs-1@Example.COM');
  assert.equal(row.id, 'a1');
});
