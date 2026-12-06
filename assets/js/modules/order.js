/**
 * Kind "order" — "Put in order": steps of a process, hook order, request lifecycle, console output.
 * Tap the steps in the right order; tap a placed step to take it back. Tapping, not dragging:
 * it works the same with a thumb on a phone and with a mouse.
 *
 * Item: { id, type: 'order', level, category,
 *         context?  — situation,
 *         task      — what to order,
 *         snippet?  — code shown above the steps (e.g. "in what order is this printed?"),
 *         runnable? — content tests run the snippet in Node and require `steps` to equal
 *                     the real console output (same rule as mc `runnable`),
 *         code?     — true: step texts are rendered as code,
 *         steps[]   — the steps IN THE RIGHT ORDER (they are shuffled for display),
 *         hint, explanation: blocks, refs }
 *
 * Results: correct — the whole order is right; partial — right, but after the hint; wrong — otherwise.
 * The shuffled order and the steps placed so far are kept in the draft, so a reload changes nothing.
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;
    const rich = QS.util.rich;

    const STEP_BASE = 'w-full flex items-start gap-3 p-3 rounded-2xl border-2 text-left text-sm sm:text-base transition-all';
    const POOL_STEP = `${STEP_BASE} border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-emerald-500 font-semibold text-slate-800 dark:text-slate-100`;
    const PICKED_STEP = `${STEP_BASE} border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 font-semibold text-slate-800 dark:text-slate-100`;
    const RIGHT_STEP = `${STEP_BASE} border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 font-semibold text-emerald-900 dark:text-emerald-200`;
    const WRONG_STEP = `${STEP_BASE} border-rose-500 bg-rose-50 dark:bg-rose-950/50 font-semibold text-rose-900 dark:text-rose-200`;
    const NUM = 'w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0';

    const FB_BASE = 'p-4 sm:p-5 rounded-2xl border animate-pop space-y-2.5 text-sm leading-relaxed';
    const FB = {
        correct: `${FB_BASE} bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-100`,
        partial: `${FB_BASE} bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-100`,
        wrong: `${FB_BASE} bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-950/40 dark:border-rose-800/60 dark:text-rose-100`
    };
    const TITLE = {
        correct: '✅ Правильний порядок!',
        partial: '🟡 Правильно, але з підказкою — зараховано «частково»',
        wrong: '❌ Порядок не той'
    };

    /** A shuffled order of step indexes that is never the right one (otherwise there is nothing to do). */
    function shuffledOrder(n) {
        const right = [...Array(n).keys()];
        let order = right;
        while (order.every((v, i) => v === i)) order = QS.util.shuffle(right);
        return order;
    }

    QS.registerKind('order', {
        label: 'Розстав по порядку',
        icon: '🔢',
        tabLabel: '🔢 По порядку',

        render(el, item, api) {
            const stepText = i => (item.code ? `<code class="font-mono text-[0.92em] break-all">${esc(item.steps[i])}</code>` : rich(item.steps[i]));
            const draft = api.draft || {};
            const pool = Array.isArray(draft.pool) && draft.pool.length === item.steps.length ? draft.pool : shuffledOrder(item.steps.length);
            let picked = Array.isArray(draft.picked) ? draft.picked.filter(i => pool.includes(i)) : [];
            let hintUsed = !!draft.hint;

            el.innerHTML = `
                ${item.context ? QS.util.scenario(item.context, 'order-context') : ''}
                <p data-testid="order-task" class="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">${rich(item.task)}</p>
                ${item.snippet ? QS.util.codeBlock(item.snippet, 'order-snippet') : ''}
                <div>
                    <div class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">Твій порядок</div>
                    <ol data-ref="picked" data-testid="order-picked" class="space-y-2"></ol>
                    <p data-ref="pickedEmpty" class="text-sm text-slate-500 dark:text-slate-400 px-3 py-2.5 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">Тапай кроки нижче по черзі: спершу перший.</p>
                </div>
                <div data-ref="poolWrap">
                    <div class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">Кроки</div>
                    <div data-ref="pool" data-testid="order-pool" class="space-y-2"></div>
                </div>
                <div data-ref="controls" class="flex gap-2">
                    <button type="button" data-ref="checkBtn" data-testid="order-check" disabled
                        class="flex-1 sm:flex-none px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors shadow-sm disabled:opacity-50">Перевірити</button>
                    <button type="button" data-ref="hintBtn" data-testid="order-hint-btn"
                        class="px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50 font-bold text-sm disabled:opacity-50">💡 Підказка</button>
                </div>
                <p data-ref="hint" data-testid="order-hint" class="hidden text-sm text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50 rounded-xl px-3.5 py-2.5"></p>
                <div data-ref="feedback" data-testid="order-feedback" class="hidden"></div>`;

            const ref = name => el.querySelector(`[data-ref="${name}"]`);

            function showHint() {
                ref('hint').innerHTML = `💡 ${rich(item.hint)} <span class="opacity-75">(з підказкою відповідь зарахується як «частково»)</span>`;
                ref('hint').classList.remove('hidden');
                ref('hintBtn').disabled = true;
            }

            function save() {
                api.saveDraft({ pool, picked, hint: hintUsed });
            }

            /** Unanswered state: placed steps on top, the rest below. */
            function draw() {
                ref('picked').innerHTML = picked.map((i, pos) => `
                    <li><button type="button" data-step="${i}" data-testid="order-picked-${pos}" class="${PICKED_STEP}" aria-label="Крок ${pos + 1}; тапни, щоб повернути">
                        <span class="${NUM}">${pos + 1}</span><span class="min-w-0 pt-0.5">${stepText(i)}</span>
                    </button></li>`).join('');
                ref('pickedEmpty').classList.toggle('hidden', picked.length > 0);
                const left = pool.filter(i => !picked.includes(i));
                ref('pool').innerHTML = left.map(i => `
                    <button type="button" data-step="${i}" data-testid="order-step-${i}" class="${POOL_STEP}">
                        <span class="${NUM}">·</span><span class="min-w-0 pt-0.5">${stepText(i)}</span>
                    </button>`).join('');
                ref('poolWrap').classList.toggle('hidden', left.length === 0);
                ref('checkBtn').disabled = left.length > 0;
            }

            /** Answered state (no counting: also used on restore). */
            function paint(answer) {
                picked = answer.picked;
                ref('picked').innerHTML = picked.map((i, pos) => `
                    <li data-testid="order-result-${pos}" data-ok="${i === pos}" class="${i === pos ? RIGHT_STEP : WRONG_STEP}">
                        <span class="${NUM}">${pos + 1}</span><span class="min-w-0 pt-0.5">${stepText(i)}</span>
                        <span class="ml-auto pl-2 shrink-0" aria-label="${i === pos ? 'на своєму місці' : 'не на своєму місці'}">${i === pos ? '✓' : '✕'}</span>
                    </li>`).join('');
                ref('pickedEmpty').classList.add('hidden');
                ref('poolWrap').classList.add('hidden');
                // Nothing left to do with these once answered.
                ref('controls').classList.add('hidden');
                const fb = ref('feedback');
                fb.className = FB[answer.result];
                fb.dataset.result = answer.result;
                fb.innerHTML = `
                    <div data-testid="order-feedback-title" class="font-bold text-base">${esc(TITLE[answer.result])}</div>
                    ${answer.result === 'wrong' ? `
                        <div><div class="font-bold mb-1">Правильно:</div>
                            <ol data-testid="order-answer" class="list-decimal pl-5 space-y-0.5">${item.steps.map((s, i) => `<li>${stepText(i)}</li>`).join('')}</ol></div>` : ''}
                    <div class="space-y-2">${QS.util.blocks(item.explanation)}</div>
                    ${QS.util.refs(item.refs)}`;
            }

            if (api.saved && Array.isArray(api.saved.picked)) {
                if (api.saved.hint) showHint();
                paint(api.saved);
                return;
            }
            if (hintUsed) showHint();
            draw();

            ref('pool').addEventListener('click', e => {
                const btn = e.target.closest('button[data-step]');
                if (!btn) return;
                picked = [...picked, Number(btn.dataset.step)];
                draw();
                save();
            });
            ref('picked').addEventListener('click', e => {
                const btn = e.target.closest('button[data-step]');
                if (!btn || api.saved) return;
                picked = picked.filter(i => i !== Number(btn.dataset.step));
                draw();
                save();
            });
            ref('hintBtn').addEventListener('click', () => {
                hintUsed = true;
                showHint();
                save();
            });
            ref('checkBtn').addEventListener('click', () => {
                const right = picked.every((v, i) => v === i);
                const result = !right ? 'wrong' : hintUsed ? 'partial' : 'correct';
                const answer = { picked: [...picked], hint: hintUsed, result };
                paint(answer);
                api.complete(result, answer);
            });
        }
    });
})(window.QS);
