/**
 * Daily practice: a short mixed session across all topics AND modes, driven by spaced repetition.
 * Also hosts progress backup (export / import / reset) and the list of self-accepted answers.
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;
    const plural = QS.util.plural;
    const DAYS = ['день', 'дні', 'днів'];

    // Compact stat: four fit in one row on a phone, so the task stays above the fold.
    function miniStat(testid, icon, label, valueHtml) {
        return `
            <div class="min-w-0 text-center lg:text-left">
                <div data-testid="${testid}" class="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white whitespace-nowrap">${valueHtml}</div>
                <div class="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-400 truncate">${icon} ${esc(label)}</div>
            </div>`;
    }

    function layout() {
        return `
            <div class="space-y-4 sm:space-y-6">
                <div class="max-w-2xl space-y-1">
                    <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">🔥 Щоденна практика</h2>
                    <p class="hidden sm:block text-sm text-slate-600 dark:text-slate-400">${QS.srs.DAILY_SIZE} завдань з різних тем і режимів: спершу те, що пора повторити, потім нове. Теми, які часто просять у вакансіях, трапляються частіше.</p>
                </div>

                <div data-ref="stats" data-testid="daily-stats" class="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-6"></div>

                <div data-ref="practice"></div>

                <details class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm" data-testid="daily-backup">
                    <summary class="cursor-pointer font-bold text-sm text-slate-800 dark:text-slate-100">💾 Прогрес і резервна копія</summary>
                    <div class="mt-3 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                        <p>Прогрес зберігається лише в цьому браузері. Щоб перенести його на інший пристрій, експортуй файл і імпортуй його там.</p>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" data-action="export" data-testid="progress-export" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs">⬇️ Експортувати</button>
                            <label class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-xs cursor-pointer">
                                ⬆️ Імпортувати
                                <input type="file" accept="application/json,.json" data-action="import" data-testid="progress-import" class="sr-only">
                            </label>
                            <button type="button" data-action="reset" data-testid="progress-reset" class="px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-bold text-xs">Скинути прогрес</button>
                        </div>
                        <p data-ref="backupMsg" data-testid="progress-message" class="text-xs font-semibold" role="status"></p>
                        <div data-ref="overrides" data-testid="overrides"></div>
                    </div>
                </details>
            </div>`;
    }

    function renderStats(el, s) {
        const pct = Math.min(100, Math.round((s.todayAnswered / s.goal) * 100));
        const done = s.todayAnswered >= s.goal;
        const left = s.goal - s.todayAnswered;
        el.innerHTML = `
            <div class="lg:flex-1 min-w-0">
                <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <span>🎯 Ціль на сьогодні</span>
                    <span data-testid="daily-today" class="${done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}">${s.todayAnswered} / ${s.goal}</span>
                </div>
                <div class="mt-2 h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div data-testid="daily-goal-bar" class="h-full rounded-full transition-all duration-500 ${done ? 'bg-emerald-500' : 'bg-teal-600'}" style="width: ${pct}%"></div>
                </div>
                <div class="mt-1.5 text-xs text-slate-500 dark:text-slate-400">${done ? '✅ Ціль виконано — серія продовжується!' : `Ще ${left} ${plural(left, ['відповідь', 'відповіді', 'відповідей'])} до цілі`}</div>
            </div>
            <div class="grid grid-cols-4 gap-2 lg:gap-5 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800 lg:pl-6">
                ${miniStat('daily-streak', '🔥', 'Серія', `${s.streak} ${plural(s.streak, DAYS)}`)}
                ${miniStat('daily-due', '🔁', 'Повторити', String(s.due))}
                ${miniStat('daily-mastered', '🏆', 'Засвоєно', `${s.mastered} <span class="text-xs font-semibold text-slate-400">з ${s.total}</span>`)}
                ${miniStat('daily-learning', '📚', 'Вчу / нові', `${s.learning} <span class="text-xs font-semibold text-slate-400">/ ${s.new}</span>`)}
            </div>`;
    }

    /** Self-accepted answers ("my answer is right too"), ready to send for review. */
    function renderOverrides(el) {
        const list = QS.progress.load().overrides;
        el.innerHTML = list.length ? `
            <div class="space-y-1.5">
                <div class="font-bold text-slate-800 dark:text-slate-100">🙋 Твої варіанти на перевірку: ${list.length}</div>
                <p class="text-xs">Скопіюй і надішли в чат — перевірені варіанти додамо до прийнятих відповідей.</p>
                <textarea readonly rows="4" data-testid="overrides-text" class="w-full p-2 rounded-xl bg-slate-50 dark:bg-slate-800 font-mono text-xs">${esc(list.map(o => `${o.key}: ${o.input}`).join('\n'))}</textarea>
            </div>` : '';
    }

    function download(filename, text) {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    document.addEventListener('DOMContentLoaded', async () => {
        QS.renderHeader(document.getElementById('app-header'), {
            brandMain: 'Щоденна',
            brandAccent: 'практика',
            subtitle: 'Змішаний підхід з усіх тем і режимів',
            homeHref: 'index.html'
        });

        const main = document.getElementById('app-main');
        main.innerHTML = layout();
        const ref = name => main.querySelector(`[data-ref="${name}"]`);

        let items;
        try {
            items = (await QS.loadAllItems()).filter(it => QS.kinds[it.kind]);
        } catch (err) {
            ref('practice').innerHTML = `<p class="text-rose-600">${esc(err.message)}</p>`;
            return;
        }

        const refresh = () => {
            renderStats(ref('stats'), QS.progress.summary(items));
            renderOverrides(ref('overrides'));
        };
        QS.progress.onChange(refresh);
        refresh();

        const SESSION_KEY = 'daily';

        function startRound() {
            const queue = QS.progress.dailyQueue(items);
            const host = ref('practice');
            host.innerHTML = '';
            if (queue.length === 0) {
                host.innerHTML = '<p class="text-center text-slate-500 py-10" data-testid="daily-empty">Поки немає завдань для практики.</p>';
                return;
            }
            // A fresh element per round: the runner binds its listeners to its container.
            const container = document.createElement('div');
            container.className = 'space-y-5';
            container.dataset.testid = 'daily-practice';
            host.appendChild(container);

            QS.runner.mount(container, {
                entries: queue,
                // Every item: a saved round must resume after a reload, although the queue
                // itself changes as soon as answers are recorded.
                pool: items,
                ordered: true,
                showSource: true,
                hideStats: true,
                sessionKey: SESSION_KEY,
                restartLabel: 'Новий підхід 🔄',
                onResult: (e, result) => QS.progress.record(e.topicId, e.item.id, result),
                onAmend: (e, result) => QS.progress.amend(e.topicId, e.item.id, result),
                onOverride: (e, input) => QS.progress.addOverride(e.topicId, e.item.id, input),
                onRestart: startRound
            });
        }
        startRound();

        // Backup actions
        const msg = text => { ref('backupMsg').textContent = text; };
        main.addEventListener('click', e => {
            const el = e.target.closest('[data-action]');
            if (!el) return;
            if (el.dataset.action === 'export') {
                download(`qa-in-shape-progress-${QS.date.today()}.json`, QS.progress.exportJson());
                msg('Файл з прогресом збережено.');
            }
            if (el.dataset.action === 'reset') {
                if (window.confirm('Скинути весь прогрес? Цю дію не можна скасувати.')) {
                    QS.progress.reset(); // also drops saved sessions
                    startRound();
                    msg('Прогрес скинуто.');
                }
            }
        });
        main.addEventListener('change', async e => {
            const input = e.target.closest('[data-action="import"]');
            if (!input || !input.files || !input.files[0]) return;
            const ok = QS.progress.importJson(await input.files[0].text());
            input.value = '';
            if (ok) {
                QS.session.clear(SESSION_KEY);
                startRound();
                msg('Прогрес імпортовано.');
            } else {
                msg('Не вдалося імпортувати: файл пошкоджений або не з цього застосунку.');
            }
        });
    });
})(window.QS);
