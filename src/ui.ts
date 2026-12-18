import { Context } from 'hono';

export async function serveUI(c: Context) {
    const path = c.req.path;

    if (path === '/' || path === '/login') {
        return c.html(getLoginPage());
    } else if (path === '/dashboard') {
        return c.html(getDashboardPage());
    } else if (path === '/admin') {
        return c.html(getAdminPage());
    }

    return c.html(getLoginPage());
}

// ---------------------------------------------------------------------------
// Shared design system
//
// One visual language for login, dashboard, and admin: neutral surfaces, a
// single indigo accent, system fonts, inline SVG icons, and no external
// assets (no CDN fonts or scripts) so pages stay fast and private.
// Dark mode follows the OS via prefers-color-scheme.
// ---------------------------------------------------------------------------

function getSharedHead(title: string) {
    return `
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <title>${title}</title>
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%234f46e5'/%3E%3Cpath d='M14 22l18 13 18-13v20a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z' fill='none' stroke='white' stroke-width='4' stroke-linejoin='round'/%3E%3C/svg%3E">
    <style>
        :root {
            --bg: #f4f5f7;
            --bg-subtle: #eceef2;
            --surface: #ffffff;
            --surface-hover: #f6f7f9;
            --surface-active: #eef0fe;
            --text: #16181d;
            --text-2: #565d6b;
            --text-3: #8a919e;
            --border: #e2e5ea;
            --border-strong: #ccd1da;
            --accent: #4f46e5;
            --accent-hover: #4338ca;
            --accent-soft: #eef0fe;
            --on-accent: #ffffff;
            --success: #15803d;
            --success-soft: #e7f6ec;
            --warning: #b45309;
            --warning-soft: #fdf1e0;
            --danger: #dc2626;
            --danger-soft: #fdecec;
            --sidebar-bg: #14161c;
            --sidebar-hover: rgba(255,255,255,.07);
            --sidebar-active: rgba(255,255,255,.12);
            --sidebar-text: rgba(255,255,255,.62);
            --sidebar-text-strong: #ffffff;
            --radius: 10px;
            --radius-lg: 16px;
            --shadow: 0 1px 2px rgba(16,18,25,.06), 0 1px 3px rgba(16,18,25,.05);
            --shadow-lg: 0 16px 40px rgba(16,18,25,.18);
            --ring: 0 0 0 3px rgba(79,70,229,.25);
            --transition: .18s cubic-bezier(.4,0,.2,1);
        }
        @media (prefers-color-scheme: dark) {
            :root {
                --bg: #0e1014;
                --bg-subtle: #171a21;
                --surface: #171a21;
                --surface-hover: #1e222c;
                --surface-active: #23264a;
                --text: #eef0f4;
                --text-2: #a7aeba;
                --text-3: #767e8d;
                --border: #262b36;
                --border-strong: #343b49;
                --accent: #818cf8;
                --accent-hover: #a5b4fc;
                --accent-soft: #23264a;
                --on-accent: #14161c;
                --success: #4ade80;
                --success-soft: #14301f;
                --warning: #fbbf24;
                --warning-soft: #38290d;
                --danger: #f87171;
                --danger-soft: #3a1717;
                --sidebar-bg: #0a0c10;
                --shadow: 0 1px 2px rgba(0,0,0,.4);
                --shadow-lg: 0 16px 40px rgba(0,0,0,.55);
                --ring: 0 0 0 3px rgba(129,140,248,.35);
            }
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }
        html { -webkit-text-size-adjust: 100%; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
                "Helvetica Neue", Arial, "Noto Sans", sans-serif;
            background: var(--bg);
            color: var(--text);
            min-height: 100vh;
            line-height: 1.55;
            font-size: 15px;
            -webkit-font-smoothing: antialiased;
        }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 4px; }
        :focus-visible { outline: none; box-shadow: var(--ring); border-radius: 6px; }
        button { font-family: inherit; }
        a { color: var(--accent); }

        /* Buttons */
        .btn {
            display: inline-flex; align-items: center; justify-content: center; gap: .5rem;
            padding: .55rem 1rem; border-radius: var(--radius);
            font-size: .875rem; font-weight: 550; line-height: 1.2;
            cursor: pointer; border: 1px solid transparent;
            transition: background var(--transition), border-color var(--transition),
                color var(--transition), transform var(--transition);
            text-decoration: none; white-space: nowrap; background: none; color: var(--text);
        }
        .btn svg { width: 17px; height: 17px; flex-shrink: 0; }
        .btn:disabled { opacity: .55; cursor: not-allowed; }
        .btn-primary { background: var(--accent); color: var(--on-accent); }
        .btn-primary:hover:not(:disabled) { background: var(--accent-hover); }
        .btn-secondary { background: var(--surface); color: var(--text-2); border-color: var(--border); }
        .btn-secondary:hover:not(:disabled) { background: var(--surface-hover); color: var(--text); border-color: var(--border-strong); }
        .btn-danger { background: var(--danger-soft); color: var(--danger); }
        .btn-danger:hover:not(:disabled) { background: var(--danger); color: #fff; }
        .btn-ghost { color: var(--text-2); }
        .btn-ghost:hover:not(:disabled) { background: var(--surface-hover); color: var(--text); }
        .btn-sm { padding: .35rem .7rem; font-size: .8125rem; border-radius: 8px; }
        .btn-icon { padding: .5rem; border-radius: 9px; }
        .btn-block { width: 100%; padding: .75rem 1rem; font-size: .9375rem; }

        /* Forms */
        label, .form-label {
            display: block; margin-bottom: .45rem;
            font-size: .8125rem; font-weight: 550; color: var(--text-2);
        }
        .input-group, .form-group { margin-bottom: 1.1rem; }
        .field-hint { font-size: .8rem; color: var(--text-3); margin-top: .4rem; }
        input, select, textarea, .form-input {
            width: 100%; padding: .65rem .85rem;
            background: var(--surface); border: 1px solid var(--border);
            border-radius: var(--radius); color: var(--text);
            font-family: inherit; font-size: .9375rem;
            transition: border-color var(--transition), box-shadow var(--transition);
        }
        textarea { resize: vertical; line-height: 1.6; }
        input::placeholder, textarea::placeholder { color: var(--text-3); }
        input:focus, select:focus, textarea:focus, .form-input:focus {
            outline: none; border-color: var(--accent); box-shadow: var(--ring);
        }

        /* Surfaces */
        .card {
            background: var(--surface); border: 1px solid var(--border);
            border-radius: var(--radius-lg); box-shadow: var(--shadow);
        }
        .card-pad { padding: 1.5rem; }
        .card-title {
            padding: 1.1rem 1.5rem; font-size: 1rem; font-weight: 650;
            border-bottom: 1px solid var(--border);
            display: flex; align-items: center; justify-content: space-between; gap: 1rem;
        }

        /* Badges & chips */
        .badge {
            display: inline-flex; align-items: center; gap: .35rem;
            padding: .18rem .6rem; border-radius: 999px;
            font-size: .72rem; font-weight: 600; letter-spacing: .01em; white-space: nowrap;
        }
        .badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
        .badge-success, .badge-active { background: var(--success-soft); color: var(--success); }
        .badge-warning { background: var(--warning-soft); color: var(--warning); }
        .badge-danger, .badge-inactive { background: var(--danger-soft); color: var(--danger); }
        .badge-info { background: var(--accent-soft); color: var(--accent); }
        .badge-neutral { background: var(--bg-subtle); color: var(--text-2); }
        .chip {
            display: inline-flex; align-items: center; gap: .4rem;
            padding: .3rem .7rem; border-radius: 999px;
            background: var(--bg-subtle); color: var(--text-2);
            font-size: .8rem; font-weight: 500; max-width: 100%;
        }
        .chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        /* Avatar with sender initials */
        .avatar {
            width: 40px; height: 40px; border-radius: 50%; flex-shrink: 0;
            display: flex; align-items: center; justify-content: center;
            font-weight: 650; font-size: .9rem; color: #fff;
            background: hsl(var(--avatar-hue, 240) 55% 48%);
            user-select: none;
        }
        .avatar-sm { width: 32px; height: 32px; font-size: .78rem; }

        /* App shell: sidebar + main */
        .app-layout { display: grid; grid-template-columns: 264px minmax(0, 1fr); min-height: 100vh; }
        .sidebar {
            background: var(--sidebar-bg); color: var(--sidebar-text);
            padding: 1.4rem 1rem; display: flex; flex-direction: column;
            height: 100vh; position: sticky; top: 0; z-index: 60;
        }
        .brand {
            display: flex; align-items: center; gap: .7rem;
            padding: .2rem .6rem 1.4rem; color: var(--sidebar-text-strong);
            font-size: 1.12rem; font-weight: 700; letter-spacing: -.02em;
        }
        .brand-mark {
            width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
            display: flex; align-items: center; justify-content: center; color: #fff;
        }
        .brand-mark svg { width: 19px; height: 19px; }
        .brand small { display: block; font-size: .72rem; font-weight: 500; color: var(--sidebar-text); letter-spacing: .02em; }
        .sidebar-label {
            font-size: .66rem; font-weight: 650; text-transform: uppercase;
            letter-spacing: .12em; color: rgba(255,255,255,.34);
            padding: 1.1rem .7rem .45rem;
        }
        .nav-item {
            display: flex; align-items: center; gap: .75rem;
            padding: .62rem .7rem; margin-bottom: 2px;
            color: var(--sidebar-text); text-decoration: none;
            border-radius: 9px; cursor: pointer; font-size: .92rem; font-weight: 500;
            border: none; background: none; width: 100%; text-align: left;
            transition: background var(--transition), color var(--transition);
        }
        .nav-item svg { width: 19px; height: 19px; flex-shrink: 0; opacity: .85; }
        .nav-item:hover { background: var(--sidebar-hover); color: var(--sidebar-text-strong); }
        .nav-item.active { background: var(--sidebar-active); color: var(--sidebar-text-strong); }
        .nav-item .nav-count {
            margin-left: auto; font-size: .72rem; font-weight: 650;
            background: rgba(255,255,255,.14); color: #fff;
            padding: .08rem .5rem; border-radius: 999px;
        }
        .sidebar-footer { margin-top: auto; padding-top: 1rem; border-top: 1px solid rgba(255,255,255,.09); }
        .main-content { padding: 2rem 2.4rem 3rem; min-width: 0; max-width: 1240px; width: 100%; margin: 0 auto; }
        .page-head {
            display: flex; align-items: flex-start; justify-content: space-between;
            gap: 1rem; margin-bottom: 1.6rem; flex-wrap: wrap;
        }
        .page-title { font-size: 1.55rem; font-weight: 700; letter-spacing: -.025em; line-height: 1.2; }
        .page-subtitle { color: var(--text-2); font-size: .92rem; margin-top: .25rem; }
        .menu-btn { display: none; }
        .sidebar-overlay {
            display: none; position: fixed; inset: 0; z-index: 55;
            background: rgba(10,11,16,.5); backdrop-filter: blur(2px);
        }
        .sidebar-overlay.open { display: block; }

        /* Mobile bottom navigation */
        .mobile-nav {
            display: none; position: fixed; bottom: 0; left: 0; right: 0; z-index: 70;
            background: var(--surface); border-top: 1px solid var(--border);
            padding: .45rem .5rem calc(.45rem + env(safe-area-inset-bottom));
            justify-content: space-around;
        }
        .mobile-nav-item {
            display: flex; flex-direction: column; align-items: center; gap: .18rem;
            color: var(--text-3); text-decoration: none; font-size: .68rem; font-weight: 550;
            padding: .3rem .7rem; border-radius: 9px; border: none; background: none; cursor: pointer;
        }
        .mobile-nav-item svg { width: 21px; height: 21px; }
        .mobile-nav-item.active { color: var(--accent); background: var(--accent-soft); }

        /* Tables */
        .table-container { overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; font-size: .9rem; }
        th {
            text-align: left; padding: .7rem 1.1rem; font-weight: 600;
            color: var(--text-3); font-size: .7rem; text-transform: uppercase;
            letter-spacing: .06em; border-bottom: 1px solid var(--border);
            background: var(--bg-subtle); white-space: nowrap;
        }
        td { padding: .8rem 1.1rem; border-bottom: 1px solid var(--border); color: var(--text-2); vertical-align: middle; }
        tbody tr { transition: background var(--transition); }
        tbody tr:hover td { background: var(--surface-hover); }
        tbody tr:last-child td { border-bottom: none; }
        .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .85em; }

        /* Empty / loading states */
        .empty-state { text-align: center; padding: 3.2rem 1.5rem; color: var(--text-3); }
        .empty-state .empty-icon {
            width: 56px; height: 56px; margin: 0 auto 1rem; border-radius: 18px;
            background: var(--bg-subtle); color: var(--text-3);
            display: flex; align-items: center; justify-content: center;
        }
        .empty-state .empty-icon svg { width: 27px; height: 27px; }
        .empty-state h3 { color: var(--text-2); font-size: 1rem; font-weight: 650; margin-bottom: .3rem; }
        .empty-state p { font-size: .9rem; max-width: 380px; margin: 0 auto; }
        .skeleton { border-radius: 8px; background: linear-gradient(90deg, var(--bg-subtle) 25%, var(--surface-hover) 50%, var(--bg-subtle) 75%); background-size: 200% 100%; animation: shimmer 1.3s infinite; }
        @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
        .skeleton-row { display: flex; gap: .9rem; align-items: center; padding: 1rem 1.25rem; border-bottom: 1px solid var(--border); }
        .spinner {
            width: 18px; height: 18px; border-radius: 50%; flex-shrink: 0;
            border: 2px solid var(--border-strong); border-top-color: var(--accent);
            animation: spin .7s linear infinite; display: inline-block;
        }
        .rotating { animation: spin .8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .fade-in { animation: fadeIn .35s ease-out both; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

        /* Inline message (login) */
        .message {
            padding: .75rem 1rem; border-radius: var(--radius); margin-bottom: 1.2rem;
            display: none; font-weight: 550; font-size: .875rem;
        }
        .message.success { background: var(--success-soft); color: var(--success); display: block; }
        .message.error { background: var(--danger-soft); color: var(--danger); display: block; }

        /* Toasts */
        .toast-stack {
            position: fixed; bottom: 1.25rem; right: 1.25rem; z-index: 200;
            display: flex; flex-direction: column; gap: .6rem; max-width: min(92vw, 380px);
        }
        .toast {
            display: flex; align-items: flex-start; gap: .65rem;
            background: var(--text); color: var(--bg);
            padding: .8rem 1rem; border-radius: 12px; box-shadow: var(--shadow-lg);
            font-size: .9rem; font-weight: 500; animation: toastIn .25s ease-out both;
        }
        .toast svg { width: 18px; height: 18px; flex-shrink: 0; margin-top: 1px; }
        .toast.success svg { color: #4ade80; }
        .toast.error svg { color: #f87171; }
        .toast.leaving { opacity: 0; transform: translateY(6px); transition: all .25s ease; }
        @keyframes toastIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

        /* Modal */
        .modal {
            position: fixed; inset: 0; z-index: 120;
            background: rgba(10,11,16,.52); backdrop-filter: blur(4px);
            display: none; align-items: center; justify-content: center; padding: 1rem;
        }
        .modal.open { display: flex; }
        .modal-content {
            width: 100%; max-width: 560px; max-height: 88vh; overflow-y: auto;
            background: var(--surface); border: 1px solid var(--border);
            border-radius: 18px; box-shadow: var(--shadow-lg);
            animation: modalIn .22s cubic-bezier(.34,1.4,.64,1) both;
        }
        .modal-content.wide { max-width: 760px; }
        @keyframes modalIn { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
        .modal-head {
            display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem;
            padding: 1.3rem 1.5rem 0;
        }
        .modal-head h2 { font-size: 1.15rem; font-weight: 700; letter-spacing: -.02em; }
        .modal-body { padding: 1.2rem 1.5rem 1.5rem; }
        .modal-foot {
            display: flex; justify-content: flex-end; gap: .7rem;
            padding: 0 1.5rem 1.5rem; flex-wrap: wrap;
        }

        /* Sandboxed email body */
        .email-frame { width: 100%; min-height: 46vh; border: 0; display: block; background: #fff; }
        .email-text {
            white-space: pre-wrap; word-break: break-word;
            font-family: inherit; font-size: .95rem; line-height: 1.7; color: var(--text);
            padding: 1.4rem 1.6rem;
        }

        @media (max-width: 1024px) {
            .app-layout { grid-template-columns: 1fr; }
            .sidebar {
                position: fixed; left: 0; top: 0; width: 280px;
                transform: translateX(-105%); transition: transform .28s cubic-bezier(.4,0,.2,1);
                box-shadow: var(--shadow-lg);
            }
            .sidebar.open { transform: none; }
            .menu-btn { display: inline-flex; }
            .main-content { padding: 1.4rem 1.2rem 5.5rem; }
            .mobile-nav { display: flex; }
            .toast-stack { bottom: 5.2rem; }
        }
        @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
        }
    </style>`;
}

