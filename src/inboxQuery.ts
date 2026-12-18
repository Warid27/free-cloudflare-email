// Unified admin inbox: received + sent emails interleaved by timestamp.
//
// NOTE: SQLite/D1 does not accept parentheses around the individual SELECTs
// of a compound query ("near \"(\": syntax error"). The previous version of
// this query wrapped each SELECT in parentheses, so /api/admin/inbox always
// failed with a 500 and the admin UI rendered the error as "No emails yet"
// even though the emails were stored. Keep this as a plain compound SELECT.
export const ADMIN_INBOX_QUERY = `
  SELECT e.id, e.from_address, e.to_address, e.subject, e.received_at AS timestamp, ea.user_id, 'received' AS direction
  FROM emails e
  INNER JOIN email_addresses ea ON e.address_id = ea.id
  UNION ALL
  SELECT se.id, se.from_address, se.to_address, se.subject, se.sent_at AS timestamp, ea.user_id, 'sent' AS direction
  FROM sent_emails se
  INNER JOIN email_addresses ea ON se.address_id = ea.id
  ORDER BY timestamp DESC
  LIMIT ? OFFSET ?
`;
