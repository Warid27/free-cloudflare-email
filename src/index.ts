import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Env, Variables } from './types';
import { requireAuth, requireAdmin } from './middleware';
import { userRoutes } from './routes/user.js';
import { emailAddressRoutes } from './routes/emailAddress.js';
import { emailRoutes } from './routes/email.js';
import { adminRoutes } from './routes/admin.js';
import { handleIncomingEmail } from './emailHandler.js';
import { serveUI } from './ui.js';

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// Global error handler
app.onError((err, c) => {
  console.error(`[ERROR] ${c.req.method} ${c.req.path}:`, err);
  return c.json({ error: 'Internal server error' }, 500);
});

// CORS middleware
app.use('/*', cors({
  origin: (origin, c) => {
    const env = c.env as Env;
    const allowed = env.CORS_ORIGINS?.split(',').map(s => s.trim()) || [];
    // Allow requests with no origin (e.g. curl, mobile apps)
    if (!origin) return origin;
    if (allowed.includes(origin)) return origin;
    // Check wildcard patterns (e.g. *.pages.dev)
    for (const pattern of allowed) {
      if (pattern.includes('*')) {
        // Escape dots, then replace * with a subdomain-safe pattern
        const escaped = pattern.replace(/[.]/g, '\\.').replace(/\*/g, '[a-zA-Z0-9-]+');
        const regex = new RegExp('^' + escaped + '$');
        if (regex.test(origin)) return origin;
      }
    }
    return '';
  },
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// UI Pages (login, dashboard, admin)
app.get('/', serveUI);
app.get('/login', serveUI);
app.get('/dashboard', serveUI);
app.get('/admin', serveUI);

// Health check
app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: Date.now() });
});

// Email webhook handler for manual testing. Disabled unless WEBHOOK_SECRET
// is set; send the raw RFC 822 message as the request body and pass the
// envelope via ?from=...&to=... (or X-Email-From / X-Email-To headers).
app.post('/webhook/email', async (c) => {
  const env = c.env as Env;
  if (!env.WEBHOOK_SECRET) {
    return c.json({ error: 'Webhook disabled: WEBHOOK_SECRET is not set' }, 503);
  }
  const authHeader = c.req.header('Authorization');
  const providedSecret = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : '';
  if (providedSecret !== env.WEBHOOK_SECRET) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const from = c.req.query('from') || c.req.header('X-Email-From') || '';
  const to = c.req.query('to') || c.req.header('X-Email-To') || '';
  if (!from || !to || !c.req.raw.body) {
    return c.json({ error: 'Missing from/to or raw email body' }, 400);
  }

  let rejectReason = '';
  const message = {
    from,
    to,
    raw: c.req.raw.body,
    headers: c.req.raw.headers,
    setReject(reason: string) {
      rejectReason = reason;
    },
  };

  try {
    await handleIncomingEmail({ env, message });
    if (rejectReason) {
      return c.json({ error: rejectReason }, 422);
    }
    return c.json({ success: true });
  } catch (error) {
    console.error('Email webhook error:', error);
    return c.json({ error: 'Failed to process email' }, 500);
  }
});

// API routes
app.route('/api/user', userRoutes);
app.route('/api/user/', userRoutes);
app.route('/api/addresses', emailAddressRoutes);
app.route('/api/addresses/', emailAddressRoutes);
app.route('/api/emails', emailRoutes);
app.route('/api/emails/', emailRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/admin/', adminRoutes);

// Email handler for Cloudflare Email Routing
async function email(message: any, env: Env, ctx: ExecutionContext): Promise<void> {
  try {
    await handleIncomingEmail({ env, message });
  } catch (error) {
    // Rethrow so the failure is visible as an error in Cloudflare logs
    // instead of looking like a successfully handled message.
    console.error('Email handler error:', error);
    throw error;
  }
}

export default {
  fetch: app.fetch,
  email,
  // Cloudflare Cron Trigger handler
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    // Import cleanupExpiredEmails dynamically to avoid circular deps
    const mod = await import('./emailHandler.js');
    const deleted = await mod.cleanupExpiredEmails(env);
    if (deleted > 0) {
      console.log(`[CRON] Deleted ${deleted} expired emails.`);
    } else {
      console.log('[CRON] No expired emails to delete.');
    }
  },
};
