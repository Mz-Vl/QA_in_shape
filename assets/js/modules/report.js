/**
 * Two "tick every real problem" kinds that share one checklist engine:
 *
 * Kind "report" — "Bug report review": a bug report as a teammate (or an AI) wrote it,
 * and a list of possible problems. Spotting what makes a report useless is how you learn to write good ones.
 *
 * Kind "review" — "AI review": what an AI assistant was asked, the code it produced, and a list of
 * possible problems. Reviewing generated tests is now part of the job: they look right and often aren't.
 *   Item: { id, type: 'review', level, category, lang ('ts' | 'js' | 'yaml' | 'bash' | 'sql'), prompt — what the AI was asked,
 *           code — what it answered, issues, explanation, refs }
 *   Content tests check that the code parses (YAML and shell: structural checks): AI mistakes worth training on are about meaning.
 *
 * Report item: { id, type: 'report', level, category,
 *         context? — situation,
 *         task?    — the question; defaults to "tick every real problem",
 *         report   — { title, env?, steps?: string[], expected?, actual?, severity?, priority?, attachments? }:
 *                    a missing field is shown as "—" (and may itself be the problem),
 *         issues   — [{ text, real: boolean, why }]: 4–6 candidates, some real and some not,
 *         explanation: blocks, refs }
 *
 * Results (both kinds): correct — exactly the real problems; partial — one slip (one missed or one extra);
 * wrong — two or more slips. No hint: the candidate list already narrows the search.
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;
    const rich = QS.util.rich;

    const DEFAULT_TASK = 'Відміть усі справжні проблеми цього баг-репорту.';
    const FIELDS = [
        ['title', 'Назва'],
        ['env', 'Середовище'],
        ['steps', 'Кроки'],
        ['expected', 'Очікуваний результат'],
        ['actual', 'Фактичний результат'],
        ['severity', 'Severity'],
        ['priority', 'Priority'],
        ['attachments', 'Вкладення']
    ];

    const OPT_BASE = 'w-full flex items-start gap-3 p-3 rounded-2xl border-2 text-left text-sm sm:text-base transition-all';
    const OPT_IDLE = `${OPT_BASE} border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-emerald-500 font-semibold text-slate-800 dark:text-slate-100`;
    const OPT_ON = `${OPT_BASE} border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 font-semibold text-slate-900 dark:text-slate-100`;
    const OPT_RIGHT = `${OPT_BASE} border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 font-semibold text-emerald-900 dark:text-emerald-200`;
    const OPT_WRONG = `${OPT_BASE} border-rose-500 bg-rose-50 dark:bg-rose-950/50 font-semibold text-rose-900 dark:text-rose-200`;
    const OPT_DIM = `${OPT_BASE} border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/30 font-medium text-slate-500 dark:text-slate-400`;
    const BOX = 'w-6 h-6 rounded-md border-2 flex items-center justify-center text-xs font-bold shrink-0';

    const FB_BASE = 'p-4 sm:p-5 rounded-2xl border animate-pop space-y-2.5 text-sm leading-relaxed';
    const FB = {
        correct: `${FB_BASE} bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-100`,
        partial: `${FB_BASE} bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-100`,
        wrong: `${FB_BASE} bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-950/40 dark:border-rose-800/60 dark:text-rose-100`
    };
    const TITLE = {
        correct: '✅ Усі проблеми знайдено, зайвого не відмічено',
        partial: '🟡 Майже: одна помилка — зараховано «частково»',
        wrong: '❌ Кілька помилок'
    };

    /** How many choices differ from the truth: missed real problems + ticked non-problems. */
    function slips(item, selected) {
        return item.issues.filter((iss, i) => iss.real !== selected.includes(i)).length;
    }

    function fieldValue(key, value) {
        if (value == null || value === '' || (Array.isArray(value) && !value.length)) {
            return '<span class="text-slate-400 dark:text-slate-500">—</span>';
        }
        if (key === 'steps') return `<ol class="list-decimal pl-5 space-y-0.5">${value.map(s => `<li>${rich(s)}</li>`).join('')}</ol>`;
        return rich(value);
    }

    /**
     * The shared checklist: `head` is the artifact under review (HTML), `prefix` names the testids
     * of this kind (report-check, review-check, ...). Issue buttons are issue-<i> in both kinds.
     */
    function mountChecklist(el, item, api, { head, prefix, task }) {
        let selected = Array.isArray(api.draft && api.draft.selected) ? api.draft.selected : [];

        el.innerHTML = `
            ${item.context ? QS.util.scenario(item.context, `${prefix}-context`) : ''}
            <p data-testid="${prefix}-task" class="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">${rich(item.task || task)}</p>
            ${head}
            <div data-ref="issues" class="space-y-2" role="group" aria-label="Можливі проблеми">
                ${item.issues.map((iss, i) => `
                    <div data-issue="${i}">
                        <button type="button" data-index="${i}" data-testid="issue-${i}" aria-pressed="false" class="${OPT_IDLE}">
                            <span data-ref="box" class="${BOX} border-slate-300 dark:border-slate-600"></span>
                            <span class="min-w-0">${rich(iss.text)}</span>
                        </button>
                        <p data-ref="why" data-testid="issue-why-${i}" class="hidden mt-1.5 ml-3 pl-3 border-l-2 text-sm leading-relaxed"></p>
                    </div>`).join('')}
            </div>
            <button type="button" data-ref="checkBtn" data-testid="${prefix}-check"
                class="w-full sm:w-auto px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors shadow-sm disabled:opacity-50">Перевірити</button>
            <div data-ref="feedback" data-testid="${prefix}-feedback" class="hidden"></div>`;

        const ref = name => el.querySelector(`[data-ref="${name}"]`);

        function draw() {
            ref('issues').querySelectorAll('[data-issue]').forEach(wrap => {
                const i = Number(wrap.dataset.issue);
                const on = selected.includes(i);
                const btn = wrap.querySelector('button');
                btn.className = on ? OPT_ON : OPT_IDLE;
                btn.setAttribute('aria-pressed', String(on));
                const box = wrap.querySelector('[data-ref="box"]');
                box.className = `${BOX} ${on ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600'}`;
                box.textContent = on ? '✓' : '';
            });
        }

        /** Answered state (no counting: also used on restore). */
        function paint(answer) {
            ref('issues').querySelectorAll('[data-issue]').forEach(wrap => {
                const i = Number(wrap.dataset.issue);
                const iss = item.issues[i];
                const on = answer.selected.includes(i);
                const btn = wrap.querySelector('button');
                btn.disabled = true;
                btn.setAttribute('aria-pressed', String(on));
                // Green: a real problem; red: a slip (missed or wrongly ticked); dim: rightly left alone.
                btn.className = iss.real && on ? OPT_RIGHT : iss.real !== on ? OPT_WRONG : OPT_DIM;
                btn.dataset.verdict = iss.real && on ? 'found' : iss.real ? 'missed' : on ? 'extra' : 'ok';
                const box = wrap.querySelector('[data-ref="box"]');
                box.className = `${BOX} ${on ? 'border-current' : 'border-slate-300 dark:border-slate-600'}`;
                box.textContent = on ? '✓' : '';
                const why = wrap.querySelector('[data-ref="why"]');
                why.innerHTML = `${iss.real ? '⚠️ Проблема.' : '👌 Не проблема.'} ${rich(iss.why)}`;
                why.className = `mt-1.5 ml-3 pl-3 border-l-2 text-sm leading-relaxed ${iss.real
                    ? 'border-amber-400 text-amber-900 dark:text-amber-200'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'}`;
            });
            ref('checkBtn').classList.add('hidden');
            const fb = ref('feedback');
            fb.className = FB[answer.result];
            fb.dataset.result = answer.result;
            const real = item.issues.filter(iss => iss.real).length;
            fb.innerHTML = `
                <div data-testid="${prefix}-feedback-title" class="font-bold text-base">${esc(TITLE[answer.result])}</div>
                <div data-testid="${prefix}-score">Справжніх проблем: ${real}. Помилок у твоєму виборі: ${slips(item, answer.selected)}.</div>
                <div class="space-y-2">${QS.util.blocks(item.explanation)}</div>
                ${QS.util.refs(item.refs)}`;
        }

        if (api.saved && Array.isArray(api.saved.selected)) {
            paint(api.saved);
            return;
        }
        draw();

        ref('issues').addEventListener('click', e => {
            const btn = e.target.closest('button[data-index]');
            if (!btn || btn.disabled) return;
            const i = Number(btn.dataset.index);
            selected = selected.includes(i) ? selected.filter(x => x !== i) : [...selected, i];
            draw();
            api.saveDraft({ selected });
        });
        ref('checkBtn').addEventListener('click', () => {
            const n = slips(item, selected);
            const result = n === 0 ? 'correct' : n === 1 ? 'partial' : 'wrong';
            const answer = { selected: [...selected].sort((a, b) => a - b), result };
            paint(answer);
            api.complete(result, answer);
        });
    }

    QS.registerKind('report', {
        label: 'Баг-репорт',
        icon: '📝',
        tabLabel: '📝 Баг-репорт',
        slips,

        render(el, item, api) {
            const head = `
                <dl data-testid="report-card" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    ${FIELDS.map(([key, label]) => `
                        <div class="py-2 first:pt-0 last:pb-0 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-3">
                            <dt class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">${label}</dt>
                            <dd data-testid="report-${key}" class="mt-0.5 sm:mt-0 text-slate-800 dark:text-slate-100 leading-relaxed">${fieldValue(key, item.report[key])}</dd>
                        </div>`).join('')}
                </dl>`;
            mountChecklist(el, item, api, { head, prefix: 'report', task: DEFAULT_TASK });
        }
    });

    QS.registerKind('review', {
        label: "Рев'ю AI",
        icon: '🤖',
        tabLabel: "🤖 Рев'ю AI",
        slips,

        render(el, item, api) {
            const head = `
                <div class="flex items-start gap-2.5 px-3.5 py-2.5 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800/50 text-sm text-violet-900 dark:text-violet-100">
                    <span class="text-base leading-none" aria-hidden="true">💬</span>
                    <div><span class="font-bold">Запит до AI: </span><span data-testid="review-prompt">${rich(item.prompt)}</span></div>
                </div>
                <div>
                    <div class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">🤖 Відповідь AI</div>
                    ${QS.util.codeBlock(item.code, 'review-code')}
                </div>`;
            mountChecklist(el, item, api, { head, prefix: 'review', task: 'Відміть усі справжні проблеми в коді, який згенерував AI.' });
        }
    });
})(window.QS);
