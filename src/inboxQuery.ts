// Unified admin inbox: received + sent emails interleaved by timestamp.
//
// NOTE: SQLite/D1 does not accept parentheses around the individual SELECTs
// of a compound query ("near \"(\": syntax error"). An earlier version of
// this query wrapped each SELECT in parentheses, so /api/admin/inbox always
// failed with a 500 and the admin UI rendered the error as "No emails yet"
// even though the emails were stored. Keep this as a plain compound SELECT.
//
// The address JOIN is a LEFT JOIN on purpose: mail whose address row was
// deleted (orphaned mail) must stay visible in the admin archive instead of
// silently disappearing from every listing while still occupying the DB.
// Orphaned rows come back with user_id = NULL and is_orphan = 1.

export type AdminInboxDirection = 'all' | 'received' | 'sent';

export interface AdminInboxFilters {
  /** Free-text search over from/to/subject (server-side, LIKE-escaped). */
  q?: string;
  direction?: AdminInboxDirection;
  /** Inclusive lower bound, unix seconds. */
  from?: number;
  /** Inclusive upper bound, unix seconds. */
  to?: number;
}

export interface AdminInboxQueries {
  /** Page query; bind [...params, limit, offset]. */
  query: string;
  /** Total-count query for the same filters; bind [...params]. */
  countQuery: string;
  params: (string | number)[];
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

interface Branch {
  select: string;
  countSelect: string;
  params: (string | number)[];
}

function buildBranch(
  direction: 'received' | 'sent',
  filters: AdminInboxFilters
): Branch {
  const isReceived = direction === 'received';
  const alias = isReceived ? 'e' : 'se';
  const table = isReceived ? 'emails' : 'sent_emails';
  const timeColumn = isReceived ? 'received_at' : 'sent_at';
  const isRead = isReceived ? `${alias}.is_read` : '1';

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  const q = filters.q?.trim();
  if (q) {
    const pattern = `%${escapeLike(q)}%`;
    conditions.push(
      `(${alias}.from_address LIKE ? ESCAPE '\\' COLLATE NOCASE` +
        ` OR ${alias}.to_address LIKE ? ESCAPE '\\' COLLATE NOCASE` +
        ` OR COALESCE(${alias}.subject, '') LIKE ? ESCAPE '\\' COLLATE NOCASE)`
    );
    params.push(pattern, pattern, pattern);
  }
  if (filters.from !== undefined) {
    conditions.push(`${alias}.${timeColumn} >= ?`);
    params.push(filters.from);
  }
  if (filters.to !== undefined) {
    conditions.push(`${alias}.${timeColumn} <= ?`);
    params.push(filters.to);
  }

  const where = conditions.length ? `\n  WHERE ${conditions.join(' AND ')}` : '';
  const fromJoin = `FROM ${table} ${alias}\n  LEFT JOIN email_addresses ea ON ${alias}.address_id = ea.id`;

  return {
    select:
      `SELECT ${alias}.id, ${alias}.from_address, ${alias}.to_address, ${alias}.subject, ` +
      `${alias}.${timeColumn} AS timestamp, ea.user_id, '${direction}' AS direction, ` +
      `${isRead} AS is_read, (ea.id IS NULL) AS is_orphan\n  ${fromJoin}${where}`,
    countSelect: `SELECT COUNT(*) ${fromJoin}${where}`,
    params,
  };
}

/**
 * Build the page + total-count queries for the unified admin inbox.
 * Filters apply identically to both so the UI can show "X of Y" and page
 * through the whole archive, not just the newest 100 rows.
 */
export function buildAdminInboxQueries(
  filters: AdminInboxFilters = {}
): AdminInboxQueries {
  const direction = filters.direction ?? 'all';
  const branches: Branch[] = [];
  if (direction === 'all' || direction === 'received') {
    branches.push(buildBranch('received', filters));
  }
  if (direction === 'all' || direction === 'sent') {
    branches.push(buildBranch('sent', filters));
  }

  const params = branches.flatMap((b) => b.params);
  const query =
    branches.map((b) => b.select).join('\n  UNION ALL\n  ') +
    // ORDER BY on a compound SELECT takes result-column positions/names only.
    '\n  ORDER BY 5 DESC, 1 DESC\n  LIMIT ? OFFSET ?';
  // Sum of per-branch counts; avoids wrapping the compound SELECT.
  const countQuery =
    'SELECT ' +
    branches.map((b) => `(${b.countSelect})`).join(' + ') +
    ' AS total';

  return { query, countQuery, params };
}

/** Unfiltered first-page query (kept for the regression test / callers). */
export const ADMIN_INBOX_QUERY = buildAdminInboxQueries().query;