// Client helpers shared by every page. Kept as one string so login, dashboard,
// and admin escape HTML, toast, and render email bodies exactly the same way.
const CLIENT_HELPERS = `
        const API_BASE = '/api';

        function escapeHtml(text) {
            if (text === null || text === undefined) return '';
            const div = document.createElement('div');
            div.textContent = String(text);
            return div.innerHTML;
        }

        function toast(text, type) {
            let stack = document.querySelector('.toast-stack');
            if (!stack) {
                stack = document.createElement('div');
                stack.className = 'toast-stack';
                stack.setAttribute('aria-live', 'polite');
                document.body.appendChild(stack);
            }
            const el = document.createElement('div');
            el.className = 'toast ' + (type || 'success');
            const icon = type === 'error'
                ? '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/></svg>'
                : '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';
            el.innerHTML = icon + '<span></span>';
            el.querySelector('span').textContent = text;
            stack.appendChild(el);
            setTimeout(() => {
                el.classList.add('leaving');
                setTimeout(() => el.remove(), 260);
            }, 4200);
        }

        // Promise-based confirm dialog (replaces window.confirm).
        function confirmAction(title, body, confirmLabel) {
            return new Promise((resolve) => {
                const modal = document.createElement('div');
                modal.className = 'modal open';
                modal.innerHTML =
                    '<div class="modal-content" role="alertdialog" aria-modal="true">' +
                    '<div class="modal-head"><h2></h2></div>' +
                    '<div class="modal-body"><p style="color:var(--text-2)"></p></div>' +
                    '<div class="modal-foot">' +
                    '<button type="button" class="btn btn-secondary" data-act="cancel">Cancel</button>' +
                    '<button type="button" class="btn btn-danger" data-act="ok"></button>' +
                    '</div></div>';
                modal.querySelector('h2').textContent = title;
                modal.querySelector('p').textContent = body;
                modal.querySelector('[data-act="ok"]').textContent = confirmLabel || 'Confirm';
                const done = (value) => { modal.remove(); resolve(value); };
                modal.querySelector('[data-act="cancel"]').onclick = () => done(false);
                modal.querySelector('[data-act="ok"]').onclick = () => done(true);
                modal.addEventListener('click', (e) => { if (e.target === modal) done(false); });
                document.body.appendChild(modal);
                modal.querySelector('[data-act="cancel"]').focus();
            });
        }

        function initialsOf(address) {
            const local = String(address || '?').split('@')[0].replace(/[^a-zA-Z0-9]/g, ' ').trim();
            const parts = local.split(/\\s+/).filter(Boolean);
            if (!parts.length) return '?';
            return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
        }

        function avatarHtml(address, small) {
            let hash = 0;
            const s = String(address || '');
            for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) % 360;
            return '<div class="avatar' + (small ? ' avatar-sm' : '') + '" style="--avatar-hue:' + hash + '" aria-hidden="true">' +
                escapeHtml(initialsOf(address)) + '</div>';
        }

        function formatDateTime(tsSeconds) {
            if (!tsSeconds) return '';
            return new Date(tsSeconds * 1000).toLocaleString(undefined, {
                day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
            });
        }

        function formatListDate(tsSeconds) {
            if (!tsSeconds) return '';
            const d = new Date(tsSeconds * 1000);
            const now = new Date();
            const sameDay = d.toDateString() === now.toDateString();
            if (sameDay) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
            if (d.getFullYear() === now.getFullYear()) {
                return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
            }
            return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
        }

        function emptyStateHtml(title, body) {
            return '<div class="empty-state"><div class="empty-icon">' +
                '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>' +
                '</div><h3>' + escapeHtml(title) + '</h3><p>' + escapeHtml(body) + '</p></div>';
        }

        function skeletonRows(count) {
            let html = '';
            for (let i = 0; i < count; i++) {
                html += '<div class="skeleton-row"><div class="skeleton" style="width:40px;height:40px;border-radius:50%"></div>' +
                    '<div style="flex:1"><div class="skeleton" style="height:13px;width:42%;margin-bottom:8px"></div>' +
                    '<div class="skeleton" style="height:13px;width:72%"></div></div></div>';
            }
            return html;
        }

        // Render an email body safely: HTML mail goes into a sandboxed iframe
        // (no scripts, no same-origin access; links may open in a new tab),
        // plain text is shown as escaped text.
        function renderEmailBody(container, htmlBody, textBody) {
            container.innerHTML = '';
            if (htmlBody) {
                const frame = document.createElement('iframe');
                frame.className = 'email-frame';
                frame.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox');
                frame.setAttribute('title', 'Email content');
                frame.srcdoc = '<base target="_blank">' +
                    '<style>body{margin:0;padding:20px 24px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#16181d;line-height:1.6;word-break:break-word}img{max-width:100%;height:auto}table{max-width:100%}</style>' +
                    htmlBody;
                container.appendChild(frame);
            } else {
                const pre = document.createElement('pre');
                pre.className = 'email-text';
                pre.textContent = textBody || '(No content)';
                container.appendChild(pre);
            }
        }

        async function copyText(text, label) {
            try {
                await navigator.clipboard.writeText(text);
                toast((label || 'Copied') + ' copied to clipboard');
            } catch (e) {
                toast('Could not copy automatically', 'error');
            }
        }
`;

// ---------------------------------------------------------------------------
// Login / register
// ---------------------------------------------------------------------------

