/**
 * Topic: reviewing AI-generated tests — typical failure modes (hallucinated and deprecated APIs,
 * weak or tautological assertions, missing negative cases, a test bent to match a bug, mocking the
 * system under test, masking flakiness), how to catch each (type-check, docs, run, mutation check)
 * and a review process that starts from the requirements.
 * The "AI review" practice mode exists in many topics; this topic teaches the skill itself.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        best: { title: "Playwright: Best practices", url: `${PW}/best-practices` },
        assertions: { title: "Playwright: Assertions", url: `${PW}/test-assertions` },
        locators: { title: "Playwright: Locators", url: `${PW}/locators` },
        actionability: { title: "Playwright: Auto-waiting (actionability)", url: `${PW}/actionability` },
        locatorApi: { title: "Playwright: Locator API (fill, pressSequentially)", url: `${PW}/api/class-locator` },
        cli: { title: "Playwright: Command line", url: `${PW}/test-cli` },
        mock: { title: "Playwright: Mock APIs", url: `${PW}/mock` },
        trace: { title: "Playwright: Trace viewer", url: `${PW}/trace-viewer` },
        apiTesting: { title: "Playwright: API testing", url: `${PW}/api-testing` },
        tsc: { title: "TypeScript: tsc CLI options", url: "https://www.typescriptlang.org/docs/handbook/compiler-options.html" },
        stryker: { title: "Stryker Mutator: What is mutation testing", url: "https://stryker-mutator.io/docs/" }
    };

    QS.registerTopic({
        id: "ai-review",
        sources: [R.best, R.assertions, R.tsc, R.stryker],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Рев'ю AI-тестів — як перевіряти твір учня, який пише дуже впевнено й гарно, але інколи вигадує факти. Гладкий текст ще не означає правильний.",
            qa: "AI пише тести швидко, але відповідальність за те, що вони справді перевіряють, лишається на тобі."
        },
        intro: [
            {
                title: "Чому це окреме вміння",
                blocks: [
                    "AI пише код, який **виглядає** правильним: знайомі назви, акуратна структура, впевнені коментарі. Помилки в ньому інші, ніж у людини: не одруківки, а правдоподібні вигадки й тести, що нічого не перевіряють.",
                    { list: [
                        "**вигадані й застарілі API** — методи, яких немає, або з іншого фреймворку;",
                        "**слабкі assertions** — перевірка, яка проходить завжди;",
                        "**пропущені кейси** — лише щасливий шлях;",
                        "**тест під баг** — AI «виправив» тест, змінивши очікування на фактичну поведінку;",
                        "**мок того, що тестуємо** — перевіряється заглушка, а не система;",
                        "**маскування нестабільності** — retries, великі таймаути, `try/catch`."
                    ] },
                    "Головне правило: **зелений тест ≠ правильний тест**. Довіряй тесту, лише коли бачив, як він падає на зламаному застосунку."
                ]
            },
            {
                title: "Вигадані й застарілі API",
                blocks: [
                    { list: [
                        "`expect(locator).toBeClickable()` — такого matcher у Playwright немає (є у WebdriverIO);",
                        "`page.waitForElement()`, `page.waitForNetworkIdle()` — немає (друге — з Puppeteer);",
                        "`cy.get(...)`, `driver.findElement(...)` — Cypress і Selenium у Playwright-тесті;",
                        "`page.type()` / `locator.type()` — застарілі: `fill()` або `pressSequentially()`;",
                        "`page.$()`, `page.waitForSelector()` — існують, але замість них — локатори й web-first assertions."
                    ] },
                    "Як ловити: **TypeScript** — `npx tsc --noEmit` чи червоне підкреслення в IDE одразу покаже неіснуючий метод; документація; запуск тесту. Сумнівний метод — перевір у документації за 30 секунд, а не «напевно існує».",
                    "Саме тому автотести на TS безпечніші для роботи з AI, ніж на JS: частину вигадок відсікає компілятор ще до запуску."
                ]
            },
            {
                title: "Слабкі й хибні assertions",
                blocks: [
                    { simple: "Слабка перевірка — як охоронець, що дивиться лише, чи є в людини обличчя. `toBeTruthy()` на непорожньому рядку пройде завжди, навіть коли там «Помилка»." },
                    { code: "expect(page.getByRole('alert')).toBeTruthy();           // a locator object is always truthy\nexpect(rows).toBeDefined();                                // always defined\nexpect(await btn.isVisible()).toBe(true);                  // no waiting: flaky\nawait page.getByLabel('Name').fill('Ann');\nawait expect(page.getByLabel('Name')).toHaveValue('Ann');  // checks what we just typed\nexpect(page.url()).toContain('/dashboard');                // read before navigation finishes" },
                    { list: [
                        "web-first assertions з `await`: `toBeVisible`, `toHaveText`, `toHaveURL`, `toHaveCount` — чекають і повторюють;",
                        "перевіряти **результат дії** (збережено після reload, з'явився запис, відповідь API), а не власний ввід;",
                        "тест без жодного `expect` — підозрілий: дії без перевірок проходять навіть зі сторінкою помилки;",
                        "assertion усередині `if` чи `try/catch` може ніколи не виконатися."
                    ] }
                ]
            },
            {
                title: "Що AI пропускає",
                blocks: [
                    { list: [
                        "негативні сценарії: невірні дані, порожні поля, помилки сервера;",
                        "граничні значення: 1999.99 і 2000, а не лише 1000 і 5000;",
                        "ролі й доступи: інший користувач, без авторизації;",
                        "порожні стани, довгі тексти, спецсимволи, локалізація;",
                        "незалежність: створення й прибирання даних, порядок тестів."
                    ] },
                    "Тому рев'ю починають **не з коду, а з вимог**: спершу сам склади список кейсів з acceptance criteria, потім звір, що з них покрито. Інакше легко погодитися з тим, що AI вирішив перевірити.",
                    "І звір **назву з тілом**: «shows error for invalid email», де немає перевірки помилки, — найчастіша невідповідність."
                ]
            },
            {
                title: "Тест під баг і мок того, що тестуємо",
                blocks: [
                    { simple: "Мок того, що тестуєш, — як іспит, де учень сам пише і питання, і відповіді: завжди «відмінно», але нічого не перевірено." },
                    "Попроси AI «виправити тест, що падає», — і він часто змінить **очікування** на фактичний результат. Тест стає зеленим і **закріплює баг**. Падіння тесту — спершу питання до вимог: баг продукту чи помилка тесту?",
                    { code: "// test name: '10% discount from 1000 UAH'\n// AI 'fix': the app shows 1000 ₴, so the expectation now matches\nawait expect(page.getByTestId('total')).toHaveText('1000 ₴');" },
                    { list: [
                        "**мок системи під тестом** — `page.route` підміняє той самий API, який треба перевірити: тест перевіряє лише відображення заглушки;",
                        "моки доречні для **залежностей** (платіжний шлюз, сторонній сервіс), а не для логіки, яку тестуємо;",
                        "**маскування** — `retries: 3`, таймаут 120 с, `try/catch` з `console.log`, `test.skip` без причини — прибирає симптом, а не причину."
                    ] }
                ]
            },
            {
                title: "Процес рев'ю",
                blocks: [
                    { list: [
                        "1. Вимоги → власний список кейсів (позитивні, негативні, межі, ролі).",
                        "2. Звір покриття: що пропущено, що зайве чи дублюється.",
                        "3. `npx tsc --noEmit` і лінтер — вигадані API й типи.",
                        "4. Кожен тест: назва = перевірка, сильні web-first assertions, стабільні локатори, без пауз, свої дані.",
                        "5. Запуск: `--list` (знайдено, назви осмислені), прогін, `--forbid-only` на CI.",
                        "6. **Mutation check**: зламай застосунок чи очікування — тест має стати червоним із зрозумілим повідомленням."
                    ] },
                    "Проси в AI **маленькі** зміни (один тест чи один сценарій), а не «покрий усе» — великий diff не прорев'юїш уважно. Як ставити задачу AI — окрема тема «Задачі для AI»."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Слабкі assertions",
                question: "Що не так з `expect(page.getByRole('alert')).toBeTruthy();`?",
                options: [
                    { text: "Нічого: перевіряє, що алерт є", why: "Перевіряє лише, що об'єкт локатора існує." },
                    { text: "Бракує лише `await`", why: "З `await` нічого не зміниться: `toBeTruthy` не чекає й не шукає елемент." },
                    { text: "Треба `getByTestId` замість `getByRole`", why: "Локатор нормальний; проблема в перевірці." },
                    { text: "Локатор — це об'єкт, він завжди truthy; перевірка проходить навіть без алерту. Треба `await expect(...).toBeVisible()`", why: "Так: це assertion, що не може впасти." }
                ],
                answer: 3,
                explanation: ["Схоже: `toBeDefined()` на локаторі. Перевір будь-який assertion питанням «за яких умов він впаде?»."],
                refs: [R.assertions]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Вигадані API",
                scenario: "AI написав `await expect(page.getByRole('button', { name: 'Оплатити' })).toBeClickable();`.",
                question: "Що з цим?",
                options: [
                    { text: "Нормальний matcher Playwright", why: "У Playwright такого немає." },
                    { text: "`toBeClickable` у Playwright не існує (є у WebdriverIO); TypeScript підкреслить його. Замість нього — `toBeEnabled()` / `toBeVisible()` або сам `click()` з авто-очікуванням", why: "Так: типова «правдоподібна» вигадка." },
                    { text: "Існує, але лише в Firefox", why: "Matchers не залежать від браузера." },
                    { text: "Існує, але застарілий", why: "Він ніколи не існував у Playwright." }
                ],
                answer: 1,
                explanation: ["`click()` сам чекає, доки елемент буде видимим, стабільним, увімкненим і отримуватиме події (actionability)."],
                refs: [R.assertions, R.actionability]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Вигадані API",
                question: "Як найшвидше зловити вигаданий метод в AI-коді TypeScript-проєкту?",
                options: [
                    { text: "`npx tsc --noEmit` або червоне підкреслення в IDE — компілятор знає всі методи Playwright", why: "Так: секунди, без запуску браузера." },
                    { text: "Спитати в того самого AI, чи метод існує", why: "Він може впевнено підтвердити власну вигадку." },
                    { text: "Запустити весь регрес", why: "Довго; компілятор знайде це швидше." },
                    { text: "Пошукати метод на Stack Overflow", why: "Офіційна документація й типи надійніші." }
                ],
                answer: 0,
                explanation: ["Тому type-check — перший крок CI і рев'ю, ще до запуску тестів."],
                refs: [R.tsc]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Mutation check",
                scenario: "AI-тест зелений з першого запуску.",
                question: "Як переконатися, що він справді щось перевіряє?",
                options: [
                    { text: "Запустити ще двічі", why: "Повторний зелений не доводить, що тест уміє падати." },
                    { text: "Подивитися на кількість рядків", why: "Довжина нічого не каже про якість перевірки." },
                    { text: "Зламати застосунок або очікування (змінити текст, вимкнути кнопку) і побачити, що тест став червоним", why: "Так: тест, що не падає на поломці, нічого не захищає." },
                    { text: "Додати `retries: 3`", why: "Це про нестабільність, а не про силу перевірки." }
                ],
                answer: 2,
                explanation: ["Це ручна версія mutation testing; автоматично її роблять інструменти на кшталт Stryker для unit-тестів."],
                refs: [R.stryker]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Тест під баг",
                scenario: "Тест очікував суму 900 ₴ (знижка 10% від 1000), а застосунок показав 1000 ₴. Ти попросив AI «виправити тест», і він замінив очікування на 1000 ₴.",
                question: "Як оцінити таке виправлення?",
                options: [
                    { text: "Прийняти: тест знову зелений", why: "Зелений — не мета; мета — перевірити вимогу." },
                    { text: "Підозріле: тест підлаштовано під фактичну поведінку. Спершу звірити з вимогою — швидше за все, це баг продукту", why: "Так: «виправлення» закріплює баг." },
                    { text: "Прийняти, але додати коментар", why: "Коментар не скасовує того, що тест тепер перевіряє баг." },
                    { text: "Видалити тест", why: "Тест якраз знайшов проблему." }
                ],
                answer: 1,
                explanation: ["Якщо це баг — баг-репорт; тест лишається червоним або позначається `test.fail()` з посиланням на задачу."],
                refs: [R.best]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Назва і тіло",
                scenario: "Тест `'shows an error for an invalid email'`: заповнює email значенням `abc`, натискає «Зареєструватися» — і все.",
                question: "Що не так?",
                options: [
                    { text: "Назва має бути українською", why: "Назви тестів англійською — нормально." },
                    { text: "`abc` — недостатньо невалідний email", why: "Для одного кейсу підходить; проблема не в даних." },
                    { text: "Потрібна пауза після кліку", why: "Пауза не додасть перевірки." },
                    { text: "Немає перевірки помилки: тест пройде, навіть якщо форма прийме `abc`", why: "Так: назва обіцяє перевірку, якої немає." }
                ],
                answer: 3,
                explanation: [{ code: "await expect(page.getByText('Невірний формат email')).toBeVisible();\nawait expect(page).toHaveURL(/register/);" }],
                refs: [R.assertions]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Web-first assertions",
                question: "Чим погане `expect(await page.getByText('Збережено').isVisible()).toBe(true);`?",
                options: [
                    { text: "`isVisible()` перевіряє один раз, без очікування: якщо текст з'явиться за 200 мс — тест впаде. Треба `await expect(locator).toBeVisible()`", why: "Так: web-first assertion повторює перевірку до таймауту." },
                    { text: "`isVisible()` не існує", why: "Існує, але для умовної логіки, а не для перевірок." },
                    { text: "`toBe(true)` треба замінити на `toBeTruthy()`", why: "Те саме: проблема в одноразовій перевірці." },
                    { text: "Нічого, це рекомендований стиль", why: "Документація радить web-first assertions." }
                ],
                answer: 0,
                explanation: ["Те саме з `expect(page.url())` чи `expect(await locator.count())` — для них є `toHaveURL` і `toHaveCount`."],
                refs: [R.assertions, R.best]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Мок під тестом",
                scenario: "Тест «розрахунок знижки працює»: `page.route` підміняє `/api/discount` відповіддю `{ percent: 10 }`, потім перевіряє, що на сторінці 10%.",
                question: "Що насправді перевіряє тест?",
                options: [
                    { text: "Розрахунок знижки на сервері", why: "Сервер не викликається — відповідь підмінена." },
                    { text: "Нічого корисного", why: "Відображення відповіді він перевіряє — але не те, що в назві." },
                    { text: "Лише те, що UI показує значення з заглушки; сам розрахунок не перевірено", why: "Так: замокано саме те, що треба тестувати." },
                    { text: "Продуктивність API", why: "Мок нічого не каже про продуктивність." }
                ],
                answer: 2,
                explanation: ["Розрахунок — API-тест (`request`) з межами; мок — для залежностей, яких не контролюєш."],
                refs: [R.mock, R.apiTesting]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Процес",
                question: "З чого почати рев'ю набору тестів, які згенерував AI?",
                options: [
                    { text: "Запустити тести й подивитися, чи зелені", why: "Зелений результат нічого не каже про покриття." },
                    { text: "Відформатувати код", why: "Форматування — найменша проблема." },
                    { text: "Прочитати перший тест", why: "Без власного списку кейсів легко погодитися з вибором AI." },
                    { text: "Прочитати вимоги й самому скласти список очікуваних кейсів, а потім звірити з тестами", why: "Так: тоді пропуски видно одразу." }
                ],
                answer: 3,
                explanation: ["AI покриває те, що «очевидне» з промпта; негативи, межі й ролі — твоя відповідальність."],
                refs: [R.best]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Маскування",
                scenario: "Тест іноді падає. AI запропонував `test.describe.configure({ retries: 3 })` і таймаут 120 с.",
                question: "Як оцінити пропозицію?",
                options: [
                    { text: "Маскування симптому: спершу trace і причина (очікування, дані, гонка), а retries — лише тимчасово й з задачею", why: "Так: нестабільність може бути і багом продукту." },
                    { text: "Добре рішення: тест більше не падає", why: "Падіння сховано, причина лишилась." },
                    { text: "Треба ще більше retries", why: "Тим більше маскування." },
                    { text: "Треба видалити тест", why: "Спершу зрозуміти причину." }
                ],
                answer: 0,
                explanation: ["Playwright позначає тест, що пройшов з другої спроби, як flaky — це сигнал, а не «все гаразд»."],
                refs: [R.trace]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Застарілі API",
                question: "AI використав `await page.type('#search', 'кросівки')`. Що з цим?",
                options: [
                    { text: "Нормальний сучасний метод", why: "Він позначений як застарілий." },
                    { text: "Застарілий: для поля — `locator.fill()`, а для посимвольного вводу — `pressSequentially()`; і краще локатор за роллю чи підписом", why: "Так: AI часто тягне старі API з навчальних даних." },
                    { text: "Метод з Cypress", why: "Він був у Playwright, але застарів." },
                    { text: "Працює лише в Chromium", why: "Справа не в браузері." }
                ],
                answer: 1,
                explanation: [{ code: "await page.getByRole('searchbox').fill('кросівки');" }],
                refs: [R.locatorApi]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Маскування",
                scenario: "AI обгорнув кроки оформлення замовлення в `try { ... } catch (e) { console.log('flaky, ignoring', e) }`.",
                question: "Чим це небезпечно?",
                options: [
                    { text: "Нічим: лог допоможе в розборі", why: "Ніхто не читає логи зеленого тесту." },
                    { text: "Повільніше виконання", why: "Справа не в швидкості." },
                    { text: "Тест ковтає будь-яке падіння, зокрема failed assertion, і завжди зелений — навіть коли оформлення зламане", why: "Так: це тест, що не може впасти." },
                    { text: "`try/catch` заборонений у Playwright", why: "Не заборонений, але тут він ховає результат." }
                ],
                answer: 2,
                explanation: ["Якщо падіння очікуване — `expect(...).rejects` чи `test.fail()`; якщо нестабільне — шукати причину."],
                refs: [R.best]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Пропущені кейси",
                question: "Що AI найчастіше пропускає в згенерованих тестах?",
                options: [
                    { text: "Негативні сценарії, граничні значення, помилки сервера, ролі й доступи", why: "Так: промпт описує щасливий шлях, і AI його й покриває." },
                    { text: "Імпорт `test` і `expect`", why: "Це AI зазвичай не забуває." },
                    { text: "Виклик `page.goto`", why: "Навігацію AI пише охоче." },
                    { text: "Коментарі в коді", why: "Коментарів у AI-коді зазвичай навіть забагато." }
                ],
                answer: 0,
                explanation: ["Протиотрута — власний список кейсів з вимог до рев'ю й прямий запит у промпті: «додай негативні й граничні кейси»."],
                refs: [R.best]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Вигадані API",
                scenario: "У Playwright-тесті від AI є рядок `cy.get('[data-cy=submit]').click();`.",
                question: "Що це?",
                options: [
                    { text: "Скорочений синтаксис Playwright", why: "У Playwright немає `cy`." },
                    { text: "API Cypress, змішаний з Playwright — тест навіть не скомпілюється", why: "Так: AI змішує схожі фреймворки." },
                    { text: "Плагін Playwright для Cypress-селекторів", why: "Такого стандартного плагіна немає." },
                    { text: "Нормально, якщо встановлено обидва фреймворки", why: "API різні й не працюють разом у одному тесті." }
                ],
                answer: 1,
                explanation: [{ code: "await page.getByRole('button', { name: 'Надіслати' }).click();\n// or: page.getByTestId('submit') with testIdAttribute: 'data-cy' in config" }],
                refs: [R.locators]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Слабкі assertions", lang: "ts",
                context: "AI написав `expect(page.getByRole('alert')).toBeTruthy()`. Перевір, що алерт справді видно.",
                task: "Допиши matcher.",
                code: "await expect(page.getByRole('alert')).{{blank}};",
                accept: ["toBeVisible()"],
                mistakes: [{ match: "toBeTruthy|toBeDefined", example: "toBeTruthy()", say: "Локатор завжди truthy й defined — така перевірка не впаде ніколи." }],
                hint: "Web-first: «бути видимим».",
                explanation: ["`toBeVisible()` шукає елемент і чекає, доки він стане видимим."],
                refs: [R.assertions]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Web-first assertions", lang: "ts",
                context: "Перепиши `expect(await page.getByText('Збережено').isVisible()).toBe(true)` на web-first assertion.",
                task: "Напиши рядок повністю.",
                code: "{{blank}};",
                accept: ["await expect(page.getByText('Збережено')).toBeVisible()"],
                mistakes: [{ match: "isVisible", example: "expect(await page.getByText('Збережено').isVisible()).toBe(true)", say: "`isVisible()` перевіряє один раз. Потрібен matcher, що чекає." }],
                hint: "`await expect(locator).toBe…()`",
                explanation: ["Web-first assertion повторює перевірку до таймауту й дає зрозуміле повідомлення про помилку."],
                refs: [R.assertions]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Вигадані API", lang: "bash",
                context: "Перевір AI-код компілятором TypeScript без створення файлів.",
                task: "Допиши команду.",
                code: "npx {{blank}}",
                accept: ["tsc --noEmit"],
                hint: "Компілятор + «не генерувати вивід».",
                explanation: ["`tsc --noEmit` знайде неіснуючі методи й неправильні типи за секунди."],
                refs: [R.tsc]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Застарілі API", lang: "ts",
                context: "AI використав застарілий `type()`. Заповни поле пошуку сучасним методом.",
                task: "Допиши метод.",
                code: "await page.getByLabel('Пошук').{{blank}}('кросівки');",
                accept: ["fill", "pressSequentially"],
                mistakes: [{ match: "^type$", example: "type", say: "`type()` застарілий. Для поля — `fill()`, посимвольно — `pressSequentially()`." }],
                hint: "Заповнити.",
                explanation: ["`fill()` — звичайний вибір; `pressSequentially()` — коли сторінці потрібні події кожної клавіші (автодоповнення)."],
                refs: [R.locatorApi]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Вигадані API", lang: "ts",
                context: "Кнопка «Оплатити» має бути неактивною, поки форма порожня. AI написав неіснуючий `not.toBeClickable()`.",
                task: "Допиши справжній matcher.",
                code: "await expect(page.getByRole('button', { name: 'Оплатити' })).{{blank}};",
                accept: ["toBeDisabled()", "not.toBeEnabled()"],
                mistakes: [{ match: "Clickable", example: "not.toBeClickable()", say: "`toBeClickable` у Playwright не існує." }],
                hint: "Неактивна = disabled.",
                explanation: ["`toBeDisabled()` або `not.toBeEnabled()`."],
                refs: [R.assertions]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Змішані фреймворки", lang: "ts",
                context: "AI написав по-селеніумськи `driver.findElement(By.id('email'))`. Знайди поле з підписом «Email» локатором Playwright.",
                task: "Допиши локатор.",
                code: "await page.{{blank}}.fill('ann@example.com');",
                accept: ["getByLabel('Email')"],
                mistakes: [{ match: "findElement", example: "findElement(By.id('email'))", say: "Це API Selenium. У Playwright — `getBy…` локатори." }],
                hint: "getBy… за підписом поля.",
                explanation: ["`getByLabel` знаходить поле за пов'язаним `<label>` — так, як його бачить користувач."],
                refs: [R.locators]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Термінологія", lang: "text",
                context: "Як англійською називають ситуацію, коли AI впевнено вигадує неіснуючий метод чи факт?",
                task: "Одне слово.",
                accept: ["hallucination", "hallucinations"],
                hint: "Те, що «ввижається».",
                explanation: ["Hallucination. Захист: типи, документація, запуск."],
                refs: [R.tsc]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Mutation check", lang: "text",
                context: "Техніка: навмисно вносити зміни в код (чи очікування) й перевіряти, що тести їх ловлять.",
                task: "Як вона називається англійською? Два слова.",
                accept: ["mutation testing"],
                hint: "Мутації.",
                explanation: ["Mutation testing: «мутант», якого тести не вбили, показує слабку перевірку."],
                refs: [R.stryker]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Сильні assertions", lang: "ts",
                context: "Перевір, що текст помилки — саме «Невірний формат email», а не будь-який.",
                task: "Допиши matcher.",
                code: "await expect(page.getByRole('alert')).{{blank}}('Невірний формат email');",
                accept: ["toHaveText", "toContainText"],
                hint: "toHave…",
                explanation: ["`toHaveText` — точний збіг (без урахування крайових пробілів), `toContainText` — підрядок."],
                refs: [R.assertions]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Пропущені кейси", lang: "ts",
                context: "Негативний кейс, який AI пропустив: запит без токена має повернути 401.",
                task: "Допиши перевірку статусу.",
                code: "expect(res.status()).{{blank}};",
                accept: ["toBe(401)"],
                mistakes: [{ match: "^toBe\\(200\\)$", example: "toBe(200)", say: "200 — це щасливий шлях. Без токена очікуємо відмову автентифікації." }],
                hint: "Unauthorized.",
                explanation: ["Негативні кейси API: без токена — 401, без прав — 403, невалідні дані — 400 / 422."],
                refs: [R.apiTesting]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Процес", lang: "bash",
                context: "Покажи список тестів без запуску: чи знайдено нові AI-тести і чи осмислені їхні назви.",
                task: "Допиши прапорець.",
                code: "npx playwright test {{blank}}",
                accept: ["--list"],
                hint: "Список.",
                explanation: ["`--list` швидко показує дублікати, дивні назви й тести, що не потрапили в набір."],
                refs: [R.cli]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Процес", lang: "bash",
                context: "AI залишив `test.only` — і на CI запуститься лише один тест. Зроби так, щоб CI падав, якщо знайде `.only`.",
                task: "Допиши прапорець.",
                code: "npx playwright test {{blank}}",
                accept: ["--forbid-only"],
                hint: "Заборонити only.",
                explanation: ["`--forbid-only` або `forbidOnly: !!process.env.CI` у конфігу."],
                refs: [R.cli]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Тавтологія", lang: "ts",
                context: "AI-тест «ім'я в профілі зберігається» зелений, хоча збереження на сервері зламане.",
                code: [
                    "test('profile name is saved', async ({ page }) => {",
                    "  await page.goto('/profile');",
                    "  await page.getByLabel(\"Ім'я\").fill('Ann');",
                    "  await page.getByRole('button', { name: 'Зберегти' }).click();",
                    "  await expect(page.getByLabel(\"Ім'я\")).toHaveValue('Ann');",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  await page.reload();\n  await expect(page.getByLabel(\"Ім'я\")).toHaveValue('Ann');",
                notes: { 3: "Заповнити поле — потрібний крок.", 4: "Локатор кнопки за роллю й назвою — добре." },
                hint: "Звідки в полі значення, якщо сервер нічого не зберіг?",
                explanation: ["Тест перевіряє те, що сам щойно ввів. Результат збереження видно лише після reload (або в API-відповіді)."],
                refs: [R.assertions]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Вигаданий API", lang: "ts",
                context: "AI-тест пошуку навіть не запускається: TypeScript підкреслює один рядок.",
                code: [
                    "test('search shows results', async ({ page }) => {",
                    "  await page.goto('/');",
                    "  await page.getByRole('searchbox').fill('кросівки');",
                    "  await page.keyboard.press('Enter');",
                    "  await page.waitForElement('[data-testid=\"result\"]');",
                    "  await expect(page.getByTestId('result')).toHaveCount(10);",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  // not needed: toHaveCount below waits on its own",
                notes: { 3: "`fill` — сучасний метод.", 4: "Enter для пошуку — нормальний спосіб.", 6: "Web-first assertion з очікуванням." },
                hint: "Якого методу немає в Playwright?",
                explanation: ["`page.waitForElement` не існує. Явне очікування й не потрібне: `toHaveCount` чекає сам."],
                refs: [R.assertions, R.tsc]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Маскування", lang: "ts",
                context: "Оформлення замовлення не працює тиждень, а AI-тест увесь час зелений.",
                code: [
                    "test('checkout succeeds', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  try {",
                    "    await page.getByRole('button', { name: 'Оформити' }).click();",
                    "    await expect(page.getByText('Дякуємо за замовлення')).toBeVisible();",
                    "  } catch (e) {",
                    "    console.log('checkout is flaky, ignoring', e);",
                    "  }",
                    "});"
                ].join("\n"),
                bug: 7,
                fix: "    throw e; // or remove try/catch entirely",
                notes: { 2: "Почати з кошика — нормально.", 4: "Локатор кнопки за роллю — добре.", 5: "Сильна web-first перевірка — сама по собі правильна." },
                hint: "Що відбувається з failed assertion?",
                explanation: ["Падіння assertion — це виняток, і `catch` його ковтає. Тест не може впасти."],
                refs: [R.best]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "Вигадана вимога", lang: "text",
                context: "AC: посилання на скидання пароля діє 1 годину; одноразове; повідомлення однакове для будь-якого email. Один пункт чекліста AI вигадав.",
                code: [
                    "Чекліст від AI для скидання пароля:",
                    "- посилання працює протягом 1 години;",
                    "- повторне використання посилання — помилка «Посилання недійсне»;",
                    "- після 3 невдалих запитів акаунт видаляється;",
                    "- для неіснуючого email — те саме повідомлення, що й для існуючого;",
                    "- посилання через 61 хвилину — помилка «Посилання прострочене»."
                ].join("\n"),
                bug: 4,
                fix: "- (немає в AC — уточнити в PO, чи потрібне обмеження кількості запитів)",
                notes: { 2: "Прямо з AC.", 3: "Одноразовість з AC.", 5: "Однакове повідомлення з AC.", 6: "Гранична перевірка терміну — добре." },
                hint: "Чого немає в acceptance criteria?",
                explanation: ["AI вигадує вимоги так само, як API. Пункт, якого немає в AC, — питання до PO, а не тест."],
                refs: [R.best]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Покриття AC", lang: "ts",
                prompt: "Напиши тести логіну за AC: успішний вхід; невірний пароль — помилка; заблокований акаунт — повідомлення про блокування.",
                code: [
                    "test('login works', async ({ page }) => {",
                    "  await page.goto('/login');",
                    "  await page.getByLabel('Email').fill('test@example.com');",
                    "  await page.getByLabel('Пароль').fill('Password1');",
                    "  await page.getByRole('button', { name: 'Увійти' }).click();",
                    "  expect(page.url()).toContain('/dashboard');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Покрито лише один з трьох AC: немає невірного пароля й заблокованого акаунта", real: true, why: "Негативні кейси з AC — найчастіший пропуск AI." },
                    { text: "`expect(page.url())` читає URL одразу після кліку, без очікування навігації", real: true, why: "`await expect(page).toHaveURL(/dashboard/)` чекає переходу." },
                    { text: "Облікові дані зашиті в тест", real: true, why: "З env або фікстури тестових користувачів." },
                    { text: "`getByLabel` не можна використовувати для полів пароля", real: false, why: "Можна: поле пароля має підпис, як і будь-яке інше." }
                ],
                explanation: ["Звір промпт з результатом пункт за пунктом: AI часто «забуває» частину AC і не каже про це."],
                refs: [R.assertions]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "Вигадані API", lang: "ts",
                prompt: "Напиши тест: після додавання товару лічильник кошика показує 1.",
                code: [
                    "test('cart badge updates', async ({ page }) => {",
                    "  await page.goto('/catalog');",
                    "  await page.getByTestId('add-to-cart').first().click();",
                    "  await page.waitForNetworkIdle();",
                    "  await expect(page.getByTestId('cart-badge')).toHaveText('1');",
                    "  await expect(page.getByTestId('cart-badge')).toBeClickable();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`page.waitForNetworkIdle()` у Playwright не існує (це Puppeteer); і не потрібне — `toHaveText` чекає", real: true, why: "TypeScript підкреслить; очікування мережі — антипатерн." },
                    { text: "`toBeClickable()` у Playwright не існує", real: true, why: "Вигаданий matcher; та й клікабельність лічильника не була вимогою." },
                    { text: "`getByTestId` шукає атрибут `data-test-id`, тож нічого не знайде", real: false, why: "За замовчуванням — `data-testid`; атрибут можна змінити в конфігу." },
                    { text: "`.first()` заборонений у Playwright", real: false, why: "Дозволений; тут він обирає перший товар каталогу." }
                ],
                explanation: ["Обидві вигадки знайде `npx tsc --noEmit` ще до запуску."],
                refs: [R.assertions, R.tsc]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Тест під баг", lang: "ts",
                prompt: "Тест падає: очікує 900 ₴ (знижка 10% від 1000), а бачить 1000 ₴. Виправ тест.",
                code: [
                    "test('10% discount from 1000 UAH', async ({ page }) => {",
                    "  await page.goto('/cart?total=1000');",
                    "  // updated: the app shows 1000 ₴, so the expectation now matches",
                    "  await expect(page.getByTestId('total')).toHaveText('1000 ₴');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Очікування змінено на фактичну поведінку — тест тепер підтверджує баг", real: true, why: "Знижка 10% від 1000 — це 900; застосунок її не застосував." },
                    { text: "Назва досі обіцяє знижку 10%, а тіло перевіряє її відсутність", real: true, why: "Назва й тіло суперечать одне одному." },
                    { text: "Правильніше — звірити з вимогою, завести баг, а тест лишити червоним чи `test.fail()` з посиланням", real: true, why: "Тест якраз зробив свою роботу — знайшов проблему." },
                    { text: "Query-параметри в `page.goto` не дозволені", real: false, why: "Дозволені: це звичайний URL." }
                ],
                explanation: ["Формулювання «виправ тест» підштовхує AI до найкоротшого шляху до зеленого. Краще: «тест падає — з'ясуй, баг це продукту чи тесту»."],
                refs: [R.best]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Мок під тестом", lang: "ts",
                prompt: "Напиши тест: API розрахунку доставки повертає 0 ₴ для замовлень від 2000 ₴.",
                code: [
                    "test('free delivery from 2000 UAH', async ({ page }) => {",
                    "  await page.route('**/api/delivery-cost**', route =>",
                    "    route.fulfill({ json: { cost: 0 } }));",
                    "  await page.goto('/checkout?total=2000');",
                    "  await expect(page.getByTestId('delivery')).toHaveText('0 ₴');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Замокано саме той API, який треба перевірити: тест перевіряє лише заглушку", real: true, why: "Сервер не викликається, тож правило «від 2000» не перевірено." },
                    { text: "Потрібен API-тест (`request`) з межами: 1999.99 — платна доставка, 2000 — безкоштовна", real: true, why: "Правило на межі — головний ризик, і перевіряти його дешевше на рівні API." },
                    { text: "`route.fulfill` не приймає опцію `json`", real: false, why: "Приймає: `json` серіалізує об'єкт і ставить Content-Type." },
                    { text: "Glob `**` у `page.route` не підтримується", real: false, why: "Підтримується: це звичайний шаблон URL." }
                ],
                explanation: ["Мок доречний, щоб перевірити, як UI покаже, скажімо, помилку 500 від сервісу доставки. Для самого правила — справжній API."],
                refs: [R.mock, R.apiTesting]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Залишки й слабкі перевірки", lang: "ts",
                prompt: "Напиши тест: історія замовлень показує замовлення користувача.",
                code: [
                    "test.only('order history shows orders', async ({ page }) => {",
                    "  await page.goto('/orders');",
                    "  await page.pause();",
                    "  const rows = page.getByRole('row');",
                    "  expect(rows).toBeDefined();",
                    "  expect(await rows.count()).toBeGreaterThan(0);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`test.only` — на CI запуститься лише цей тест", real: true, why: "Захист — `--forbid-only` / `forbidOnly` на CI." },
                    { text: "`page.pause()` зупинить headed-запуск і заважатиме локально", real: true, why: "Залишок дебагу." },
                    { text: "`toBeDefined()` на локаторі проходить завжди", real: true, why: "Локатор — об'єкт, він завжди визначений." },
                    { text: "`count()` без очікування; до того ж рядок заголовка таблиці теж `row` — перевірка пройде й без замовлень", real: true, why: "Краще `toHaveCount(n)` для створених у тесті замовлень або перевірка конкретного номера замовлення." },
                    { text: "`getByRole('row')` не працює для таблиць", real: false, why: "Працює: рядки таблиці мають роль `row`." }
                ],
                explanation: ["Сильніший тест: створити замовлення через API, відкрити історію, перевірити його номер і суму."],
                refs: [R.assertions, R.cli]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Процес",
                task: "Розстав кроки рев'ю набору AI-тестів.",
                steps: [
                    "прочитати вимоги й скласти власний список кейсів",
                    "звірити тести зі списком: що пропущено, що зайве",
                    "type-check і лінтер: вигадані API й типи",
                    "прочитати кожен тест: назва = перевірка, сильні assertions, без пауз",
                    "запустити тести",
                    "зламати застосунок чи очікування й побачити червоний"
                ],
                hint: "Вимоги → покриття → компілятор → код → запуск → перевірка, що тести падають.",
                explanation: ["Перші два кроки — до читання коду: інакше рев'ю зводиться до «виглядає нормально»."],
                refs: [R.best]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Mutation check",
                task: "Розстав кроки ручної mutation-перевірки тесту.",
                steps: [
                    "переконатися, що тест зелений на робочому застосунку",
                    "внести навмисну поломку (змінити текст, вимкнути кнопку, зламати очікування)",
                    "запустити тест",
                    "переконатися, що він червоний і повідомлення зрозуміле",
                    "прибрати поломку й знову побачити зелений"
                ],
                hint: "Зелений → зламати → червоний → полагодити → зелений.",
                explanation: ["Якщо після поломки тест лишився зеленим — він нічого не перевіряє."],
                refs: [R.stryker]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Типові помилки AI",
                front: "Типові помилки AI в тестах.",
                back: [
                    { list: [
                        "вигадані й застарілі API, змішані фреймворки;",
                        "слабкі assertions, що не можуть впасти;",
                        "лише щасливий шлях;",
                        "тест, підлаштований під баг;",
                        "мок системи під тестом;",
                        "маскування: retries, таймаути, try/catch."
                    ] }
                ],
                keyPoints: ["вигадані API", "слабкі assertions", "пропущені кейси", "тест під баг", "мок SUT", "маскування"],
                refs: [R.best]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Вигадані API",
                front: "Як ловити вигадані й застарілі API?",
                back: [
                    "TypeScript: `npx tsc --noEmit` / IDE; документація; запуск. Приклади: `toBeClickable`, `waitForElement`, `waitForNetworkIdle` — не існують; `type()` — застарілий; `cy.get`, `driver.findElement` — інші фреймворки."
                ],
                keyPoints: ["tsc --noEmit", "IDE", "документація", "інші фреймворки"],
                refs: [R.tsc, R.assertions]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Слабкі assertions",
                front: "Assertions, що не можуть впасти.",
                back: [
                    "`toBeTruthy()` / `toBeDefined()` на локаторі; перевірка власного вводу (`toHaveValue` щойно заповненого поля); assertion у `catch` чи `if`; тест без `expect`.",
                    "Питання до кожної перевірки: «за яких умов вона впаде?»"
                ],
                keyPoints: ["toBeTruthy на локаторі", "власний ввід", "try/catch", "без expect"],
                refs: [R.assertions]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Web-first assertions",
                front: "Одноразові перевірки → web-first.",
                back: [
                    { code: "expect(await l.isVisible()).toBe(true)  →  await expect(l).toBeVisible()\nexpect(page.url()).toContain('/x')       →  await expect(page).toHaveURL(/x/)\nexpect(await l.count()).toBe(3)          →  await expect(l).toHaveCount(3)\nexpect(await l.textContent()).toBe('A')  →  await expect(l).toHaveText('A')" }
                ],
                keyPoints: ["toBeVisible", "toHaveURL", "toHaveCount", "toHaveText"],
                refs: [R.assertions]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Пропущені кейси",
                front: "Що перевірити на покриття в AI-тестах?",
                back: [
                    "Негативні сценарії, граничні значення, помилки сервера, ролі й доступи, порожні стани, довгі тексти й спецсимволи, незалежність даних. Звіряти зі списком, складеним з вимог до читання коду. І назву з тілом."
                ],
                keyPoints: ["негативи", "межі", "ролі", "свій список з вимог", "назва = тіло"],
                refs: [R.best]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Тест під баг",
                front: "AI «виправив» червоний тест. На що дивитися?",
                back: [
                    "Чи не змінено очікування на фактичну поведінку. Падіння — спершу питання до вимоги: баг продукту чи тесту. Якщо баг — баг-репорт, а тест червоний або `test.fail()` з посиланням.",
                    "Промпт: не «виправ тест», а «з'ясуй, чому падає»."
                ],
                keyPoints: ["змінене очікування", "звірити з вимогою", "test.fail з посиланням"],
                refs: [R.best]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Мок під тестом",
                front: "Коли мок доречний, а коли тест перевіряє лише заглушку?",
                back: [
                    "Мок — для залежностей, яких не контролюєш (платіжний шлюз, сторонній сервіс, рідкісна помилка 500). Якщо замокано API, логіку якого тест заявляє перевіряти, — перевіряється лише відображення заглушки. Логіку — API-тестом."
                ],
                keyPoints: ["мок — залежності", "не логіку під тестом", "логіка — API-тест"],
                refs: [R.mock]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Маскування",
                front: "Як AI маскує нестабільність і що робити?",
                back: [
                    "`retries` на тест, таймаут 120 с, `try/catch` з логом, `test.skip` без причини, `waitForTimeout`. Замість цього — trace, причина (очікування, дані, гонка, баг продукту), виправлення; retries — лише тимчасово з задачею."
                ],
                keyPoints: ["retries", "таймаути", "try/catch", "skip", "trace і причина"],
                refs: [R.trace]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Процес",
                front: "Процес рев'ю AI-тестів по кроках.",
                back: [
                    "Вимоги → власний список кейсів → звірити покриття → `tsc --noEmit` і лінтер → прочитати кожен тест → `--list` і запуск → mutation check. Маленькі зміни замість «покрий усе»."
                ],
                keyPoints: ["вимоги спершу", "покриття", "tsc", "запуск", "mutation check", "маленькі diff"],
                refs: [R.best, R.cli]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Mutation check",
                front: "Що таке mutation check і навіщо він для AI-тестів?",
                back: [
                    "Навмисно зламати застосунок чи очікування й переконатися, що тест червоний із зрозумілим повідомленням, потім повернути. Тест, що лишився зеленим на поломці, нічого не перевіряє — а AI часто пише саме такі."
                ],
                keyPoints: ["зламати", "побачити червоний", "повернути", "зелений ≠ правильний"],
                refs: [R.stryker]
            }
        ]
    });
})();
