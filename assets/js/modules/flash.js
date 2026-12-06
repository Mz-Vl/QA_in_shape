/**
 * Kind "flash" — flashcards: a concept → explain it yourself (aloud or in your head) →
 * show the answer → rate yourself honestly. The rating drives spaced repetition:
 * "знав" = correct, "частково" = partial, "не знав" = wrong.
 *
 * Item: { id, type: 'flash', level, category, front, back: blocks, keyPoints: string[], refs }
 * keyPoints — a short checklist to compare your own explanation with.
 */
(function (QS) {
    'use strict';

    const rich = QS.util.rich;

    const RATINGS = [
        { result: 'correct', label: '✅ Знав', cls: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
        { result: 'partial', label: '🤏 Частково', cls: 'bg-amber-500 hover:bg-amber-600 text-white' },
        { result: 'wrong', label: '❌ Не знав', cls: 'bg-rose-600 hover:bg-rose-700 text-white' }
    ];

    QS.registerKind('flash', {
        label: 'Картки',
        icon: '🃏',
        tabLabel: '🃏 Картки',
        RATINGS,

        render(el, item, api) {
            el.innerHTML = `
                <div class="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/50">
                    <p data-testid="flash-front" class="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">${rich(item.front)}</p>
                    <p class="mt-2 text-xs text-slate-500 dark:text-slate-400">🧠 Спершу поясни собі вголос або подумки, потім відкрий відповідь і чесно оціни себе.</p>
                </div>
                <button type="button" data-ref="reveal" data-testid="flash-reveal"
                    class="w-full px-5 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm">Показати відповідь</button>
                <div data-ref="back" data-testid="flash-back" class="hidden space-y-4 animate-pop">
                    <div class="space-y-2 text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-200">${QS.util.blocks(item.back)}</div>
                    ${item.keyPoints && item.keyPoints.length ? `
                        <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-sm" data-testid="flash-keypoints">
                            <div class="font-bold text-slate-800 dark:text-slate-100 mb-1">Чи згадав ти:</div>
                            <ul class="list-disc pl-5 space-y-0.5 text-slate-600 dark:text-slate-300">${item.keyPoints.map(k => `<li>${rich(k)}</li>`).join('')}</ul>
                        </div>` : ''}
                    ${QS.util.refs(item.refs)}
                    <div data-ref="ratings" class="grid grid-cols-3 gap-2" role="group" aria-label="Самооцінка">
                        ${RATINGS.map(r => `
                            <button type="button" data-result="${r.result}" data-testid="flash-rate-${r.result}"
                                class="px-2 py-3 rounded-2xl font-bold text-sm transition-colors ${r.cls} disabled:opacity-40">${r.label}</button>`).join('')}
                    </div>
                </div>`;

            const ref = name => el.querySelector(`[data-ref="${name}"]`);

            function reveal() {
                ref('reveal').classList.add('hidden');
                ref('back').classList.remove('hidden');
            }

            function paintRating(result) {
                ref('ratings').querySelectorAll('button').forEach(btn => {
                    btn.disabled = true;
                    const chosen = btn.dataset.result === result;
                    btn.setAttribute('aria-pressed', String(chosen));
                    // Keep the chosen rating fully visible; disabled:opacity-40 dims the rest.
                    if (chosen) btn.classList.remove('disabled:opacity-40');
                });
            }

            if (api.saved && api.saved.rating) {
                reveal();
                paintRating(api.saved.rating);
                return;
            }
            if (api.draft && api.draft.revealed) reveal();

            ref('reveal').addEventListener('click', () => {
                reveal();
                api.saveDraft({ revealed: true });
            });
            ref('ratings').addEventListener('click', e => {
                const btn = e.target.closest('button[data-result]');
                if (!btn || btn.disabled) return;
                paintRating(btn.dataset.result);
                api.complete(btn.dataset.result, { rating: btn.dataset.result });
            });
        }
    });
})(window.QS);
