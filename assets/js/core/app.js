/**
 * App core: QS namespace, topic and item-kind registries, color theme, text utilities, header.
 *
 * Deliberately no bundler and no ES modules: everything works on GitHub Pages
 * and when a file is opened directly (file://).
 */
window.QS = window.QS || {};

(function (QS) {
    'use strict';

    // ---------------------------------------------------------------
    // Registries
    // ---------------------------------------------------------------
    QS.topics = {};
    QS.kinds = {};

    /** Called from data/topics/<id>.js */
    QS.registerTopic = function (topic) {
        QS.topics[topic.id] = topic;
    };

    /**
     * An item kind is one practice mode (mc, write, flash, ...).
     * Contract: { label, icon, tabLabel, render(el, item, api) } — see assets/js/core/runner.js.
     */
    QS.registerKind = function (id, kind) {
        QS.kinds[id] = kind;
    };

    // ---------------------------------------------------------------
    // Storage and color theme
    // ---------------------------------------------------------------
    const THEME_KEY = 'qs_theme';

    QS.storage = {
        get(key) {
            try { return localStorage.getItem(key); } catch (e) { return null; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch (e) { /* private mode, etc. */ }
        }
    };

    QS.theme = {
        init() {
            const saved = QS.storage.get(THEME_KEY);
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            if (saved === 'dark' || (!saved && prefersDark)) {
                document.documentElement.classList.add('dark');
            }
        },
        toggle() {
            const isDark = document.documentElement.classList.toggle('dark');
            QS.storage.set(THEME_KEY, isDark ? 'dark' : 'light');
        }
    };

    // Apply the theme as early as possible to avoid a flash of the light theme.
    if (typeof document !== 'undefined') QS.theme.init();

    // ---------------------------------------------------------------
    // Text utilities
    // ---------------------------------------------------------------
    const INLINE_CODE = 'px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[0.9em] font-mono text-indigo-700 dark:text-indigo-300 break-words';
    const CODE_BLOCK = 'p-3 sm:p-4 rounded-2xl bg-slate-900 text-slate-100 text-xs sm:text-sm font-mono leading-relaxed overflow-x-auto whitespace-pre';

    QS.util = {
        /** Escapes text for HTML templates. */
        escape(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        /**
         * Topic data holds no HTML. Plain text gets two light markers instead:
         * `code` → inline code, **bold** → bold. Everything else is escaped.
         */
        rich(text) {
            return QS.util.escape(text)
                .replace(/`([^`]+)`/g, `<code class="${INLINE_CODE}">$1</code>`)
                .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
        },

        /** A code block (escaped, horizontally scrollable on phones). */
        codeBlock(code, testid) {
            return `<pre class="${CODE_BLOCK}"${testid ? ` data-testid="${testid}"` : ''}><code>${QS.util.escape(code)}</code></pre>`;
        },

        /**
         * A small table: a decision table, a pairwise set, a matrix. The first column holds row headers.
         * Scrolls horizontally on a narrow phone instead of squeezing the cells.
         */
        table({ head, rows, caption }) {
            const rich = QS.util.rich;
            return `
                <figure data-testid="table-block" class="my-1 space-y-1.5">
                    <div class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                        <table class="w-full text-xs sm:text-sm">
                            <thead><tr>${head.map(h => `<th scope="col" class="px-2.5 py-2 text-left font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800">${rich(h)}</th>`).join('')}</tr></thead>
                            <tbody>${rows.map(r => `<tr class="border-t border-slate-200 dark:border-slate-700">${r.map((c, i) => i === 0
                                ? `<th scope="row" class="px-2.5 py-2 text-left font-semibold align-top text-slate-800 dark:text-slate-100">${rich(c)}</th>`
                                : `<td class="px-2.5 py-2 align-top">${rich(c)}</td>`).join('')}</tr>`).join('')}</tbody>
                        </table>
                    </div>
                    ${caption ? `<figcaption class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">${rich(caption)}</figcaption>` : ''}
                </figure>`;
        },

        /**
         * "In plain words": an everyday analogy for an abstract idea, and optionally why it matters
         * to a QA engineer. Styled apart from the reference text, so it is easy to find and to skip.
         */
        simple(analogy, qa, testid = 'simple-block') {
            return `
                <div data-testid="${testid}" class="my-1 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">💡 Простими словами</div>
                    <p data-testid="${testid}-text" class="text-slate-800 dark:text-slate-100">${QS.util.rich(analogy)}</p>
                    ${qa ? `<p data-testid="${testid}-qa" class="text-sm text-slate-600 dark:text-slate-300"><span class="font-bold">🎯 Навіщо це QA:</span> ${QS.util.rich(qa)}</p>` : ''}
                </div>`;
        },

        /**
         * Explanation as separate logical blocks, so ideas never merge into one long paragraph.
         * A block is a string (paragraph), { code, lang? } (code block), { list: [] }, { h } (subheading)
         * { simple, qa? } (an analogy "in plain words", see simple()), { table: { head, rows, caption? } }
         * or { diagram: id } (an SVG picture from assets/js/core/diagrams.js; empty if that script isn't loaded).
         * Use inside a container with vertical spacing (e.g. space-y-2).
         */
        blocks(list) {
            const items = Array.isArray(list) ? list : [list];
            return items.filter(b => b != null && b !== '').map(b => {
                if (typeof b === 'string') return `<p>${QS.util.rich(b)}</p>`;
                if (b.code != null) return QS.util.codeBlock(b.code);
                if (b.simple) return QS.util.simple(b.simple, b.qa);
                if (b.table) return QS.util.table(b.table);
                if (b.diagram) return QS.util.diagram ? QS.util.diagram(b.diagram) : '';
                if (b.list) return `<ul class="list-disc pl-5 space-y-1">${b.list.map(li => `<li>${QS.util.rich(li)}</li>`).join('')}</ul>`;
                if (b.h) return `<p class="font-bold text-slate-900 dark:text-white">${QS.util.rich(b.h)}</p>`;
                return '';
            }).join('');
        },

        /** Links to official documentation. */
        refs(refs) {
            if (!refs || !refs.length) return '';
            return `<div class="flex flex-wrap gap-x-3 gap-y-1 text-xs" data-testid="refs">📚 ${refs.map(r =>
                `<a href="${QS.util.escape(r.url)}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 hover:text-indigo-600 dark:hover:text-indigo-300">${QS.util.escape(r.title)}</a>`).join('')}</div>`;
        },

        shuffle(arr) {
            const copy = [...arr];
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            return copy;
        },

        /** Loads a script dynamically (works on file:// too). */
        loadScript(src) {
            return new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = () => resolve();
                s.onerror = () => reject(new Error(`Не вдалося завантажити ${src}`));
                document.head.appendChild(s);
            });
        },

        /** Ukrainian plural: plural(5, ['день', 'дні', 'днів']) → 'днів'. */
        plural(n, forms) {
            const n10 = n % 10, n100 = n % 100;
            if (n10 === 1 && n100 !== 11) return forms[0];
            if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
            return forms[2];
        },

        /** Restarts the element's pop-in CSS animation. */
        replayPop(el) {
            el.classList.remove('animate-pop');
            void el.offsetWidth;
            el.classList.add('animate-pop');
        }
    };

    // ---------------------------------------------------------------
    // Shared page header
    // ---------------------------------------------------------------
    const THEME_BTN = `
        <button type="button" data-action="toggle-theme" data-testid="theme-toggle" aria-label="Змінити тему"
            class="shrink-0 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            <span class="hidden dark:inline" aria-hidden="true">☀️</span><span class="inline dark:hidden" aria-hidden="true">🌙</span>
        </button>`;

    /**
     * @param {HTMLElement} el
     * @param {{ brandMain: string, brandAccent?: string, subtitle?: string, homeHref?: string, navHtml?: string, mobileNavHtml?: string }} opts
     */
    QS.renderHeader = function (el, opts) {
        const esc = QS.util.escape;
        const brand = `${esc(opts.brandMain)}${opts.brandAccent ? ` <span class="text-emerald-600 dark:text-emerald-400">${esc(opts.brandAccent)}</span>` : ''}`;
        const logo = `<div class="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-lg shadow-md shadow-emerald-500/20" aria-hidden="true">💪</div>`;

        el.className = 'sticky top-0 z-30 backdrop-blur-md bg-white/85 dark:bg-slate-900/85 border-b border-slate-200 dark:border-slate-800';
        el.innerHTML = `
            <div class="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                <div class="flex items-center gap-3 min-w-0">
                    ${opts.homeHref
                        ? `<a href="${esc(opts.homeHref)}" data-testid="home-link" aria-label="На головну" class="shrink-0">${logo}</a>`
                        : `<span class="shrink-0">${logo}</span>`}
                    <div class="min-w-0">
                        <h1 class="font-bold text-base sm:text-lg leading-tight tracking-tight truncate">${brand}</h1>
                        ${opts.subtitle ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 hidden ${opts.navHtml ? 'lg:block' : 'sm:block'}">${esc(opts.subtitle)}</p>` : ''}
                    </div>
                </div>
                ${opts.navHtml || ''}
                ${THEME_BTN}
            </div>
            ${opts.mobileNavHtml || ''}`;

        el.querySelector('[data-action="toggle-theme"]').addEventListener('click', QS.theme.toggle);
    };
})(window.QS);
