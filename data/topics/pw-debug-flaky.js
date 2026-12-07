/**
 * Topic: debugging Playwright tests and flaky tests — trace viewer, UI mode, --debug and the
 * Inspector, page.pause, actionability and strictness, retrying vs one-shot assertions,
 * expect.poll / toPass, page.clock, common causes of flakiness and anti-patterns.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        trace: { title: "Playwright: Trace viewer", url: `${PW}/trace-viewer` },
        debug: { title: "Playwright: Debugging tests", url: `${PW}/debug` },
        uiMode: { title: "Playwright: UI mode", url: `${PW}/test-ui-mode` },
        actionability: { title: "Playwright: Auto-waiting (actionability)", url: `${PW}/actionability` },
        assertions: { title: "Playwright: Assertions", url: `${PW}/test-assertions` },
        locators: { title: "Playwright: Locators (strictness)", url: `${PW}/locators#strictness` },
        clock: { title: "Playwright: Clock", url: `${PW}/clock` },
        bestPractices: { title: "Playwright: Best practices", url: `${PW}/best-practices` },
        retries: { title: "Playwright: Retries", url: `${PW}/test-retries` },
        codegen: { title: "Playwright: Test generator", url: `${PW}/codegen` },
        cli: { title: "Playwright: Command line", url: `${PW}/test-cli` },
        emulation: { title: "Playwright: Emulation", url: `${PW}/emulation` }
    };

    QS.registerTopic({
        id: "pw-debug-flaky",
        sources: [R.trace, R.debug, R.actionability, R.bestPractices],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Flaky-тест — як пожежна сигналізація, що спрацьовує від підгорілого тосту: після кількох хибних тривог її перестають слухати. Тести, що падають випадково, привчають команду ігнорувати червоний статус.",
            qa: "уміння знайти причину flaky — одна з найцінніших навичок QA Automation: це різниця між набором, якому довіряють, і набором, який вимикають."
        },
        intro: [
            {
                title: "Trace viewer",
                blocks: [
                    { simple: "Trace — як запис відеореєстратора для кожного кроку тесту: DOM, мережа й консоль у момент дії. Не треба відтворювати аварію — можна перемотати й подивитися." },
                    "Trace — запис тесту: кожна дія з DOM-знімками **до** і **після**, мережа, консоль, помилки, call log (що Playwright чекав і чому) і рядок коду.",
                    { list: [
                        "увімкнути: `trace: 'on-first-retry'` у конфігу або `--trace on` для разового запуску;",
                        "відкрити: `npx playwright show-trace trace.zip`, з HTML-звіту чи на trace.playwright.dev (файл не залишає браузер);",
                        "на знімку можна відкрити DevTools і перевірити локатор на тому самому DOM."
                    ] },
                    "Падіння на CI розбирають з trace, а не перезапуском «а раптом пройде»."
                ]
            },
            {
                title: "Інструменти дебагу",
                blocks: [
                    { list: [
                        "`npx playwright test --ui` — UI mode: watch, time travel по кроках, підбір локатора;",
                        "`npx playwright test --debug` — Inspector: браузер з вікном, крок за кроком, timeout вимкнено;",
                        "`await page.pause()` — зупинка в потрібному місці тесту (у headed-режимі);",
                        "`--headed`, `launchOptions: { slowMo: 500 }` — бачити, що відбувається;",
                        "`npx playwright codegen <url>` — записати дії й отримати локатори;",
                        "`test.step('…', async () => ...)` — читабельні кроки у звіті й trace."
                    ] },
                    "Забуті `page.pause()` і `test.only` — типові залишки дебагу. `forbidOnly` ловить друге на CI, перше шукай на рев'ю."
                ]
            },
            {
                title: "Auto-waiting і strictness",
                blocks: [
                    "Перед дією Playwright чекає **actionability**: елемент видимий, стабільний (не анімується), отримує події (не перекритий), enabled, для `fill` — editable.",
                    "**Strictness**: дія над локатором, що знайшов кілька елементів, — помилка `strict mode violation`. Це не flaky, а неточний локатор: уточни роль, назву, `filter` чи контейнер.",
                    "`{ force: true }` пропускає перевірки actionability. Якщо без нього не клікається — часто це справжній баг (оверлей перекриває кнопку), а не проблема тесту."
                ]
            },
            {
                title: "Перевірки, що чекають, і ті, що ні",
                blocks: [
                    { code: "// one-shot: reads once, no retry -> flaky\nexpect(await page.getByText('Збережено').isVisible()).toBe(true);\nexpect(await page.getByTestId('total').textContent()).toBe('42');\n\n// web-first: retries until true or timeout\nawait expect(page.getByText('Збережено')).toBeVisible();\nawait expect(page.getByTestId('total')).toHaveText('42');" },
                    "Для значень не з DOM — `expect.poll`; для блоку з кількох кроків — `toPass`:",
                    { code: "await expect.poll(async () => {\n  const res = await request.get('/api/orders/1');\n  return (await res.json()).status;\n}).toBe('shipped');\n\nawait expect(async () => {\n  await page.getByRole('button', { name: 'Оновити' }).click();\n  await expect(page.getByTestId('status')).toHaveText('Готово', { timeout: 1000 });\n}).toPass({ timeout: 15_000 });" }
                ]
            },
            {
                title: "Причини flaky-тестів",
                blocks: [
                    { simple: "Більшість flaky — це перегони: тест і застосунок біжать наввипередки, і результат залежить від того, хто прибіжить першим. Лікують не паузою, а очікуванням на конкретну подію." },
                    { list: [
                        "**очікування**: one-shot перевірки, `waitForTimeout`, `waitForResponse` після кліку;",
                        "**дані**: спільний користувач чи запис між паралельними тестами, залишки минулих запусків, фіксовані email;",
                        "**порядок**: тест працює лише після іншого (спільна змінна, стан БД);",
                        "**час**: «сьогодні», часові пояси, кінець місяця — `page.clock` і `timezoneId`;",
                        "**середовище**: повільний CI, сторонні сервіси й аналітика, анімації (`reducedMotion: 'reduce'`);",
                        "**продукт**: справжня гонка в застосунку — це баг, а не flaky-тест."
                    ] },
                    "Відтворити: `--repeat-each=20`, більше `--workers`, `--headed` з `slowMo` — або навпаки, повільна машина (CPU throttling)."
                ]
            },
            {
                title: "Час під контролем: page.clock",
                blocks: [
                    { simple: "`page.clock` — як зупинити годинник у кімнаті: тест про «сьогодні» не зламається опівночі й не залежатиме від часового поясу раннера." },
                    "Тест «показує знижку в п'ятницю» чи «сесія закінчується через 30 хвилин» не має залежати від реального годинника.",
                    { code: "await page.clock.install({ time: new Date('2026-03-27T09:00:00') });\nawait page.goto('/shop');\nawait expect(page.getByText('Знижка п\\'ятниці')).toBeVisible();\n\nawait page.clock.fastForward('30:00');  // 30 minutes later\nawait expect(page.getByText('Сесію завершено')).toBeVisible();" },
                    "`install` — до `goto`, щоб сторінка з самого початку бачила підмінений час. `setFixedTime` — зупинити час на значенні."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Trace viewer",
                scenario: "Тест упав на CI, локально проходить. У артефактах є `trace.zip`.",
                question: "Що з нього найкорисніше для розбору?",
                options: [
                    { text: "Лише фінальний скріншот", why: "Фінальний скріншот показує результат, але не шлях до нього." },
                    { text: "Нічого: trace корисний лише локально", why: "Навпаки: trace і створений для падінь, які локально не відтворюються." },
                    { text: "Тривалість тесту", why: "Корисно, але це найменше з того, що є в trace." },
                    { text: "Знімки DOM до й після кожної дії, мережа, консоль і call log з тим, що Playwright чекав", why: "Так: видно, яким був DOM у момент падіння й чого не дочекалися." }
                ],
                answer: 3,
                explanation: ["Відкрити: `npx playwright show-trace trace.zip` або перетягнути на trace.playwright.dev."],
                refs: [R.trace]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "One-shot перевірки",
                question: "Чому `expect(await locator.isVisible()).toBe(true)` — джерело flaky-тестів?",
                options: [
                    { text: "`isVisible` застарів і буде видалений", why: "Не застарів; він просто для іншого — умов, а не перевірок." },
                    { text: "`isVisible()` перевіряє один раз і не чекає: якщо елемент з'явиться за 100 мс, тест уже впав", why: "Так: `await expect(locator).toBeVisible()` повторює перевірку до timeout." },
                    { text: "`toBe(true)` не працює з boolean", why: "Працює; проблема в тому, що значення прочитане один раз." },
                    { text: "Він не бачить елементи в iframe", why: "З iframe працюють через `frameLocator`; до питання не стосується." }
                ],
                answer: 1,
                explanation: ["Те саме з `textContent()`, `getAttribute()`, `count()` + `toBe`. Для перевірок — web-first матчери: `toHaveText`, `toHaveAttribute`, `toHaveCount`."],
                refs: [R.assertions, R.bestPractices]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Strictness",
                scenario: "`await page.getByRole('button', { name: 'Видалити' }).click()` падає зі `strict mode violation: resolved to 3 elements`.",
                question: "Що це означає і як виправити?",
                options: [
                    { text: "Локатор знайшов три кнопки; треба уточнити, яку саме — наприклад, рядок через `filter`", why: "Так: Playwright не вгадує, яку з трьох кнопок натиснути." },
                    { text: "Тест flaky; допоможуть retries", why: "Це детермінована помилка: падатиме щоразу." },
                    { text: "Додати `.first()` — і проблема зникне", why: "Зникне помилка, але тест може натиснути не ту кнопку. `first()` — лише коли порядок справді важливий." },
                    { text: "Додати `{ force: true }`", why: "`force` пропускає actionability, а не strictness." }
                ],
                answer: 0,
                explanation: [{ code: "await page.getByRole('row').filter({ hasText: 'Чай' })\n  .getByRole('button', { name: 'Видалити' }).click();" }],
                refs: [R.locators]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Інструменти",
                question: "Як пройти тест крок за кроком з відкритим браузером?",
                options: [
                    { text: "`npx playwright test --trace on`", why: "Запише trace, але не зупинить тест." },
                    { text: "`npx playwright test --reporter=list`", why: "Змінить вигляд виводу, не більше." },
                    { text: "`npx playwright test --debug`", why: "Так: Inspector, headed-браузер, кроки по одному, timeout вимкнено." },
                    { text: "`npx playwright test --repeat-each=1`", why: "Це кількість повторів, а не дебаг." }
                ],
                answer: 2,
                explanation: ["Або `--ui` — UI mode з time travel. Зупинитися в конкретному місці — `await page.pause()`."],
                refs: [R.debug, R.uiMode]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "force: true",
                scenario: "Клік по «Оформити» падає: `<div class=\"cookie-banner\"> intercepts pointer events`. Колега пропонує `click({ force: true })`.",
                question: "Що краще?",
                options: [
                    { text: "`force: true` — тест же не про банер", why: "Користувач не може натиснути кнопку під банером, а тест «зможе». Так ховаються справжні баги." },
                    { text: "Додати `waitForTimeout(3000)`, поки банер зникне", why: "Банер сам не зникне, а пауза зробить тест повільним." },
                    { text: "Закрити банер, як зробив би користувач (або прийняти cookies через storageState чи fixture), і клікнути без force", why: "Так: тест іде шляхом користувача, а перевірки actionability лишаються." },
                    { text: "Перевести тест у serial", why: "Банер не пов'язаний з паралельністю." }
                ],
                answer: 2,
                explanation: ["Якщо банер перекриває кнопку навіть після закриття — це баг верстки, і тест правильно падає."],
                refs: [R.actionability]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "expect.poll",
                scenario: "Після оформлення замовлення бекенд асинхронно змінює статус на `shipped` за 2–10 секунд. Треба перевірити це через API.",
                question: "Як чекати правильно?",
                options: [
                    { text: "`expect.poll(async () => (await (await request.get(url)).json()).status, { timeout: 15_000 }).toBe('shipped')`", why: "Так: функція повторюється, поки результат не збігся або не вийшов timeout." },
                    { text: "`await page.waitForTimeout(10_000)` і один запит", why: "Завжди 10 секунд, і все одно впаде, якщо бекенд затримався на 11." },
                    { text: "Цикл `while` без обмеження", why: "Без timeout тест може крутитися вічно." },
                    { text: "`await expect(res).toBeOK()`", why: "Перевіряє статус HTTP, а не поле в тілі, і не повторює запит." }
                ],
                answer: 0,
                explanation: ["`expect.poll` — для будь-якого значення не з DOM: API, БД, файл. Для кількох кроків разом — `expect(async () => {...}).toPass()`."],
                refs: [R.assertions]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Причини flaky",
                scenario: "Тест проходить сам по собі, але падає, коли запускається весь файл з `fullyParallel: true`.",
                question: "Найімовірніша причина?",
                options: [
                    { text: "Повільний комп'ютер", why: "Тоді падав би й сам по собі, хоч і рідше." },
                    { text: "Баг у Playwright", why: "Можливо, але це остання гіпотеза, а не перша." },
                    { text: "Замалий timeout", why: "Timeout не залежить від того, чи йдуть інші тести." },
                    { text: "Спільні дані: паралельні тести змінюють того самого користувача чи запис", why: "Так: окремо — даних ніхто не чіпає, разом — конфлікт." }
                ],
                answer: 3,
                explanation: ["Ліки — унікальні дані на тест чи воркер через fixtures, а не `workers: 1` чи serial."],
                refs: [R.bestPractices]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "waitForTimeout",
                question: "Чому `await page.waitForTimeout(2000)` — антипатерн?",
                options: [
                    { text: "Він кидає помилку в Chromium", why: "Працює всюди; проблема в іншому." },
                    { text: "Пауза або замала (на повільному CI — падіння), або марна (тест завжди чекає 2 с)", why: "Так: краще чекати конкретного стану через web-first assertion." },
                    { text: "Він блокує інші воркери", why: "Воркери незалежні; блокується лише цей тест." },
                    { text: "Його не можна використовувати разом з `expect`", why: "Можна, але сенсу немає." }
                ],
                answer: 1,
                explanation: ["Сто тестів × 2 с = понад 3 хвилини чистого очікування, і кожен усе одно може впасти."],
                refs: [R.bestPractices]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "page.clock",
                scenario: "Тест перевіряє банер «Знижка п'ятниці» і падає щодня, крім п'ятниць.",
                question: "Як зробити його стабільним?",
                options: [
                    { text: "Встановити час до `goto`: `page.clock.install({ time: new Date('2026-03-27T09:00:00') })` — це п'ятниця", why: "Так: сторінка бачить підмінений годинник з першого ж скрипта." },
                    { text: "Запускати тест лише по п'ятницях", why: "Тоді шість днів з семи баг ніхто не помітить." },
                    { text: "Позначити `test.fixme`", why: "Це вимикає тест, а не робить його стабільним." },
                    { text: "Змінити дату на CI-машині", why: "Впливає на все інше на машині й не працює локально." }
                ],
                answer: 0,
                explanation: ["Корисне ще й для часових поясів: `use: { timezoneId: 'Europe/Kyiv' }`."],
                refs: [R.clock, R.emulation]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "test.step",
                question: "Навіщо загортати частини тесту в `test.step('…', async () => ...)`?",
                options: [
                    { text: "Щоб кроки йшли паралельно", why: "Кроки йдуть по черзі, як і решта тесту." },
                    { text: "Щоб кожен крок мав окремий retry", why: "Retry — для всього тесту, а не кроку." },
                    { text: "Щоб звіт і trace показували зрозумілі кроки («Додати товар», «Оплатити») і було видно, на якому впало", why: "Так: падіння читається як сценарій, а не як рядок 147." },
                    { text: "Щоб пропускати впалі кроки", why: "Упалий крок валить тест, як і без `step`." }
                ],
                answer: 2,
                explanation: ["Особливо корисно в методах Page Object: `async login() { await test.step('Login', async () => {...}) }`."],
                refs: [R.debug]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Справжня гонка",
                scenario: "Trace показує: клік «Додати в кошик» спрацював, запит пішов, але лічильник кошика інколи не оновлюється, і після перезавантаження сторінки там правильне число.",
                question: "Що це найімовірніше?",
                options: [
                    { text: "Flaky-тест: збільшити timeout перевірки", why: "Лічильник не оновлюється взагалі, а не повільно: timeout не допоможе." },
                    { text: "Баг продукту: UI іноді не оновлює стан після успішного запиту — завести баг-репорт з trace", why: "Так: тест «нестабільний», бо продукт нестабільний. Це знахідка, а не шум." },
                    { text: "Неточний локатор", why: "Локатор знаходить лічильник; неправильне значення в самому UI." },
                    { text: "Треба замокати запит", why: "Мок сховає саме той баг, який тест знайшов." }
                ],
                answer: 1,
                explanation: ["Не кожен flaky-тест — проблема тесту. Trace — готовий доказ для баг-репорту."],
                refs: [R.trace]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "networkidle",
                question: "Чому `await page.waitForLoadState('networkidle')` не рекомендують для очікування стану сторінки?",
                options: [
                    { text: "Він працює лише у Firefox", why: "Працює всюди; проблема не в браузері." },
                    { text: "Він чекає завантаження шрифтів", why: "Він чекає тиші в мережі, а не шрифтів окремо." },
                    { text: "Він завжди повертається одразу", why: "Ні: він чекає 500 мс без мережевих запитів." },
                    { text: "Тиша в мережі не означає, що UI готовий, а polling, аналітика чи websockets можуть не дати їй настати", why: "Так: краще чекати конкретного елемента через web-first assertion." }
                ],
                answer: 3,
                explanation: ["Документація Playwright прямо позначає `networkidle` як «discouraged» для тестування."],
                refs: [R.bestPractices]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Відтворення flaky",
                question: "Як найпростіше відтворити рідкісне падіння локально?",
                options: [
                    { text: "`npx playwright test cart.spec.ts --repeat-each=30 --workers=4`", why: "Так: багато повторів і паралельне навантаження частіше відтворюють гонки й конфлікти даних." },
                    { text: "Запустити один раз з `--headed`", why: "Рідкісне падіння з одного запуску майже не відтворюється." },
                    { text: "Додати `retries: 10`", why: "Повтори ховають падіння, а не відтворюють." },
                    { text: "Видалити `node_modules` і встановити заново", why: "Залежності рідко причина рідкісного падіння." }
                ],
                answer: 0,
                explanation: ["Ще варіанти: емуляція повільного CPU, `slowMo`, запуск на тій самій ОС, що CI (Docker-образ Playwright)."],
                refs: [R.cli, R.retries]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Анімації",
                scenario: "Скріншоти й кліки інколи ловлять модалку посеред анімації появи.",
                question: "Що допоможе найкраще?",
                options: [
                    { text: "`waitForTimeout(500)` після відкриття модалки", why: "Пауза під конкретну тривалість анімації зламається, щойно її змінять." },
                    { text: "`use: { reducedMotion: 'reduce' }`, якщо застосунок поважає `prefers-reduced-motion`; кліки й так чекають стабільності елемента", why: "Так: анімації вимикаються, а actionability вже чекає, поки елемент перестане рухатися." },
                    { text: "`click({ force: true })`", why: "Пропустить перевірку стабільності — і клікне повз." },
                    { text: "`retries: 3`", why: "Ховає проблему, а не прибирає її." }
                ],
                answer: 1,
                explanation: ["`toHaveScreenshot` за замовчуванням зупиняє CSS-анімації (`animations: 'disabled'`)."],
                refs: [R.emulation, R.actionability]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Web-first", lang: "ts",
                context: "Перевір, що повідомлення «Збережено» з'явилося. Перевірка має чекати.",
                task: "Допиши рядок.",
                code: "const toast = page.getByText('Збережено');\n{{blank}};",
                accept: ["await expect(toast).toBeVisible()"],
                mistakes: [
                    { match: "isVisible", example: "expect(await toast.isVisible()).toBe(true)", say: "`isVisible()` перевіряє один раз. Потрібна перевірка, що повторюється до timeout." },
                    { match: "^expect\\(toast\\)", example: "expect(toast).toBeVisible()", say: "Web-first матчер асинхронний: без `await` тест не дочекається перевірки." }
                ],
                hint: "Web-first матчер видимості.",
                explanation: ["`await expect(toast).toBeVisible()` — повторює до 5 с."],
                refs: [R.assertions]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Web-first", lang: "ts",
                context: "Перевір, що сума в `total` — `'42'`. Перевірка має чекати оновлення.",
                task: "Допиши рядок.",
                code: "const total = page.getByTestId('total');\n{{blank}};",
                accept: ["await expect(total).toHaveText('42')"],
                mistakes: [{ match: "textContent", example: "expect(await total.textContent()).toBe('42')", say: "`textContent()` читає один раз: якщо сума оновиться за мить, тест уже впав." }],
                hint: "toHave…",
                explanation: ["`await expect(total).toHaveText('42')` — чекає, поки текст стане `42`."],
                refs: [R.assertions]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Trace", lang: "bash",
                context: "Відкрий trace з файлу `trace.zip`.",
                task: "Допиши команду.",
                code: "npx playwright {{blank}}",
                accept: ["show-trace trace.zip"],
                mistakes: [{ match: "show-report", example: "show-report trace.zip", say: "`show-report` відкриває HTML-звіт. Для trace — інша команда." }],
                hint: "show-…",
                explanation: ["`npx playwright show-trace trace.zip`. З HTML-звіту trace теж відкривається кліком."],
                refs: [R.trace]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Інструменти", lang: "bash",
                context: "Запусти тести в UI mode з time travel і watch.",
                task: "Допиши прапорець.",
                code: "npx playwright test {{blank}}",
                accept: ["--ui"],
                mistakes: [{ match: "^--debug$", example: "--debug", say: "`--debug` відкриває Inspector для покрокового запуску. UI mode — інший прапорець." }],
                hint: "Дві літери.",
                explanation: ["`--ui` — UI mode. Для покрокового дебагу — `--debug`."],
                refs: [R.uiMode]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Інструменти", lang: "ts",
                context: "Зупини тест у цьому місці, щоб подивитися на сторінку й поекспериментувати з локаторами.",
                task: "Допиши рядок.",
                code: "await page.goto('/checkout');\n{{blank}};\nawait page.getByRole('button', { name: 'Оплатити' }).click();",
                accept: ["await page.pause()"],
                hint: "Метод сторінки «пауза».",
                explanation: ["`await page.pause()` відкриває Inspector. Не забудь прибрати перед комітом."],
                refs: [R.debug]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "expect.poll", lang: "ts",
                context: "Функція `getStatus()` повертає проміс зі статусом замовлення з API. Чекай, поки він стане `'shipped'`.",
                task: "Допиши перевірку.",
                code: "{{blank}}.toBe('shipped');",
                accept: ["await expect.poll(getStatus)", "await expect.poll(() => getStatus())", "await expect.poll(async () => getStatus())", "await expect.poll(async () => await getStatus())"],
                mistakes: [{ match: "^await expect\\(await getStatus", example: "await expect(await getStatus())", say: "Так статус прочитається один раз. Щоб повторювати запит — `expect.poll` з функцією." }],
                hint: "`expect.poll(функція)`",
                explanation: ["`await expect.poll(getStatus).toBe('shipped')` — функція викликається знову, поки результат не збігся."],
                refs: [R.assertions]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "toPass", lang: "ts",
                context: "Блок «клікнути Оновити → перевірити статус» треба повторювати до 15 секунд.",
                task: "Допиши виклик після блоку.",
                code: "await expect(async () => {\n  await page.getByRole('button', { name: 'Оновити' }).click();\n  await expect(page.getByTestId('status')).toHaveText('Готово', { timeout: 1000 });\n}){{blank}};",
                accept: [".toPass({ timeout: 15_000 })", ".toPass({ timeout: 15000 })"],
                hint: "`.toPass({ timeout })`",
                explanation: ["`toPass` повторює весь блок, поки він не пройде без помилок або не вийде timeout."],
                refs: [R.assertions]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "page.clock", lang: "ts",
                context: "Сторінка має з самого початку «думати», що зараз `2026-03-27 09:00`.",
                task: "Допиши рядок перед `goto`.",
                code: "{{blank}};\nawait page.goto('/shop');",
                accept: ["await page.clock.install({ time: new Date('2026-03-27T09:00:00') })", "await page.clock.setFixedTime(new Date('2026-03-27T09:00:00'))"],
                hint: "`page.clock.install({ time })`",
                explanation: ["`page.clock.install({ time })` — час іде далі від цієї точки; `setFixedTime` — зупинений."],
                refs: [R.clock]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Strictness", lang: "ts",
                context: "Кнопок «Видалити» три — по одній у кожному рядку. Потрібна та, що в рядку з текстом `Чай`.",
                task: "Допиши фільтр рядка.",
                code: "await page.getByRole('row').{{blank}}.getByRole('button', { name: 'Видалити' }).click();",
                accept: ["filter({ hasText: 'Чай' })"],
                mistakes: [{ match: "first\\(", example: "first()", say: "`first()` прибере помилку, але може натиснути «Видалити» не в тому рядку." }],
                hint: "`filter({ hasText })`",
                explanation: ["`filter({ hasText: 'Чай' })` — локатор однозначний, тест натисне саме ту кнопку."],
                refs: [R.locators]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "test.step", lang: "ts",
                context: "Загорни дії оплати в крок із назвою `Pay by card`, щоб він був видний у звіті.",
                task: "Допиши перший рядок.",
                code: "{{blank}} {\n  await page.getByLabel('Номер картки').fill('4242424242424242');\n  await page.getByRole('button', { name: 'Оплатити' }).click();\n});",
                accept: ["await test.step('Pay by card', async () =>"],
                hint: "`await test.step(назва, async () => ...)`",
                explanation: ["`test.step` дає назву кроку у звіті й trace."],
                refs: [R.debug]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Анімації", lang: "ts",
                context: "Вимкни анімації для всіх тестів через емуляцію `prefers-reduced-motion`.",
                task: "Допиши опцію в `use`.",
                code: "export default defineConfig({\n  use: {\n    {{blank}},\n  },\n});",
                accept: ["reducedMotion: 'reduce'"],
                hint: "reducedMotion",
                explanation: ["`reducedMotion: 'reduce'` — працює, якщо CSS застосунку поважає `prefers-reduced-motion`."],
                refs: [R.emulation]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Codegen", lang: "bash",
                context: "Запиши дії на сторінці `http://localhost:3000` і отримай згенерований код з локаторами.",
                task: "Допиши команду.",
                code: "npx playwright {{blank}}",
                accept: ["codegen http://localhost:3000"],
                hint: "code…",
                explanation: ["`npx playwright codegen <url>` — записує дії. Код варто переглянути: локатори й перевірки часто треба доробити."],
                refs: [R.codegen]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "One-shot перевірка", lang: "ts",
                context: "Тест інколи падає: «expected 3, received 2», хоча на скріншоті після падіння в кошику 3 товари.",
                code: [
                    "test('adds three items', async ({ page }) => {",
                    "  await page.goto('/shop');",
                    "  for (const name of ['Чай', 'Кава', 'Какао']) await page.getByRole('button', { name: `Додати ${name}` }).click();",
                    "  expect(await page.getByTestId('cart-item').count()).toBe(3);",
                    "  await expect(page.getByTestId('cart-total')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await expect(page.getByTestId('cart-item')).toHaveCount(3);",
                notes: { 3: "Кліки чекають actionability — тут усе гаразд.", 5: "Web-first перевірка — правильно." },
                hint: "Яка перевірка рахує лише один раз?",
                explanation: ["`count()` читає кількість у мить виклику, а третій товар ще додається. `toHaveCount(3)` дочекається."],
                refs: [R.assertions]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "force", lang: "ts",
                context: "Тест зелений, але користувачі скаржаться, що кнопку «Оплатити» неможливо натиснути на мобільному.",
                code: [
                    "test('pays on mobile', async ({ page }) => {",
                    "  await page.goto('/checkout');",
                    "  await page.getByLabel('Номер картки').fill('4242424242424242');",
                    "  await page.getByRole('button', { name: 'Оплатити' }).click({ force: true });",
                    "  await expect(page.getByText('Оплачено')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await page.getByRole('button', { name: 'Оплатити' }).click();",
                notes: { 3: "Поле за підписом — правильний локатор.", 5: "Перевірка результату — правильна." },
                hint: "Що тест пропускає, а користувач — ні?",
                explanation: ["`force: true` пропускає перевірку, що кнопка не перекрита. Без нього тест упав би й показав справжній баг — щось перекриває кнопку."],
                refs: [R.actionability]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Час", lang: "ts",
                context: "Тест падає раз на місяць — останнього числа.",
                code: [
                    "test('shows the delivery date', async ({ page }) => {",
                    "  const tomorrow = new Date();",
                    "  tomorrow.setDate(tomorrow.getDate() + 1);",
                    "  await page.goto('/checkout');",
                    "  await expect(page.getByTestId('delivery')).toHaveText(`${tomorrow.getDate()}.${new Date().getMonth() + 1}`);",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  await expect(page.getByTestId('delivery')).toHaveText(`${tomorrow.getDate()}.${tomorrow.getMonth() + 1}`);",
                notes: { 3: "`setDate(+1)` коректно переходить через кінець місяця.", 4: "Перехід на сторінку — нормально." },
                hint: "Місяць якої дати потрапляє в очікування?",
                explanation: [
                    "День береться із завтра, а місяць — із сьогодні: 31.01 → очікується «1.1» замість «1.2».",
                    "Ще краще — зафіксувати час: `page.clock.install({ time: ... })` і очікувати конкретний рядок."
                ],
                refs: [R.clock]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Тестові дані", lang: "ts",
                context: "Тест пройшов один раз після розгортання стенду, а далі падає щоразу: «Цей email уже зареєстровано».",
                code: [
                    "test('registers a user', async ({ page }) => {",
                    "  await page.goto('/register');",
                    "  await page.getByLabel('Email').fill('new-user@example.com');",
                    "  await page.getByLabel('Пароль').fill(process.env.TEST_PASSWORD!);",
                    "  await page.getByRole('button', { name: 'Зареєструватися' }).click();",
                    "  await expect(page.getByText('Вітаємо')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  await page.getByLabel('Email').fill(`user-${Date.now()}@example.com`);",
                notes: { 4: "Пароль зі змінної оточення — правильно.", 6: "Web-first перевірка — правильно." },
                hint: "Що в цьому тесті однакове при кожному запуску?",
                explanation: ["Фіксований email можна зареєструвати лише раз. Унікальні дані на кожен запуск (і видалення користувача після тесту через fixture) роблять тест повторюваним — і безпечним для паралельного запуску."],
                refs: [R.bestPractices]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Flaky-фікс", lang: "ts",
                prompt: "Тест на пошук інколи падає. Зроби його стабільним.",
                code: [
                    "test('search finds tea', async ({ page }) => {",
                    "  await page.goto('/shop');",
                    "  await page.getByRole('searchbox').fill('чай');",
                    "  await page.waitForTimeout(3000);",
                    "  const items = await page.getByRole('listitem').allTextContents();",
                    "  expect(items.length).toBeGreaterThan(0);",
                    "  expect(items.every(t => t.toLowerCase().includes('чай'))).toBe(true);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Пауза `waitForTimeout(3000)` замість очікування результатів", real: true, why: "Пошук може тривати 4 секунди — і тест знову впаде; а коли 200 мс — марно чекає." },
                    { text: "`allTextContents()` читає список один раз: можуть потрапити старі результати", real: true, why: "Краще `await expect(page.getByRole('listitem')).not.toHaveCount(0)` і `toContainText` по елементах." },
                    { text: "Причину падіння не знайдено — «стабільність» додана навмання", real: true, why: "Спершу trace: що саме було на сторінці в мить падіння." },
                    { text: "`getByRole('searchbox')` не існує", real: false, why: "Існує: це роль `input[type=search]`." },
                    { text: "`fill` не викликає пошук — треба `type` по літері", real: false, why: "`fill` генерує подію `input`, на яку зазвичай реагує пошук. Посимвольне введення потрібне лише для особливих обробників клавіш." }
                ],
                explanation: [{ code: "await page.getByRole('searchbox').fill('чай');\nconst items = page.getByRole('listitem');\nawait expect(items).not.toHaveCount(0);\nfor (const item of await items.all()) await expect(item).toContainText(/чай/i);" }],
                refs: [R.bestPractices, R.assertions]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Retries", lang: "ts",
                prompt: "Тест на оформлення падає на CI раз на 10 запусків. Виправ.",
                code: [
                    "test('checkout', async ({ page }) => {",
                    "  test.info().annotations.push({ type: 'flaky', description: 'fixed with retries' });",
                    "  for (let attempt = 0; attempt < 3; attempt++) {",
                    "    try {",
                    "      await page.goto('/checkout');",
                    "      await page.getByRole('button', { name: 'Оплатити' }).click();",
                    "      await expect(page.getByText('Оплачено')).toBeVisible();",
                    "      return;",
                    "    } catch {}",
                    "  }",
                    "  throw new Error('checkout failed');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Самописні повтори всередині тесту ховають проблему, а звіт не покаже flaky", real: true, why: "Вбудовані retries хоча б позначають тест як flaky й записують trace; тут падіння зникають безслідно." },
                    { text: "Повтор може двічі оплатити замовлення", real: true, why: "Якщо перша спроба натиснула «Оплатити», а впала лише перевірка, друга створить ще одну оплату." },
                    { text: "Порожній `catch {}` губить справжню помилку", real: true, why: "У фінальному `Error` немає причини: що саме не вдалося." },
                    { text: "`test.info()` не можна викликати всередині тесту", real: false, why: "Можна: це доступ до TestInfo поточного тесту." }
                ],
                explanation: ["Правильний шлях: trace першого повтору → причина → виправлення. Анотація «fixed with retries» — чесне визнання, що нічого не виправлено."],
                refs: [R.retries, R.trace]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Перевірки", lang: "ts",
                prompt: "Напиши тест, що після збереження форми з'являється повідомлення і кнопка стає неактивною.",
                code: [
                    "test('saves the form', async ({ page }) => {",
                    "  await page.goto('/settings');",
                    "  await page.getByLabel('Email').fill('ann@example.com');",
                    "  await page.getByRole('button', { name: 'Зберегти' }).click();",
                    "  expect(await page.getByText('Збережено').isVisible()).toBeTruthy();",
                    "  expect(await page.getByRole('button', { name: 'Зберегти' }).isDisabled()).toBeTruthy();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`isVisible()` перевіряє один раз — повідомлення може ще не з'явитися", real: true, why: "`await expect(...).toBeVisible()` дочекається." },
                    { text: "`isDisabled()` теж одноразова перевірка", real: true, why: "`await expect(button).toBeDisabled()`." },
                    { text: "Не перевіряється, що email справді збережено", real: true, why: "Повідомлення — ще не доказ. Перезавантаж сторінку й перевір значення поля (`toHaveValue`) чи дані через API." },
                    { text: "`getByLabel('Email')` знайде кілька полів", real: false, why: "Знайде поле з підписом Email; якби їх було кілька, тест упав би зі strict mode violation, а не тихо." },
                    { text: "Кнопку не можна шукати двічі тим самим локатором", real: false, why: "Можна: локатор щоразу шукає наново." }
                ],
                explanation: ["Тест «майже правильний»: дії вірні, але жодна перевірка не чекає. Такий тест пройде локально й буде flaky на CI."],
                refs: [R.assertions]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Дебаг-залишки", lang: "ts",
                prompt: "Я дебажив тест кошика. Приведи його до ладу перед комітом.",
                code: [
                    "test.only('cart total', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  console.log(await page.content());",
                    "  await page.getByRole('button', { name: 'Додати Чай' }).click();",
                    "  await page.screenshot({ path: 'debug.png' });",
                    "  await expect(page.getByTestId('cart-total')).toHaveText('120 ₴');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Лишився `test.only` — інші тести файлу не запустяться", real: true, why: "Локально пропустить решту, на CI з `forbidOnly` впаде весь запуск." },
                    { text: "`console.log(await page.content())` засмічує вивід усім HTML сторінки", real: true, why: "Для дебагу є trace і Inspector; у коміті такий лог — шум." },
                    { text: "Ручний скріншот у `debug.png` у корені проєкту", real: true, why: "Файл перезаписується між тестами й потрапляє в git. Артефакти — `screenshot: 'only-on-failure'` чи `testInfo.attach`." },
                    { text: "`toHaveText('120 ₴')` не працює з символом гривні", real: false, why: "Працює: це звичайний Unicode-текст." }
                ],
                explanation: ["AI попросили «привести до ладу», а він повернув код як є. Залишки дебагу — `only`, `pause`, логи, ручні скріншоти — головне, що треба прибрати."],
                refs: [R.debug, R.trace]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "Причини flaky", lang: "ts",
                prompt: "Тест на зміну пароля падає лише при паралельному запуску. Виправ.",
                code: [
                    "test('changes the password', async ({ page }) => {",
                    "  test.setTimeout(90_000);",
                    "  await page.goto('/login');",
                    "  await page.getByLabel('Email').fill('qa@example.com');",
                    "  await page.getByLabel('Пароль').fill('Old-pass-1');",
                    "  await page.getByRole('button', { name: 'Увійти' }).click();",
                    "  await page.goto('/settings/password');",
                    "  await page.getByLabel('Новий пароль').fill('New-pass-2');",
                    "  await page.getByRole('button', { name: 'Змінити' }).click();",
                    "  await expect(page.getByText('Пароль змінено')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Збільшений timeout не має стосунку до паралельності", real: true, why: "Падіння лише при паралельному запуску вказує на дані, а не на швидкість." },
                    { text: "Спільний користувач qa@example.com: після першого запуску старий пароль уже не підходить, а паралельні тести логіняться ним же", real: true, why: "Потрібен окремий користувач на тест через fixture — створити й видалити." },
                    { text: "Пароль не повертається назад — наступний запуск упаде на логіні", real: true, why: "Тест змінює спільний стан і не прибирає за собою." },
                    { text: "`goto` одразу після кліку «Увійти» може випередити завершення логіну", real: true, why: "Перед переходом варто дочекатися ознаки входу: `await expect(page).toHaveURL(/dashboard/)`." },
                    { text: "`getByLabel('Пароль')` знайде й поле «Новий пароль»", real: false, why: "На сторінці логіну поля «Новий пароль» немає, а на сторінці зміни пароля тест шукає вже саме «Новий пароль»." }
                ],
                explanation: ["Тест змінює те, від чого залежить сам і всі інші, — класичне джерело flaky. Fixture з окремим користувачем вирішує все одразу."],
                refs: [R.bestPractices]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Trace у звіті",
                task: "Розстав кроки: від падіння на CI до знайденої причини.",
                steps: [
                    "CI-запуск: тест упав, retry записав trace",
                    "завантажити HTML-звіт з артефактів",
                    "відкрити trace впалого тесту",
                    "знайти крок, що впав, і подивитися call log",
                    "порівняти DOM-знімок з очікуванням тесту"
                ],
                hint: "Від артефакту до конкретного кроку.",
                explanation: ["Call log показує, що саме Playwright чекав: «waiting for element to be visible», «element is not enabled», «intercepts pointer events»."],
                refs: [R.trace]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Actionability",
                task: "Розстав, що Playwright перевіряє і робить під час `locator.click()`.",
                steps: [
                    "знайти рівно один елемент за локатором (strictness)",
                    "дочекатися, що елемент видимий і стабільний",
                    "дочекатися, що він enabled і отримує події (не перекритий)",
                    "прокрутити до елемента",
                    "клікнути в його центр"
                ],
                hint: "Спершу знайти, потім чекати, потім діяти.",
                explanation: ["Перевірки повторюються до timeout; call log у trace показує, на якій зупинилися. `force: true` пропускає перевірки actionability."],
                refs: [R.actionability]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Trace viewer",
                front: "Що є в trace Playwright і як його відкрити?",
                back: [
                    "Кожна дія з DOM-знімками до й після, мережа, консоль, помилки, call log і рядок коду.",
                    "`npx playwright show-trace trace.zip`, з HTML-звіту або на trace.playwright.dev. На CI — `trace: 'on-first-retry'`."
                ],
                keyPoints: ["DOM до/після", "мережа й консоль", "call log", "show-trace"],
                refs: [R.trace]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Інструменти",
                front: "--ui, --debug, page.pause(), codegen — що для чого?",
                back: [
                    { list: [
                        "`--ui` — UI mode: watch, time travel, підбір локаторів;",
                        "`--debug` — Inspector, покроковий запуск, timeout вимкнено;",
                        "`page.pause()` — зупинка в конкретному місці;",
                        "`codegen <url>` — записати дії й отримати код."
                    ] }
                ],
                keyPoints: ["--ui", "--debug", "pause", "codegen"],
                refs: [R.debug, R.uiMode, R.codegen]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Actionability",
                front: "Що Playwright перевіряє перед кліком?",
                back: [
                    "Рівно один елемент (strictness); видимий; стабільний (не анімується); enabled; отримує події (не перекритий). Для `fill` — ще editable.",
                    "`force: true` пропускає ці перевірки й може ховати справжні баги."
                ],
                keyPoints: ["strict", "visible", "stable", "enabled", "receives events"],
                refs: [R.actionability]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Web-first",
                front: "Які перевірки чекають, а які ні?",
                back: [
                    "Чекають: `await expect(locator).toBeVisible() / toHaveText() / toHaveCount() / toBeDisabled()`…",
                    "Не чекають: `expect(await locator.isVisible())`, `textContent()`, `count()`, `getAttribute()` + звичайний матчер — значення читається один раз."
                ],
                keyPoints: ["expect(locator) — чекає", "await locator.x() — ні", "toHaveCount", "toHaveText"],
                refs: [R.assertions]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "expect.poll і toPass",
                front: "Коли expect.poll, а коли toPass?",
                back: [
                    "`expect.poll(fn).toBe(x)` — повторювати функцію, що повертає значення не з DOM (API, БД).",
                    "`expect(async () => {...}).toPass()` — повторювати цілий блок дій і перевірок, поки він не пройде."
                ],
                keyPoints: ["poll — значення", "toPass — блок", "свій timeout"],
                refs: [R.assertions]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Причини flaky",
                front: "Основні причини flaky-тестів.",
                back: [
                    { list: [
                        "очікування: one-shot перевірки, паузи, гонки з `waitForResponse`;",
                        "спільні дані між паралельними тестами й запусками;",
                        "залежність від порядку тестів;",
                        "час і часові пояси;",
                        "середовище: повільний CI, сторонні сервіси, анімації;",
                        "справжні гонки в продукті."
                    ] }
                ],
                keyPoints: ["очікування", "дані", "порядок", "час", "середовище", "продукт"],
                refs: [R.bestPractices]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Strictness",
                front: "Що таке strict mode violation і як його виправляти?",
                back: [
                    "Дія над локатором, що знайшов кілька елементів. Це детермінована помилка неточного локатора, а не flaky.",
                    "Уточнити: роль і назва, `filter({ hasText })`, контейнер. `first()` — лише коли порядок справді важливий."
                ],
                keyPoints: ["кілька елементів", "не flaky", "filter", "first() обережно"],
                refs: [R.locators]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "page.clock",
                front: "Як тестувати залежне від часу?",
                back: [
                    "`page.clock.install({ time })` до `goto` — сторінка бачить підмінений час; `fastForward('30:00')` — перемотати; `setFixedTime` — зупинити.",
                    "Часовий пояс — `use: { timezoneId }`. Очікування в тесті рахуй від того самого зафіксованого часу."
                ],
                keyPoints: ["clock.install до goto", "fastForward", "setFixedTime", "timezoneId"],
                refs: [R.clock, R.emulation]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Розбір flaky",
                front: "Як розбирати flaky-тест?",
                back: [
                    "Trace першого повтору → крок і call log → гіпотеза (очікування, дані, порядок, час, продукт) → відтворення `--repeat-each=20 --workers=4` → виправлення причини → той самий прогін.",
                    "Не «лікувати» retries, timeout, паузами, `force` чи serial."
                ],
                keyPoints: ["trace", "гіпотеза", "--repeat-each", "виправити причину"],
                refs: [R.trace, R.retries]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Рев'ю AI",
                front: "Як AI зазвичай «виправляє» flaky-тести і чому це погано?",
                back: [
                    { list: [
                        "паузи `waitForTimeout`;",
                        "більший timeout і retries;",
                        "`force: true`;",
                        "самописні цикли повторів з порожнім `catch`;",
                        "serial замість ізоляції даних."
                    ] },
                    "Усе це ховає причину. Вимагай trace і пояснення, що саме було не так."
                ],
                keyPoints: ["паузи", "timeout/retries", "force", "catch {}", "serial"],
                refs: [R.bestPractices, R.retries]
            }
        ]
    });
})();
