/**
 * Topic: accessibility testing for QA — why it matters (users, law: EAA), WCAG 2.2 principles and
 * levels, the checks that find most problems (keyboard, focus, names and labels, contrast, alt
 * text, headings, zoom, dynamic messages), ARIA basics and its first rule, screen readers, and
 * automation with Playwright (getByRole, toHaveAccessibleName, ARIA snapshots, axe-core) plus
 * the limits of automated scanners.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        wcag22: { title: "W3C: Web Content Accessibility Guidelines (WCAG) 2.2", url: "https://www.w3.org/TR/WCAG22/" },
        wcagQuickRef: { title: "W3C WAI: How to Meet WCAG (Quick Reference)", url: "https://www.w3.org/WAI/WCAG22/quickref/" },
        contrast: { title: "W3C: Understanding SC 1.4.3 Contrast (Minimum)", url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html" },
        targetSize: { title: "W3C: Understanding SC 2.5.8 Target Size (Minimum)", url: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html" },
        ariaFirstRule: { title: "W3C: Using ARIA — the first rule of ARIA", url: "https://www.w3.org/TR/using-aria/#rule1" },
        apg: { title: "W3C WAI: ARIA Authoring Practices Guide", url: "https://www.w3.org/WAI/ARIA/apg/" },
        accname: { title: "W3C: Accessible Name and Description Computation", url: "https://www.w3.org/TR/accname-1.2/" },
        pwA11y: { title: "Playwright: Accessibility testing", url: `${PW}/accessibility-testing` },
        pwAriaSnapshots: { title: "Playwright: ARIA snapshots", url: `${PW}/aria-snapshots` },
        pwAssertions: { title: "Playwright: Assertions", url: `${PW}/test-assertions` },
        axe: { title: "axe-core rules (Deque, GitHub)", url: "https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md" },
        eaa: { title: "European Commission: European Accessibility Act", url: "https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/union-equality-strategy-rights-persons-disabilities-2021-2030/european-accessibility-act_en" }
    };

    QS.registerTopic({
        id: "a11y",
        sources: [R.wcag22, R.wcagQuickRef, R.pwA11y, R.apg],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Accessibility — як пандус і ліфт у будівлі: вони потрібні людям на візку, з дитячим візочком чи з валізою. На сайті роль пандуса виконують клавіатура, правильна розмітка й достатній контраст.",
            qa: "багато користувачів мають тимчасові чи постійні обмеження, а в багатьох країнах доступність — вимога закону. QA часто перший, хто це помічає."
        },
        intro: [
            {
                title: "Навіщо й за якими правилами",
                blocks: [
                    { list: [
                        "**accessibility (a11y)** — продуктом можуть користуватися люди з порушеннями зору, слуху, моторики, когнітивними особливостями; а також усі в «тимчасових» обмеженнях: яскраве сонце, зламана мишка, одна вільна рука;",
                        "**WCAG 2.2** — стандарт W3C; рівні **A**, **AA**, **AAA**; більшість вимог і законів орієнтуються на **AA**;",
                        "чотири принципи **POUR**: Perceivable (сприйманий), Operable (керований), Understandable (зрозумілий), Robust (сумісний з допоміжними технологіями);",
                        "у ЄС з 28 червня 2025 діє **European Accessibility Act** — вимоги доступності для e-commerce, банкінгу, транспорту та інших сервісів;",
                        "дефект доступності — це баг: у репорті вказують критерій WCAG (наприклад, 1.4.3), кроки, інструмент і вплив на користувача."
                    ] }
                ]
            },
            {
                title: "Ручні перевірки, що знаходять найбільше",
                blocks: [
                    { simple: "Пройти сторінку лише клавіатурою — як прожити день з рукою в гіпсі: швидко видно, куди без миші «не дістати»." },
                    { list: [
                        "**клавіатура**: усе працює через Tab / Shift+Tab, Enter, Space, Esc, стрілки; немає «пасток» фокусу; порядок фокусу логічний;",
                        "**видимий фокус**: завжди видно, де фокус; модальне вікно ловить фокус і повертає його після закриття;",
                        "**назви**: кнопки-іконки мають доступну назву; поля мають `<label>`; помилки форми пов'язані з полем і зрозумілі;",
                        "**контраст**: звичайний текст ≥ **4.5:1**, великий текст і елементи інтерфейсу ≥ **3:1** (AA);",
                        "**зображення**: інформативні мають змістовний `alt`, декоративні — `alt=\"\"`;",
                        "**масштаб**: зум 200% і ширина 320 px (це 1280 px при зумі 400%: 1280 / 4 = 320) без втрати змісту й горизонтального скролу; розмір цілей натискання — не менше 24×24 CSS px (WCAG 2.2, AA)."
                    ] }
                ]
            },
            {
                title: "Семантика, ролі й назви",
                blocks: [
                    { simple: "Роль і назва елемента — як табличка на дверях зі шрифтом Брайля: зрячий читає «Бухгалтерія», а screen reader «читає» табличку. `div` з `onclick` — двері без таблички." },
                    { list: [
                        "**native HTML першим**: `<button>`, `<a href>`, `<label>`, `<h1>…<h6>`, `<nav>`, `<main>` уже мають роль, фокус і поведінку з клавіатури;",
                        "**перше правило ARIA**: не використовуй ARIA, якщо є нативний елемент; `<div role=\"button\">` вимагає ще й `tabindex` і обробки Enter/Space;",
                        "**accessible name** — те, що прочитає скрінрідер: текст кнопки, `<label>`, `aria-label`, `aria-labelledby`, `alt`;",
                        "заголовки — ієрархія без пропусків; landmarks (`main`, `nav`) — навігація скрінрідером;",
                        "динамічні повідомлення («Збережено», помилка) — через `aria-live` або `role=\"status\"`/`role=\"alert\"`, інакше скрінрідер їх не озвучить."
                    ] },
                    { code: "<!-- bad: no role, no focus, no name -->\n<div class=\"icon-trash\" onclick=\"remove()\"></div>\n\n<!-- good -->\n<button type=\"button\" aria-label=\"Видалити товар\">\n  <svg aria-hidden=\"true\">…</svg>\n</button>" }
                ]
            },
            {
                title: "Скрінрідери й інструменти",
                blocks: [
                    { list: [
                        "скрінрідери: **NVDA** і **JAWS** (Windows), **VoiceOver** (macOS, iOS), **TalkBack** (Android);",
                        "базова перевірка: пройти ключовий сценарій лише клавіатурою й зі скрінрідером — чи зрозуміло, де ти і що відбувається;",
                        "DevTools: вкладка **Accessibility** (дерево доступності, обчислена назва й роль), Lighthouse, перевірка контрасту;",
                        "розширення на базі **axe** — швидкий автоматичний аудит сторінки;",
                        "автоматичні сканери знаходять лише **частину** проблем: логіку порядку фокусу, якість `alt` і зрозумілість тексту перевіряє людина."
                    ] }
                ]
            },
            {
                title: "Автоматизація в Playwright",
                blocks: [
                    { list: [
                        "`getByRole` з `name` — водночас стабільний локатор і перевірка доступності: якщо кнопку не знайдено за роллю, це часто a11y-баг;",
                        "assertions: `toHaveAccessibleName`, `toHaveAccessibleDescription`, `toHaveRole`;",
                        "**ARIA snapshots** (`toMatchAriaSnapshot`) — порівняння структури дерева доступності з еталоном у YAML;",
                        "**@axe-core/playwright**: `new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()` → масив `violations`;",
                        "`include()` / `exclude()` — обмежити область; `disableRules()` — лише з причиною й тікетом; відомі порушення краще фіксувати точково, а не вимикати правило глобально."
                    ] },
                    { code: "import AxeBuilder from '@axe-core/playwright';\n\ntest('checkout has no WCAG A/AA violations', async ({ page }) => {\n  await page.goto('/checkout');\n  const results = await new AxeBuilder({ page })\n    .withTags(['wcag2a', 'wcag2aa'])\n    .analyze();\n  expect(results.violations).toEqual([]);\n});" }
                ]
            },
            {
                title: "Процес",
                blocks: [
                    { list: [
                        "доступність — з дизайну: контраст, розмір цілей, стани фокусу, тексти помилок перевіряють ще в макеті;",
                        "Definition of Done: клавіатура, назви, контраст, axe без нових порушень;",
                        "у CI — axe на ключових сторінках і в ключових станах (відкрита модалка, помилки форми);",
                        "пріоритет: блокери (неможливо оформити замовлення з клавіатури) важливіші за «косметику»;",
                        "регулярний ручний аудит зі скрінрідером для головних сценаріїв."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "WCAG",
                question: "На який рівень WCAG найчастіше орієнтуються вимоги й закони?",
                options: [
                    { text: "A", why: "Мінімум, зазвичай замало." },
                    { text: "AA", why: "Так." },
                    { text: "AAA", why: "Найсуворіший, рідко вимагають для всього сайту." },
                    { text: "Рівнів немає", why: "Є A, AA, AAA." }
                ],
                answer: 1,
                explanation: ["AA включає всі критерії A."],
                refs: [R.wcag22]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "WCAG",
                question: "Який мінімальний контраст звичайного тексту за WCAG AA?",
                options: [
                    { text: "2:1", why: "Замало." },
                    { text: "3:1", why: "Це для великого тексту й елементів інтерфейсу." },
                    { text: "7:1", why: "Це AAA." },
                    { text: "4.5:1", why: "Так." }
                ],
                answer: 3,
                explanation: ["Великий текст — 3:1."],
                refs: [R.contrast]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Семантика",
                question: "Що каже перше правило ARIA?",
                options: [
                    { text: "Якщо є нативний HTML-елемент з потрібною роллю й поведінкою — використовуй його, а не ARIA", why: "Так." },
                    { text: "Додавай ARIA до кожного елемента", why: "Зайве ARIA часто шкодить." },
                    { text: "ARIA замінює CSS", why: "Ні." },
                    { text: "ARIA потрібна лише для картинок", why: "Ні." }
                ],
                answer: 0,
                explanation: ["`<button>` краще за `<div role=\"button\">`."],
                refs: [R.ariaFirstRule]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Клавіатура",
                scenario: "Кнопка «Видалити» зроблена як `<div onclick>` з іконкою. Мишкою працює.",
                question: "Які проблеми доступності?",
                options: [
                    { text: "Жодних — мишкою ж працює", why: "Не всі користуються мишкою." },
                    { text: "Лише колір", why: "Ні." },
                    { text: "Немає ролі, фокусу з клавіатури й доступної назви", why: "Так — замінити на `<button aria-label>`." },
                    { text: "Занадто великий розмір", why: "Ні." }
                ],
                answer: 2,
                explanation: ["`getByRole('button', { name: 'Видалити' })` її теж не знайде."],
                refs: [R.ariaFirstRule, R.apg]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Зображення",
                question: "Який `alt` має бути в декоративної картинки-фону?",
                options: [
                    { text: "`alt=\"image\"`", why: "Скрінрідер прочитає «image» — шум." },
                    { text: "`alt=\"\"` — порожній, щоб скрінрідер її пропустив", why: "Так." },
                    { text: "Атрибут `alt` не потрібен", why: "Без alt скрінрідер може прочитати назву файлу." },
                    { text: "Назва файлу", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Інформативні картинки — змістовний alt."],
                refs: [R.wcagQuickRef]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Інструменти",
                question: "Скільки проблем доступності знаходять автоматичні сканери (axe, Lighthouse)?",
                options: [
                    { text: "Лише частину: порядок фокусу, якість alt і зрозумілість перевіряє людина", why: "Так." },
                    { text: "Усі", why: "Ні." },
                    { text: "Жодної", why: "Знаходять багато типових." },
                    { text: "Лише проблеми контрасту", why: "Набагато більше." }
                ],
                answer: 0,
                explanation: ["Автоматика + ручна перевірка клавіатурою й скрінрідером."],
                refs: [R.pwA11y]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Динаміка",
                scenario: "Після збереження форми з'являється текст «Збережено», але скрінрідер нічого не озвучує.",
                question: "Що виправити?",
                options: [
                    { text: "Зробити текст більшим", why: "Не допоможе скрінрідеру." },
                    { text: "Додати анімацію", why: "Ні." },
                    { text: "Нічого, користувач сам знайде", why: "Не знайде." },
                    { text: "Показувати повідомлення в live region: `role=\"status\"` або `aria-live`", why: "Так." }
                ],
                answer: 3,
                explanation: ["Помилки — `role=\"alert\"`."],
                refs: [R.apg]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Playwright",
                question: "Що означає, якщо `getByRole('button', { name: 'Оплатити' })` не знаходить кнопку, яку видно на екрані?",
                options: [
                    { text: "Playwright зламався", why: "Ні." },
                    { text: "Треба перейти на CSS-селектор", why: "Сховаєш проблему." },
                    { text: "Часто це a11y-баг: немає ролі кнопки чи доступної назви", why: "Так." },
                    { text: "Кнопка в iframe — завжди", why: "Можливо, але не завжди." }
                ],
                answer: 2,
                explanation: ["Перевір дерево доступності в DevTools."],
                refs: [R.pwAssertions]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Playwright",
                question: "Як перевірити доступну назву кнопки-іконки в Playwright?",
                options: [
                    { text: "`await expect(locator).toHaveAccessibleName('Видалити товар')`", why: "Так." },
                    { text: "`await expect(locator).toHaveText('Видалити товар')`", why: "Видимого тексту в іконки немає." },
                    { text: "`await expect(locator).toHaveTitle(...)`", why: "Це про title сторінки." },
                    { text: "Ніяк", why: "Можна." }
                ],
                answer: 0,
                explanation: ["Є також `toHaveRole` і `toHaveAccessibleDescription`."],
                refs: [R.pwAssertions]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "axe",
                scenario: "axe показує 40 порушень `color-contrast` на старих сторінках, і тест у CI червоний. Тімлід пропонує `disableRules(['color-contrast'])` для всього проєкту.",
                question: "Кращий варіант?",
                options: [
                    { text: "Вимкнути правило глобально", why: "Нові порушення теж пройдуть." },
                    { text: "Видалити a11y-тести", why: "Ні." },
                    { text: "Завести тікети, тимчасово виключити конкретні відомі елементи й не пропускати нових порушень", why: "Так." },
                    { text: "Ігнорувати червоний CI", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Baseline відомих порушень + заборона нових."],
                refs: [R.pwA11y]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Клавіатура",
                question: "Що перевірити в модальному вікні з клавіатури?",
                options: [
                    { text: "Лише що воно відкривається мишкою", why: "Замало." },
                    { text: "Фокус переходить у модалку, Tab не виходить за її межі, Esc закриває, фокус повертається на кнопку-тригер", why: "Так." },
                    { text: "Колір фону", why: "Ні." },
                    { text: "Що вона з'являється з анімацією", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Патерн Dialog в ARIA Authoring Practices."],
                refs: [R.apg]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "WCAG",
                question: "Що означає принцип Operable з POUR?",
                options: [
                    { text: "Текст зрозумілий", why: "Це Understandable." },
                    { text: "Контент можна сприйняти", why: "Це Perceivable." },
                    { text: "Сумісність з допоміжними технологіями", why: "Це Robust." },
                    { text: "Інтерфейсом можна керувати: клавіатура, достатньо часу, без пасток фокусу", why: "Так." }
                ],
                answer: 3,
                explanation: ["Perceivable, Operable, Understandable, Robust."],
                refs: [R.wcag22]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Процес",
                question: "Як оформити знайдену проблему доступності?",
                options: [
                    { text: "Як звичайний баг: кроки, очікуване/фактичне, критерій WCAG, інструмент, вплив на користувача", why: "Так." },
                    { text: "Як побажання без пріоритету", why: "Блокер для частини користувачів." },
                    { text: "Лише усно дизайнеру", why: "Загубиться." },
                    { text: "Не оформлювати", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Наприклад: «WCAG 2.1.1 Keyboard: кнопку оплати неможливо натиснути з клавіатури»."],
                refs: [R.wcagQuickRef]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "WCAG",
                question: "Який мінімальний розмір цілі натискання вимагає WCAG 2.2 на рівні AA (2.5.8)?",
                options: [
                    { text: "10×10 CSS px", why: "Замало." },
                    { text: "100×100 CSS px", why: "Занадто." },
                    { text: "Вимоги немає", why: "Є з WCAG 2.2." },
                    { text: "24×24 CSS px (з винятками, наприклад достатній відступ)", why: "Так." }
                ],
                answer: 3,
                explanation: ["44×44 — це AAA-критерій 2.5.5."],
                refs: [R.targetSize]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "WCAG", lang: "text",
                context: "Чотири принципи WCAG одним словом-абревіатурою.",
                task: "Абревіатура?",
                accept: ["pour"],
                hint: "Perceivable, Operable, …",
                explanation: ["Understandable, Robust."],
                refs: [R.wcag22]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "WCAG", lang: "text",
                context: "Мінімальний контраст звичайного тексту за WCAG AA.",
                task: "Запиши у форматі N:1.",
                accept: ["4.5:1", "4,5:1"],
                mistakes: [{ match: "^3:1$", example: "3:1", say: "3:1 — для великого тексту й елементів інтерфейсу; звичайний текст — 4.5:1." }],
                hint: "Чотири з половиною.",
                explanation: ["AAA — 7:1."],
                refs: [R.contrast]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Семантика", lang: "text",
                context: "Атрибут, що дає доступну назву кнопці-іконці без видимого тексту.",
                task: "Назва атрибута?",
                accept: ["aria-label", "aria-labelledby"],
                hint: "aria-…",
                explanation: ["Іконку всередині ховають через `aria-hidden=\"true\"`."],
                refs: [R.accname]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Playwright", lang: "ts",
                context: "Перевір доступну назву кнопки-іконки.",
                task: "Допиши matcher.",
                code: "await expect(page.getByTestId('remove-item')).{{blank}}('Видалити товар');",
                accept: ["toHaveAccessibleName"],
                mistakes: [{ match: "toHaveText", example: "toHaveText", say: "У іконки немає видимого тексту; назву для скрінрідера перевіряє toHaveAccessibleName." }],
                hint: "toHaveAccessible…",
                explanation: ["Плюс `toHaveRole('button')`."],
                refs: [R.pwAssertions]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "axe", lang: "ts",
                context: "Запусти axe лише з правилами WCAG A і AA.",
                task: "Допиши метод.",
                code: "const results = await new AxeBuilder({ page })\n  .{{blank}}(['wcag2a', 'wcag2aa'])\n  .analyze();",
                accept: ["withTags"],
                hint: "with…",
                explanation: ["`withRules` — конкретні правила."],
                refs: [R.pwA11y]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "axe", lang: "ts",
                context: "Тест має впасти, якщо axe знайшов порушення.",
                task: "Допиши властивість результату.",
                code: "expect(results.{{blank}}).toEqual([]);",
                accept: ["violations"],
                hint: "Порушення.",
                explanation: ["Є також `passes`, `incomplete`, `inapplicable`."],
                refs: [R.pwA11y]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "axe", lang: "ts",
                context: "Перевір axe-ом лише відкрите модальне вікно.",
                task: "Допиши метод.",
                code: "const results = await new AxeBuilder({ page })\n  .{{blank}}('[role=\"dialog\"]')\n  .analyze();",
                accept: ["include"],
                mistakes: [{ match: "exclude", example: "exclude", say: "exclude прибирає область з перевірки; щоб перевірити лише модалку — include." }],
                hint: "Включити.",
                explanation: ["Сканувати також у ключових станах UI."],
                refs: [R.pwA11y]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Динаміка", lang: "text",
                context: "Атрибут, щоб скрінрідер озвучив повідомлення, яке з'явилося динамічно.",
                task: "Назва атрибута?",
                accept: ["aria-live", "role=\"status\"", "role=status", "role=\"alert\"", "role=alert"],
                hint: "aria-…",
                explanation: ["`polite` — не перебиває, `assertive` — одразу."],
                refs: [R.apg]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Playwright", lang: "ts",
                context: "Порівняй структуру дерева доступності навігації з еталоном.",
                task: "Допиши matcher.",
                code: "await expect(page.getByRole('navigation')).{{blank}}(`\n  - link \"Каталог\"\n  - link \"Кошик\"\n`);",
                accept: ["toMatchAriaSnapshot"],
                hint: "toMatch…Snapshot",
                explanation: ["Еталон у YAML-форматі."],
                refs: [R.pwAriaSnapshots]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Інструменти", lang: "list",
                context: "Скрінрідери для Windows, macOS/iOS і Android (по одному).",
                task: "Перелічи через кому: Windows, Apple, Android.",
                accept: ["nvda, voiceover, talkback", "jaws, voiceover, talkback"],
                hint: "N…, Voice…, Talk…",
                explanation: ["NVDA безкоштовний."],
                refs: [R.apg]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Зображення", lang: "text",
                context: "Значення alt для декоративної картинки.",
                task: "Запиши атрибут повністю.",
                accept: ["alt=\"\""],
                hint: "Порожній.",
                explanation: ["Скрінрідер її пропустить."],
                refs: [R.wcagQuickRef]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "WCAG", lang: "text",
                context: "Закон ЄС, що з 28 червня 2025 вимагає доступності для e-commerce, банкінгу та інших сервісів.",
                task: "Абревіатура англійською?",
                accept: ["eaa", "european accessibility act"],
                hint: "European … Act",
                explanation: ["Технічно спирається на EN 301 549 і WCAG."],
                refs: [R.eaa]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Playwright", lang: "ts",
                context: "a11y-тест кошика. Тест зелений, хоча на сторінці є порушення контрасту.",
                code: [
                    "test('cart is accessible', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  const results = await new AxeBuilder({ page })",
                    "    .withTags(['wcag2a', 'wcag2aa'])",
                    "    .analyze();",
                    "  expect(results.passes.length).toBeGreaterThan(0);",
                    "});"
                ].join("\n"),
                bug: 6,
                fix: "  expect(results.violations).toEqual([]);",
                notes: { 2: "Сторінка.", 3: "Сканер.", 4: "Рівні WCAG.", 5: "Запуск." },
                hint: "Що саме перевіряє assertion?",
                explanation: ["`passes` — пройдені правила; падати треба на `violations`."],
                refs: [R.pwA11y]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Клавіатура", lang: "text",
                context: "Чекліст a11y для нової форми. Один пункт неправильний.",
                code: [
                    "A11y для форми реєстрації:",
                    "- кожне поле має <label>;",
                    "- помилки пов'язані з полем і озвучуються скрінрідером;",
                    "- outline: none для всіх елементів, щоб фокус не заважав дизайну;",
                    "- форму можна заповнити й надіслати лише клавіатурою."
                ].join("\n"),
                bug: 4,
                fix: "- видимий стан фокусу для всіх інтерактивних елементів;",
                notes: { 2: "Назви полів.", 3: "Помилки.", 5: "Клавіатура." },
                hint: "Як користувач клавіатури зрозуміє, де він?",
                explanation: ["Прибраний outline без заміни порушує WCAG 2.4.7 Focus Visible."],
                refs: [R.wcagQuickRef]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "axe", lang: "ts",
                context: "Конфіг a11y-сканування для всього проєкту. Нові порушення контрасту більше не ловляться.",
                code: [
                    "export function axe(page: Page) {",
                    "  return new AxeBuilder({ page })",
                    "    .withTags(['wcag2a', 'wcag2aa'])",
                    "    .disableRules(['color-contrast'])",
                    "    .exclude('#legacy-footer');",
                    "}"
                ].join("\n"),
                bug: 4,
                fix: "    .exclude('#legacy-banner')",
                notes: { 2: "Сканер.", 3: "Рівні.", 5: "Точкове виключення відомої проблеми." },
                hint: "Що краще: вимкнути правило всюди чи виключити конкретний елемент?",
                explanation: ["Глобальне вимкнення правила ховає й нові порушення. Відомі проблеми виключають точково з тікетом."],
                refs: [R.pwA11y]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "WCAG", lang: "text",
                context: "Баг-репорт з accessibility. Один рядок містить хибне твердження.",
                code: [
                    "Title: Сірий текст підказки в полі «Email» майже не видно",
                    "Steps: відкрити /signup, подивитися на підказку під полем.",
                    "Actual: контраст #9a9a9a на білому — 2.8:1.",
                    "Expected: контраст 2:1 достатній для WCAG AA.",
                    "WCAG: 1.4.3 Contrast (Minimum), рівень AA."
                ].join("\n"),
                bug: 4,
                fix: "Expected: контраст не менше 4.5:1 для звичайного тексту (WCAG AA).",
                notes: { 1: "Заголовок.", 2: "Кроки.", 3: "Факт із числом.", 5: "Критерій." },
                hint: "Скільки вимагає AA для звичайного тексту?",
                explanation: ["AA: 4.5:1 для звичайного тексту, 3:1 — для великого."],
                refs: [R.contrast]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Playwright", lang: "ts",
                prompt: "Напиши a11y-тест для сторінки оформлення замовлення.",
                code: [
                    "test('checkout a11y', async ({ page }) => {",
                    "  await page.goto('/checkout');",
                    "  const results = await new AxeBuilder({ page }).analyze();",
                    "  console.log(results.violations.length);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Немає assertion — тест ніколи не падає", real: true, why: "`expect(results.violations).toEqual([])`." },
                    { text: "Сканується лише початковий стан — без помилок форми й відкритих модалок", real: true, why: "Сканувати ключові стани." },
                    { text: "Немає `withTags` — неясно, який рівень WCAG перевіряється", real: true, why: "`withTags(['wcag2a', 'wcag2aa'])`." },
                    { text: "axe не можна запускати в Playwright", real: false, why: "Можна через @axe-core/playwright." }
                ],
                explanation: ["a11y-тест без assertion — лише лог."],
                refs: [R.pwA11y]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Семантика", lang: "ts",
                prompt: "Перевір кнопку видалення товару в кошику.",
                code: [
                    "test('remove item', async ({ page }) => {",
                    "  await page.setContent(`<div class=\"trash\" onclick=\"this.remove()\"><img src=\"trash.svg\"></div>`);",
                    "  await page.locator('.trash').click();",
                    "  await expect(page.locator('.trash')).toHaveCount(0);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Кнопка — `div` без ролі й фокусу: недоступна з клавіатури", real: true, why: "`<button type=\"button\">`." },
                    { text: "Немає доступної назви: картинка без alt, немає aria-label", real: true, why: "`aria-label=\"Видалити товар\"`." },
                    { text: "Тест використовує CSS-клас і тому не помічає проблем доступності", real: true, why: "`getByRole('button', { name: 'Видалити товар' })`." },
                    { text: "`setContent` не можна використовувати в тестах", real: false, why: "Можна, наприклад для компонентних перевірок." }
                ],
                explanation: ["Локатори за ролями ловлять a11y-баги як побічний ефект."],
                refs: [R.ariaFirstRule]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Клавіатура", lang: "ts",
                prompt: "Перевір модальне вікно підтвердження з клавіатури.",
                code: [
                    "test('confirm dialog keyboard', async ({ page }) => {",
                    "  await page.getByRole('button', { name: 'Видалити акаунт' }).click();",
                    "  await page.keyboard.press('Escape');",
                    "  await page.waitForTimeout(1000);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Немає перевірки, що діалог закрився", real: true, why: "`await expect(page.getByRole('dialog')).toBeHidden()`." },
                    { text: "Немає перевірки, що фокус повернувся на кнопку-тригер", real: true, why: "`toBeFocused()` для кнопки." },
                    { text: "Відкриття мишкою (`click`), а не з клавіатури", real: true, why: "`focus()` + `press('Enter')`." },
                    { text: "`waitForTimeout` замість очікування стану", real: true, why: "Web-first assertions." },
                    { text: "Клавішу Escape не можна натиснути в Playwright", real: false, why: "Можна: `keyboard.press('Escape')`." }
                ],
                explanation: ["Клавіатурний тест має бути клавіатурним від початку до кінця."],
                refs: [R.apg]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "axe", lang: "ts",
                prompt: "Зроби a11y-тести зеленими, бо вони блокують реліз.",
                code: [
                    "const results = await new AxeBuilder({ page })",
                    "  .disableRules(['color-contrast', 'label', 'button-name', 'image-alt'])",
                    "  .exclude('main')",
                    "  .analyze();",
                    "expect(results.violations).toEqual([]);"
                ].join("\n"),
                issues: [
                    { text: "Вимкнено ключові правила — тест більше нічого суттєвого не перевіряє", real: true, why: "Виправляти порушення або точково виключати з тікетом." },
                    { text: "`exclude('main')` прибирає весь основний контент", real: true, why: "Виключати конкретні відомі елементи." },
                    { text: "Рішення «зелений будь-якою ціною» замість розмови про ризики", real: true, why: "Показати вплив і пріоритети." },
                    { text: "`violations` — неправильна назва властивості", real: false, why: "Правильна." }
                ],
                explanation: ["Зелений тест, що нічого не перевіряє, — гірше за червоний."],
                refs: [R.pwA11y]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Процес", lang: "yaml",
                prompt: "Додай a11y-перевірки в CI.",
                code: [
                    "jobs:",
                    "  a11y:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npx playwright test tests/a11y --grep @home",
                    "        continue-on-error: true"
                ].join("\n"),
                issues: [
                    { text: "`continue-on-error: true` — порушення нічого не блокують", real: true, why: "Крок має падати на нових порушеннях." },
                    { text: "Перевіряється лише головна сторінка", real: true, why: "Ключові сценарії: логін, кошик, оплата." },
                    { text: "Немає звіту з порушеннями як артефакту", real: true, why: "`actions/upload-artifact` з HTML-звітом." },
                    { text: "a11y-тести не можна запускати в GitHub Actions", real: false, why: "Можна, як і будь-які Playwright-тести." }
                ],
                explanation: ["a11y у CI — як інші тести: падає, має звіт, покриває головне."],
                refs: [R.pwA11y]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Процес",
                task: "Розстав кроки швидкого a11y-аудиту сторінки.",
                steps: [
                    "запустити axe чи Lighthouse",
                    "пройти сценарій лише клавіатурою",
                    "перевірити видимий фокус і порядок",
                    "перевірити контраст, alt і назви кнопок",
                    "пройти головний сценарій зі скрінрідером",
                    "оформити баги з критеріями WCAG"
                ],
                hint: "Автоматика → клавіатура → фокус → контент → скрінрідер → репорт.",
                explanation: ["Автоматика першою відсіює типове, людина — решту."],
                refs: [R.wcagQuickRef]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Клавіатура",
                task: "Розстав кроки клавіатурної перевірки модального вікна.",
                steps: [
                    "дійти Tab до кнопки, що відкриває модалку",
                    "натиснути Enter і перевірити, що фокус у модалці",
                    "пройти Tab по колу й переконатися, що фокус не виходить назовні",
                    "натиснути Esc",
                    "перевірити, що модалка закрилася, а фокус на кнопці-тригері"
                ],
                hint: "Дійти → відкрити → цикл фокусу → Esc → повернення фокусу.",
                explanation: ["Патерн Dialog (Modal) з ARIA Authoring Practices."],
                refs: [R.apg]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "WCAG",
                front: "WCAG: рівні й принципи.",
                back: ["WCAG 2.2, рівні A, AA (найчастіше вимагають), AAA. Принципи POUR: Perceivable, Operable, Understandable, Robust."],
                keyPoints: ["AA", "POUR"],
                refs: [R.wcag22]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "WCAG",
                front: "Контраст і розмір цілей.",
                back: ["Звичайний текст ≥ 4.5:1, великий текст і елементи інтерфейсу ≥ 3:1 (AA). Ціль натискання ≥ 24×24 CSS px (WCAG 2.2 AA)."],
                keyPoints: ["4.5:1", "3:1", "24×24"],
                refs: [R.contrast, R.targetSize]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Клавіатура",
                front: "Клавіатурна перевірка.",
                back: ["Tab/Shift+Tab, Enter, Space, Esc, стрілки. Усе доступне, порядок логічний, фокус видимий, немає пасток, модалки ловлять і повертають фокус."],
                keyPoints: ["усе з клавіатури", "видимий фокус", "без пасток"],
                refs: [R.apg]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Семантика",
                front: "Перше правило ARIA.",
                back: ["Є нативний елемент (`button`, `a`, `label`) — використовуй його. `div role=\"button\"` вимагає ще tabindex і обробки клавіш."],
                keyPoints: ["native HTML першим", "ARIA — коли немає нативного"],
                refs: [R.ariaFirstRule]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Семантика",
                front: "Accessible name.",
                back: ["Що прочитає скрінрідер: текст кнопки, `<label>`, aria-label, aria-labelledby, alt. Кнопки-іконки без назви — типовий баг."],
                keyPoints: ["label", "aria-label", "alt"],
                refs: [R.accname]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Зображення",
                front: "Alt-текст.",
                back: ["Інформативна картинка — змістовний alt (що на ній важливого). Декоративна — alt=\"\". Без alt скрінрідер може прочитати назву файлу."],
                keyPoints: ["змістовний", "alt=\"\" для декору"],
                refs: [R.wcagQuickRef]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Динаміка",
                front: "Динамічні повідомлення.",
                back: ["«Збережено», помилки, лічильники — у live region: role=\"status\" (ввічливо) чи role=\"alert\" (одразу), або aria-live."],
                keyPoints: ["status", "alert", "aria-live"],
                refs: [R.apg]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Playwright",
                front: "a11y-assertions у Playwright.",
                back: ["getByRole з name, toHaveAccessibleName, toHaveAccessibleDescription, toHaveRole, toMatchAriaSnapshot."],
                keyPoints: ["getByRole", "toHaveAccessibleName", "toMatchAriaSnapshot"],
                refs: [R.pwAssertions, R.pwAriaSnapshots]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "axe",
                front: "axe у Playwright.",
                back: ["new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa']).analyze() → violations. include/exclude для області; disableRules — лише з причиною. Сканувати ключові стани."],
                keyPoints: ["withTags", "violations", "include/exclude"],
                refs: [R.pwA11y]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Інструменти",
                front: "Межі автоматики.",
                back: ["Сканери ловлять лише частину проблем. Порядок фокусу, якість alt, зрозумілість текстів і сценарій зі скрінрідером (NVDA, VoiceOver, TalkBack) перевіряє людина."],
                keyPoints: ["лише частина", "ручна перевірка", "скрінрідер"],
                refs: [R.pwA11y]
            }
        ]
    });
})();