function getLoginPage() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    ${getSharedHead('Webmail - Sign in')}
    <style>
        .login-shell {
            min-height: 100vh; display: grid;
            grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
        }
        .login-hero {
            background:
                radial-gradient(560px 380px at 18% 12%, rgba(99,102,241,.5), transparent 65%),
                radial-gradient(520px 420px at 88% 88%, rgba(139,92,246,.42), transparent 65%),
                #14161c;
            color: #fff; padding: 3rem; display: flex; flex-direction: column;
        }
        .login-hero .brand { padding: 0; }
        .login-hero-copy { margin: auto 0; max-width: 480px; }
        .login-hero-copy h1 {
            font-size: clamp(2rem, 4.2vw, 3rem); line-height: 1.12;
            letter-spacing: -.03em; font-weight: 750; margin-bottom: 1rem;
        }
        .login-hero-copy p { color: rgba(255,255,255,.66); font-size: 1.05rem; }
        .hero-points { margin-top: 2rem; display: grid; gap: .9rem; }
        .hero-points li {
            list-style: none; display: flex; gap: .75rem; align-items: flex-start;
            color: rgba(255,255,255,.82); font-size: .95rem;
        }
        .hero-points svg { width: 20px; height: 20px; color: #a5b4fc; flex-shrink: 0; margin-top: 2px; }
        .login-panel {
            display: flex; align-items: center; justify-content: center;
            padding: 2.5rem 1.5rem; background: var(--bg);
        }
        .login-card { width: 100%; max-width: 420px; }
        .login-card h2 { font-size: 1.5rem; font-weight: 720; letter-spacing: -.025em; }
        .login-card .subtitle { color: var(--text-2); margin: .4rem 0 1.8rem; font-size: .95rem; }
        .tabs {
            display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
            background: var(--bg-subtle); padding: 4px; border-radius: 12px; margin-bottom: 1.6rem;
        }
        .tab {
            padding: .6rem; border-radius: 9px; border: none; background: none;
            cursor: pointer; color: var(--text-2); font-weight: 600; font-size: .92rem;
            transition: all var(--transition);
        }
        .tab.active { background: var(--surface); color: var(--text); box-shadow: var(--shadow); }
        .tab-content { display: none; }
        .tab-content.active { display: block; animation: fadeIn .3s ease both; }
        .token-field { position: relative; }
        .token-field input { padding-right: 3rem; }
        .token-toggle {
            position: absolute; right: .35rem; top: 50%; transform: translateY(-50%);
            border: none; background: none; cursor: pointer; color: var(--text-3);
            padding: .45rem; border-radius: 8px; display: flex;
        }
        .token-toggle:hover { color: var(--text); background: var(--surface-hover); }
        .token-toggle svg { width: 19px; height: 19px; }
        .token-display {
            background: var(--accent-soft); border: 1px dashed var(--accent);
            border-radius: var(--radius-lg); padding: 1.1rem 1.2rem; margin-top: 1.4rem;
        }
        .token-display strong { display: block; margin-bottom: .5rem; font-size: .85rem; }
        .token-value {
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            font-size: .82rem; word-break: break-all; line-height: 1.6;
            background: var(--surface); border: 1px solid var(--border);
            border-radius: var(--radius); padding: .7rem .85rem; margin-bottom: .8rem;
        }
        .token-warning { color: var(--warning); font-size: .83rem; font-weight: 550; margin-top: .8rem; }
        .login-foot { text-align: center; color: var(--text-3); font-size: .85rem; margin-top: 1.6rem; }
        @media (max-width: 900px) {
            .login-shell { grid-template-columns: 1fr; }
            .login-hero { padding: 1.6rem 1.5rem 2rem; }
            .login-hero-copy { margin: 1.6rem 0 0; }
            .hero-points { display: none; }
            .login-panel { padding: 2rem 1.25rem 3rem; align-items: flex-start; }
        }
    </style>
</head>
<body>
    <div class="login-shell">
        <section class="login-hero">
            <div class="brand">
                <span class="brand-mark"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></span>
                <span>Webmail<small>free-cloudflare-email</small></span>
            </div>
            <div class="login-hero-copy">
                <h1>Your mail, on your own domain.</h1>
                <p>A lightweight inbox running on Cloudflare Workers and D1 — no passwords to remember, just one access token.</p>
                <ul class="hero-points">
                    <li><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg><span>Create addresses on your domain and read everything in one inbox.</span></li>
                    <li><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg><span>Send mail from approved addresses, with admin-managed permissions.</span></li>
                    <li><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg><span>Self-hosted and private — your data stays in your Cloudflare account.</span></li>
                </ul>
            </div>
        </section>

        <main class="login-panel">
            <div class="login-card fade-in">
                <h2>Welcome back</h2>
                <p class="subtitle">Sign in with your access token, or create an account to get one.</p>

                <div class="tabs" role="tablist">
                    <button type="button" class="tab active" id="tab-btn-login" onclick="switchTab('login')">Sign in</button>
                    <button type="button" class="tab" id="tab-btn-register" onclick="switchTab('register')">Create account</button>
                </div>

                <div id="message" class="message" role="alert"></div>

                <div id="login-tab" class="tab-content active">
                    <form onsubmit="handleLogin(event)">
                        <div class="input-group">
                            <label for="login-token">Access token</label>
                            <div class="token-field">
                                <input type="password" id="login-token" placeholder="Paste your access token" required autocomplete="current-password">
                                <button type="button" class="token-toggle" onclick="toggleTokenVisibility()" aria-label="Show or hide token">
                                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M2.46 12C3.73 7.94 7.52 5 12 5c4.48 0 8.27 2.94 9.54 7-1.27 4.06-5.06 7-9.54 7-4.48 0-8.27-2.94-9.54-7z"/></svg>
                                </button>
                            </div>
                            <p class="field-hint">Use the token you received when the account was created.</p>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block" id="login-btn">
                            <span>Open my inbox</span>
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                        </button>
                    </form>
                </div>

                <div id="register-tab" class="tab-content">
                    <p style="color:var(--text-2);font-size:.95rem;margin-bottom:1.4rem">
                        Create an account and we will generate a secure access token for you.
                        There is no password — the token <em>is</em> your key, so store it somewhere safe.
                    </p>
                    <form onsubmit="handleRegister(event)">
                        <button type="submit" class="btn btn-primary btn-block" id="register-btn">Generate my token</button>
                    </form>
                    <div id="new-token-display" class="token-display" style="display:none">
                        <strong>Your access token</strong>
                        <div id="token-value" class="token-value"></div>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="copyText(document.getElementById('token-value').textContent, 'Token')">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H10a2 2 0 01-2-2V7z"/></svg>
                            Copy token
                        </button>
                        <p class="token-warning">Save this token now — it cannot be recovered later.</p>
                    </div>
                </div>

                <p class="login-foot">Protected by your token only. Never share it.</p>
            </div>
        </main>
    </div>

    <script>
        ${CLIENT_HELPERS}

        function switchTab(tab) {
            document.getElementById('tab-btn-login').classList.toggle('active', tab === 'login');
            document.getElementById('tab-btn-register').classList.toggle('active', tab === 'register');
            document.getElementById('login-tab').classList.toggle('active', tab === 'login');
            document.getElementById('register-tab').classList.toggle('active', tab === 'register');
            hideMessage();
        }

        function toggleTokenVisibility() {
            const input = document.getElementById('login-token');
            input.type = input.type === 'password' ? 'text' : 'password';
            input.focus();
        }

        function showMessage(text, type) {
            const msg = document.getElementById('message');
            msg.textContent = text;
            msg.className = 'message ' + type;
        }

        function hideMessage() {
            const msg = document.getElementById('message');
            msg.className = 'message';
            msg.textContent = '';
        }

        function setBusy(btn, busy, busyLabel) {
            if (!btn.dataset.label) btn.dataset.label = btn.innerHTML;
            btn.disabled = busy;
            btn.innerHTML = busy ? '<span class="spinner"></span><span>' + busyLabel + '</span>' : btn.dataset.label;
        }

        async function handleLogin(e) {
            e.preventDefault();
            const token = document.getElementById('login-token').value.trim();
            const btn = document.getElementById('login-btn');
            setBusy(btn, true, 'Signing in...');
            hideMessage();
            try {
                const response = await fetch(API_BASE + '/user/me', {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                if (response.ok) {
                    const data = await response.json();
                    localStorage.setItem('token', token);
                    window.location.href = data.is_admin ? '/admin' : '/dashboard';
                    return;
                }
                showMessage('That token was not accepted. Check it and try again.', 'error');
            } catch (error) {
                showMessage('Could not reach the server. Please try again.', 'error');
            }
            setBusy(btn, false);
        }

        async function handleRegister(e) {
            e.preventDefault();
            const btn = document.getElementById('register-btn');
            setBusy(btn, true, 'Creating account...');
            hideMessage();
            try {
                const response = await fetch(API_BASE + '/user/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });
                if (response.ok) {
                    const data = await response.json();
                    document.getElementById('token-value').textContent = data.user.token;
                    document.getElementById('new-token-display').style.display = 'block';
                    showMessage('Account created. Copy your token, then sign in with it.', 'success');
                } else {
                    showMessage('Registration failed. Please try again later.', 'error');
                }
            } catch (error) {
                showMessage('Could not reach the server. Please try again.', 'error');
            }
            setBusy(btn, false);
        }
    </script>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// User dashboard: overview, inbox with reading pane, compose, addresses
// ---------------------------------------------------------------------------

function getDashboardPage() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    ${getSharedHead('Inbox - Webmail')}
    <style>
        .stats-grid {
            display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
            gap: 1rem; margin-bottom: 1.4rem;
        }
        .stat-card { padding: 1.25rem 1.4rem; display: flex; align-items: center; gap: 1.1rem; }
        .stat-icon {
            width: 48px; height: 48px; border-radius: 14px; flex-shrink: 0;
            display: flex; align-items: center; justify-content: center;
            background: var(--accent-soft); color: var(--accent);
        }
        .stat-icon svg { width: 23px; height: 23px; }
        .stat-icon.green { background: var(--success-soft); color: var(--success); }
        .stat-value { font-size: 1.6rem; font-weight: 720; letter-spacing: -.03em; line-height: 1.1; }
        .stat-label { color: var(--text-2); font-size: .86rem; font-weight: 500; }

        .address-row {
            display: flex; align-items: center; gap: 1rem; flex-wrap: wrap;
            padding: 1rem 1.4rem; border-bottom: 1px solid var(--border);
        }
        .address-row:last-child { border-bottom: none; }
        .address-main { flex: 1; min-width: 220px; }
        .address-name { font-weight: 620; word-break: break-all; }
        .address-meta { color: var(--text-3); font-size: .83rem; margin-top: .1rem; }
        .address-actions { display: flex; align-items: center; gap: .55rem; flex-wrap: wrap; }

        /* Inbox: list + reading pane */
        .inbox-layout {
            display: grid; grid-template-columns: minmax(320px, 420px) minmax(0, 1fr);
            min-height: 68vh; overflow: hidden;
        }
        .inbox-list-col { border-right: 1px solid var(--border); display: flex; flex-direction: column; min-width: 0; }
        .inbox-toolbar {
            display: flex; gap: .6rem; padding: .9rem 1rem;
            border-bottom: 1px solid var(--border); background: var(--surface);
        }
        .inbox-toolbar select { flex: 1; min-width: 0; }
        .search-row { padding: 0 1rem .9rem; border-bottom: 1px solid var(--border); }
        .search-box { position: relative; }
        .search-box svg {
            position: absolute; left: .8rem; top: 50%; transform: translateY(-50%);
            width: 17px; height: 17px; color: var(--text-3); pointer-events: none;
        }
        .search-box input { padding-left: 2.5rem; background: var(--bg-subtle); border-color: transparent; }
        .search-box input:focus { background: var(--surface); }
        .message-list { overflow-y: auto; flex: 1; max-height: 72vh; }
        .email-item {
            display: flex; gap: .9rem; align-items: flex-start; width: 100%;
            padding: 1rem 1.15rem; border: none; border-bottom: 1px solid var(--border);
            background: none; cursor: pointer; text-align: left; color: inherit;
            transition: background var(--transition); position: relative;
        }
        .email-item:hover { background: var(--surface-hover); }
        .email-item.selected { background: var(--surface-active); }
        .email-item .unread-dot {
            position: absolute; left: .45rem; top: 1.55rem;
            width: 8px; height: 8px; border-radius: 50%; background: var(--accent);
            display: none;
        }
        .email-item.unread .unread-dot { display: block; }
        .email-main { flex: 1; min-width: 0; }
        .email-top { display: flex; justify-content: space-between; align-items: baseline; gap: .8rem; }
        .email-from {
            font-weight: 550; white-space: nowrap; overflow: hidden;
            text-overflow: ellipsis; color: var(--text-2);
        }
        .email-item.unread .email-from { color: var(--text); font-weight: 720; }
        .email-date { font-size: .78rem; color: var(--text-3); white-space: nowrap; font-weight: 500; }
        .email-item.unread .email-date { color: var(--accent); font-weight: 700; }
        .email-subject {
            margin-top: .12rem; white-space: nowrap; overflow: hidden;
            text-overflow: ellipsis; color: var(--text-2); font-size: .93rem;
        }
        .email-item.unread .email-subject { color: var(--text); font-weight: 620; }
        .email-to {
            margin-top: .18rem; font-size: .8rem; color: var(--text-3);
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }

        .reading-pane { display: flex; flex-direction: column; min-width: 0; background: var(--surface); }
        .reading-empty { margin: auto; }
        .reading-head { padding: 1.5rem 1.8rem 1.2rem; border-bottom: 1px solid var(--border); }
        .reading-head h2 { font-size: 1.3rem; font-weight: 700; letter-spacing: -.02em; margin-bottom: 1rem; word-break: break-word; }
        .reading-meta { display: flex; gap: .9rem; align-items: center; flex-wrap: wrap; }
        .reading-meta .who { flex: 1; min-width: 200px; }
        .reading-meta .from { font-weight: 620; word-break: break-all; }
        .reading-meta .to { color: var(--text-3); font-size: .86rem; word-break: break-all; }
        .reading-actions { display: flex; gap: .5rem; flex-wrap: wrap; }
        .reading-body { flex: 1; overflow-y: auto; }
        .back-btn { display: none; }

        .compose-card { max-width: 820px; margin: 0 auto; }
        .section { display: none; }
        .section.active { display: block; animation: fadeIn .3s ease both; }

        @media (max-width: 900px) {
            .inbox-layout { grid-template-columns: 1fr; min-height: 0; }
            .inbox-list-col { border-right: none; }
            .message-list { max-height: none; }
            .reading-pane { display: none; }
            .inbox-layout.reading .inbox-list-col { display: none; }
            .inbox-layout.reading .reading-pane { display: flex; }
            .back-btn { display: inline-flex; }
            .reading-head { padding: 1.2rem 1.2rem 1rem; }
        }
    </style>
</head>
<body>
    <div class="sidebar-overlay" id="sidebar-overlay" onclick="toggleSidebar(false)"></div>
    <div class="app-layout">
        <aside class="sidebar" id="sidebar">
            <div class="brand">
                <span class="brand-mark"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></span>
                <span>Webmail<small>Your inbox</small></span>
            </div>
            <button class="btn btn-primary btn-block" onclick="showSection('send')" style="margin-bottom:.6rem">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                Compose
            </button>
            <div class="sidebar-label">Menu</div>
            <nav>
                <button class="nav-item" data-nav="dashboard" onclick="showSection('dashboard')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>
                    Overview
                </button>
                <button class="nav-item" data-nav="emails" onclick="showSection('emails')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                    Inbox
                    <span class="nav-count" id="unread-count" style="display:none">0</span>
                </button>
                <button class="nav-item" data-nav="send" onclick="showSection('send')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
                    Send email
                </button>
            </nav>
            <div class="sidebar-footer">
                <button class="nav-item" onclick="logout()">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                    Sign out
                </button>
            </div>
        </aside>

        <nav class="mobile-nav">
            <button class="mobile-nav-item" data-nav="dashboard" onclick="showSection('dashboard')">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>
                Overview
            </button>
            <button class="mobile-nav-item" data-nav="emails" onclick="showSection('emails')">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                Inbox
            </button>
            <button class="mobile-nav-item" data-nav="send" onclick="showSection('send')">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
                Compose
            </button>
            <button class="mobile-nav-item" onclick="logout()">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                Sign out
            </button>
        </nav>

        <main class="main-content">
            <div class="page-head">
                <div style="display:flex;gap:.8rem;align-items:flex-start">
                    <button class="btn btn-secondary btn-icon menu-btn" onclick="toggleSidebar(true)" aria-label="Open menu">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 6h16M4 12h16M4 18h16"/></svg>
                    </button>
                    <div>
                        <h1 class="page-title" id="page-title">Overview</h1>
                        <p class="page-subtitle" id="page-subtitle">Manage your addresses and mail in one place.</p>
                    </div>
                </div>
                <span class="chip" id="domain-chip" style="display:none"></span>
            </div>

            <!-- Overview -->
            <section id="section-dashboard" class="section">
                <div class="stats-grid">
                    <div class="card stat-card">
                        <div class="stat-icon"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"/></svg></div>
                        <div>
                            <div class="stat-value" id="address-count">–</div>
                            <div class="stat-label">Active addresses</div>
                        </div>
                    </div>
                    <div class="card stat-card">
                        <div class="stat-icon green"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></div>
                        <div>
                            <div class="stat-value" id="email-count">–</div>
                            <div class="stat-label">Emails received</div>
                        </div>
                    </div>
                </div>

                <div class="card">
                    <div class="card-title">
                        <span>Your addresses</span>
                        <button onclick="openModal('create-modal')" class="btn btn-primary btn-sm">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                            New address
                        </button>
                    </div>
                    <div id="address-list"></div>
                </div>
            </section>

            <!-- Inbox -->
            <section id="section-emails" class="section">
                <div class="card inbox-layout" id="inbox-layout">
                    <div class="inbox-list-col">
                        <div class="inbox-toolbar">
                            <select id="address-filter" onchange="handleFilterChange()" aria-label="Filter by address">
                                <option value="">All addresses</option>
                            </select>
                            <button id="refresh-btn" onclick="loadEmails()" class="btn btn-secondary btn-icon" aria-label="Refresh inbox" title="Refresh">
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                            </button>
                        </div>
                        <div class="search-row">
                            <div class="search-box">
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"/></svg>
                                <input type="search" id="email-search" placeholder="Search sender or subject" oninput="renderEmailList()" aria-label="Search emails">
                            </div>
                        </div>
                        <div id="message-list" class="message-list"></div>
                    </div>
                    <div class="reading-pane" id="reading-pane">
                        <div class="empty-state reading-empty" id="reading-empty">
                            <div class="empty-icon"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></div>
                            <h3>Nothing selected</h3>
                            <p>Pick a message from the list to read it here.</p>
                        </div>
                        <div id="reading-content" style="display:none;flex-direction:column;flex:1;min-height:0">
                            <div class="reading-head">
                                <button class="btn btn-ghost btn-sm back-btn" onclick="closeReading()" style="margin-bottom:.8rem">
                                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
                                    Back to list
                                </button>
                                <h2 id="email-subject"></h2>
                                <div class="reading-meta">
                                    <span id="email-avatar"></span>
                                    <div class="who">
                                        <div class="from" id="email-from"></div>
                                        <div class="to">to <span id="email-to"></span> · <span id="email-date"></span></div>
                                    </div>
                                    <div class="reading-actions">
                                        <button class="btn btn-secondary btn-sm" id="toggle-read-btn" onclick="toggleReadState()">Mark unread</button>
                                        <button class="btn btn-danger btn-sm" onclick="deleteCurrentEmail()">
                                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div class="reading-body" id="email-body"></div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Compose -->
            <section id="section-send" class="section">
                <div class="card compose-card">
                    <div class="card-title"><span>New message</span></div>
                    <form class="card-pad" onsubmit="handleSendEmail(event)">
                        <div class="input-group">
                            <label for="send-from">From</label>
                            <select id="send-from" required>
                                <option value="">Select an address...</option>
                            </select>
                            <p class="field-hint">Only addresses with approved send permission can send mail. Request permission from the Overview tab.</p>
                        </div>
                        <div class="input-group">
                            <label for="send-to">To</label>
                            <input type="email" id="send-to" placeholder="recipient@example.com" required>
                        </div>
                        <div class="input-group">
                            <label for="send-subject">Subject</label>
                            <input type="text" id="send-subject" placeholder="What is this about?" required>
                        </div>
                        <div class="input-group">
                            <label for="send-body">Message</label>
                            <textarea id="send-body" style="min-height:220px" placeholder="Write your message..." required></textarea>
                        </div>
                        <div style="display:flex;justify-content:flex-end;gap:.7rem">
                            <button type="button" class="btn btn-secondary" onclick="showSection('emails')">Cancel</button>
                            <button type="submit" class="btn btn-primary" id="send-btn">
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
                                Send email
                            </button>
                        </div>
                    </form>
                </div>
            </section>
        </main>
    </div>

    <!-- Create address -->
    <div id="create-modal" class="modal" onclick="if(event.target===this)closeModal('create-modal')">
        <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="create-title">
            <div class="modal-head">
                <h2 id="create-title">Create new address</h2>
                <button class="btn btn-ghost btn-icon" onclick="closeModal('create-modal')" aria-label="Close">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>
            <form onsubmit="handleCreateAddress(event)">
                <div class="modal-body">
                    <div class="input-group" style="margin-bottom:0">
                        <label for="new-prefix">Address</label>
                        <div style="display:flex;gap:.6rem;align-items:center">
                            <input type="text" id="new-prefix" placeholder="e.g. contact" required pattern="[a-z0-9-]+" title="Lowercase letters, numbers, and hyphens only" style="flex:1">
                            <span style="color:var(--text-3);white-space:nowrap">@<span id="domain-suffix">...</span></span>
                        </div>
                        <p class="field-hint">Lowercase letters, numbers, and hyphens.</p>
                    </div>
                </div>
                <div class="modal-foot">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('create-modal')">Cancel</button>
                    <button type="submit" class="btn btn-primary" id="create-btn">Create address</button>
                </div>
            </form>
        </div>
    </div>

    <script>
        ${CLIENT_HELPERS}
        const token = localStorage.getItem('token');
        if (!token) window.location.href = '/login';

        let autoRefreshInterval = null;
        let currentEmails = [];
        let selectedEmailId = null;
        let selectedEmailRead = true;

        const PAGE_META = {
            dashboard: ['Overview', 'Manage your addresses and mail in one place.'],
            emails: ['Inbox', 'Everything that arrived at your addresses.'],
            send: ['Send email', 'Write from an address with approved send permission.']
        };

        function authHeaders(extra) {
            return Object.assign({ 'Authorization': 'Bearer ' + token }, extra || {});
        }

        function toggleSidebar(open) {
            document.getElementById('sidebar').classList.toggle('open', open);
            document.getElementById('sidebar-overlay').classList.toggle('open', open);
        }

        function showSection(section) {
            if (!PAGE_META[section]) section = 'dashboard';
            localStorage.setItem('currentSection', section);
            document.querySelectorAll('[data-nav]').forEach(el => {
                el.classList.toggle('active', el.dataset.nav === section);
            });
            ['dashboard', 'emails', 'send'].forEach(name => {
                document.getElementById('section-' + name).classList.toggle('active', name === section);
            });
            document.getElementById('page-title').textContent = PAGE_META[section][0];
            document.getElementById('page-subtitle').textContent = PAGE_META[section][1];
            toggleSidebar(false);
            if (section === 'emails') loadEmails(false, false, localStorage.getItem('selectedAddressId'));
            if (section === 'send') loadSendOptions();
        }

        async function loadDashboard() {
            loadEmails(true, false, localStorage.getItem('selectedAddressId'));
            startAutoRefresh();
            const list = document.getElementById('address-list');
            list.innerHTML = skeletonRows(3);
            try {
                const res = await fetch(API_BASE + '/addresses', { headers: authHeaders() });
                if (!res.ok) throw new Error('Failed to fetch addresses');
                const data = await res.json();
                if (!data.addresses) throw new Error('Invalid response format');

                document.getElementById('address-count').textContent = data.addresses.length;
                const filter = document.getElementById('address-filter');
                filter.innerHTML = '<option value="">All addresses</option>';

                if (data.addresses.length > 0) {
                    const domain = data.addresses[0].address.split('@')[1];
                    document.getElementById('domain-suffix').textContent = domain;
                    const chip = document.getElementById('domain-chip');
                    chip.innerHTML = '<span>@' + escapeHtml(domain) + '</span>';
                    chip.style.display = 'inline-flex';
                } else {
                    document.getElementById('domain-suffix').textContent = window.location.hostname;
                }

                if (data.addresses.length === 0) {
                    list.innerHTML = emptyStateHtml('No addresses yet',
                        'Create your first address to start receiving mail on your domain.');
                } else {
                    list.innerHTML = data.addresses.map(addr => {
                        let permission = '';
                        if (!addr.send_permission_status) {
                            permission = '<button class="btn btn-secondary btn-sm" onclick="requestPermission(\\'' + addr.id + '\\', this)">Request send</button>';
                        } else if (addr.send_permission_status === 'pending') {
                            permission = '<span class="badge badge-warning">Send pending</span>';
                        } else if (addr.send_permission_status === 'rejected') {
                            permission = '<span class="badge badge-danger">Send rejected</span>';
                        } else {
                            permission = '<span class="badge badge-info">Can send</span>';
                        }
                        return '<div class="address-row">' + avatarHtml(addr.address) +
                            '<div class="address-main"><div class="address-name">' + escapeHtml(addr.address) + '</div>' +
                            '<div class="address-meta">Created ' + escapeHtml(new Date(addr.created_at * 1000).toLocaleDateString()) + '</div></div>' +
                            '<div class="address-actions">' + permission +
                            '<span class="badge badge-success">Active</span>' +
                            '<button class="btn btn-ghost btn-icon" title="Copy address" aria-label="Copy address" onclick="copyText(\\'' + escapeHtml(addr.address) + '\\', \\'Address\\')">' +
                            '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H10a2 2 0 01-2-2V7z"/></svg></button>' +
                            '<button class="btn btn-danger btn-icon" title="Delete address" aria-label="Delete address" onclick="deleteAddress(\\'' + addr.id + '\\', \\'' + escapeHtml(addr.address) + '\\')">' +
                            '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>' +
                            '</div></div>';
                    }).join('');
                }

                data.addresses.forEach(addr => {
                    const opt = document.createElement('option');
                    opt.value = addr.id;
                    opt.textContent = addr.address;
                    filter.appendChild(opt);
                });
                const savedFilter = localStorage.getItem('selectedAddressId');
                if (savedFilter && filter.querySelector('option[value="' + savedFilter + '"]')) {
                    filter.value = savedFilter;
                }
            } catch (e) {
                console.error(e);
                list.innerHTML = emptyStateHtml('Could not load addresses', 'Something went wrong. Refresh the page to try again.');
                toast('Error loading dashboard: ' + e.message, 'error');
            }
        }

        function startAutoRefresh() {
            if (autoRefreshInterval) clearInterval(autoRefreshInterval);
            autoRefreshInterval = setInterval(() => {
                if (document.getElementById('section-emails').classList.contains('active')) {
                    loadEmails(false, true);
                } else {
                    loadEmails(true);
                }
            }, 10000);
        }

        function handleFilterChange() {
            localStorage.setItem('selectedAddressId', document.getElementById('address-filter').value);
            closeReading();
            loadEmails();
        }

        async function loadEmails(countOnly, isAutoRefresh, overrideAddressId) {
            countOnly = !!countOnly;
            let addressId = overrideAddressId;
            if (addressId === null || addressId === undefined) {
                addressId = document.getElementById('address-filter').value;
            }
            const refreshBtn = document.getElementById('refresh-btn');
            const list = document.getElementById('message-list');
            if (!countOnly && refreshBtn && !isAutoRefresh) {
                refreshBtn.classList.add('rotating');
                refreshBtn.disabled = true;
                if (!currentEmails.length) list.innerHTML = skeletonRows(5);
            }

            const params = new URLSearchParams();
            if (addressId && !countOnly) params.append('address_id', addressId);
            if (countOnly) params.append('count_only', 'true');
            const url = API_BASE + '/emails' + (params.toString() ? '?' + params.toString() : '');

            try {
                const res = await fetch(url, { headers: authHeaders() });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to load emails');

                if (countOnly) {
                    document.getElementById('email-count').textContent =
                        data.count !== undefined ? data.count : (data.emails ? data.emails.length : 0);
                    return;
                }
                currentEmails = data.emails || [];
                renderEmailList();
                updateUnreadBadge();
            } catch (e) {
                console.error(e);
                if (!countOnly && !isAutoRefresh) {
                    list.innerHTML = emptyStateHtml('Could not load your inbox', 'Check your connection and refresh.');
                    toast(e.message, 'error');
                }
            } finally {
                if (!countOnly && refreshBtn) {
                    refreshBtn.classList.remove('rotating');
                    refreshBtn.disabled = false;
                }
            }
        }

        function updateUnreadBadge() {
            const unread = currentEmails.filter(e => !e.is_read).length;
            const badge = document.getElementById('unread-count');
            badge.textContent = unread;
            badge.style.display = unread ? 'inline-block' : 'none';
        }

        function renderEmailList() {
            const list = document.getElementById('message-list');
            const query = (document.getElementById('email-search').value || '').toLowerCase().trim();
            const visible = currentEmails.filter(e => !query ||
                String(e.from_address || '').toLowerCase().includes(query) ||
                String(e.subject || '').toLowerCase().includes(query) ||
                String(e.to_address || '').toLowerCase().includes(query));

            if (!visible.length) {
                list.innerHTML = query
                    ? emptyStateHtml('No matches', 'No emails match "' + query + '". Try a different search.')
                    : emptyStateHtml('Inbox zero', 'No emails yet. New mail for your addresses will show up here.');
                return;
            }
            list.innerHTML = visible.map(email => {
                const unread = !email.is_read;
                return '<button type="button" class="email-item' + (unread ? ' unread' : '') +
                    (email.id === selectedEmailId ? ' selected' : '') + '" onclick="openEmail(\\'' + email.id + '\\')">' +
                    '<span class="unread-dot"></span>' + avatarHtml(email.from_address) +
                    '<span class="email-main">' +
                    '<span class="email-top"><span class="email-from">' + escapeHtml(email.from_address) + '</span>' +
                    '<span class="email-date">' + escapeHtml(formatListDate(email.received_at)) + '</span></span>' +
                    '<span class="email-subject" style="display:block">' + escapeHtml(email.subject || '(No subject)') + '</span>' +
                    '<span class="email-to" style="display:block">to ' + escapeHtml(email.to_address) + '</span>' +
                    '</span></button>';
            }).join('');
        }

        async function openEmail(emailId) {
            selectedEmailId = emailId;
            renderEmailList();
            document.getElementById('inbox-layout').classList.add('reading');
            document.getElementById('reading-empty').style.display = 'none';
            const content = document.getElementById('reading-content');
            content.style.display = 'flex';
            document.getElementById('email-subject').textContent = 'Loading...';
            document.getElementById('email-from').textContent = '';
            document.getElementById('email-to').textContent = '';
            document.getElementById('email-date').textContent = '';
            document.getElementById('email-avatar').innerHTML = '';
            document.getElementById('email-body').innerHTML =
                '<div style="display:flex;gap:.7rem;align-items:center;justify-content:center;padding:3rem;color:var(--text-3)"><span class="spinner"></span> Loading message...</div>';

            try {
                const res = await fetch(API_BASE + '/emails/' + emailId, { headers: authHeaders() });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to load email');
                const email = data.email;
                document.getElementById('email-subject').textContent = email.subject || '(No subject)';
                document.getElementById('email-from').textContent = email.from_address;
                document.getElementById('email-to').textContent = email.to_address;
                document.getElementById('email-date').textContent = formatDateTime(email.received_at);
                document.getElementById('email-avatar').innerHTML = avatarHtml(email.from_address);
                renderEmailBody(document.getElementById('email-body'), email.html_body, email.text_body);

                // Opening marks the message read (existing API), reflect locally.
                const item = currentEmails.find(e => e.id === emailId);
                if (item && !item.is_read) {
                    fetch(API_BASE + '/emails/' + emailId + '/mark-read', {
                        method: 'POST', headers: authHeaders()
                    }).catch(() => {});
                    item.is_read = 1;
                }
                selectedEmailRead = true;
                document.getElementById('toggle-read-btn').textContent = 'Mark unread';
                renderEmailList();
                updateUnreadBadge();
            } catch (e) {
                console.error(e);
                document.getElementById('email-subject').textContent = 'Could not load this email';
                document.getElementById('email-body').innerHTML =
                    emptyStateHtml('Something went wrong', 'This message could not be loaded. Go back and try again.');
                toast(e.message, 'error');
            }
        }

        function closeReading() {
            selectedEmailId = null;
            document.getElementById('inbox-layout').classList.remove('reading');
            document.getElementById('reading-content').style.display = 'none';
            document.getElementById('reading-empty').style.display = 'block';
            renderEmailList();
        }

        async function toggleReadState() {
            if (!selectedEmailId) return;
            const action = selectedEmailRead ? 'mark-unread' : 'mark-read';
            try {
                const res = await fetch(API_BASE + '/emails/' + selectedEmailId + '/' + action, {
                    method: 'POST', headers: authHeaders()
                });
                if (!res.ok) throw new Error('Could not update read state');
                selectedEmailRead = !selectedEmailRead;
                const item = currentEmails.find(e => e.id === selectedEmailId);
                if (item) item.is_read = selectedEmailRead ? 1 : 0;
                document.getElementById('toggle-read-btn').textContent =
                    selectedEmailRead ? 'Mark unread' : 'Mark read';
                renderEmailList();
                updateUnreadBadge();
            } catch (e) {
                toast(e.message, 'error');
            }
        }

        async function deleteCurrentEmail() {
            if (!selectedEmailId) return;
            const ok = await confirmAction('Delete this email?',
                'The message will be permanently removed from your inbox.', 'Delete email');
            if (!ok) return;
            try {
                const res = await fetch(API_BASE + '/emails/' + selectedEmailId, {
                    method: 'DELETE', headers: authHeaders()
                });
                if (!res.ok) throw new Error('Could not delete email');
                currentEmails = currentEmails.filter(e => e.id !== selectedEmailId);
                closeReading();
                updateUnreadBadge();
                loadEmails(true);
                toast('Email deleted');
            } catch (e) {
                toast(e.message, 'error');
            }
        }

        async function handleCreateAddress(e) {
            e.preventDefault();
            const prefix = document.getElementById('new-prefix').value.trim().toLowerCase();
            const btn = document.getElementById('create-btn');
            btn.disabled = true;
            try {
                const res = await fetch(API_BASE + '/addresses', {
                    method: 'POST',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({ prefix })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || 'Failed to create address');
                closeModal('create-modal');
                document.getElementById('new-prefix').value = '';
                toast('Address created');
                loadDashboard();
            } catch (err) {
                toast(err.message, 'error');
            } finally {
                btn.disabled = false;
            }
        }

        async function requestPermission(addressId, btn) {
            if (btn) btn.disabled = true;
            try {
                const res = await fetch(API_BASE + '/emails/address/' + addressId + '/request-send', {
                    method: 'POST', headers: authHeaders()
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || data.error || 'Failed to request permission');
                const status = (data.permission && data.permission.status) || data.status || 'pending';
                toast('Send permission requested (' + status + ')');
                loadDashboard();
            } catch (e) {
                toast(e.message, 'error');
                if (btn) btn.disabled = false;
            }
        }

        async function loadSendOptions() {
            const select = document.getElementById('send-from');
            select.innerHTML = '<option value="">Loading...</option>';
            try {
                const res = await fetch(API_BASE + '/addresses', { headers: authHeaders() });
                const data = await res.json();
                const approved = (data.addresses || []).filter(a => a.send_permission_status === 'approved');
                if (!approved.length) {
                    select.innerHTML = '<option value="">No address can send yet — request permission first</option>';
                    return;
                }
                select.innerHTML = '<option value="">Select an address...</option>' + approved.map(a =>
                    '<option value="' + escapeHtml(a.address) + '">' + escapeHtml(a.address) + '</option>'
                ).join('');
            } catch (e) {
                select.innerHTML = '<option value="">Error loading addresses</option>';
            }
        }

        async function handleSendEmail(e) {
            e.preventDefault();
            const btn = document.getElementById('send-btn');
            btn.disabled = true;
            try {
                const res = await fetch(API_BASE + '/emails/send', {
                    method: 'POST',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({
                        from: document.getElementById('send-from').value,
                        to: document.getElementById('send-to').value,
                        subject: document.getElementById('send-subject').value,
                        text: document.getElementById('send-body').value
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || 'Failed to send email');
                toast('Email sent');
                document.getElementById('send-to').value = '';
                document.getElementById('send-subject').value = '';
                document.getElementById('send-body').value = '';
                showSection('emails');
            } catch (err) {
                toast(err.message, 'error');
            } finally {
                btn.disabled = false;
            }
        }

        async function deleteAddress(id, address) {
            const ok = await confirmAction('Delete ' + address + '?',
                'This deletes the address and every email associated with it. This cannot be undone.',
                'Delete address');
            if (!ok) return;
            try {
                const res = await fetch(API_BASE + '/addresses/' + id, {
                    method: 'DELETE', headers: authHeaders()
                });
                if (!res.ok) throw new Error('Could not delete address');
                toast('Address deleted');
                loadDashboard();
            } catch (e) {
                toast(e.message, 'error');
            }
        }

        function openModal(id) {
            document.getElementById(id).classList.add('open');
            const input = document.querySelector('#' + id + ' input');
            if (input) setTimeout(() => input.focus(), 60);
        }

        function closeModal(id) {
            document.getElementById(id).classList.remove('open');
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
                toggleSidebar(false);
            }
        });

        function logout() {
            if (autoRefreshInterval) clearInterval(autoRefreshInterval);
            localStorage.removeItem('token');
            window.location.href = '/login';
        }

        showSection(localStorage.getItem('currentSection') || 'dashboard');
        loadDashboard();
    </script>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Admin panel: overview, users, unified inbox, permissions, bulk generate,
// settings. Same API contracts as before, shared design system.
// ---------------------------------------------------------------------------

function getAdminPage() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    ${getSharedHead('Admin - Webmail')}
    <style>
        .stats-grid {
            display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem; margin-bottom: 1.4rem;
        }
        .stat-card { padding: 1.3rem 1.45rem; position: relative; overflow: hidden; }
        .stat-card::after {
            content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px;
            background: var(--accent); opacity: .85;
        }
        .stat-card:nth-child(2)::after { background: #16a34a; }
        .stat-card:nth-child(3)::after { background: #d97706; }
        .stat-card:nth-child(4)::after { background: #9333ea; }
        .stat-value { font-size: 1.9rem; font-weight: 730; letter-spacing: -.035em; line-height: 1.1; }
        .stat-label {
            color: var(--text-3); font-size: .76rem; font-weight: 650;
            text-transform: uppercase; letter-spacing: .07em; margin-top: .3rem;
        }
        .health-strip {
            display: flex; gap: .7rem; flex-wrap: wrap; align-items: center;
            padding: 1rem 1.3rem; margin-bottom: 1.4rem; font-size: .9rem; color: var(--text-2);
        }
        .section { display: none; }
        .section.active { display: block; animation: fadeIn .3s ease both; }
        .row-actions { display: flex; gap: .5rem; flex-wrap: wrap; }
        .subject-cell { color: var(--text); font-weight: 550; max-width: 230px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .addr-cell { max-width: 195px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .bulk-form { display: flex; gap: .9rem; align-items: flex-end; flex-wrap: wrap; }
        .bulk-form .form-group { margin-bottom: 0; }
        .settings-grid { display: grid; gap: 1.2rem; max-width: 640px; }
        .setting-row { display: flex; gap: .7rem; }
        .setting-row input { flex: 1; }
        .admin-badge {
            display: inline-flex; align-items: center; gap: .45rem;
            padding: .42rem .9rem; border-radius: 999px;
            background: var(--accent-soft); color: var(--accent);
            font-size: .8rem; font-weight: 650;
        }
        .admin-badge::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
        .inbox-search { max-width: 360px; }
        .inbox-toolbar { display: flex; gap: .6rem; align-items: center; flex-wrap: wrap; }
        .inbox-toolbar select { width: auto; padding: .5rem .7rem; font-size: .875rem; }
        .inbox-footer {
            display: flex; align-items: center; justify-content: space-between; gap: 1rem;
            padding: .9rem 1.5rem; border-top: 1px solid var(--border);
            color: var(--text-2); font-size: .875rem; flex-wrap: wrap;
        }
        .retention-warning {
            display: none; margin-top: .8rem; padding: .75rem .9rem; border-radius: var(--radius);
            background: var(--warning-soft); color: var(--warning); font-size: .85rem; line-height: 1.55;
        }
        .retention-warning.show { display: block; }
        @media (max-width: 640px) {
            .stats-grid { grid-template-columns: 1fr 1fr; }
            .bulk-form { flex-direction: column; align-items: stretch; }
            .setting-row { flex-direction: column; }
        }
    </style>
</head>
<body>
    <div class="sidebar-overlay" id="sidebar-overlay" onclick="toggleSidebar(false)"></div>
    <div class="app-layout">
        <aside class="sidebar" id="sidebar">
            <div class="brand">
                <span class="brand-mark"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M9 12l2 2 4-4"/></svg></span>
                <span>Admin Panel<small>Webmail control</small></span>
            </div>
            <div class="sidebar-label">Manage</div>
            <nav>
                <button class="nav-item" data-nav="overview" onclick="switchSection('overview')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                    Overview
                </button>
                <button class="nav-item" data-nav="inbox" onclick="switchSection('inbox')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                    Inbox
                </button>
                <button class="nav-item" data-nav="users" onclick="switchSection('users')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                    Users
                </button>
                <button class="nav-item" data-nav="permissions" onclick="switchSection('permissions')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    Permissions
                    <span class="nav-count" id="pending-count" style="display:none">0</span>
                </button>
                <button class="nav-item" data-nav="bulk-generate" onclick="switchSection('bulk-generate')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
                    Bulk generate
                </button>
                <button class="nav-item" data-nav="settings" onclick="switchSection('settings')">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                    Settings
                </button>
            </nav>
            <div class="sidebar-footer">
                <button class="nav-item" onclick="logout()">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                    Sign out
                </button>
            </div>
        </aside>

        <nav class="mobile-nav">
            <button class="mobile-nav-item" data-nav="overview" onclick="switchSection('overview')">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                Overview
            </button>
            <button class="mobile-nav-item" data-nav="inbox" onclick="switchSection('inbox')">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                Inbox
            </button>
            <button class="mobile-nav-item" data-nav="users" onclick="switchSection('users')">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                Users
            </button>
            <button class="mobile-nav-item" data-nav="settings" onclick="switchSection('settings')">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                Settings
            </button>
        </nav>

        <main class="main-content">
            <div class="page-head">
                <div style="display:flex;gap:.8rem;align-items:flex-start">
                    <button class="btn btn-secondary btn-icon menu-btn" onclick="toggleSidebar(true)" aria-label="Open menu">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 6h16M4 12h16M4 18h16"/></svg>
                    </button>
                    <div>
                        <h1 class="page-title" id="page-title">Overview</h1>
                        <p class="page-subtitle" id="page-subtitle">Users, addresses, and mail at a glance.</p>
                    </div>
                </div>
                <span class="admin-badge">Admin</span>
            </div>

            <!-- Overview -->
            <section id="overview" class="section">
                <div class="stats-grid">
                    <div class="card stat-card"><div class="stat-value" id="total-users">–</div><div class="stat-label">Users</div></div>
                    <div class="card stat-card"><div class="stat-value" id="total-addresses">–</div><div class="stat-label">Addresses</div></div>
                    <div class="card stat-card"><div class="stat-value" id="total-emails">–</div><div class="stat-label">Emails stored</div></div>
                    <div class="card stat-card"><div class="stat-value" id="pending-permissions">–</div><div class="stat-label">Pending requests</div></div>
                </div>
                <div class="card health-strip" id="health-strip">
                    <span class="spinner"></span><span>Checking inbox health...</span>
                </div>
            </section>

            <!-- Unified inbox -->
            <section id="inbox" class="section">
                <div class="card">
                    <div class="card-title">
                        <span>Unified inbox</span>
                        <span class="inbox-toolbar">
                            <input type="search" id="admin-search" class="inbox-search" placeholder="Search all mail: from, to, or subject" oninput="queueInboxSearch()" aria-label="Search inbox" style="width:260px">
                            <select id="admin-direction" onchange="loadInbox(true)" aria-label="Filter by direction">
                                <option value="all">All mail</option>
                                <option value="received">Received</option>
                                <option value="sent">Sent</option>
                            </select>
                            <button class="btn btn-secondary btn-sm" id="inbox-refresh" onclick="loadInbox(true)">
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                                Refresh
                            </button>
                        </span>
                    </div>
                    <div class="table-container">
                        <table id="inbox-table">
                            <thead><tr><th>Direction</th><th>From</th><th>To</th><th>Subject</th><th>Time</th><th></th></tr></thead>
                            <tbody></tbody>
                        </table>
                    </div>
                    <div id="inbox-empty"></div>
                    <div class="inbox-footer" id="inbox-footer" style="display:none">
                        <span id="inbox-count"></span>
                        <button class="btn btn-secondary btn-sm" id="inbox-load-more" onclick="loadMoreInbox()">Load more</button>
                    </div>
                </div>
            </section>

            <!-- Users -->
            <section id="users" class="section">
                <div class="card">
                    <div class="card-title"><span>Users</span></div>
                    <div class="table-container">
                        <table id="users-table">
                            <thead><tr><th>User</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
                            <tbody></tbody>
                        </table>
                    </div>
                    <div id="users-empty"></div>
                </div>
            </section>

            <!-- Permissions -->
            <section id="permissions" class="section">
                <div class="card">
                    <div class="card-title"><span>Send permission requests</span></div>
                    <div class="table-container">
                        <table id="permissions-table">
                            <thead><tr><th>User</th><th>Address</th><th>Requested</th><th>Actions</th></tr></thead>
                            <tbody></tbody>
                        </table>
                    </div>
                    <div id="permissions-empty"></div>
                </div>
            </section>

            <!-- Bulk generate -->
            <section id="bulk-generate" class="section">
                <div class="card">
                    <div class="card-title"><span>Generate addresses</span></div>
                    <div class="card-pad">
                        <p style="color:var(--text-2);margin-bottom:1.4rem;font-size:.93rem">
                            Create up to 50 addresses at once on your domain. With a prefix they are
                            numbered (<span class="mono">prefix-1</span>, <span class="mono">prefix-2</span>, ...);
                            without one, random names are generated.
                        </p>
                        <div class="bulk-form">
                            <div class="form-group" style="flex:1;min-width:220px">
                                <label class="form-label" for="bulk-prefix">Prefix (optional)</label>
                                <input class="form-input" type="text" id="bulk-prefix" placeholder="e.g. elevenlabs">
                            </div>
                            <div class="form-group" style="flex:0 0 120px">
                                <label class="form-label" for="bulk-count">Count</label>
                                <input class="form-input" type="number" id="bulk-count" value="5" min="1" max="50">
                            </div>
                            <button onclick="generateBulkAddresses()" class="btn btn-primary" id="bulk-generate-btn">
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                                Generate
                            </button>
                        </div>
                        <div id="bulk-results" style="display:none;margin-top:1.6rem">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:.8rem;flex-wrap:wrap">
                                <strong id="bulk-summary"></strong>
                                <button class="btn btn-secondary btn-sm" onclick="copyBulkResults()">
                                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H10a2 2 0 01-2-2V7z"/></svg>
                                    Copy all
                                </button>
                            </div>
                            <div class="table-container" style="border:1px solid var(--border);border-radius:var(--radius-lg)">
                                <table>
                                    <thead><tr><th>Address</th><th>Status</th></tr></thead>
                                    <tbody id="bulk-table-body"></tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Settings -->
            <section id="settings" class="section">
                <div class="settings-grid">
                    <div class="card">
                        <div class="card-title"><span>Domain</span></div>
                        <div class="card-pad">
                            <div class="form-group" style="margin-bottom:0">
                                <label class="form-label" for="setting-domain">Mail domain</label>
                                <div class="setting-row">
                                    <input type="text" id="setting-domain" placeholder="example.com">
                                    <button onclick="saveDomain()" class="btn btn-primary">Save</button>
                                </div>
                                <p class="field-hint">New addresses are created on this domain. Make sure Cloudflare Email Routing points here.</p>
                            </div>
                        </div>
                    </div>
                    <div class="card">
                        <div class="card-title"><span>Retention</span></div>
                        <div class="card-pad">
                            <div class="form-group" style="margin-bottom:0">
                                <label class="form-label" for="setting-ttl">Delete emails after (days)</label>
                                <div class="setting-row">
                                    <input type="number" id="setting-ttl" placeholder="30" min="0" max="3650" step="1" oninput="updateTtlWarning()">
                                    <button onclick="saveTTL()" class="btn btn-primary">Save</button>
                                </div>
                                <p class="field-hint"><strong>0 = keep forever.</strong> With any other value, a daily cleanup permanently deletes received mail older than that many days — including mail already in the archive once it passes the limit.</p>
                                <div class="retention-warning" id="ttl-warning" role="alert"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    </div>

    <!-- Email detail -->
    <div id="admin-email-modal" class="modal" onclick="if(event.target===this)closeAdminEmail()">
        <div class="modal-content wide" role="dialog" aria-modal="true">
            <div class="modal-head">
                <div style="min-width:0">
                    <span class="badge badge-info" id="admin-email-label">Received</span>
                    <h2 id="admin-email-subject" style="margin-top:.6rem;word-break:break-word">Subject</h2>
                    <p style="color:var(--text-2);font-size:.9rem;margin-top:.5rem;line-height:1.7">
                        From <strong id="admin-email-from" style="color:var(--text)"></strong><br>
                        To <strong id="admin-email-to" style="color:var(--text)"></strong><br>
                        <span id="admin-email-received"></span>
                    </p>
                </div>
                <button class="btn btn-ghost btn-icon" onclick="closeAdminEmail()" aria-label="Close">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>
            <div id="admin-email-body" style="border-top:1px solid var(--border);margin-top:1.2rem;max-height:62vh;overflow-y:auto"></div>
        </div>
    </div>

    <script>
        ${CLIENT_HELPERS}
        const token = localStorage.getItem('token');
        if (!token) window.location.href = '/login';

        let inboxEmails = [];
        let inboxTotal = 0;
        let inboxLoading = false;
        let inboxSearchTimer = null;
        let inboxRequestSeq = 0;
        const INBOX_PAGE_SIZE = 50;
        let lastBulkGenerated = [];

        const PAGE_META = {
            'overview': ['Overview', 'Users, addresses, and mail at a glance.'],
            'inbox': ['Inbox', 'Received and sent mail across every address.'],
            'users': ['Users', 'Everyone with an access token.'],
            'permissions': ['Permissions', 'Approve who may send mail, and from where.'],
            'bulk-generate': ['Bulk generate', 'Create many addresses in one batch.'],
            'settings': ['Settings', 'Domain and retention for this webmail.']
        };

        function authHeaders(extra) {
            return Object.assign({ 'Authorization': 'Bearer ' + token }, extra || {});
        }

        function toggleSidebar(open) {
            document.getElementById('sidebar').classList.toggle('open', open);
            document.getElementById('sidebar-overlay').classList.toggle('open', open);
        }

        function switchSection(sectionId) {
            if (!PAGE_META[sectionId]) sectionId = 'overview';
            document.querySelectorAll('.section').forEach(el => el.classList.remove('active'));
            document.getElementById(sectionId).classList.add('active');
            document.querySelectorAll('[data-nav]').forEach(el => {
                el.classList.toggle('active', el.dataset.nav === sectionId);
            });
            document.getElementById('page-title').textContent = PAGE_META[sectionId][0];
            document.getElementById('page-subtitle').textContent = PAGE_META[sectionId][1];
            toggleSidebar(false);
            if (sectionId === 'overview') { loadStats(); loadHealth(); }
            if (sectionId === 'users') loadUsers();
            if (sectionId === 'inbox') loadInbox(true);
            if (sectionId === 'permissions') loadPermissions();
            if (sectionId === 'settings') loadSettings();
        }

        async function loadStats() {
            try {
                const res = await fetch(API_BASE + '/admin/stats', { headers: authHeaders() });
                if (!res.ok) throw new Error('Failed to load stats');
                const data = await res.json();
                document.getElementById('total-users').textContent = data.users;
                document.getElementById('total-addresses').textContent = data.addresses;
                document.getElementById('total-emails').textContent = data.emails;
                document.getElementById('pending-permissions').textContent = data.pending_permissions;
                const badge = document.getElementById('pending-count');
                badge.textContent = data.pending_permissions;
                badge.style.display = data.pending_permissions ? 'inline-block' : 'none';
            } catch (e) {
                console.error(e);
                toast('Could not load overview stats', 'error');
            }
        }

        async function loadHealth() {
            const strip = document.getElementById('health-strip');
            try {
                const res = await fetch(API_BASE + '/admin/health', { headers: authHeaders() });
                if (!res.ok) throw new Error('health unavailable');
                const data = await res.json();
                const last = data.last_received_at
                    ? 'Last email received ' + formatDateTime(data.last_received_at) + '.'
                    : 'No email received yet.';
                const orphan = data.orphan_emails
                    ? '<span class="badge badge-warning">' + data.orphan_emails + ' orphaned (address deleted, still in archive)</span>'
                    : '<span class="badge badge-success">Inbox healthy</span>';
                const stored = (data.emails || 0) + (data.sent_emails || 0);
                const retention = data.ttl_days === 0
                    ? '<span class="badge badge-success">Retention: keep forever</span>'
                    : data.ttl_days <= 7
                        ? '<span class="badge badge-warning">Retention: deletes mail after ' + data.ttl_days + ' days</span>'
                        : '<span class="badge badge-neutral">Retention: ' + data.ttl_days + ' days</span>';
                strip.innerHTML = orphan + retention +
                    '<span><strong>' + stored + '</strong> emails in archive (' +
                    (data.emails || 0) + ' received, ' + (data.sent_emails || 0) + ' sent)</span>' +
                    '<span>Domain <strong class="mono">' + escapeHtml(data.domain) + '</strong></span>' +
                    '<span>' + escapeHtml(last) + '</span>';
            } catch (e) {
                strip.innerHTML = '<span class="badge badge-neutral">Health check unavailable</span>' +
                    '<span>Deploy the latest version to enable inbox diagnostics.</span>';
            }
        }

        async function loadUsers() {
            const tbody = document.querySelector('#users-table tbody');
            const empty = document.getElementById('users-empty');
            tbody.innerHTML = '<tr><td colspan="4">' + skeletonRows(3) + '</td></tr>';
            empty.innerHTML = '';
            try {
                const res = await fetch(API_BASE + '/admin/users', { headers: authHeaders() });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to load users');
                if (!data.users.length) {
                    tbody.innerHTML = '';
                    empty.innerHTML = emptyStateHtml('No users yet', 'Registered users will appear here.');
                    return;
                }
                tbody.innerHTML = data.users.map(u => {
                    const status = u.is_banned
                        ? '<span class="badge badge-danger">Banned</span>'
                        : '<span class="badge badge-success">Active</span>';
                    const admin = u.is_admin ? ' <span class="badge badge-warning">Admin</span>' : '';
                    const action = u.is_admin ? '<span style="color:var(--text-3)">—</span>'
                        : u.is_banned
                            ? '<button class="btn btn-secondary btn-sm" onclick="unbanUser(\\'' + u.id + '\\')">Unban</button>'
                            : '<button class="btn btn-danger btn-sm" onclick="banUser(\\'' + u.id + '\\')">Ban</button>';
                    return '<tr><td><span style="display:flex;align-items:center;gap:.7rem">' +
                        avatarHtml(u.id, true) + '<span class="mono">' + escapeHtml(String(u.id).substring(0, 8)) + '…</span></span></td>' +
                        '<td>' + status + admin + '</td>' +
                        '<td>' + escapeHtml(new Date(u.created_at * 1000).toLocaleDateString()) + '</td>' +
                        '<td>' + action + '</td></tr>';
                }).join('');
            } catch (e) {
                console.error(e);
                tbody.innerHTML = '';
                empty.innerHTML = emptyStateHtml('Could not load users', 'Refresh to try again.');
                toast(e.message, 'error');
            }
        }

        function queueInboxSearch() {
            // Server-side search over the whole archive, debounced.
            clearTimeout(inboxSearchTimer);
            inboxSearchTimer = setTimeout(() => loadInbox(true), 300);
        }

        function loadMoreInbox() {
            if (!inboxLoading && inboxEmails.length < inboxTotal) loadInbox(false);
        }

        async function loadInbox(reset) {
            const tbody = document.querySelector('#inbox-table tbody');
            const empty = document.getElementById('inbox-empty');
            const btn = document.getElementById('inbox-refresh');
            const moreBtn = document.getElementById('inbox-load-more');
            const seq = ++inboxRequestSeq;
            inboxLoading = true;
            btn.disabled = true;
            moreBtn.disabled = true;
            moreBtn.textContent = reset ? 'Load more' : 'Loading...';
            if (reset && !inboxEmails.length) {
                tbody.innerHTML = '<tr><td colspan="6">' + skeletonRows(4) + '</td></tr>';
            }
            empty.innerHTML = '';
            try {
                const params = new URLSearchParams({
                    limit: String(INBOX_PAGE_SIZE),
                    offset: String(reset ? 0 : inboxEmails.length),
                    direction: document.getElementById('admin-direction').value || 'all'
                });
                const query = document.getElementById('admin-search').value.trim();
                if (query) params.set('q', query);
                const res = await fetch(API_BASE + '/admin/inbox?' + params.toString(),
                    { headers: authHeaders() });
                const data = await res.json().catch(() => ({}));
                if (seq !== inboxRequestSeq) return; // a newer request won
                if (!res.ok) {
                    // Surface API failures instead of masking them as an empty inbox.
                    if (reset) {
                        inboxEmails = [];
                        inboxTotal = 0;
                        tbody.innerHTML = '';
                        empty.innerHTML = emptyStateHtml('Inbox failed to load (' + res.status + ')',
                            'The inbox API returned an error. Check the Worker logs, then refresh.');
                    } else {
                        toast('Could not load more mail (' + res.status + ')', 'error');
                    }
                    console.error('Inbox load failed:', res.status, data);
                    return;
                }
                const page = data.emails || [];
                inboxEmails = reset ? page : inboxEmails.concat(page);
                inboxTotal = typeof data.total === 'number' ? data.total : inboxEmails.length;
                renderInbox();
            } catch (e) {
                if (seq !== inboxRequestSeq) return;
                console.error(e);
                if (reset) {
                    tbody.innerHTML = '';
                    empty.innerHTML = emptyStateHtml('Could not load the inbox', 'Check your connection and refresh.');
                } else {
                    toast('Could not load more mail', 'error');
                }
            } finally {
                if (seq === inboxRequestSeq) {
                    inboxLoading = false;
                    btn.disabled = false;
                    moreBtn.disabled = false;
                    moreBtn.textContent = 'Load more';
                    updateInboxFooter();
                }
            }
        }

        function updateInboxFooter() {
            const footer = document.getElementById('inbox-footer');
            const count = document.getElementById('inbox-count');
            const moreBtn = document.getElementById('inbox-load-more');
            if (!inboxTotal) {
                footer.style.display = 'none';
                return;
            }
            footer.style.display = 'flex';
            count.textContent = 'Showing ' + inboxEmails.length + ' of ' + inboxTotal +
                (inboxTotal === 1 ? ' email' : ' emails');
            moreBtn.style.display = inboxEmails.length < inboxTotal ? '' : 'none';
        }

        function renderInbox() {
            const tbody = document.querySelector('#inbox-table tbody');
            const empty = document.getElementById('inbox-empty');
            const query = document.getElementById('admin-search').value.trim();
            const direction = document.getElementById('admin-direction').value;

            if (!inboxEmails.length) {
                tbody.innerHTML = '';
                empty.innerHTML = (query || direction !== 'all')
                    ? emptyStateHtml('No matches', 'No mail in the archive matches the current search/filter.')
                    : emptyStateHtml('No emails yet', 'Received and sent mail across all addresses will appear here.');
                updateInboxFooter();
                return;
            }
            empty.innerHTML = '';
            tbody.innerHTML = inboxEmails.map(e => {
                const isSent = e.direction === 'sent';
                const badge = isSent
                    ? '<span class="badge badge-success">Sent</span>'
                    : '<span class="badge badge-info">Received</span>';
                const viewFn = isSent ? 'viewSentInboxEmail' : 'viewReceivedInboxEmail';
                const unread = !isSent && e.is_read === 0;
                const orphan = e.is_orphan
                    ? ' <span class="badge badge-warning" title="The address this mail belonged to was deleted; the mail itself is kept in the archive">Orphaned</span>'
                    : '';
                return '<tr>' +
                    '<td>' + badge + (unread ? ' <span class="badge badge-warning">Unread</span>' : '') + orphan + '</td>' +
                    '<td class="addr-cell" title="' + escapeHtml(e.from_address) + '">' + escapeHtml(e.from_address) + '</td>' +
                    '<td class="addr-cell" title="' + escapeHtml(e.to_address) + '">' + escapeHtml(e.to_address) + '</td>' +
                    '<td class="subject-cell" title="' + escapeHtml(e.subject || '') + '">' + escapeHtml(e.subject || '(No subject)') + '</td>' +
                    '<td style="white-space:nowrap" title="' + escapeHtml(formatDateTime(e.timestamp)) + '">' + escapeHtml(formatListDate(e.timestamp)) + '</td>' +
                    '<td><button class="btn btn-secondary btn-sm" onclick="' + viewFn + '(\\'' + e.id + '\\')">View</button></td>' +
                    '</tr>';
            }).join('');
            updateInboxFooter();
        }

        function showAdminEmail(email, label, timestamp, htmlBody, textBody) {
            document.getElementById('admin-email-label').textContent = label;
            document.getElementById('admin-email-subject').textContent = email.subject || '(No subject)';
            document.getElementById('admin-email-from').textContent = email.from_address;
            document.getElementById('admin-email-to').textContent = email.to_address;
            document.getElementById('admin-email-received').textContent =
                label + ' ' + formatDateTime(timestamp);
            renderEmailBody(document.getElementById('admin-email-body'), htmlBody, textBody);
            document.getElementById('admin-email-modal').classList.add('open');
        }

        function closeAdminEmail() {
            document.getElementById('admin-email-modal').classList.remove('open');
        }

        async function viewReceivedInboxEmail(emailId) {
            try {
                const res = await fetch(API_BASE + '/admin/emails/' + emailId, { headers: authHeaders() });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to load email');
                const email = data.email;
                showAdminEmail(email, 'Received', email.received_at, email.html_body, email.text_body);
            } catch (e) {
                toast(e.message, 'error');
            }
        }

        async function viewSentInboxEmail(emailId) {
            try {
                const res = await fetch(API_BASE + '/admin/sent-emails/' + emailId, { headers: authHeaders() });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to load sent email');
                const email = data.email;
                showAdminEmail(email, 'Sent', email.sent_at, email.body_html, email.body_text);
            } catch (e) {
                toast(e.message, 'error');
            }
        }

        async function loadPermissions() {
            const tbody = document.querySelector('#permissions-table tbody');
            const empty = document.getElementById('permissions-empty');
            tbody.innerHTML = '<tr><td colspan="4">' + skeletonRows(2) + '</td></tr>';
            empty.innerHTML = '';
            try {
                const res = await fetch(API_BASE + '/admin/permissions/pending', { headers: authHeaders() });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to load permissions');
                if (!data.permissions.length) {
                    tbody.innerHTML = '';
                    empty.innerHTML = emptyStateHtml('All caught up', 'No send permission requests are waiting for review.');
                    return;
                }
                tbody.innerHTML = data.permissions.map(p =>
                    '<tr><td><span class="mono">' + escapeHtml(String(p.user_id).substring(0, 8)) + '…</span></td>' +
                    '<td class="addr-cell">' + escapeHtml(p.address) + '</td>' +
                    '<td>' + escapeHtml(new Date(p.requested_at * 1000).toLocaleDateString()) + '</td>' +
                    '<td><span class="row-actions">' +
                    '<button class="btn btn-primary btn-sm" onclick="approvePermission(\\'' + p.id + '\\')">Approve</button>' +
                    '<button class="btn btn-danger btn-sm" onclick="rejectPermission(\\'' + p.id + '\\')">Reject</button>' +
                    '</span></td></tr>'
                ).join('');
            } catch (e) {
                console.error(e);
                tbody.innerHTML = '';
                empty.innerHTML = emptyStateHtml('Could not load requests', 'Refresh to try again.');
                toast(e.message, 'error');
            }
        }

        async function loadSettings() {
            try {
                const [ttlRes, domainRes] = await Promise.all([
                    fetch(API_BASE + '/admin/settings/ttl', { headers: authHeaders() }),
                    fetch(API_BASE + '/admin/settings/domain', { headers: authHeaders() })
                ]);
                const ttlData = await ttlRes.json();
                const domainData = await domainRes.json();
                document.getElementById('setting-ttl').value = ttlData.ttl_days;
                document.getElementById('setting-domain').value = domainData.domain;
                updateTtlWarning();
            } catch (e) {
                console.error(e);
                toast('Could not load settings', 'error');
            }
        }

        async function generateBulkAddresses() {
            const btn = document.getElementById('bulk-generate-btn');
            const prefix = document.getElementById('bulk-prefix').value.trim();
            const count = parseInt(document.getElementById('bulk-count').value, 10) || 5;
            const original = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner"></span> Generating...';
            try {
                const res = await fetch(API_BASE + '/admin/addresses/generate', {
                    method: 'POST',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({ count, prefix: prefix || undefined })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || 'Failed to generate addresses');

                lastBulkGenerated = data.generated || [];
                const tbody = document.getElementById('bulk-table-body');
                tbody.innerHTML =
                    lastBulkGenerated.map(addr =>
                        '<tr><td class="mono">' + escapeHtml(addr) + '</td>' +
                        '<td><span class="badge badge-success">Created</span></td></tr>').join('') +
                    (data.errors || []).map(err =>
                        '<tr><td>' + escapeHtml(err) + '</td>' +
                        '<td><span class="badge badge-danger">Error</span></td></tr>').join('');
                document.getElementById('bulk-summary').textContent =
                    'Generated ' + data.count + ' address' + (data.count === 1 ? '' : 'es');
                document.getElementById('bulk-results').style.display = 'block';
                toast('Generated ' + data.count + ' addresses');
                loadStats();
            } catch (e) {
                toast(e.message, 'error');
            } finally {
                btn.disabled = false;
                btn.innerHTML = original;
            }
        }

        function copyBulkResults() {
            if (!lastBulkGenerated.length) return;
            copyText(lastBulkGenerated.join('\\n'), 'Addresses');
        }

        async function banUser(id) {
            const ok = await confirmAction('Ban this user?',
                'They will no longer be able to sign in or use their addresses.', 'Ban user');
            if (!ok) return;
            await fetch(API_BASE + '/admin/users/' + id + '/ban', { method: 'POST', headers: authHeaders() });
            toast('User banned');
            loadUsers();
        }

        async function unbanUser(id) {
            await fetch(API_BASE + '/admin/users/' + id + '/unban', { method: 'POST', headers: authHeaders() });
            toast('User unbanned');
            loadUsers();
        }

        async function approvePermission(id) {
            await fetch(API_BASE + '/admin/permissions/' + id + '/approve', { method: 'POST', headers: authHeaders() });
            toast('Permission approved');
            loadPermissions();
            loadStats();
        }

        async function rejectPermission(id) {
            const ok = await confirmAction('Reject this request?',
                'The address will not be able to send mail.', 'Reject request');
            if (!ok) return;
            await fetch(API_BASE + '/admin/permissions/' + id + '/reject', { method: 'POST', headers: authHeaders() });
            toast('Permission rejected');
            loadPermissions();
            loadStats();
        }

        function updateTtlWarning() {
            const input = document.getElementById('setting-ttl');
            const warning = document.getElementById('ttl-warning');
            if (!input || !warning) return;
            const val = Number(input.value);
            if (input.value !== '' && Number.isInteger(val) && val > 0 && val <= 7) {
                warning.textContent = 'Warning: retention of ' + val + ' day' + (val === 1 ? '' : 's') +
                    ' permanently deletes received mail older than that, including mail already archived. ' +
                    'Use 0 to keep mail forever.';
                warning.classList.add('show');
            } else if (input.value !== '' && val === 0) {
                warning.textContent = 'Keep forever: cleanup is disabled and existing mail has its expiry cleared when you save.';
                warning.classList.add('show');
            } else {
                warning.textContent = '';
                warning.classList.remove('show');
            }
        }

        async function saveTTL() {
            const raw = document.getElementById('setting-ttl').value;
            const val = Number(raw);
            if (raw === '' || !Number.isInteger(val) || val < 0 || val > 3650) {
                toast('Retention must be 0 (keep forever) or 1-3650 days', 'error');
                return;
            }
            if (val > 0 && val <= 7) {
                const ok = await confirmAction('Delete mail after ' + val + ' days?',
                    'Received mail older than ' + val + ' days will be permanently deleted by the daily cleanup, including mail already in the archive. Use 0 to keep mail forever.',
                    'Save retention');
                if (!ok) return;
            }
            try {
                const res = await fetch(API_BASE + '/admin/settings/ttl', {
                    method: 'PUT',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({ ttl_days: val })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || 'Could not save retention setting');
                toast(val === 0 ? 'Retention saved: keep forever' : 'Retention setting saved');
                updateTtlWarning();
                loadHealth();
            } catch (e) {
                toast(e.message, 'error');
            }
        }

        async function saveDomain() {
            const val = document.getElementById('setting-domain').value.trim();
            try {
                const res = await fetch(API_BASE + '/admin/settings/domain', {
                    method: 'PUT',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({ domain: val })
                });
                if (!res.ok) throw new Error('Could not save domain');
                toast('Domain saved');
                loadHealth();
            } catch (e) {
                toast(e.message, 'error');
            }
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeAdminEmail();
                toggleSidebar(false);
            }
        });

        function logout() {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }

        switchSection('overview');
    </script>
</body>
</html>`;
}
