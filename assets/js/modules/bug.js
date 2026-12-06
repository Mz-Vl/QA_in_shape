/**
 * Kind "bug" — "Find the bug": a short test or piece of code with one buggy line.
 * Tap the line. Reading someone else's test (or an AI's) and spotting the flaw is a daily skill.
 *
 * Item: { id, type: 'bug', level, category, lang ('ts' | 'js' | 'yaml' | 'bash' | 'sql' | 'http' | 'text'),
 *         context?  — situation (the symptom: "the test is flaky", "passes even when the page is broken"),
 *         task?     — the question; defaults to "tap the line with the bug",
 *         code      — the code, one tappable line per line,
 *         bug       — the 1-based number of the buggy line,
 *         fix       — the corrected line (may span several lines),
 *         notes?    — { [line]: why that line is fine } shown when that line is tapped by mistake,
 *         hint, explanation: blocks, refs }
 *
 * Results: correct — the bug line on the first tap; partial — the same after the hint; wrong — another line.
 * Content tests check that `code` and the code with `fix` applied both parse (TS/JS, YAML, shell and SQL via their lint helpers): the bug is about
 * meaning, not syntax, because a syntax error is found by the editor, not by a reviewer.
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;
    const rich = QS.util.rich;

    const DEFAULT_TASK = 'Тапни рядок, у якому помилка.';

    // Code: w-max + min-w-full — a long line scrolls sideways and its highlight spans the whole line, not just the visible part.
    // Text (a bug report, a test case, a plan): lines are prose, so they wrap instead of scrolling.
    const LINE_COMMON = 'flex items-start gap-3 px-3 py-1 text-left text-xs sm:text-sm leading-relaxed border-l-4 transition-colors';
    const LAYOUT = {
        code: 'min-w-full w-max font-mono whitespace-pre',
        text: 'w-full whitespace-pre-wrap break-words'
    };
    const STATE = {
        idle: 'border-transparent text-slate-100 hover:bg-slate-700/70 focus:bg-slate-700/70 focus:outline-none',
        bug: 'border-emerald-400 bg-emerald-600/70 text-white font-bold',
        wrong: 'border-rose-400 bg-rose-600/60 text-white line-through decoration-rose-200',
        done: 'border-transparent text-slate-400'
    };
    const NUM = 'w-6 shrink-0 text-right select-none text-slate-500';

    const FB_BASE = 'p-4 sm:p-5 rounded-2xl border animate-pop space-y-2.5 text-sm leading-relaxed';
    const FB = {
        correct: `${FB_BASE} bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-100`,
        partial: `${FB_BASE} bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-100`,
        wrong: `${FB_BASE} bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-950/40 dark:border-rose-800/60 dark:text-rose-100`
    };
    const TITLE = {
        correct: '✅ Знайшов!',
        partial: '🟡 Знайшов, але з підказкою — зараховано «частково»',
        wrong: '❌ Баг в іншому рядку'
    };

    QS.registerKind('bug', {
        label: 'Знайди баг',
        icon: '🐞',
        tabLabel: '🐞 Знайди баг',

        render(el, item, api) {
            const lines = item.code.split('\n');
            const layout = item.lang === 'text' ? LAYOUT.text : LAYOUT.code;
            const LINE_IDLE = `${LINE_COMMON} ${layout} ${STATE.idle}`;
            const LINE_BUG = `${LINE_COMMON} ${layout} ${STATE.bug}`;
            const LINE_WRONG = `${LINE_COMMON} ${layout} ${STATE.wrong}`;
            const LINE_DONE = `${LINE_COMMON} ${layout} ${STATE.done}`;
            el.innerHTML = `
                ${item.context ? QS.util.scenario(item.context, 'bug-context') : ''}
                <p data-testid="bug-task" class="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">${rich(item.task || DEFAULT_TASK)}</p>
                <div data-ref="code" data-testid="bug-code" role="group" aria-label="Код: обери рядок з помилкою"
                    class="py-2 rounded-2xl bg-slate-900 overflow-x-auto">
                    ${lines.map((line, i) => `
                        <button type="button" data-line="${i + 1}" data-testid="bug-line-${i + 1}" class="${LINE_IDLE}"${line.trim() ? '' : ' disabled'}>
                            <span class="${NUM} font-mono">${i + 1}</span><span class="min-w-0">${esc(line) || ' '}</span>
                        </button>`).join('')}
                </div>
                <button type="button" data-ref="hintBtn" data-testid="bug-hint-btn"
                    class="px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50 font-bold text-sm disabled:opacity-50">💡 Підказка</button>
                <p data-ref="hint" data-testid="bug-hint" class="hidden text-sm text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50 rounded-xl px-3.5 py-2.5"></p>
                <div data-ref="feedback" data-testid="bug-feedback" class="hidden"></div>`;

            const ref = name => el.querySelector(`[data-ref="${name}"]`);
            let hintUsed = !!(api.draft && api.draft.hint);

            function showHint() {
                ref('hint').innerHTML = `💡 ${rich(item.hint)} <span class="opacity-75">(з підказкою відповідь зарахується як «частково»)</span>`;
                ref('hint').classList.remove('hidden');
            }

            /** Paints the answered state (no counting: also used on restore). */
            function paint(answer) {
                ref('code').querySelectorAll('button[data-line]').forEach(btn => {
                    const n = Number(btn.dataset.line);
                    btn.disabled = true;
                    btn.className = n === item.bug ? LINE_BUG : n === answer.line ? LINE_WRONG : LINE_DONE;
                    if (n === item.bug) btn.setAttribute('aria-label', `Рядок ${n}: тут помилка`);
                });
                ref('hintBtn').disabled = true;
                const note = answer.line !== item.bug && item.notes && item.notes[answer.line];
                const fb = ref('feedback');
                fb.className = FB[answer.result];
                fb.dataset.result = answer.result;
                fb.innerHTML = `
                    <div data-testid="bug-feedback-title" class="font-bold text-base">${esc(TITLE[answer.result])}</div>
                    ${answer.result === 'wrong' ? `<div data-testid="bug-where">Помилка в рядку <span class="font-bold">${item.bug}</span>, а ти обрав ${answer.line}.</div>` : ''}
                    ${note ? `<div data-testid="bug-note"><span class="font-bold">Рядок ${answer.line}:</span> ${rich(note)}</div>` : ''}
                    <div><div class="font-bold mb-1">Як виправити:</div>${QS.util.codeBlock(item.fix, 'bug-fix')}</div>
                    <div class="space-y-2">${QS.util.blocks(item.explanation)}</div>
                    ${QS.util.refs(item.refs)}`;
            }

            if (api.saved && Number.isInteger(api.saved.line)) {
                if (api.saved.hint) showHint();
                paint(api.saved);
                return;
            }
            if (hintUsed) showHint();

            ref('hintBtn').addEventListener('click', () => {
                hintUsed = true;
                showHint();
                ref('hintBtn').disabled = true;
                api.saveDraft({ hint: true });
            });
            if (hintUsed) ref('hintBtn').disabled = true;

            ref('code').addEventListener('click', e => {
                const btn = e.target.closest('button[data-line]');
                if (!btn || btn.disabled) return;
                const line = Number(btn.dataset.line);
                const result = line !== item.bug ? 'wrong' : hintUsed ? 'partial' : 'correct';
                const answer = { line, hint: hintUsed, result };
                paint(answer);
                api.complete(result, answer);
            });
        }
    });
})(window.QS);
