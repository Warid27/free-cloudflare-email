import { Hono } from 'hono';
import { Env, Variables } from '../types';
import { getCurrentTimestamp, formatUserForResponse, generateUUID, generateRandomEmailPrefix, isValidEmailPrefix } from '../utils';
import { buildAdminInboxQueries, AdminInboxDirection } from '../inboxQuery';
import { sanitizeHtml } from '../sanitizer';
import { requireAdmin } from '../middleware';
import { errorResponse, successResponse } from '../helpers';
import { getSettingWithDefault, invalidateCache } from '../settings-cache';
import { deleteUser, updateSetting, getAddressByString, createAddress } from '../db';

export const adminRoutes = new Hono<{ Bindings: Env; Variables: Variables }>();

// Get all users
adminRoutes.get('/users', requireAdmin, async (c) => {
  try {
    const users = await c.env.DB.prepare(
      'SELECT id, is_admin, is_banned, created_at FROM users ORDER BY created_at DESC'
    ).all();

    return c.json(successResponse({ users: users.results }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch users', 500));
  }
});

// Ban a user
adminRoutes.post('/users/:userId/ban', requireAdmin, async (c) => {
  const userId = c.req.param('userId');
  const now = getCurrentTimestamp();

  try {
    await c.env.DB.prepare(
      'UPDATE users SET is_banned = 1, updated_at = ? WHERE id = ?'
    ).bind(now, userId).run();

    return c.json(successResponse({ message: 'User banned' }));
  } catch (error) {
    return c.json(errorResponse('Failed to ban user', 500));
  }
});

// Unban a user
adminRoutes.post('/users/:userId/unban', requireAdmin, async (c) => {
  const userId = c.req.param('userId');
  const now = getCurrentTimestamp();

  try {
    await c.env.DB.prepare(
      'UPDATE users SET is_banned = 0, updated_at = ? WHERE id = ?'
    ).bind(now, userId).run();

    return c.json(successResponse({ message: 'User unbanned' }));
  } catch (error) {
    return c.json(errorResponse('Failed to unban user', 500));
  }
});

// Delete a user (cascade: emails → sent_emails → permissions → addresses → user)
adminRoutes.delete('/users/:userId', requireAdmin, async (c) => {
  const userId = c.req.param('userId');
  if (!userId) {
    return c.json(errorResponse('Missing userId', 400), 400);
  }

  try {
    await deleteUser(c.env.DB, userId);
    return c.json(successResponse({ message: 'User deleted' }));
  } catch (error) {
    return c.json(errorResponse('Failed to delete user', 500));
  }
});

// Get all emails (admin view)
adminRoutes.get('/emails', requireAdmin, async (c) => {
  const rawLimit = parseInt(c.req.query('limit') || '100');
  const rawOffset = parseInt(c.req.query('offset') || '0');
  const limit = isNaN(rawLimit) ? 100 : Math.min(Math.max(rawLimit, 1), 100);
  const offset = isNaN(rawOffset) ? 0 : Math.max(rawOffset, 0);

  try {
    const emails = await c.env.DB.prepare(
      `SELECT e.id, e.from_address, e.to_address, e.subject, e.received_at, ea.user_id,
              (ea.id IS NULL) AS is_orphan
       FROM emails e
       LEFT JOIN email_addresses ea ON e.address_id = ea.id
       ORDER BY e.received_at DESC
       LIMIT ? OFFSET ?`
    ).bind(limit, offset).all();

    return c.json(successResponse({ emails: emails.results }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch emails', 500));
  }
});

// Get a specific received email by ID (admin view). LEFT JOIN so orphaned
// mail (address row deleted) stays readable from the admin archive.
adminRoutes.get('/emails/:emailId', requireAdmin, async (c) => {
  const emailId = c.req.param('emailId');

  try {
    const email = await c.env.DB.prepare(
      `SELECT e.*, ea.user_id, (ea.id IS NULL) AS is_orphan
       FROM emails e
       LEFT JOIN email_addresses ea ON e.address_id = ea.id
       WHERE e.id = ?`
    ).bind(emailId).first<Record<string, unknown>>();

    if (!email) {
      return c.json(errorResponse('Email not found', 404));
    }

    const sanitized = {
      id: email.id,
      from_address: email.from_address,
      to_address: email.to_address,
      subject: email.subject,
      text_body: email.body_text,
      html_body: sanitizeHtml(email.body_html as string | null),
      received_at: email.received_at,
      expires_at: email.expires_at,
      is_read: email.is_read || 0,
      user_id: email.user_id ?? null,
      is_orphan: email.is_orphan,
    };

    return c.json(successResponse({ email: sanitized }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch email', 500));
  }
});

// Bulk generate random email addresses
adminRoutes.post('/addresses/generate', requireAdmin, async (c) => {
  const body = await c.req.json();
  const { count = 1, prefix } = body;

  if (!Number.isInteger(count) || count < 1 || count > 50) {
    return c.json(errorResponse('Count must be between 1 and 50', 400));
  }

  // Normalize the prefix the same way the email handler normalizes the
  // recipient (lowercase + trim). Without this, an address generated with
  // uppercase letters would never match incoming mail.
  const normalizedPrefix = typeof prefix === 'string' ? prefix.trim().toLowerCase() : '';
  if (normalizedPrefix && !isValidEmailPrefix(normalizedPrefix)) {
    return c.json(errorResponse('Invalid prefix: use letters, numbers, dots, hyphens or underscores', 400));
  }

  try {
    const domain = (await getSettingWithDefault(c.env.DB, 'domain', 'al-warid.web.id')).trim().toLowerCase();

    const now = getCurrentTimestamp();
    const generated: string[] = [];
    const errors: string[] = [];

    for (let i = 0; i < count; i++) {
      try {
        const addressPrefix = normalizedPrefix ? `${normalizedPrefix}-${i + 1}` : generateRandomEmailPrefix();
        const emailAddress = `${addressPrefix}@${domain}`;
        const addressId = generateUUID();

        // Check for duplicates
        const existing = await getAddressByString(c.env.DB, emailAddress);

        if (existing) {
          errors.push(`${emailAddress} already exists`);
          continue;
        }

        // Create with admin as user_id (unassigned)
        await createAddress(c.env.DB, addressId, 'admin', emailAddress, now);

        generated.push(emailAddress);
      } catch (err) {
        errors.push(`Failed to create address #${i + 1}`);
      }
    }

    return c.json(successResponse({
      generated,
      errors,
      count: generated.length,
    }));
  } catch (error) {
    return c.json(errorResponse('Failed to generate addresses', 500));
  }
});

// Get all email addresses
adminRoutes.get('/addresses', requireAdmin, async (c) => {
  try {
    const addresses = await c.env.DB.prepare(
      'SELECT id, user_id, address, created_at FROM email_addresses ORDER BY created_at DESC'
    ).all();

    return c.json(successResponse({ addresses: addresses.results }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch email addresses', 500));
  }
});

// Get email TTL setting
adminRoutes.get('/settings/ttl', requireAdmin, async (c) => {
  try {
    const ttlDays = await getSettingWithDefault(c.env.DB, 'email_ttl_days', '30');
    return c.json(successResponse({ ttl_days: ttlDays }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch TTL setting', 500));
  }
});

// Update email TTL setting. 0 means keep forever: new mail gets no expiry,
// the cleanup cron skips deletion, and existing mail has its expiry cleared
// so switching to 0 also rescues mail that was about to expire.
adminRoutes.put('/settings/ttl', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const raw = body?.ttl_days;
  const ttlDays =
    typeof raw === 'number' || (typeof raw === 'string' && raw.trim() !== '')
      ? Number(raw)
      : NaN;

  if (!Number.isInteger(ttlDays) || ttlDays < 0 || ttlDays > 3650) {
    return c.json(
      errorResponse('Invalid TTL value: use 0 (keep forever) or 1-3650 days', 400),
      400
    );
  }

  try {
    const now = getCurrentTimestamp();
    await updateSetting(c.env.DB, 'email_ttl_days', String(ttlDays), now);
    invalidateCache('email_ttl_days');

    if (ttlDays === 0) {
      await c.env.DB.prepare(
        'UPDATE emails SET expires_at = NULL WHERE expires_at IS NOT NULL'
      ).run();
    }

    return c.json(successResponse({ ttl_days: ttlDays }));
  } catch (error) {
    return c.json(errorResponse('Failed to update TTL setting', 500));
  }
});

// Get domain setting
adminRoutes.get('/settings/domain', requireAdmin, async (c) => {
  try {
    const domain = await getSettingWithDefault(c.env.DB, 'domain', 'your-domain.com');
    return c.json(successResponse({ domain }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch domain setting', 500));
  }
});

// Update domain setting
adminRoutes.put('/settings/domain', requireAdmin, async (c) => {
  const body = await c.req.json();
  const { domain } = body;

  if (!domain) {
    return c.json(errorResponse('Domain is required', 400));
  }

  try {
    const now = getCurrentTimestamp();
    await updateSetting(c.env.DB, 'domain', domain, now);
    invalidateCache('domain');

    return c.json(successResponse({ domain: domain }));
  } catch (error) {
    return c.json(errorResponse('Failed to update domain setting', 500));
  }
});

// Get pending send permission requests
adminRoutes.get('/permissions/pending', requireAdmin, async (c) => {
  try {
    const permissions = await c.env.DB.prepare(
      `SELECT sp.id, sp.address_id, sp.status, sp.requested_at, ea.address, ea.user_id
       FROM send_permissions sp
       INNER JOIN email_addresses ea ON sp.address_id = ea.id
       WHERE sp.status = 'pending'
       ORDER BY sp.requested_at DESC`
    ).all();

    return c.json(successResponse({ permissions: permissions.results }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch pending permissions', 500));
  }
});

// Approve send permission
adminRoutes.post('/permissions/:permissionId/approve', requireAdmin, async (c) => {
  const permissionId = c.req.param('permissionId');
  const admin = c.get('user');
  const now = getCurrentTimestamp();

  try {
    await c.env.DB.prepare(
      'UPDATE send_permissions SET status = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?'
    ).bind('approved', now, admin.id, permissionId).run();

    return c.json(successResponse({ message: 'Permission approved' }));
  } catch (error) {
    return c.json(errorResponse('Failed to approve permission', 500));
  }
});

// Reject send permission
adminRoutes.post('/permissions/:permissionId/reject', requireAdmin, async (c) => {
  const permissionId = c.req.param('permissionId');
  const admin = c.get('user');
  const now = getCurrentTimestamp();

  try {
    await c.env.DB.prepare(
      'UPDATE send_permissions SET status = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?'
    ).bind('rejected', now, admin.id, permissionId).run();

    return c.json(successResponse({ message: 'Permission rejected' }));
  } catch (error) {
    return c.json(errorResponse('Failed to reject permission', 500));
  }
});

// Get all sent emails (admin view)
adminRoutes.get('/sent-emails', requireAdmin, async (c) => {
  const rawLimit = parseInt(c.req.query('limit') || '100');
  const rawOffset = parseInt(c.req.query('offset') || '0');
  const limit = isNaN(rawLimit) ? 100 : Math.min(Math.max(rawLimit, 1), 100);
  const offset = isNaN(rawOffset) ? 0 : Math.max(rawOffset, 0);

  try {
    const emails = await c.env.DB.prepare(
      `SELECT se.id, se.from_address, se.to_address, se.subject, se.sent_at, ea.user_id,
              (ea.id IS NULL) AS is_orphan
       FROM sent_emails se
       LEFT JOIN email_addresses ea ON se.address_id = ea.id
       ORDER BY se.sent_at DESC
       LIMIT ? OFFSET ?`
    ).bind(limit, offset).all();

    return c.json(successResponse({ emails: emails.results }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch sent emails', 500));
  }
});

// Get a specific sent email by ID (admin view)
adminRoutes.get('/sent-emails/:emailId', requireAdmin, async (c) => {
  const emailId = c.req.param('emailId');

  try {
    const email = await c.env.DB.prepare(
      `SELECT se.*, ea.user_id, (ea.id IS NULL) AS is_orphan
       FROM sent_emails se
       LEFT JOIN email_addresses ea ON se.address_id = ea.id
       WHERE se.id = ?`
    ).bind(emailId).first();

    if (!email) {
      return c.json(errorResponse('Sent email not found', 404));
    }

    // Sanitize HTML body to prevent XSS
    const sanitized = {
      ...email,
      body_html: sanitizeHtml(email.body_html as string | null),
    };

    return c.json(successResponse({ email: sanitized }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch sent email', 500));
  }
});

// Get unified inbox (received + sent emails merged by timestamp).
// Supports real pagination over the whole archive plus server-side search,
// direction and date-range filters:
//   ?limit=50&offset=0&q=text&direction=all|received|sent&from=<unix>&to=<unix>
// Response includes total so the UI can show "showing X of Y" and load more
// instead of silently capping the archive at the newest 100 rows.
adminRoutes.get('/inbox', requireAdmin, async (c) => {
  const rawLimit = parseInt(c.req.query('limit') || '50', 10);
  const rawOffset = parseInt(c.req.query('offset') || '0', 10);
  const limit = isNaN(rawLimit) ? 50 : Math.min(Math.max(rawLimit, 1), 100);
  const offset = isNaN(rawOffset) ? 0 : Math.max(rawOffset, 0);

  const q = (c.req.query('q') || '').trim().slice(0, 200) || undefined;
  const rawDirection = c.req.query('direction') || 'all';
  if (!['all', 'received', 'sent'].includes(rawDirection)) {
    return c.json(errorResponse('Invalid direction: use all, received or sent', 400), 400);
  }
  const direction = rawDirection as AdminInboxDirection;

  const parseTimestamp = (value: string | undefined): number | undefined | null => {
    if (value === undefined || value === '') return undefined;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
  };
  const from = parseTimestamp(c.req.query('from'));
  const to = parseTimestamp(c.req.query('to'));
  if (from === null || to === null || (from !== undefined && to !== undefined && from > to)) {
    return c.json(errorResponse('Invalid date range: from/to must be unix seconds with from <= to', 400), 400);
  }

  try {
    // Plain compound SELECT (see inboxQuery.ts): parenthesizing each SELECT
    // is a syntax error in SQLite/D1 and made this endpoint always fail.
    const { query, countQuery, params } = buildAdminInboxQueries({ q, direction, from, to });
    const [page, count] = await Promise.all([
      c.env.DB.prepare(query).bind(...params, limit, offset).all(),
      c.env.DB.prepare(countQuery).bind(...params).first<{ total: number }>(),
    ]);
    const total = count?.total ?? 0;
    const emails = page.results || [];

    return c.json(successResponse({
      emails,
      total,
      pagination: {
        limit,
        offset,
        total,
        has_more: offset + emails.length < total,
      },
    }));
  } catch (error) {
    console.error('Failed to fetch inbox:', error);
    return c.json(errorResponse('Failed to fetch inbox', 500));
  }
});

// Inbox health: makes "emails stored but not visible" and silent archive
// loss diagnosable at a glance. orphan_emails counts stored mail whose
// address row is gone (still visible in the inbox via LEFT JOIN, but worth
// flagging); ttl_days surfaces the retention policy next to the mail count
// so a shrinking archive is explainable instead of mysterious.
adminRoutes.get('/health', requireAdmin, async (c) => {
  try {
    const domain = await getSettingWithDefault(c.env.DB, 'domain', 'your-domain.com');
    const ttlDays = parseInt(await getSettingWithDefault(c.env.DB, 'email_ttl_days', '30'), 10);
    const counts = await c.env.DB.prepare(
      `SELECT
         (SELECT COUNT(*) FROM email_addresses) AS addresses,
         (SELECT COUNT(*) FROM emails) AS emails,
         (SELECT COUNT(*) FROM sent_emails) AS sent_emails,
         (SELECT COUNT(*) FROM emails e LEFT JOIN email_addresses ea ON e.address_id = ea.id WHERE ea.id IS NULL)
           + (SELECT COUNT(*) FROM sent_emails se LEFT JOIN email_addresses ea ON se.address_id = ea.id WHERE ea.id IS NULL) AS orphan_emails,
         (SELECT MAX(received_at) FROM emails) AS last_received_at`
    ).first<{
      addresses: number;
      emails: number;
      sent_emails: number;
      orphan_emails: number;
      last_received_at: number | null;
    }>();

    return c.json(successResponse({
      domain,
      addresses: counts?.addresses ?? 0,
      emails: counts?.emails ?? 0,
      sent_emails: counts?.sent_emails ?? 0,
      orphan_emails: counts?.orphan_emails ?? 0,
      ttl_days: isNaN(ttlDays) ? 30 : ttlDays,
      last_received_at: counts?.last_received_at ?? null,
    }));
  } catch (error) {
    console.error('Failed to fetch admin health:', error);
    return c.json(errorResponse('Failed to fetch health', 500));
  }
});

// Get system statistics
adminRoutes.get('/stats', requireAdmin, async (c) => {
  try {
    const userCount = await c.env.DB.prepare('SELECT COUNT(*) as count FROM users').first();
    const addressCount = await c.env.DB.prepare('SELECT COUNT(*) as count FROM email_addresses').first();
    const emailCount = await c.env.DB.prepare('SELECT COUNT(*) as count FROM emails').first();
    const pendingPermissions = await c.env.DB.prepare(
      "SELECT COUNT(*) as count FROM send_permissions WHERE status = 'pending'"
    ).first();

    return c.json(successResponse({
      users: (userCount as any)?.count || 0,
      addresses: (addressCount as any)?.count || 0,
      emails: (emailCount as any)?.count || 0,
      pending_permissions: (pendingPermissions as any)?.count || 0,
    }));
  } catch (error) {
    return c.json(errorResponse('Failed to fetch statistics', 500));
  }
});
