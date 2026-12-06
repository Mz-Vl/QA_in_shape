/**
 * Practice session runner: one item at a time, of any kind (mc, write, flash, ...).
 * Used by every practice tab of a topic and by the mixed daily practice.
 *
 * The runner owns everything that is the same for all modes: the queue, position, stats,
 * "next", summary, retrying mistakes and keeping the session across page reloads.
 * A kind (assets/js/modules/*.js) only renders one item and reports its result:
 *
 *   QS.registerKind(id, { label, icon, tabLabel, render(host, item, api) })
 *   api.saved        — answer state of an already answered item (after a reload):
 *                      paint the answered view, do NOT call complete() again
 *   api.draft        — unanswered progress (hint opened, card flipped), or null
 *   api.saveDraft(d) — keep that progress across a reload (so a reload can't hide a used hint)
 *   api.complete(result, answerState) — result: 'correct' | 'partial' | 'wrong'
 *   api.amend(result, answerState)    — change the result once (e.g. "my answer is right too")
 *
 * mount(container, opts):
 *   entries    [{ key, topicId, topicTitle?, item }] — what to practise
 *   pool?      entries a saved session may refer to (default: entries)
 *   sessionKey? keep the session in localStorage under this key (same day only)
 *   filters?   [{ id, label, test(entry) }] — "All" is added automatically
 *   ordered?   keep the given order (the daily queue is already prioritised)
 *   showSource? show topic and mode above each item (mixed sessions)
 *   restartLabel?, onResult(entry, result), onAmend(entry, result), onOverride(entry, input), onRestart?()
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;

    const FILTER_ACTIVE = 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white transition-all shadow-sm';
    const FILTER_IDLE = 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all';
    const STAT = 'flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border';

    function template(opts) {
        const filters = opts.filters && opts.filters.length
            ? [{ id: 'all', label: `Усі (${opts.entries.length})` }, ...opts.filters]
            : [];
        return `
            <div class="flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-sm flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${opts.hideStats ? 'hidden' : ''}">
                <div class="flex flex-wrap items-center gap-1.5" data-testid="practice-filters">
                    ${filters.map(f => `
                        <button type="button" data-action="filter" data-filter="${esc(f.id)}" data-testid="filter-${esc(f.id)}" class="${FILTER_IDLE}">${esc(f.label)}</button>`).join('')}
                </div>
                <div class="flex items-center gap-2 self-end sm:self-auto">
                    <div class="${STAT} text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200/60 dark:border-amber-800/50">
                        <span>🔥 Серія:</span><span data-ref="streak" data-testid="stat-streak">0</span>
                    </div>
                    <div class="${STAT} text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/60 dark:border-emerald-800/50">
                        <span>✓ Точність:</span><span data-ref="accuracy" data-testid="stat-accuracy">0%</span>
                    </div>
                </div>
            </div>

            <div data-ref="card" data-testid="practice-card" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-8 shadow-sm max-w-3xl mx-auto scroll-mt-32">
                <div class="flex items-start justify-between gap-3 text-xs font-semibold text-slate-400 mb-2">
                    <span data-ref="progressText" data-testid="practice-progress" class="shrink-0"></span>
                    <span class="text-right space-x-1.5">
                        <span data-ref="source" data-testid="practice-source" class="text-slate-500 dark:text-slate-400"></span>
                        <span data-ref="category" data-testid="practice-category" class="text-emerald-600 dark:text-emerald-400"></span>
                    </span>
                </div>
                <div class="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-5">
                    <div data-ref="progressBar" class="h-full bg-emerald-500 transition-all duration-300 rounded-full" style="width: 5%"></div>
                </div>
                <div data-ref="host"></div>
                <div data-ref="nextRow" class="hidden mt-5 flex justify-end">
                    <button type="button" data-action="next" data-ref="nextBtn" data-testid="practice-next"
                        class="px-5 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm hover:opacity-90 transition-opacity shadow-sm">Далі →</button>
                </div>
            </div>

            <div data-ref="summary" data-testid="practice-summary" class="hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm max-w-2xl mx-auto text-center space-y-6 animate-pop">
                <div class="w-16 h-16 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-3xl">🏆</div>
                <div>
                    <h3 class="text-2xl font-extrabold text-slate-900 dark:text-white">Підхід завершено!</h3>
                    <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Помилки й «частково» повернуться завтра, правильні відповіді — щоразу пізніше.</p>
                </div>
                <div class="grid grid-cols-3 gap-3 max-w-md mx-auto">
                    <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
                        <div data-ref="sumCorrect" data-testid="sum-correct" class="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">0</div>
                        <div class="text-xs text-slate-500 mt-0.5">Правильно</div>
                    </div>
                    <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
                        <div data-ref="sumPartial" data-testid="sum-partial" class="text-2xl font-extrabold text-amber-600 dark:text-amber-400">0</div>
                        <div class="text-xs text-slate-500 mt-0.5">Частково</div>
                    </div>
                    <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70">
                        <div data-ref="sumWrong" data-testid="sum-wrong" class="text-2xl font-extrabold text-rose-600 dark:text-rose-400">0</div>
                        <div class="text-xs text-slate-500 mt-0.5">Помилок</div>
                    </div>
                </div>
                <div class="flex flex-wrap justify-center gap-3 pt-2">
                    <button type="button" data-action="retry" data-ref="retryBtn" data-testid="retry-mistakes"
                        class="hidden px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition-colors shadow-sm">
                        🔄 Ще раз помилки (<span data-ref="mistakesCount">0</span>)
                    </button>
                    <button type="button" data-action="restart" data-testid="restart"
                        class="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors shadow-sm">${esc(opts.restartLabel || 'Почати заново')}</button>
                </div>
            </div>`;
    }

    function mount(container, opts) {
        container.innerHTML = template(opts);
        const ref = name => container.querySelector(`[data-ref="${name}"]`);
        const pool = new Map((opts.pool || opts.entries).map(e => [e.key, e]));

        const fresh = () => ({ queue: [], idx: 0, streak: 0, counts: { correct: 0, partial: 0, wrong: 0 }, mistakes: [], answer: null, result: null, draft: null, finished: false });
        let state = { filter: 'all', ...fresh() };

        function save() {
            if (!opts.sessionKey) return;
            QS.session.save(opts.sessionKey, {
                filter: state.filter,
                queue: state.queue.map(e => e.key),
                idx: state.idx,
                streak: state.streak,
                counts: state.counts,
                mistakes: state.mistakes.map(e => e.key),
                answer: state.answer,
                result: state.result,
                draft: state.draft,
                finished: state.finished
            });
        }

        /** Restores a saved session; false when there is none or it no longer matches the data. */
        function restore() {
            const saved = opts.sessionKey && QS.session.load(opts.sessionKey);
            if (!saved || !Array.isArray(saved.queue) || saved.queue.length === 0) return false;
            const queue = saved.queue.map(k => pool.get(k));
            const mistakes = (saved.mistakes || []).map(k => pool.get(k));
            const filterOk = saved.filter === 'all' || (opts.filters || []).some(f => f.id === saved.filter);
            const idxOk = Number.isInteger(saved.idx) && saved.idx >= 0 && saved.idx < queue.length;
            if (!filterOk || !idxOk || queue.includes(undefined) || mistakes.includes(undefined)) return false;

            markFilter(saved.filter);
            const counts = saved.counts || {};
            state = {
                ...state, queue, mistakes, idx: saved.idx, streak: saved.streak | 0,
                counts: { correct: counts.correct | 0, partial: counts.partial | 0, wrong: counts.wrong | 0 },
                answer: saved.answer ?? null, result: saved.result ?? null, draft: saved.draft ?? null, finished: !!saved.finished
            };
            updateStats();
            if (state.finished) showSummary();
            else show(true);
            return true;
        }

        function entriesFor(filterId) {
            const f = (opts.filters || []).find(x => x.id === filterId);
            return f ? opts.entries.filter(f.test) : opts.entries;
        }

        function start(entries) {
            state = { filter: state.filter, ...fresh(), queue: opts.ordered ? [...entries] : QS.util.shuffle(entries) };
            updateStats();
            if (state.queue.length) show(false);
            save();
        }

        function markFilter(filterId) {
            state.filter = filterId;
            container.querySelectorAll('[data-action="filter"]').forEach(btn => {
                const active = btn.dataset.filter === filterId;
                btn.className = active ? FILTER_ACTIVE : FILTER_IDLE;
                btn.setAttribute('aria-pressed', String(active));
            });
        }

        function updateStats() {
            const answered = state.counts.correct + state.counts.partial + state.counts.wrong;
            ref('streak').textContent = String(state.streak);
            ref('accuracy').textContent = `${answered ? Math.round((state.counts.correct / answered) * 100) : 0}%`;
        }

        /** Renders the current item. `restoring`: repaint a saved answer/draft instead of starting clean. */
        function show(restoring) {
            if (!restoring) Object.assign(state, { answer: null, result: null, draft: null });
            state.finished = false;
            const entry = state.queue[state.idx];
            const item = entry.item;
            const kind = QS.kinds[item.type];

            ref('summary').classList.add('hidden');
            ref('card').classList.remove('hidden');
            ref('nextRow').classList.add('hidden');
            const card = ref('card');
            // Stable hooks for tests and progress (the queue is shuffled).
            card.dataset.kind = item.type;
            card.dataset.topic = entry.topicId;
            card.dataset.qid = item.id;
            ref('progressText').textContent = `${state.idx + 1} з ${state.queue.length}`;
            ref('progressBar').style.width = `${Math.max(5, (state.idx / state.queue.length) * 100)}%`;
            ref('source').textContent = opts.showSource ? `${kind ? `${kind.icon} ${kind.label}` : item.type} · ${entry.topicTitle || entry.topicId}` : '';
            // The category may give the answer away: it appears only after answering.
            ref('category').textContent = '';

            const host = ref('host');
            host.innerHTML = '';
            const el = document.createElement('div');
            el.className = 'space-y-4';
            host.appendChild(el);

            let done = false;
            const api = {
                saved: state.answer != null ? state.answer : null,
                draft: state.draft,
                saveDraft(d) {
                    state.draft = d;
                    save();
                },
                complete(result, answer) {
                    if (done) return;
                    done = true;
                    state.result = result;
                    state.answer = answer == null ? {} : answer;
                    state.counts[result]++;
                    if (result === 'correct') state.streak++;
                    else {
                        state.streak = 0;
                        if (!state.mistakes.includes(entry)) state.mistakes.push(entry);
                    }
                    updateStats();
                    save();
                    if (typeof opts.onResult === 'function') opts.onResult(entry, result);
                    revealAfterAnswer(entry, true);
                },
                onOverride(input) {
                    if (typeof opts.onOverride === 'function') opts.onOverride(entry, input);
                },
                amend(result, answer) {
                    if (!done || state.result === result) return;
                    state.counts[state.result]--;
                    state.counts[result]++;
                    state.result = result;
                    state.answer = answer == null ? state.answer : answer;
                    updateStats();
                    save();
                    if (typeof opts.onAmend === 'function') opts.onAmend(entry, result);
                }
            };
            if (!kind) {
                el.innerHTML = `<p class="text-rose-600">Невідомий тип завдання: ${esc(item.type)}</p>`;
                return;
            }
            kind.render(el, item, api);
            if (api.saved != null) {
                done = true;
                revealAfterAnswer(entry, false);
            }
        }

        function revealAfterAnswer(entry, focus) {
            ref('category').textContent = entry.item.category || '';
            ref('nextRow').classList.remove('hidden');
            ref('nextBtn').textContent = state.idx + 1 >= state.queue.length ? 'Завершити 🏆' : 'Далі →';
            if (focus) ref('nextBtn').focus({ preventScroll: true });
        }

        function next() {
            if (state.idx + 1 >= state.queue.length) {
                showSummary();
            } else {
                state.idx++;
                show(false);
                // On a phone the next item would start below the fold: bring the card top back.
                const top = ref('card').getBoundingClientRect().top;
                if (top < 0) ref('card').scrollIntoView({ block: 'start' });
            }
            save();
        }

        function showSummary() {
            state.finished = true;
            ref('card').classList.add('hidden');
            ref('summary').classList.remove('hidden');
            ref('sumCorrect').textContent = String(state.counts.correct);
            ref('sumPartial').textContent = String(state.counts.partial);
            ref('sumWrong').textContent = String(state.counts.wrong);
            ref('mistakesCount').textContent = String(state.mistakes.length);
            ref('retryBtn').classList.toggle('hidden', state.mistakes.length === 0);
        }

        container.addEventListener('click', e => {
            const el = e.target.closest('[data-action]');
            if (!el || !container.contains(el)) return;
            switch (el.dataset.action) {
                case 'filter':
                    markFilter(el.dataset.filter);
                    start(entriesFor(el.dataset.filter));
                    break;
                case 'next': next(); break;
                case 'retry': start([...state.mistakes]); break;
                case 'restart':
                    if (typeof opts.onRestart === 'function') {
                        if (opts.sessionKey) QS.session.clear(opts.sessionKey);
                        opts.onRestart();
                    } else {
                        start(entriesFor(state.filter));
                    }
                    break;
            }
        });

        if (!restore()) {
            markFilter('all');
            start(opts.entries);
        }
    }

    QS.runner = { mount };
})(window.QS);
