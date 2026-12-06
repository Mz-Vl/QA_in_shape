/**
 * Home page: daily-practice card (goal, streak, reviews) and a short menu of topic groups
 * from data/topics.js. A click on a group opens its topics right below it (one group at a time);
 * the open group is kept in the URL hash (#group=<id>), so "Back" from a topic returns to it.
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;
    const plural = QS.util.plural;

    const HOT = '<span data-testid="hot-badge" class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300">🔥 часто у вакансіях</span>';

    function card(t) {
        const ready = t.status === 'ready';
        const inner = `
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-xl" aria-hidden="true">${esc(t.icon || '📘')}</div>
                <div class="min-w-0 flex-1">
                    <div class="flex items-start justify-between gap-2">
                        <h4 class="font-bold text-base text-slate-900 dark:text-white leading-tight">${esc(t.title)}</h4>
                        ${ready
                            ? '<span class="shrink-0 text-xs font-bold text-emerald-600 dark:text-emerald-400" aria-hidden="true">→</span>'
                            : '<span class="shrink-0 px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">Скоро</span>'}
                    </div>
                    <p class="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-snug">${esc(t.description)}</p>
                </div>
            </div>
            ${t.demand === 'high' ? `<div>${HOT}</div>` : ''}
            ${ready ? `<div data-progress="${esc(t.id)}" data-testid="topic-progress-${esc(t.id)}"></div>` : ''}`;

        const base = 'flex flex-col gap-3 p-4 rounded-3xl border bg-white dark:bg-slate-900 shadow-sm';
        return ready
            ? `<a href="topic.html?id=${encodeURIComponent(t.id)}" data-testid="topic-card-${esc(t.id)}" data-demand="${esc(t.demand)}"
                  class="${base} border-slate-200 dark:border-slate-800 hover:border-emerald-400 hover:shadow-md transition-all">${inner}</a>`
            : `<div data-testid="topic-card-${esc(t.id)}" data-demand="${esc(t.demand)}" aria-disabled="true"
                  class="${base} border-dashed border-slate-300 dark:border-slate-700 opacity-75">${inner}</div>`;
    }

    /**
     * Splits the registry into QS.TOPIC_GROUPS sections (in group order).
     * Topics without a known group go to a trailing "Інше" section, so a typo never hides a topic.
     */
    function groupTopics(registry, groups) {
        const known = new Set(groups.map(g => g.id));
        const sections = groups
            .map(g => ({ ...g, topics: registry.filter(t => t.group === g.id) }))
            .filter(g => g.topics.length);
        const rest = registry.filter(t => !known.has(t.group));
        if (rest.length) sections.push({ id: 'other', icon: '📚', title: 'Інше', description: '', topics: rest });
        return sections;
    }

    function section(g) {
        const ready = g.topics.filter(t => t.status === 'ready').length;
        const total = g.topics.length;
        return `
            <section data-testid="topic-group-${esc(g.id)}" data-group="${esc(g.id)}" aria-labelledby="group-title-${esc(g.id)}">
                <h3 id="group-title-${esc(g.id)}" class="m-0">
                <button type="button" data-action="toggle-group" data-group="${esc(g.id)}" data-testid="group-toggle-${esc(g.id)}"
                        aria-expanded="false" aria-controls="group-panel-${esc(g.id)}"
                        class="w-full text-left p-4 sm:p-5 rounded-3xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:border-emerald-400 transition-all flex items-center gap-4">
                    <span class="w-12 h-12 shrink-0 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-2xl" aria-hidden="true">${esc(g.icon || '📚')}</span>
                    <span class="min-w-0 flex-1 space-y-1">
                        <span class="block text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">${esc(g.title)}</span>
                        ${g.description ? `<span class="hidden sm:block text-sm text-slate-500 dark:text-slate-400">${esc(g.description)}</span>` : ''}
                        <span class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
                            <span data-testid="topic-group-count">${ready} з ${total} ${plural(total, ['теми', 'тем', 'тем'])} готово</span>
                            <span data-group-progress="${esc(g.id)}" data-testid="group-progress-${esc(g.id)}"></span>
                        </span>
                    </span>
                    <span data-ref="chevron" aria-hidden="true" class="shrink-0 text-slate-400 text-sm transition-transform duration-200">▼</span>
                </button>
                </h3>
                <div id="group-panel-${esc(g.id)}" data-ref="panel" data-testid="group-panel-${esc(g.id)}" class="hidden pt-3 pb-2">
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${g.topics.map(card).join('')}</div>
                </div>
            </section>`;
    }

    /** Opens one group (closing the others) or closes it; keeps the clicked tile where it was. */
    function setOpenGroup(list, id, { keepInPlace = null, remember = true } = {}) {
        const before = keepInPlace ? keepInPlace.getBoundingClientRect().top : 0;
        list.querySelectorAll('section[data-group]').forEach(sec => {
            const open = sec.dataset.group === id;
            sec.querySelector('[data-ref="panel"]').classList.toggle('hidden', !open);
            const btn = sec.querySelector('[data-action="toggle-group"]');
            btn.setAttribute('aria-expanded', String(open));
            btn.classList.toggle('border-emerald-400', open);
            btn.querySelector('[data-ref="chevron"]').classList.toggle('rotate-180', open);
        });
        if (keepInPlace) {
            const shift = keepInPlace.getBoundingClientRect().top - before;
            if (shift) window.scrollBy(0, shift);
        }
        if (remember) {
            history.replaceState(null, '', `${location.pathname}${location.search}${id ? `#group=${encodeURIComponent(id)}` : ''}`);
        }
    }

    function groupFromHash() {
        const m = location.hash.match(/^#group=([\w-]+)$/);
        return m ? m[1] : null;
    }

    function dailyCard(s) {
        const pct = Math.min(100, Math.round((s.todayAnswered / s.goal) * 100));
        const done = s.todayAnswered >= s.goal;
        const action = s.due > 0
            ? `${s.due} ${plural(s.due, ['завдання чекає', 'завдання чекають', 'завдань чекають'])} на повторення`
            : s.new > 0 ? `${s.new} ${plural(s.new, ['нове завдання', 'нові завдання', 'нових завдань'])} попереду` : 'Усе повторено — можна потренуватися ще';
        return `
            <a href="daily.html" data-testid="daily-link" class="block p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md hover:shadow-lg transition-all">
                <div class="flex flex-wrap items-start justify-between gap-4">
                    <div class="space-y-1">
                        <div class="text-xs font-bold uppercase tracking-wider text-emerald-100">🔥 Щоденна практика</div>
                        <div class="text-xl sm:text-2xl font-extrabold">${done ? 'Ціль на сьогодні виконано!' : 'Почати щоденний підхід'}</div>
                        <div class="text-sm text-emerald-50" data-testid="daily-card-action">${action}</div>
                    </div>
                    <div class="text-right">
                        <div class="text-3xl font-extrabold leading-none" data-testid="daily-card-streak">${s.streak}</div>
                        <div class="text-xs text-emerald-100">${plural(s.streak, ['день', 'дні', 'днів'])} поспіль</div>
                    </div>
                </div>
                <div class="mt-4 flex items-center gap-3">
                    <div class="flex-1 h-2 bg-white/20 rounded-full overflow-hidden">
                        <div class="h-full bg-white rounded-full" style="width: ${pct}%"></div>
                    </div>
                    <span class="text-xs font-bold" data-testid="daily-card-today">${s.todayAnswered} / ${s.goal}</span>
                </div>
            </a>`;
    }

    /** Stacked bar: mastered / learning / new. */
    function topicProgress(s) {
        const w = n => (s.total ? (n / s.total) * 100 : 0).toFixed(1);
        return `
            <div class="space-y-1.5">
                <div class="flex h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <div class="bg-emerald-500" style="width: ${w(s.mastered)}%"></div>
                    <div class="bg-amber-400" style="width: ${w(s.learning)}%"></div>
                </div>
                <div class="flex flex-wrap gap-x-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span data-testid="progress-mastered">🏆 засвоєно ${s.mastered}</span>
                    <span data-testid="progress-learning">📚 вчу ${s.learning}</span>
                    <span data-testid="progress-new">✨ нові ${s.new}</span>
                </div>
            </div>`;
    }

    async function renderProgress() {
        const items = await QS.loadAllItems();
        document.getElementById('daily-card').innerHTML = dailyCard(QS.progress.summary(items));
        document.querySelectorAll('[data-group-progress]').forEach(el => {
            const own = items.filter(it => (QS.TOPIC_REGISTRY.find(t => t.id === it.topicId) || {}).group === el.dataset.groupProgress);
            const s = QS.progress.summary(own);
            el.textContent = s.total ? `🏆 засвоєно ${s.mastered} з ${s.total}` : '';
        });
        document.querySelectorAll('[data-progress]').forEach(el => {
            const own = items.filter(it => it.topicId === el.dataset.progress);
            el.innerHTML = own.length ? topicProgress(QS.progress.summary(own)) : '';
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        QS.renderHeader(document.getElementById('app-header'), {
            brandMain: 'QA',
            brandAccent: 'in Shape',
            subtitle: 'Щоденне тренування навичок QA та QA Automation'
        });

        const list = document.getElementById('topic-list');
        list.innerHTML = groupTopics(QS.TOPIC_REGISTRY || [], QS.TOPIC_GROUPS || []).map(section).join('');
        const initial = groupFromHash();
        if (initial && list.querySelector(`section[data-group="${CSS.escape(initial)}"]`)) {
            setOpenGroup(list, initial, { remember: false });
        }
        list.addEventListener('click', e => {
            const btn = e.target.closest('[data-action="toggle-group"]');
            if (!btn) return;
            const open = btn.getAttribute('aria-expanded') === 'true';
            setOpenGroup(list, open ? null : btn.dataset.group, { keepInPlace: btn });
        });
        renderProgress().catch(err => console.warn('Progress is unavailable:', err));
        // Coming back with the browser's back button may restore a cached page: refresh the numbers.
        window.addEventListener('pageshow', e => { if (e.persisted) renderProgress(); });
    });
})(window.QS);
