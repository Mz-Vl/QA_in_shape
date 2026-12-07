/**
 * Topic page: topic.html?id=<topic-id>#<tab>
 * Loads the topic data file from the registry and builds tabs:
 *   theory — short theory as an accordion (each section opens right under its title) + sources;
 *   one practice tab per item kind present in the topic (mc, write, flash, ...).
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;

    const NAV_ACTIVE = 'px-3.5 py-1.5 whitespace-nowrap rounded-lg text-sm font-semibold transition-all bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-sm flex items-center gap-1.5';
    const NAV_IDLE = 'px-3.5 py-1.5 whitespace-nowrap rounded-lg text-sm font-semibold transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5';
    const MOB_ACTIVE = 'flex-1 py-2 px-3 rounded-xl text-xs font-semibold text-center whitespace-nowrap bg-emerald-600 text-white shadow-sm';
    const MOB_IDLE = 'flex-1 py-2 px-3 rounded-xl text-xs font-semibold text-center whitespace-nowrap bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300';

    /** Order of practice tabs; kinds not listed here come after, in registration order. */
    const KIND_ORDER = ['mc', 'write', 'bug', 'review', 'report', 'order', 'flash'];
    const LEVELS = [
        { id: 'basic', label: 'Базові' },
        { id: 'advanced', label: 'Поглиблені' }
    ];

    function showError(message) {
        QS.renderHeader(document.getElementById('app-header'), { brandMain: 'QA', brandAccent: 'in Shape', homeHref: 'index.html' });
        document.getElementById('app-main').innerHTML = `
            <div class="max-w-lg mx-auto text-center space-y-4 py-16" data-testid="topic-error">
                <div class="text-4xl">🤔</div>
                <p class="text-lg font-semibold">${esc(message)}</p>
                <a href="index.html" class="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm">← До списку тем</a>
            </div>`;
    }

    function theoryHtml(topic, entry, counts) {
        const sections = topic.intro || [];
        return `
            <div class="max-w-3xl mx-auto space-y-4">
                <div class="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/50 space-y-2">
                    <p class="text-sm sm:text-base text-slate-700 dark:text-slate-200">${esc(entry.description)}</p>
                    <div class="flex flex-wrap gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400" data-testid="theory-counts">
                        ${counts.map(c => `<span class="px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-800/80">${c.icon} ${esc(c.label)}: ${c.n}</span>`).join('')}
                    </div>
                </div>
                ${topic.simple ? QS.util.simple(topic.simple.analogy, topic.simple.qa, 'theory-simple') : ''}
                <div class="space-y-2" data-testid="theory-sections">
                    ${sections.map((s, i) => `
                        <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                            <button type="button" data-action="toggle-section" data-index="${i}" data-testid="theory-toggle-${i}" aria-expanded="false" aria-controls="theory-panel-${i}"
                                class="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 font-bold text-slate-900 dark:text-white">
                                <span>${QS.util.rich(s.title)}</span>
                                <span data-ref="chevron" aria-hidden="true" class="text-slate-400 text-xs transition-transform duration-200">▼</span>
                            </button>
                            <div id="theory-panel-${i}" data-testid="theory-panel-${i}" class="hidden px-4 pb-4 space-y-2 text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-200">${QS.util.blocks(s.blocks)}</div>
                        </div>`).join('')}
                </div>
                ${topic.sources && topic.sources.length ? `
                    <div class="p-4 rounded-2xl bg-slate-100/70 dark:bg-slate-800/50 text-sm space-y-1" data-testid="theory-sources">
                        <div class="font-bold">Офіційні джерела</div>
                        ${QS.util.refs(topic.sources)}
                    </div>` : ''}
            </div>`;
    }

    function render(topic, entry) {
        document.title = `${entry.title} — QA in Shape`;
        const kinds = [...new Set(topic.items.map(it => it.type))]
            .filter(k => QS.kinds[k])
            .sort((a, b) => (KIND_ORDER.indexOf(a) + 1 || 99) - (KIND_ORDER.indexOf(b) + 1 || 99));
        const tabs = [
            { id: 'theory', label: '📖 Теорія', mobileLabel: '📖 Теорія' },
            ...kinds.map(k => ({ id: k, label: QS.kinds[k].tabLabel, mobileLabel: QS.kinds[k].tabLabel, badge: topic.items.filter(it => it.type === k).length }))
        ];

        const navHtml = `
            <nav class="hidden md:flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/60" role="tablist" data-testid="tabs-desktop">
                ${tabs.map(t => `
                    <button type="button" role="tab" data-tab="${t.id}" data-testid="tab-${t.id}" class="${NAV_IDLE}">
                        ${esc(t.label)}
                        ${t.badge != null ? `<span class="hidden lg:inline px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">${t.badge}</span>` : ''}
                    </button>`).join('')}
            </nav>`;
        const mobileNavHtml = `
            <div class="md:hidden border-t border-slate-200 dark:border-slate-800 px-3 py-2 bg-white/95 dark:bg-slate-900/95 flex gap-1.5 overflow-x-auto no-scrollbar" role="tablist" data-testid="tabs-mobile">
                ${tabs.map(t => `
                    <button type="button" role="tab" data-tab="${t.id}" data-testid="mob-tab-${t.id}" class="${MOB_IDLE}">${esc(t.mobileLabel)}</button>`).join('')}
            </div>`;

        const header = document.getElementById('app-header');
        QS.renderHeader(header, {
            brandMain: entry.title,
            subtitle: (QS.TOPIC_GROUPS.find(g => g.id === entry.group) || {}).title,
            homeHref: `index.html#group=${encodeURIComponent(entry.group)}`,
            navHtml,
            mobileNavHtml
        });

        const main = document.getElementById('app-main');
        main.innerHTML = tabs.map(t =>
            `<section id="tab-${t.id}" data-testid="section-${t.id}" role="tabpanel" class="hidden space-y-5 animate-pop"></section>`
        ).join('');

        // Theory
        const counts = kinds.map(k => ({ icon: QS.kinds[k].icon, label: QS.kinds[k].label, n: topic.items.filter(it => it.type === k).length }));
        const theory = document.getElementById('tab-theory');
        theory.innerHTML = theoryHtml(topic, entry, counts);
        theory.addEventListener('click', e => {
            const btn = e.target.closest('[data-action="toggle-section"]');
            if (!btn) return;
            const open = btn.getAttribute('aria-expanded') !== 'true';
            btn.setAttribute('aria-expanded', String(open));
            btn.querySelector('[data-ref="chevron"]').classList.toggle('rotate-180', open);
            document.getElementById(btn.getAttribute('aria-controls')).classList.toggle('hidden', !open);
        });

        // Practice tabs: one runner per kind, each with its own saved session.
        kinds.forEach(k => {
            const entries = topic.items.filter(it => it.type === k).map(item => ({ key: QS.srs.key(topic.id, item.id), topicId: topic.id, topicTitle: entry.title, item }));
            const levels = LEVELS.filter(l => entries.some(e => e.item.level === l.id));
            QS.runner.mount(document.getElementById(`tab-${k}`), {
                entries,
                sessionKey: `${topic.id}:${k}`,
                filters: levels.length > 1 ? levels.map(l => ({ ...l, test: e => e.item.level === l.id })) : [],
                onResult: (e, result) => QS.progress.record(e.topicId, e.item.id, result),
                onAmend: (e, result) => QS.progress.amend(e.topicId, e.item.id, result),
                onOverride: (e, input) => QS.progress.addOverride(e.topicId, e.item.id, input)
            });
        });

        function switchTab(tabId) {
            if (!tabs.some(t => t.id === tabId)) tabId = tabs[0].id;
            tabs.forEach(t => {
                const active = t.id === tabId;
                document.getElementById(`tab-${t.id}`).classList.toggle('hidden', !active);
                header.querySelectorAll(`[data-tab="${t.id}"]`).forEach(btn => {
                    const isMobile = btn.dataset.testid.startsWith('mob-');
                    btn.className = isMobile ? (active ? MOB_ACTIVE : MOB_IDLE) : (active ? NAV_ACTIVE : NAV_IDLE);
                    btn.setAttribute('aria-selected', String(active));
                });
            });
            QS.util.replayPop(document.getElementById(`tab-${tabId}`));
        }

        header.addEventListener('click', e => {
            const btn = e.target.closest('[data-tab]');
            if (!btn) return;
            // The hash makes each tab linkable: topic.html?id=...#write
            if (location.hash !== `#${btn.dataset.tab}`) history.replaceState(null, '', `#${btn.dataset.tab}`);
            switchTab(btn.dataset.tab);
        });
        window.addEventListener('hashchange', () => switchTab(location.hash.slice(1)));
        switchTab(location.hash.slice(1));
    }

    document.addEventListener('DOMContentLoaded', async () => {
        const id = new URLSearchParams(location.search).get('id');
        const entry = (QS.TOPIC_REGISTRY || []).find(t => t.id === id);

        if (!entry || entry.status !== 'ready' || !entry.file) {
            showError(id ? `Тему «${id}» не знайдено або вона ще в розробці.` : 'Тему не обрано.');
            return;
        }
        try {
            await QS.util.loadScript(entry.file);
        } catch (err) {
            showError(err.message);
            return;
        }
        const topic = QS.topics[id];
        if (!topic) {
            showError(`Файл ${entry.file} не зареєстрував тему «${id}».`);
            return;
        }
        render(topic, entry);
    });
})(window.QS);
