/**
 * Kind "mc" — trainer: a real-work situation, a question and four options.
 * After answering, every option shows WHY it is right or wrong, right under that option.
 *
 * Item: { id, type: 'mc', level, category, scenario, question, snippet?,
 *         options: [{ text, why }], answer (index), explanation: blocks, refs: [{ title, url }] }
 * snippet — code shown under the question; codeOptions: true — option texts are rendered as code;
 * codeLang (ts | js | json) — language of the options; snippetLang (ts | js) — language of the snippet.
 * runnable: true — a "what does it print" question: content tests run the snippet in Node and require
 * the correct option to equal the real console output (lines joined by ", ").
 * Both only let content tests verify the code (see tests/content/topics.spec.ts); rendering ignores them.
 */
(function (QS) {
    'use strict';

    const esc = QS.util.escape;
    const rich = QS.util.rich;
    const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

    const OPT_BASE = 'w-full p-3.5 sm:p-4 rounded-2xl border-2 text-left text-sm sm:text-base transition-all flex items-start gap-3';
    const OPT_IDLE = `${OPT_BASE} border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-emerald-500 font-semibold text-slate-800 dark:text-slate-100`;
    const OPT_CORRECT = `${OPT_BASE} border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 font-bold text-emerald-900 dark:text-emerald-200`;
    const OPT_WRONG = `${OPT_BASE} border-rose-500 bg-rose-50 dark:bg-rose-950/50 font-semibold text-rose-900 dark:text-rose-200`;
    const OPT_DIMMED = `${OPT_BASE} border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/30 font-medium text-slate-500 dark:text-slate-400`;

    const FB_BASE = 'p-4 sm:p-5 rounded-2xl border animate-pop space-y-2 text-sm leading-relaxed';
    const FB_OK = `${FB_BASE} bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-100`;
    const FB_BAD = `${FB_BASE} bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-950/40 dark:border-rose-800/60 dark:text-rose-100`;

    /** The "situation" box shared by kinds. */
    QS.util.scenario = function (text, testid) {
        return `
            <div class="flex items-start gap-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 text-sm text-slate-600 dark:text-slate-300">
                <span class="text-base leading-none" aria-hidden="true">🎬</span>
                <div><span class="font-bold text-slate-800 dark:text-slate-200">Ситуація: </span><span data-testid="${testid}">${rich(text)}</span></div>
            </div>`;
    };

    function optionText(item, text) {
        return item.codeOptions ? `<code class="font-mono text-[0.92em] break-all">${esc(text)}</code>` : rich(text);
    }

    QS.registerKind('mc', {
        label: 'Тренажер',
        icon: '🎯',
        tabLabel: '🎯 Тренажер',

        render(el, item, api) {
            el.innerHTML = `
                ${item.scenario ? QS.util.scenario(item.scenario, 'mc-scenario') : ''}
                <p data-testid="mc-question" class="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">${rich(item.question)}</p>
                ${item.snippet ? QS.util.codeBlock(item.snippet, 'mc-snippet') : ''}
                <div data-ref="options" data-testid="mc-options" class="grid grid-cols-1 gap-2.5">
                    ${item.options.map((opt, i) => `
                        <div data-option="${i}">
                            <button type="button" data-index="${i}" data-testid="option-${i}" class="${OPT_IDLE}">
                                <span class="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">${LETTERS[i]}</span>
                                <span class="min-w-0 pt-0.5">${optionText(item, opt.text)}</span>
                            </button>
                            <p data-ref="why" data-testid="option-why-${i}" class="hidden mt-1.5 ml-3 pl-3 border-l-2 text-sm leading-relaxed"></p>
                        </div>`).join('')}
                </div>
                <div data-ref="feedback" data-testid="mc-feedback" class="hidden"></div>`;

            const options = el.querySelector('[data-ref="options"]');

            function paint(selected) {
                const ok = selected === item.answer;
                options.querySelectorAll('[data-option]').forEach(wrap => {
                    const i = Number(wrap.dataset.option);
                    const btn = wrap.querySelector('button');
                    btn.disabled = true;
                    btn.className = i === item.answer ? OPT_CORRECT : (i === selected ? OPT_WRONG : OPT_DIMMED);
                    // Each option's reason sits right under it: no scrolling to a box at the bottom.
                    const why = wrap.querySelector('[data-ref="why"]');
                    why.innerHTML = `${i === item.answer ? '✅' : '✕'} ${rich(item.options[i].why)}`;
                    why.className = `mt-1.5 ml-3 pl-3 border-l-2 text-sm leading-relaxed ${i === item.answer
                        ? 'border-emerald-400 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'}`;
                });
                const fb = el.querySelector('[data-ref="feedback"]');
                fb.className = ok ? FB_OK : FB_BAD;
                fb.dataset.result = ok ? 'correct' : 'wrong';
                fb.innerHTML = `
                    <div data-testid="feedback-title" class="font-bold text-base">${ok ? '✓ Точно!' : '✕ Не зовсім'}</div>
                    <div class="space-y-2">${QS.util.blocks(item.explanation)}</div>
                    ${QS.util.refs(item.refs)}`;
            }

            if (api.saved && Number.isInteger(api.saved.selected)) {
                paint(api.saved.selected);
                return;
            }

            options.addEventListener('click', e => {
                const btn = e.target.closest('button[data-index]');
                if (!btn || btn.disabled) return;
                const selected = Number(btn.dataset.index);
                paint(selected);
                api.complete(selected === item.answer ? 'correct' : 'wrong', { selected });
            });
        }
    });
})(window.QS);
