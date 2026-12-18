import PostalMime from 'postal-mime';
import { Env } from './types';
import { generateUUID, getCurrentTimestamp, calculateExpirationTimestamp, truncateRawEmail } from './utils';
import { getSettingWithDefault } from './settings-cache';
import { getAddressByString } from './db';

async function streamToBuffer(stream: ReadableStream): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  let length = 0;
  for (const chunk of chunks) length += chunk.length;
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

export async function handleIncomingEmail(context: any): Promise<void> {
  const { env, message } = context;
  const db = env.DB as D1Database;

  try {
    // Read the raw email stream into a buffer
    const rawBuffer = await streamToBuffer(message.raw);
    const parser = new PostalMime();
    const email = await parser.parse(rawBuffer);

    const toAddress = message.to.toLowerCase();

    // Use the parsed "From" header if available, as it's more user-friendly than the envelope sender
    let fromAddress = message.from;
    if (email.from) {
      if (email.from.name) {
        fromAddress = `${email.from.name} <${email.from.address}>`;
      } else {
        fromAddress = email.from.address;
      }
    }

    // Check if the email address exists in our system (uses db.ts wrapper)
    const addressRecord = await getAddressByString(db, toAddress);

    if (!addressRecord) {
      // Reject instead of silently dropping, so the sender gets a bounce and
      // the failure is visible in the Cloudflare Email Routing activity log.
      console.log(`Email address not found, rejecting: ${toAddress}`);
      if (typeof message.setReject === 'function') {
        message.setReject(`Address not found: ${toAddress}`);
      }
      return;
    }

    // Get TTL setting (uses in-memory cache — avoids D1 read on every email)
    const ttlDays = parseInt(await getSettingWithDefault(db, 'email_ttl_days', '30'));
    const expiresAt = calculateExpirationTimestamp(ttlDays);

    // Store the email. raw_email is truncated to stay under D1 row limits;
    // if the insert still fails (e.g. very large HTML body), retry once
    // without raw_email so the readable content is not lost.
    const emailId = generateUUID();
    const receivedAt = getCurrentTimestamp();
    const insertSql = `INSERT INTO emails (
          id, address_id, from_address, to_address, subject,
          body_text, body_html, headers, raw_email, received_at, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const baseValues = [
      emailId,
      addressRecord.id,
      fromAddress,
      toAddress,
      email.subject || '',
      email.text || '',
      email.html || '',
      JSON.stringify(email.headers),
    ];
    try {
      await db
        .prepare(insertSql)
        .bind(...baseValues, truncateRawEmail(rawBuffer), receivedAt, expiresAt)
        .run();
    } catch (insertError) {
      console.error('Email insert failed, retrying without raw_email:', insertError);
      await db
        .prepare(insertSql)
        .bind(...baseValues, null, receivedAt, expiresAt)
        .run();
    }

    console.log(`Email stored: ${emailId}`);
  } catch (error) {
    console.error('Error handling incoming email:', error);
    throw error;
  }
}

// Cleanup expired emails (can be called via cron trigger).
// Retention 0 = keep forever: cleanup is skipped entirely, so mail stored
// before the setting changed is preserved too.
export async function cleanupExpiredEmails(env: Env): Promise<number> {
  const db = env.DB;
  const now = getCurrentTimestamp();

  try {
    const ttlDays = parseInt(await getSettingWithDefault(db, 'email_ttl_days', '30'), 10);
    if (ttlDays === 0) return 0;

    const result = await db
      .prepare('DELETE FROM emails WHERE expires_at IS NOT NULL AND expires_at < ?')
      .bind(now)
      .run();

    return result.meta.changes;
  } catch (error) {
    console.error('Error cleaning up expired emails:', error);
    return 0;
  }
}
