/**
 * Diagrams: small inline SVG pictures for theory sections and readings.
 *
 * Content refers to a diagram by id — block { diagram: 'bva-age' } — and the picture lives here,
 * so data files stay readable and one picture can serve several places.
 *
 * Each entry: { title, desc, caption, viewBox, render() }.
 *   title, desc — the accessible name and description (role="img"), so a screen reader gets the idea too;
 *   caption     — shown under the picture (supports the same `code` / **bold** markup as text blocks);
 *   render()    — the SVG body. Colors come from semantic classes in assets/css/app.css
 *                 (t-* text, f-* fill, s-* stroke), so every picture follows the light and dark theme.
 * Designed for a ~360 px wide viewBox: readable on a phone without zooming.
 */
(function (QS) {
    'use strict';

    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const r1 = n => Math.round(n * 10) / 10;

    const text = (x, y, s, cls = '', anchor = 'middle') =>
        `<text x="${x}" y="${y}" text-anchor="${anchor}" class="t ${cls}">${esc(s)}</text>`;
    const rect = (x, y, w, h, cls, rx = 8) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${cls}" stroke-width="1.5"/>`;
    const circle = (cx, cy, r, cls, sw = 1.5) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" class="${cls}" stroke-width="${sw}"/>`;
    const line = (x1, y1, x2, y2, cls, sw = 1.5) =>
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" stroke-width="${sw}"/>`;
    const polyline = (points, cls, sw = 2.5) =>
        `<polyline points="${points.map(p => p.join(',')).join(' ')}" class="f-none ${cls}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;

    /** A line with a drawn arrowhead (no <marker>: ids would clash when a picture appears twice). */
    function arrow(x1, y1, x2, y2, color = 'ink', dashed = false) {
        const a = Math.atan2(y2 - y1, x2 - x1);
        const L = 8, W = 4.5;
        const bx = x2 - L * Math.cos(a), by = y2 - L * Math.sin(a);
        const head = [[x2, y2], [bx + W * Math.sin(a), by - W * Math.cos(a)], [bx - W * Math.sin(a), by + W * Math.cos(a)]]
            .map(p => p.map(r1).join(',')).join(' ');
        return line(x1, y1, r1(bx), r1(by), `s-${color}${dashed ? ' dash' : ''}`, 1.6) +
            `<polygon points="${head}" class="f-${color}"/>`;
    }

    /** A labelled box: one or two lines of text, centred. */
    function box(x, y, w, h, lines, cls = 'f-box s-ink', textCls = '') {
        const list = Array.isArray(lines) ? lines : [lines];
        const cx = x + w / 2, top = y + h / 2 - (list.length - 1) * 7 + 4;
        return rect(x, y, w, h, cls) + list.map((l, i) => text(cx, top + i * 14, l, i === 0 ? `t-b ${textCls}` : 't-s')).join('');
    }

    /** Two overlapping circles (centres c±15, r=30) and their lens, for the JOIN pictures. */
    function venn(c, fillLeft, fillLens) {
        const cy = 55, lens = `M ${c} ${cy - 26} A 30 30 0 0 1 ${c} ${cy + 26} A 30 30 0 0 1 ${c} ${cy - 26} Z`;
        return [
            fillLeft ? circle(c - 15, cy, 30, 'f-okbg') : '',
            fillLens ? `<path d="${lens}" class="${fillLens}"/>` : '',
            circle(c - 15, cy, 30, 'f-none s-ink'),
            circle(c + 15, cy, 30, 'f-none s-ink'),
            text(c - 28, cy + 4, 'A', 't-b'),
            text(c + 28, cy + 4, 'B', 't-b')
        ].join('');
    }

    QS.diagrams = {
        'ep-age': {
            title: 'Класи еквівалентності для віку 18–65',
            desc: 'Числова вісь поділена на три класи: менше 18 — невалідний, 18–65 — валідний, більше 65 — невалідний. З кожного класу береться один представник: 10, 40 і 70.',
            caption: 'Система поводиться однаково всередині класу, тож вистачає **одного представника з кожного**: три тести замість сотні значень.',
            viewBox: '0 0 360 132',
            render: () => [
                text(59, 32, 'невалідний', 't-s t-bad'), text(180, 32, 'валідний', 't-s t-ok'), text(301, 32, 'невалідний', 't-s t-bad'),
                rect(20, 40, 78, 32, 'f-badbg s-bad', 6), rect(102, 40, 156, 32, 'f-okbg s-ok', 6), rect(262, 40, 78, 32, 'f-badbg s-bad', 6),
                text(59, 61, '< 18', 't-b t-bad'), text(180, 61, '18–65', 't-b t-ok'), text(301, 61, '> 65', 't-b t-bad'),
                line(100, 72, 100, 80, 's-muted'), text(100, 92, '18', 't-s t-m'),
                line(260, 72, 260, 80, 's-muted'), text(260, 92, '65', 't-s t-m'),
                circle(59, 106, 5, 'f-bad'), circle(180, 106, 5, 'f-ok'), circle(301, 106, 5, 'f-bad'),
                text(59, 124, 'тест: 10', 't-s'), text(180, 124, 'тест: 40', 't-s'), text(301, 124, 'тест: 70', 't-s')
            ].join('')
        },

        'bva-age': {
            title: 'Граничні значення для віку 18–65',
            desc: 'Числова вісь біля двох меж, 18 і 65. Тестові значення: 17 і 66 невалідні, 18 і 65 валідні (двоточковий набір), 19 і 64 — додаткові сусіди в триточковому наборі.',
            caption: 'Зелене — валідні значення, червоне — невалідні. Заповнені точки — **2-value BVA**, порожні додає **3-value**. Саме тут ловиться `>` замість `>=`.',
            viewBox: '0 0 360 156',
            render: () => {
                const X = { 16: 30, 17: 62, 18: 94, 19: 126, 20: 158, 63: 202, 64: 234, 65: 266, 66: 298, 67: 330 };
                const filled = { 17: 'f-bad', 18: 'f-ok', 65: 'f-ok', 66: 'f-bad' };
                const hollow = [19, 64];
                return [
                    rect(20, 58, 58, 24, 'f-badbg', 0), rect(78, 58, 90, 24, 'f-okbg', 0),
                    rect(192, 58, 90, 24, 'f-okbg', 0), rect(282, 58, 58, 24, 'f-badbg', 0),
                    line(20, 70, 168, 70, 's-muted', 1), line(192, 70, 340, 70, 's-muted', 1),
                    text(180, 74, '⋯', 't-b t-m'),
                    text(94, 30, 'межа', 't-s t-b t-acc'), arrow(94, 35, 94, 55, 'acc'),
                    text(266, 30, 'межа', 't-s t-b t-acc'), arrow(266, 35, 266, 55, 'acc'),
                    ...Object.entries(X).map(([n, x]) => {
                        const mark = filled[n] ? circle(x, 70, 7, filled[n])
                            : hollow.includes(Number(n)) ? circle(x, 70, 6, 'f-box s-ok', 2.5)
                            : line(x, 66, x, 74, 's-muted');
                        const label = text(x, 100, n, filled[n] || hollow.includes(Number(n)) ? 't-s t-b' : 't-s t-m');
                        return mark + label;
                    }),
                    circle(26, 122, 5, 'f-ink'), text(36, 126, '2-value: 17, 18, 65, 66 — межа й сусід за нею', 't-s', 'start'),
                    circle(26, 140, 5, 'f-box s-ink', 2), text(36, 144, '3-value додає сусідів усередині: 19 і 64', 't-s', 'start')
                ].join('');
            }
        },

        'state-order': {
            title: 'Переходи станів замовлення',
            desc: 'Стани created, paid, shipped, delivered і cancelled. Валідні переходи: pay, ship, deliver, а також cancel з created і з paid. Скасувати вже відправлене замовлення (shipped → cancelled) не можна.',
            caption: 'Тестуємо кожну стрілку хоча б раз (**0-switch coverage**) і **заборонені** переходи: їх часто забувають перевірити на бекенді.',
            viewBox: '0 0 380 206',
            animated: true,
            render: () => [
                box(6, 30, 72, 34, 'created'), box(102, 30, 72, 34, 'paid'), box(198, 30, 72, 34, 'shipped'),
                box(294, 30, 72, 34, 'delivered', 'f-okbg s-ok', 't-ok'),
                box(70, 140, 96, 34, 'cancelled'),
                // Animation: the order walks through its valid states, then the forbidden transition flashes.
                ...[6, 102, 198, 294].map((x, i) => `<rect x="${x - 3}" y="27" width="78" height="40" rx="10" class="f-none s-acc a-st${i + 1}" stroke-width="3.5"/>`),
                arrow(78, 47, 102, 47, 'acc'), text(90, 22, 'pay', 't-s t-acc'),
                arrow(174, 47, 198, 47, 'acc'), text(186, 22, 'ship', 't-s t-acc'),
                arrow(270, 47, 294, 47, 'acc'), text(282, 22, 'deliver', 't-s t-acc'),
                arrow(42, 64, 92, 140, 'acc'), text(58, 106, 'cancel', 't-s t-acc', 'end'),
                arrow(138, 64, 128, 140, 'acc'), text(140, 106, 'cancel', 't-s t-acc', 'start'),
                `<g class="a-inv">${arrow(234, 64, 166, 150, 'bad', true)}${text(208, 116, 'cancel ✕', 't-s t-bad', 'start')}</g>`,
                line(10, 192, 40, 192, 's-acc', 1.6), text(46, 196, 'валідний перехід', 't-s', 'start'),
                line(168, 192, 198, 192, 's-bad dash', 1.6), text(204, 196, 'невалідний: має бути відхилений', 't-s', 'start')
            ].join('')
        },

        'state-login': {
            title: 'Стани блокування акаунта',
            desc: 'Чотири стани: 0, 1 і 2 помилки та locked. Невірний пароль веде до наступного стану, з 2 помилок — у locked. Вірний пароль з 1 або 2 помилок пускає і повертає лічильник у 0. У стані locked вхід заборонено навіть з вірним паролем; через 30 хвилин акаунт повертається у стан 0.',
            caption: 'Червоні стрілки — невірний пароль, зелена — вірний пароль (вхід і лічильник = 0), пунктир — розблокування через 30 хв. Тестуй **кожну** стрілку, а не лише шлях до блокування.',
            viewBox: '0 0 360 162',
            render: () => [
                box(6, 40, 66, 34, ['0 помилок']), box(98, 40, 66, 34, ['1 помилка']), box(190, 40, 66, 34, ['2 помилки']),
                box(282, 40, 72, 34, ['locked'], 'f-badbg s-bad', 't-bad'),
                arrow(72, 57, 98, 57, 'bad'), arrow(164, 57, 190, 57, 'bad'), arrow(256, 57, 282, 57, 'bad'),
                text(85, 34, '✕', 't-s t-b t-bad'), text(177, 34, '✕', 't-s t-b t-bad'), text(269, 34, '✕', 't-s t-b t-bad'),
                text(300, 92, '✓ / ✕ → відмова', 't-s t-m'),
                // A correct password from 1 or 2 failures: log in and reset to 0.
                line(131, 74, 131, 98, 's-ok', 1.6), line(223, 74, 223, 98, 's-ok', 1.6), line(223, 98, 39, 98, 's-ok', 1.6),
                arrow(39, 98, 39, 74, 'ok'),
                text(131, 114, '✓ вірний пароль → вхід, лічильник = 0', 't-s t-ok'),
                // The lock expires after 30 minutes.
                line(346, 74, 346, 132, 's-acc dash', 1.6), line(346, 132, 22, 132, 's-acc dash', 1.6),
                arrow(22, 132, 22, 74, 'acc', true),
                text(180, 150, '⏱ минуло 30 хв → знову 0 помилок', 't-s t-acc')
            ].join('')
        },

        'join-venn': {
            title: 'INNER JOIN, LEFT JOIN і LEFT JOIN з IS NULL',
            desc: 'Три діаграми з двох кіл A і B. INNER JOIN — лише перетин. LEFT JOIN — усе коло A разом з перетином. LEFT JOIN з умовою IS NULL — коло A без перетину, тобто рядки A без пари в B.',
            caption: 'Зафарбоване — рядки в результаті. Третій варіант — шаблон для пошуку «загублених» даних: користувачі без замовлень, замовлення без оплати.',
            viewBox: '0 0 360 156',
            render: () => [
                venn(60, false, 'f-okbg'), venn(180, true, null), venn(300, true, 'f-bg'),
                text(60, 108, 'INNER JOIN', 't-b'), text(60, 124, 'лише пари', 't-s t-m'),
                text(180, 108, 'LEFT JOIN', 't-b'), text(180, 124, 'усі A (+ пари або NULL)', 't-s t-m'),
                text(300, 108, 'LEFT … IS NULL', 't-b'), text(300, 124, 'A без пари', 't-s t-m'),
                text(180, 148, 'A = users, B = orders', 't-s t-m')
            ].join('')
        },

        'event-loop': {
            title: 'Event loop: стек, мікрозадачі, макрозадачі',
            desc: 'Спершу виконується весь синхронний код у call stack, потім усі мікрозадачі (then, await), потім одна макрозадача (setTimeout, події), і цикл повторюється. Для прикладу вивід такий: A, D, C, B.',
            caption: 'Для коду нижче: **A, D** (синхронно) → **C** (мікрозадача) → **B** (макрозадача, навіть з затримкою 0).',
            viewBox: '0 0 360 206',
            animated: true,
            render: () => [
                rect(10, 20, 120, 150, 'f-box s-ink'),
                text(70, 42, 'Call stack', 't-b'),
                text(70, 80, '1. Увесь', 't-s'), text(70, 94, 'синхронний код', 't-s'),
                text(70, 124, 'у прикладі: A, D', 't-s t-acc'),
                rect(180, 20, 170, 60, 'f-accbg s-acc'),
                text(265, 40, '2. Мікрозадачі', 't-b'), text(265, 56, 'then, await — усі до одної', 't-s'),
                text(265, 72, 'у прикладі: C', 't-s t-acc'),
                rect(180, 110, 170, 60, 'f-warnbg s-warn'),
                text(265, 130, '3. Одна макрозадача', 't-b'), text(265, 146, 'setTimeout, події, I/O', 't-s'),
                text(265, 162, 'у прикладі: B', 't-s t-acc'),
                arrow(130, 50, 180, 50), arrow(265, 80, 265, 110), arrow(180, 140, 130, 140),
                // Animation: the active part lights up in turn, and the output grows letter by letter.
                `<rect x="7" y="17" width="126" height="156" rx="10" class="f-none s-acc a-hl1" stroke-width="3.5"/>`,
                `<rect x="177" y="17" width="176" height="66" rx="10" class="f-none s-acc a-hl2" stroke-width="3.5"/>`,
                `<rect x="177" y="107" width="176" height="66" rx="10" class="f-none s-acc a-hl3" stroke-width="3.5"/>`,
                text(10, 197, 'Вивід:', 't-s t-b', 'start'),
                ...['A', 'D', 'C', 'B'].map((l, i) =>
                    `<g class="a-o${i + 1}">${rect(56 + i * 30, 182, 24, 22, 'f-box s-acc', 5)}${text(68 + i * 30, 197, l, 't-b t-acc')}</g>`)
            ].join('')
        },

        'test-pyramid': {
            title: 'Піраміда тестів',
            desc: 'Піраміда з трьох рівнів: унизу багато unit-тестів, посередині менше API та інтеграційних, угорі мало E2E. Що вище, то повільніше й дорожче; що нижче, то швидше й дешевше.',
            caption: 'Кожну перевірку — на **найнижчому рівні**, де вона ще має сенс. E2E лишаємо для ключових шляхів користувача.',
            viewBox: '0 0 360 196',
            render: () => [
                `<polygon points="150,15 192,70 108,70" class="f-warnbg s-warn" stroke-width="1.5"/>`,
                `<polygon points="108,70 192,70 236.4,128 63.6,128" class="f-accbg s-acc" stroke-width="1.5"/>`,
                `<polygon points="63.6,128 236.4,128 280,185 20,185" class="f-okbg s-ok" stroke-width="1.5"/>`,
                text(150, 60, 'E2E', 't-b'),
                text(150, 98, 'API / інтеграційні', 't-b'), text(150, 113, 'менше', 't-s'),
                text(150, 156, 'Unit', 't-b'), text(150, 172, 'багато, мілісекунди', 't-s'),
                text(322, 24, 'повільніше,', 't-s t-m'), text(322, 36, 'дорожче', 't-s t-m'),
                arrow(322, 100, 322, 46, 'muted'), arrow(322, 100, 322, 154, 'muted'),
                text(322, 172, 'швидше,', 't-s t-m'), text(322, 184, 'дешевше', 't-s t-m')
            ].join('')
        },

        'git-merge-rebase': {
            title: 'git merge і git rebase',
            desc: 'Зверху merge: гілка feature з комітами D і E зливається в main комітом злиття M, розгалуження лишається в історії. Знизу rebase: коміти D і E переносяться з гілки, що відходила від A, на верхівку C і стають новими комітами D′ і E′; історія лінійна.',
            caption: 'Merge зберігає історію як була. Rebase переносить коміти на нову базу й робить історію рівною, але створює **нові коміти** — тому не роби rebase спільних гілок.',
            viewBox: '0 0 360 212',
            animated: true,
            render: () => {
                const commit = (x, y, label, color, cls = `f-box s-${color}`) => circle(x, y, 11, cls, 2) + text(x, y + 4, label, 't-s t-b');
                return [
                    text(8, 14, 'merge', 't-b', 'start'), text(54, 14, '— історія як була + коміт злиття M', 't-s t-m', 'start'),
                    line(40, 40, 280, 40, 's-ink', 2),
                    line(40, 40, 100, 84, 's-acc', 2), line(100, 84, 160, 84, 's-acc', 2), line(160, 84, 280, 40, 's-acc', 2),
                    commit(40, 40, 'A', 'ink'), commit(100, 40, 'B', 'ink'), commit(160, 40, 'C', 'ink'), commit(280, 40, 'M', 'acc'),
                    commit(100, 84, 'D', 'acc'), commit(160, 84, 'E', 'acc'),
                    text(298, 44, 'main', 't-s t-m', 'start'), text(130, 108, 'feature', 't-s t-acc'),

                    text(8, 128, 'rebase', 't-b', 'start'), text(58, 128, '— D, E переносяться на верхівку C: D′, E′', 't-s t-m', 'start'),
                    // Where D and E were before the rebase: a faded, dashed branch from A.
                    `<g class="a-ghost">${line(40, 162, 100, 194, 's-muted dash', 1.5)}${line(100, 194, 160, 194, 's-muted dash', 1.5)}` +
                        `${circle(100, 194, 11, 'f-box s-muted dash', 1.5)}${text(100, 198, 'D', 't-s t-m')}` +
                        `${circle(160, 194, 11, 'f-box s-muted dash', 1.5)}${text(160, 198, 'E', 't-s t-m')}</g>`,
                    line(40, 162, 160, 162, 's-ink', 2),
                    `<g class="a-link">${line(160, 162, 220, 162, 's-acc', 2)}</g>`,
                    commit(40, 162, 'A', 'ink'), commit(100, 162, 'B', 'ink'), commit(160, 162, 'C', 'ink'),
                    text(160, 147, 'main', 't-s t-m'),
                    // Animation: the commits travel from the old branch to the new base.
                    `<g class="a-move">${line(220, 162, 280, 162, 's-acc', 2)}${commit(220, 162, 'D′', 'acc')}${commit(280, 162, 'E′', 'acc')}` +
                        `${text(298, 166, 'feature', 't-s t-acc', 'start')}</g>`
                ].join('');
            }
        },

        'fixture-lifecycle': {
            title: 'Життєвий цикл fixture',
            desc: 'Три кроки: setup — код до await use(), потім тест отримує значення, потім teardown — код після use(). Якщо тест упав, teardown однаково виконується.',
            caption: 'Підготовка й прибирання в одному місці. Teardown виконується **завжди** — тому тестові дані не накопичуються навіть після падінь.',
            viewBox: '0 0 360 132',
            render: () => [
                box(8, 26, 100, 46, ['Setup', 'до await use()'], 'f-accbg s-acc'),
                box(130, 26, 100, 46, ['Тест', 'отримує значення'], 'f-box s-ink'),
                box(252, 26, 100, 46, ['Teardown', 'після use()'], 'f-okbg s-ok'),
                arrow(108, 49, 130, 49), arrow(230, 49, 252, 49),
                polyline([[180, 72], [180, 98], [302, 98], [302, 82]], 's-bad dash', 1.6),
                `<polygon points="302,72 297.5,81 306.5,81" class="f-bad"/>`,
                text(180, 122, 'тест упав ✕ — teardown однаково виконається', 't-s t-bad')
            ].join('')
        },

        'ci-pipeline': {
            title: 'Пайплайн CI: тести паралельно, деплой після них',
            desc: 'Подія push або pull request запускає job test, розбитий на чотири шарди, що виконуються паралельно. Job deploy залежить від test (needs) і запускається лише після того, як усі шарди зелені.',
            caption: 'Jobs ідуть **паралельно**, поки `needs` не задасть порядок. Деплой чекає на всі шарди тестів.',
            viewBox: '0 0 360 140',
            render: () => [
                text(160, 12, 'паралельно: matrix / shards', 't-s t-acc'),
                box(6, 50, 72, 40, ['push / PR'], 'f-box s-ink'),
                ...[20, 48, 76, 104].map((y, i) => box(110, y, 100, 22, [`test · shard ${i + 1}/4`], 'f-accbg s-acc') +
                    arrow(78, 58 + i * 8, 110, y + 11, 'muted') + arrow(210, y + 11, 262, 57 + i * 9, 'muted')),
                box(262, 50, 92, 40, ['deploy', 'needs: test'], 'f-okbg s-ok'),
                text(308, 106, 'лише після', 't-s t-m'), text(308, 118, 'зелених тестів', 't-s t-m')
            ].join('')
        },

        'contract-flow': {
            title: 'Contract testing з broker',
            desc: 'Споживач у своєму CI генерує контракт і публікує його в broker. Broker запускає верифікацію в CI провайдера, результат повертається в broker. Перед деплоєм команда питає can-i-deploy, і деплой іде, лише якщо версії сумісні.',
            caption: '① споживач публікує контракт → ② broker запускає верифікацію провайдера → ③ результат потрапляє в матрицю → ④ перед деплоєм `can-i-deploy` перевіряє сумісність.',
            viewBox: '0 0 360 164',
            render: () => [
                box(8, 20, 92, 44, ['Consumer CI', 'тести → pact'], 'f-box s-ink'),
                box(132, 20, 92, 44, ['Broker', 'зберігає pact'], 'f-accbg s-acc'),
                box(256, 20, 92, 44, ['Provider CI', 'верифікація'], 'f-box s-ink'),
                arrow(100, 42, 132, 42, 'acc'), text(116, 34, '①', 't-s t-b t-acc'),
                arrow(224, 42, 256, 42, 'acc'), text(240, 34, '②', 't-s t-b t-acc'),
                polyline([[302, 64], [302, 86], [194, 86], [194, 74]], 's-acc', 1.6),
                `<polygon points="194,64 189.5,73 198.5,73" class="f-acc"/>`,
                text(250, 100, '③ результат', 't-s t-acc'),
                arrow(160, 64, 160, 116, 'acc'), text(150, 96, '④', 't-s t-b t-acc', 'end'),
                box(108, 116, 104, 36, ['can-i-deploy?'], 'f-warnbg s-warn'),
                arrow(212, 134, 256, 134, 'ok'), text(234, 128, 'так', 't-s t-ok'),
                box(256, 116, 92, 36, ['deploy'], 'f-okbg s-ok')
            ].join('')
        },

        'perf-profiles': {
            title: 'Профілі навантаження: load, stress, spike, soak',
            desc: 'Чотири графіки кількості користувачів у часі. Load: розгін, плато на очікуваному рівні, спад. Stress: сходинки вгору понад межу. Spike: різкий короткий стрибок. Soak: помірне плато протягом довгого часу.',
            caption: 'По горизонталі — час, по вертикалі — кількість віртуальних користувачів. Різні профілі відповідають на різні питання.',
            viewBox: '0 0 360 210',
            render: () => {
                const cells = [
                    { x: 8, y: 8, name: 'Load', sub: 'очікуваний пік', pts: [[0, 0], [30, 40], [120, 40], [150, 0]] },
                    { x: 184, y: 8, name: 'Stress', sub: 'понад межу', limit: true,
                        pts: [[0, 0], [20, 0], [20, 15], [45, 15], [45, 30], [70, 30], [70, 45], [95, 45], [95, 56], [130, 56], [150, 0]] },
                    { x: 8, y: 108, name: 'Spike', sub: 'різкий стрибок', pts: [[0, 10], [60, 10], [68, 56], [78, 56], [86, 10], [150, 10]] },
                    { x: 184, y: 108, name: 'Soak', sub: 'довго, годинами', pts: [[0, 0], [15, 35], [150, 35]] }
                ];
                return cells.map(c => {
                    const ox = c.x + 10, base = c.y + 86;
                    return [
                        rect(c.x, c.y, 168, 94, 'f-box s-line', 10),
                        text(c.x + 8, c.y + 17, c.name, 't-b', 'start'),
                        text(c.x + 160, c.y + 17, c.sub, 't-s t-m', 'end'),
                        polyline([[ox, c.y + 26], [ox, base], [ox + 150, base]], 's-line', 1.2),
                        c.limit ? line(ox, base - 40, ox + 150, base - 40, 's-bad dash', 1.2) + text(ox + 4, base - 44, 'межа', 't-s t-bad', 'start') : '',
                        polyline(c.pts.map(([px, py]) => [ox + px, base - py]), 's-acc')
                    ].join('');
                }).join('');
            }
        }
    };

    let uid = 0;

    /** The SVG of a diagram as a string (also used by tests to check it is well-formed). */
    QS.util.diagramSvg = function (id) {
        const d = QS.diagrams[id];
        if (!d) return '';
        const n = `dg-${id}-${++uid}`;
        return `<svg viewBox="${d.viewBox}" role="img" aria-labelledby="${n}-t ${n}-d" class="block w-full h-auto max-w-xl mx-auto" xmlns="http://www.w3.org/2000/svg">` +
            `<title id="${n}-t">${esc(d.title)}</title><desc id="${n}-d">${esc(d.desc)}</desc>${d.render()}</svg>`;
    };

    /** A diagram with its caption, as rendered inside text blocks. */
    QS.util.diagram = function (id) {
        const d = QS.diagrams[id];
        if (!d) return '';
        return `
            <figure data-testid="diagram" data-diagram="${esc(id)}" class="qs-dg${d.animated ? ' dg-run' : ''} my-1 p-3 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                ${QS.util.diagramSvg(id)}
                <figcaption class="mt-2 flex items-start gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    <span class="flex-1" data-testid="diagram-caption">${QS.util.rich(d.caption)}</span>
                    ${d.animated ? `<button type="button" data-action="dg-toggle" data-testid="diagram-toggle" class="dg-toggle shrink-0 px-2 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">⏸ Пауза</button>` : ''}
                </figcaption>
            </figure>`;
    };

    /**
     * Animated diagrams play a few times and stop on the final frame (the same picture that
     * prefers-reduced-motion shows). The button pauses, resumes, or replays once finished:
     * moving content longer than 5 s must be pausable (WCAG 2.2.2).
     */
    if (typeof document !== 'undefined') {
        document.addEventListener('click', e => {
            const btn = e.target.closest('[data-action="dg-toggle"]');
            if (!btn) return;
            const fig = btn.closest('figure');
            if (fig.dataset.done === 'true') {
                // Replay: drop the animation class, force a reflow, add it back.
                fig.classList.remove('dg-run', 'dg-paused');
                void fig.offsetWidth;
                fig.classList.add('dg-run');
                fig.dataset.done = 'false';
                btn.textContent = '⏸ Пауза';
                return;
            }
            const paused = fig.classList.toggle('dg-paused');
            btn.textContent = paused ? '▶ Відтворити' : '⏸ Пауза';
        });
        // All parts of a figure share one duration; when its last part ends, offer a replay.
        document.addEventListener('animationend', e => {
            const fig = e.target.closest && e.target.closest('figure.qs-dg');
            if (!fig || !e.target.matches('.a-o4, .a-inv, .a-move')) return;
            fig.dataset.done = 'true';
            fig.classList.remove('dg-paused');
            const btn = fig.querySelector('[data-action="dg-toggle"]');
            if (btn) btn.textContent = '↻ Ще раз';
        });
    }
})(window.QS);
