/**
 * Kind "write" — "Write it yourself": type the missing code instead of picking it.
 * Producing is harder than recognising, and it is exactly the skill that fades when AI writes the code.
 *
 * Item: { id, type: 'write', level, category, lang ('ts' | 'js' | 'sql' | 'bash' | 'http' | 'text' | 'list'),
 *         context?  — situation,
 *         task      — what to write,
 *         code?     — surrounding code with {{blank}} where the answer goes,
 *         accept[]  — accepted answers, the first one is the model answer,
 *         mistakes? — [{ match: regex source tested on the typed answer, example: a wrong answer
 *                       that triggers it (checked by content tests), say: what is wrong }],
 *         hint, explanation: blocks, refs }
 *
 * Results: correct; partial — correct after the hint, or self-accepted ("my answer is right too");
 * wrong. Checking rules: assets/js/core/code.js.
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;
    const rich = QS.util.rich;

    const FB_BASE = 'p-4 sm:p-5 rounded-2xl border animate-pop space-y-2.5 text-sm leading-relaxed';
    const FB = {
        correct: `${FB_BASE} bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-100`,
        partial: `${FB_BASE} bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-100`,
        wrong: `${FB_BASE} bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-950/40 dark:border-rose-800/60 dark:text-rose-100`
    };
    const TOKEN_OK = 'rounded bg-emerald-200/70 dark:bg-emerald-800/60';
    const TOKEN_BAD = 'rounded bg-rose-200/80 dark:bg-rose-800/60 line-through decoration-2';
    const CODE = 'p-3 sm:p-4 rounded-2xl bg-slate-900 text-slate-100 text-xs sm:text-sm font-mono leading-relaxed overflow-x-auto whitespace-pre';
    const BLANK_EMPTY = 'inline-block min-w-[4rem] border-b-2 border-dashed border-emerald-400 text-emerald-300 text-center';
    const BLANK_FILLED = 'text-emerald-300 underline decoration-2 underline-offset-4';

    const BLANK = '{{blank}}';

    /** The code with the blank, or with the answer put into it. */
    function codeHtml(item, filled) {
        if (!item.code) return '';
        const [before, after] = item.code.split(BLANK);
        const blank = filled == null
            ? `<span data-testid="write-blank" class="${BLANK_EMPTY}">____</span>`
            : `<span data-testid="write-filled" class="${BLANK_FILLED}">${esc(filled)}</span>`;
        return `<pre data-testid="write-code" class="${CODE}"><code>${esc(before)}${blank}${esc(after || '')}</code></pre>`;
    }

    QS.registerKind('write', {
        label: 'Напиши сам',
        icon: '✍️',
        tabLabel: '✍️ Напиши сам',
        BLANK,

        render(el, item, api) {
            el.innerHTML = `
                ${item.context ? QS.util.scenario(item.context, 'write-context') : ''}
                <p data-testid="write-task" class="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">${rich(item.task)}</p>
                <div data-ref="code">${codeHtml(item, null)}</div>
                <form data-ref="form" class="flex flex-col sm:flex-row gap-2.5" autocomplete="off">
                    <input data-ref="input" data-testid="write-input" type="text" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="done"
                        aria-label="Твоя відповідь" placeholder="${item.lang === 'list' ? 'Значення через кому: 17, 18' : 'Надрукуй сам…'}"
                        class="flex-1 min-w-0 px-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-mono text-base text-slate-900 dark:text-white placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-emerald-500 disabled:opacity-70">
                    <div class="flex gap-2">
                        <button type="submit" data-ref="checkBtn" data-testid="write-check"
                            class="flex-1 sm:flex-none px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors shadow-sm disabled:opacity-50">Перевірити</button>
                        <button type="button" data-ref="hintBtn" data-testid="write-hint-btn"
                            class="px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50 font-bold text-sm disabled:opacity-50">💡 Підказка</button>
                    </div>
                </form>
                <p data-ref="hint" data-testid="write-hint" class="hidden text-sm text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50 rounded-xl px-3.5 py-2.5"></p>
                <div data-ref="feedback" data-testid="write-feedback" class="hidden"></div>`;

            const ref = name => el.querySelector(`[data-ref="${name}"]`);
            let hintUsed = !!(api.draft && api.draft.hint);

            function showHint() {
                ref('hint').innerHTML = `💡 ${rich(item.hint)} <span class="opacity-75">(з підказкою відповідь зарахується як «частково»)</span>`;
                ref('hint').classList.remove('hidden');
            }

            function lock(value) {
                const input = ref('input');
                input.value = value;
                input.disabled = true;
                ref('checkBtn').disabled = true;
                ref('hintBtn').disabled = true;
            }

            /** Paints the checked state (no counting: also used on restore). */
            function paint(answer) {
                const res = QS.code.check(answer.input, item);
                lock(answer.input);
                ref('code').innerHTML = codeHtml(item, res.closest);
                const fb = ref('feedback');
                fb.className = FB[answer.result];
                fb.dataset.result = answer.result;
                const title = answer.override
                    ? '🙋 Зараховано як «частково»: твій варіант збережено, щоб перевірити й додати до прийнятих'
                    : answer.result === 'correct' ? '✅ Правильно!'
                        : answer.result === 'partial' ? '🟡 Правильно, але з підказкою — зараховано «частково»'
                            : '❌ Не зовсім';
                const others = item.accept.filter(a => a !== res.closest);
                fb.innerHTML = `
                    <div data-testid="write-feedback-title" class="font-bold text-base">${esc(title)}</div>
                    ${res.ok ? '' : `
                        <div data-testid="write-yours"><span class="font-bold">Твоя відповідь:</span>
                            <code class="font-mono">${res.marks.map(m => `${m.space ? ' ' : ''}<span class="${m.ok ? TOKEN_OK : TOKEN_BAD}">${esc(m.text)}</span>`).join('')}</code></div>
                        ${res.notes.length ? `<div data-testid="write-notes"><span class="font-bold">Що не так:</span>
                            <ul class="list-disc pl-5 mt-1 space-y-0.5">${res.notes.map(n => `<li>${rich(n)}</li>`).join('')}</ul></div>` : ''}`}
                    <div><span class="font-bold">${res.ok ? 'Еталон:' : 'Правильно:'}</span> <code data-testid="write-answer" class="font-mono font-bold break-all">${esc(res.closest)}</code></div>
                    ${others.length ? `<div data-testid="write-also" class="text-xs opacity-80">Також приймається: ${others.map(a => `<code class="font-mono">${esc(a)}</code>`).join(' · ')}</div>` : ''}
                    <div class="space-y-2">${QS.util.blocks(item.explanation)}</div>
                    ${QS.util.refs(item.refs)}
                    ${answer.result === 'wrong' ? `
                        <button type="button" data-ref="overrideBtn" data-testid="write-override"
                            class="px-3.5 py-2 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-600 font-semibold text-xs">🙋 Моя відповідь теж правильна</button>` : ''}`;

                const override = ref('overrideBtn');
                if (override) {
                    override.addEventListener('click', () => {
                        const amended = { ...answer, result: 'partial', override: true };
                        api.amend('partial', amended);
                        if (typeof api.onOverride === 'function') api.onOverride(answer.input);
                        paint(amended);
                    });
                }
            }

            if (api.saved && typeof api.saved.input === 'string') {
                if (api.saved.hint) showHint();
                paint(api.saved);
                return;
            }
            if (hintUsed) showHint();

            ref('hintBtn').addEventListener('click', () => {
                hintUsed = true;
                showHint();
                api.saveDraft({ hint: true });
                ref('input').focus();
            });

            ref('form').addEventListener('submit', e => {
                e.preventDefault();
                const value = ref('input').value;
                if (!value.trim()) {
                    ref('input').focus();
                    return;
                }
                const res = QS.code.check(value, item);
                const result = res.ok ? (hintUsed ? 'partial' : 'correct') : 'wrong';
                const answer = { input: value, hint: hintUsed, result };
                paint(answer);
                api.complete(result, answer);
            });

            // Focus the input only when it is visible (not on the first render of a hidden tab).
            if (el.offsetParent !== null) ref('input').focus({ preventScroll: true });
        }
    });
})(window.QS);
