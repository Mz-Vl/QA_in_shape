/**
 * Topic: Playwright technical screening — how to structure an answer, the questions that come up
 * most (auto-waiting, browser contexts, locators and web-first assertions, fixtures, storageState,
 * parallelism, retries and traces, comparison with Selenium and Cypress), and take-home code that
 * interviewers review.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        actionability: { title: "Playwright: Auto-waiting (actionability checks)", url: `${PW}/actionability` },
        contexts: { title: "Playwright: Isolation (browser contexts)", url: `${PW}/browser-contexts` },
        locators: { title: "Playwright: Locators", url: `${PW}/locators` },
        bestPractices: { title: "Playwright: Best Practices", url: `${PW}/best-practices` },
        assertions: { title: "Playwright: Assertions", url: `${PW}/test-assertions` },
        fixtures: { title: "Playwright: Fixtures", url: `${PW}/test-fixtures` },
        pom: { title: "Playwright: Page object models", url: `${PW}/pom` },
        auth: { title: "Playwright: Authentication", url: `${PW}/auth` },
        mock: { title: "Playwright: Mock APIs", url: `${PW}/mock` },
        parallel: { title: "Playwright: Parallelism", url: `${PW}/test-parallel` },
        sharding: { title: "Playwright: Sharding", url: `${PW}/test-sharding` },
        retries: { title: "Playwright: Retries", url: `${PW}/test-retries` },
        trace: { title: "Playwright: Trace viewer", url: `${PW}/trace-viewer` },
        ci: { title: "Playwright: Continuous Integration", url: `${PW}/ci-intro` },
        config: { title: "Playwright: Test configuration", url: `${PW}/test-configuration` },
        browsers: { title: "Playwright: Browsers", url: `${PW}/browsers` },
        webdriver: { title: "W3C: WebDriver", url: "https://www.w3.org/TR/webdriver2/" },
        cypressTradeoffs: { title: "Cypress Docs: Trade-offs", url: "https://docs.cypress.io/app/references/trade-offs" }
    };

    QS.registerTopic({
        id: "interview-playwright",
        sources: [R.bestPractices, R.actionability, R.fixtures, R.cypressTradeoffs],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Скринінг — як тест-драйв перед купівлею: інтерв'юер за пів години хоче переконатися, що ти справді «їздив» з Playwright, а не лише читав інструкцію.",
            qa: "чіткі відповіді з прикладами з досвіду показують рівень краще, ніж визначення напам'ять."
        },
        intro: [
            {
                title: "Як відповідати на скринінгу",
                blocks: [
                    { simple: "Хороша відповідь — як бутерброд: коротке визначення, приклад з практики і чому це важливо. Без прикладу лишається лише хліб." },
                    "Скринінг перевіряє не пам'ять на API, а **розуміння**: чому інструмент працює саме так і як ти це застосовуєш. Сильна відповідь має структуру:",
                    { list: [
                        "**що це** — одне-два речення без води;",
                        "**навіщо** — яку проблему розв'язує;",
                        "**приклад з практики** — де ти це застосував і що отримав;",
                        "**підводні камені** — обмеження, типові помилки, коли не варто."
                    ] },
                    { list: [
                        "не знаєш — скажи чесно й поясни, **як би з'ясував** (документація, trace, експеримент);",
                        "live coding — **думай уголос**, починай з простого робочого варіанта, потім покращуй;",
                        "тестове завдання — README з запуском, зрозуміла структура, жодних `waitForTimeout`, секретів і `test.only`."
                    ] }
                ]
            },
            {
                title: "Основи: архітектура й очікування",
                blocks: [
                    { list: [
                        "тести працюють **поза браузером** і керують ним через протокол; підтримує Chromium, Firefox і WebKit;",
                        "**Browser → BrowserContext → Page**: context — ізольований «профіль» (cookies, storage), дешевий у створенні; кожен тест отримує свій context;",
                        "**auto-waiting**: перед дією Playwright перевіряє, що елемент видимий, стабільний (не анімується), enabled і отримує події (не перекритий) — **actionability checks**;",
                        "**web-first assertions** (`await expect(locator).toBeVisible()`) повторюють перевірку до таймауту; `expect(await locator.textContent())` перевіряє один раз."
                    ] },
                    { code: "// retries until the text appears or the timeout passes\nawait expect(page.getByTestId('status')).toHaveText('Збережено');\n\n// checks once: flaky if the text arrives a moment later\nexpect(await page.getByTestId('status').textContent()).toBe('Збережено');" }
                ]
            },
            {
                title: "Локатори й assertions",
                blocks: [
                    { list: [
                        "пріоритет: `getByRole` (з `name`) → `getByLabel` / `getByPlaceholder` → `getByText` → `getByTestId`; CSS і XPath — останній варіант;",
                        "локатор **лінивий**: шукає елемент у момент дії, тому не «застаріває» після перерендеру;",
                        "**strict mode**: дія над локатором, що знайшов кілька елементів, падає — уточнити через `filter`, ланцюжок чи `name`;",
                        "`expect.soft` — перевірка не зупиняє тест, а збирає всі падіння в кінці;",
                        "`toHaveScreenshot` — візуальне порівняння з еталоном (той самий браузер і ОС!)."
                    ] },
                    { code: "const row = page.getByRole('row').filter({ hasText: 'Ann' });\nawait row.getByRole('button', { name: 'Видалити' }).click();" }
                ]
            },
            {
                title: "Архітектура фреймворку",
                blocks: [
                    { list: [
                        "**fixtures** (`test.extend`) — підготовка й прибирання поруч, лише для тестів, яким вони потрібні; є scope `test` і `worker`;",
                        "**Page Object** — локатори й дії сторінки в класі; перевірки — переважно в тестах;",
                        "**логін один раз** — setup-проєкт зберігає `storageState`, тести його перевикористовують;",
                        "**дані через API** (`request`) — швидко й незалежно від UI; кожен тест створює свої дані;",
                        "**моки** (`page.route`) — рідкісні стани: помилки, порожні списки, повільна мережа;",
                        "**config**: `projects` (браузери, пристрої, setup), `baseURL` з env, `use` для спільних налаштувань."
                    ] }
                ]
            },
            {
                title: "Стабільність і CI",
                blocks: [
                    { simple: "Питання про flaky — як питання механіку «що робите, коли машина іноді не заводиться?». Чекають не «доливаю бензин», а як ви шукаєте причину." },
                    { list: [
                        "**причини flaky**: перегони (дія раніше, ніж стан готовий), спільні дані між тестами, залежність від порядку, нестабільне оточення;",
                        "**процес**: відтворити (`--repeat-each`), відкрити **trace**, знайти причину, виправити причину, а не додати паузу;",
                        "**retries** на CI (зазвичай 1–2) + `trace: 'on-first-retry'`; тест, що пройшов з повтором, позначається **flaky** — це сигнал, а не успіх;",
                        "**паралельність**: workers — процеси на одній машині; `fullyParallel` — паралельно й тести всередині файлу; **sharding** (`--shard=1/4`) — розподіл між машинами;",
                        "на CI: `forbidOnly`, звіт і trace як артефакти (`if: always()`), браузери через `npx playwright install --with-deps`."
                    ] }
                ]
            },
            {
                title: "Порівняння й поведінкові питання",
                blocks: [
                    { list: [
                        "**Selenium** — протокол WebDriver (W3C), багато мов і екосистема; очікування й ізоляцію будують самі; Grid для паралельності;",
                        "**Cypress** — працює всередині браузера: зручний дебаг, але обмеження з кількома вкладками й доменами, WebKit лише експериментально, тести лише на JS/TS;",
                        "**Playwright** — auto-waiting, кілька браузерів, ізольовані contexts, кілька вкладок і доменів, вбудовані паралельність, trace і API-тести; не для нативних мобільних застосунків."
                    ] },
                    "«Розкажіть про свій фреймворк» чи «про складний баг» — за **STAR**: ситуація, задача, твої дії, результат (бажано з числами: час прогону, кількість flaky, знайдені баги). Говори «я зробив», а не «ми робили», і будь готовий до уточнень по коду."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Auto-waiting",
                question: "Що Playwright перевіряє перед `click()`?",
                options: [
                    { text: "Лише що елемент є в DOM", why: "Цього мало: елемент може бути прихованим чи перекритим." },
                    { text: "Що сторінка повністю завантажилася (`load`)", why: "Подія `load` не гарантує готовність конкретного елемента." },
                    { text: "Що елемент видимий, стабільний, enabled і отримує події (не перекритий)", why: "Так: це actionability checks." },
                    { text: "Нічого: треба додати `waitForTimeout`", why: "Саме тому паузи в Playwright не потрібні." }
                ],
                answer: 2,
                explanation: ["Набір перевірок залежить від дії: для `fill` ще й editable. Повний список — у документації про actionability."],
                refs: [R.actionability]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Ізоляція",
                question: "Що таке BrowserContext і навіщо він тестам?",
                options: [
                    { text: "Ізольований «профіль» браузера (cookies, storage, кеш); кожен тест отримує свій, тому тести не впливають один на одного", why: "Так: і створюється він за мілісекунди, без запуску нового браузера." },
                    { text: "Окремий процес браузера на кожен тест", why: "Браузер один на worker; ізоляцію дає context." },
                    { text: "Вкладка браузера", why: "Вкладка — це Page; у context їх може бути кілька." },
                    { text: "Налаштування `playwright.config.ts`", why: "Config задає параметри, а не ізоляцію між тестами." }
                ],
                answer: 0,
                explanation: ["Два contexts в одному тесті — простий спосіб перевірити взаємодію двох користувачів (чат, спільний документ)."],
                refs: [R.contexts]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Assertions",
                question: "Чому цей рядок іноді падає?",
                snippet: "expect(await page.getByTestId('cart-count').textContent()).toBe('1');",
                snippetLang: "ts",
                options: [
                    { text: "`getByTestId` не можна використовувати в тестах", why: "Можна; test id — нормальний локатор." },
                    { text: "`toBe` не працює з рядками", why: "Працює." },
                    { text: "Бракує `await` перед `expect`", why: "Тут `expect` синхронний — проблема в іншому." },
                    { text: "Текст читається один раз; якщо лічильник оновиться на мить пізніше, перевірка не повториться — потрібен `await expect(locator).toHaveText('1')`", why: "Так: web-first assertion повторює перевірку до таймауту." }
                ],
                answer: 3,
                explanation: ["Класичне питання скринінгу: «чим відрізняються ці два записи?»"],
                refs: [R.assertions]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Локатори",
                question: "Який локатор Playwright рекомендує першим?",
                options: [
                    { text: "XPath — він найточніший", why: "XPath крихкий і прив'язаний до структури DOM." },
                    { text: "`getByRole` з доступним ім'ям", why: "Так: так знаходить елемент користувач і допоміжні технології." },
                    { text: "CSS-клас", why: "Класи змінюються з дизайном." },
                    { text: "`nth()` за індексом", why: "Індекс ламається від будь-якого нового елемента." }
                ],
                answer: 1,
                explanation: ["Далі — `getByLabel`, `getByText`, і `getByTestId`, коли доступного імені немає."],
                refs: [R.locators, R.bestPractices]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Локатори",
                scenario: "Тест падає з «strict mode violation: getByRole('button', { name: 'Видалити' }) resolved to 5 elements».",
                question: "Що це означає і як виправити?",
                options: [
                    { text: "Локатор знайшов кілька елементів, а дія потребує одного; уточнити — `filter` за рядком, ланцюжок від контейнера", why: "Так: strict mode захищає від кліку «не туди»." },
                    { text: "Баг Playwright — оновити версію", why: "Це очікувана поведінка." },
                    { text: "Додати `.first()` завжди", why: "Іноді доречно, але зазвичай приховує неточний локатор." },
                    { text: "Вимкнути strict mode в config", why: "Такої «правильної» опції немає, і це прибрало б захист." }
                ],
                answer: 0,
                explanation: [{ code: "await page.getByRole('row').filter({ hasText: 'Ann' })\n  .getByRole('button', { name: 'Видалити' }).click();" }],
                refs: [R.locators]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Паралельність",
                question: "Чим workers відрізняються від sharding?",
                options: [
                    { text: "Нічим, це синоніми", why: "Це різні рівні паралельності." },
                    { text: "Workers — для API-тестів, sharding — для UI", why: "Обидва для будь-яких тестів." },
                    { text: "Workers — паралельні процеси на одній машині; sharding (`--shard=1/4`) — розподіл набору між кількома машинами CI", why: "Так: їх часто поєднують." },
                    { text: "Sharding запускає тести в різних браузерах", why: "Браузери задають `projects`." }
                ],
                answer: 2,
                explanation: ["Після шардів звіти зливають: `blob`-репортер і `npx playwright merge-reports`."],
                refs: [R.parallel, R.sharding]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Дебаг",
                question: "Навіщо `trace: 'on-first-retry'` у config?",
                options: [
                    { text: "Trace записується для кожного тесту — для повного аудиту", why: "Це `trace: 'on'`; дорого для всього набору." },
                    { text: "Повторює тест, поки не пройде", why: "Повтори задає `retries`." },
                    { text: "Вмикає відео замість trace", why: "Відео — окрема опція `video`." },
                    { text: "Trace записується лише при повторі впалого тесту — є матеріал для дебагу, а зелені прогони не сповільнюються", why: "Так: компроміс між вартістю й діагностикою." }
                ],
                answer: 3,
                explanation: ["Trace містить кроки, DOM-знімки, мережу й консоль. Відкривається `npx playwright show-trace` чи на trace.playwright.dev."],
                refs: [R.trace]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Як відповідати",
                question: "Яка відповідь на «Розкажіть про свій фреймворк» найсильніша?",
                options: [
                    { text: "Перелік технологій: Playwright, TypeScript, GitHub Actions", why: "Без контексту й рішень — схоже на рядок з резюме." },
                    { text: "Що тестуємо й навіщо → структура (fixtures, Page Object, дані через API) → як працює на CI → результат з числами → що б покращив", why: "Так: показує рішення, їх причини й вплив." },
                    { text: "«Ми все робили за best practices»", why: "Загальні слова без прикладів." },
                    { text: "Детальний розбір кожного файлу", why: "Занадто довго: інтерв'юер спитає деталі сам." }
                ],
                answer: 1,
                explanation: ["Готуй 2–3 хвилини розповіді й будь готовий заглибитися в будь-яку частину."],
                refs: [R.bestPractices]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Fixtures",
                question: "Чим fixtures кращі за `beforeEach`?",
                options: [
                    { text: "Підготовка й прибирання поруч, створюються лише для тестів, що їх просять, комбінуються й можуть мати scope `worker`", why: "Так: це й інкапсуляція, і швидкість." },
                    { text: "`beforeEach` у Playwright не працює", why: "Працює; просто масштабується гірше." },
                    { text: "Fixtures виконуються швидше, бо в окремому потоці", why: "Справа не в потоках." },
                    { text: "Fixtures не потребують `await`", why: "Потребують — зокрема `await use(...)`." }
                ],
                answer: 0,
                explanation: [{ code: "export const test = base.extend<{ cartPage: CartPage }>({\n  cartPage: async ({ page }, use) => {\n    await use(new CartPage(page));\n  },\n});" }],
                refs: [R.fixtures]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Порівняння",
                question: "Яка відмінність Playwright від Cypress найчастіше звучить на співбесідах?",
                options: [
                    { text: "Cypress не вміє клікати", why: "Вміє." },
                    { text: "Playwright працює лише в Chrome", why: "Chromium, Firefox і WebKit." },
                    { text: "Cypress швидший у будь-якому випадку", why: "Залежить від набору; у Playwright вбудована паралельність." },
                    { text: "Playwright керує браузером ззовні: кілька вкладок і доменів, WebKit, різні мови; Cypress працює всередині браузера з обмеженнями на вкладки й домени", why: "Так: архітектура визначає можливості." }
                ],
                answer: 3,
                explanation: ["Не кажи «Cypress гірший»: назви компроміси — у Cypress зручний інтерактивний дебаг і велика спільнота."],
                refs: [R.cypressTradeoffs, R.browsers]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Як відповідати",
                question: "Тебе питають про API Playwright, якого ти не знаєш. Що відповісти?",
                options: [
                    { text: "Вигадати впевнену відповідь", why: "Інтерв'юер помітить — і довіра до решти відповідей впаде." },
                    { text: "Мовчати", why: "Втрачаєш шанс показати мислення." },
                    { text: "Чесно сказати, що не використовував, і пояснити, як би з'ясував і що схоже знаєш", why: "Так: показує чесність і вміння розбиратися." },
                    { text: "Сказати, що це непотрібна функція", why: "Звучить як захисна реакція." }
                ],
                answer: 2,
                explanation: ["«Не працював з `clock`, але знаю, що в Playwright є API для керування часом — подивився б документацію й зробив маленький експеримент»."],
                refs: [R.bestPractices]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Авторизація",
                question: "Як не логінитися через UI в кожному тесті?",
                options: [
                    { text: "Запускати всі тести в одному context послідовно", why: "Тести стають залежними й не паралеляться." },
                    { text: "Setup-проєкт логіниться один раз і зберігає `storageState`; тести підхоплюють його через `use.storageState`", why: "Так: швидко й ізольовано." },
                    { text: "Вимкнути авторизацію на тестовому середовищі", why: "Тоді тести не перевіряють реальну поведінку." },
                    { text: "Додати логін у `afterAll`", why: "Логін після тестів не допоможе." }
                ],
                answer: 1,
                explanation: ["Сам логін через UI перевіряє окремий тест; для ролей — окремі файли стану."],
                refs: [R.auth]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Assertions",
                question: "Коли доречний `expect.soft`?",
                options: [
                    { text: "Завжди: так тести ніколи не падають", why: "Падають — але в кінці тесту." },
                    { text: "Коли перевірка необов'язкова й результат не важливий", why: "Важливий: soft-падіння робить тест червоним." },
                    { text: "Для очікування елемента замість `toBeVisible`", why: "Очікування дає будь-яка web-first assertion." },
                    { text: "Коли на одній сторінці кілька незалежних перевірок і корисно побачити всі падіння за один прогін", why: "Так: наприклад, поля профілю чи підсумки замовлення." }
                ],
                answer: 3,
                explanation: ["Якщо наступні кроки залежать від перевірки — вона має бути звичайною, інакше тест піде далі в зламаному стані."],
                refs: [R.assertions]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Мережа",
                question: "Для чого найчастіше використовують `page.route` у UI-тестах?",
                options: [
                    { text: "Підмінити відповіді API: помилки, порожні списки, повільну мережу — стани, які важко отримати від справжнього бекенду", why: "Так: детерміновані перевірки рідкісних сценаріїв." },
                    { text: "Перейти на іншу сторінку", why: "Це `page.goto`." },
                    { text: "Задати маршрути застосунку", why: "Маршрутизація — справа застосунку, а не тестів." },
                    { text: "Пришвидшити всі тести, замокавши весь бекенд", why: "Тоді жоден тест не перевіряє інтеграцію." }
                ],
                answer: 0,
                explanation: ["Баланс: більшість тестів — на справжньому бекенді, моки — для станів, які інакше не відтворити."],
                refs: [R.mock]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Assertions", lang: "ts",
                context: "Дочекайся, поки з'явиться повідомлення «Збережено».",
                task: "Допиши web-first assertion.",
                code: "await expect(page.getByText('Збережено')).{{blank}}();",
                accept: ["toBeVisible"],
                hint: "Видимий.",
                explanation: ["Web-first assertion повторює перевірку до таймауту."],
                refs: [R.assertions]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Локатори", lang: "ts",
                context: "Знайди кнопку «Увійти» рекомендованим локатором.",
                task: "Допиши метод.",
                code: "await page.{{blank}}('button', { name: 'Увійти' }).click();",
                accept: ["getByRole"],
                hint: "За роллю.",
                explanation: ["`getByRole` з `name` — перший вибір."],
                refs: [R.locators]
            },
            {
                id: "w-003", type: "write", level: "advanced", category: "Fixtures", lang: "ts",
                context: "Створи свій `test` з fixture `user`.",
                task: "Допиши метод.",
                code: "import { test as base } from '@playwright/test';\nexport const test = base.{{blank}}<{ user: string }>({ user: 'ann@example.com' });",
                accept: ["extend"],
                hint: "Розширити.",
                explanation: ["`test.extend` додає fixtures; значення може бути й функцією з `use`."],
                refs: [R.fixtures]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Авторизація", lang: "ts",
                context: "Тести мають стартувати вже залогіненими, зі збереженого файлу.",
                task: "Допиши опцію `use`.",
                code: "export default { use: { {{blank}}: 'playwright/.auth/user.json' } };",
                accept: ["storageState"],
                hint: "Стан сховища.",
                explanation: ["Файл створює setup-проєкт: логін і `page.context().storageState({ path })`."],
                refs: [R.auth]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Дебаг", lang: "ts",
                context: "Записувати trace лише для повторної спроби впалого тесту.",
                task: "Допиши значення.",
                code: "export default { retries: 2, use: { trace: '{{blank}}' } };",
                accept: ["on-first-retry"],
                mistakes: [{ match: "^on$", example: "on", say: "`on` записує trace для кожного тесту — дорого. Потрібно лише для повтору." }],
                hint: "on-…",
                explanation: ["`on-first-retry` — типовий вибір для CI."],
                refs: [R.trace]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "CLI", lang: "bash",
                context: "Запусти тести в інтерактивному UI mode.",
                task: "Допиши прапорець.",
                code: "npx playwright test --{{blank}}",
                accept: ["ui"],
                hint: "Дві літери.",
                explanation: ["UI mode: watch, кроки, DOM-знімки, локатори."],
                refs: [R.trace]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "CLI", lang: "bash",
                context: "Відкрий trace, скачаний з артефактів CI.",
                task: "Допиши команду.",
                code: "npx playwright {{blank}} trace.zip",
                accept: ["show-trace"],
                hint: "show-…",
                explanation: ["Або перетягни файл на trace.playwright.dev."],
                refs: [R.trace]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Auto-waiting", lang: "text",
                context: "Перевірки перед дією: елемент видимий, стабільний, enabled, отримує події.",
                task: "Як вони називаються в документації Playwright? Одне слово.",
                accept: ["actionability", "actionability checks"],
                hint: "action…",
                explanation: ["Actionability checks — основа auto-waiting."],
                refs: [R.actionability]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Assertions", lang: "ts",
                context: "Перевірка не повинна зупиняти тест: зібрати всі падіння в кінці.",
                task: "Допиши.",
                code: "await expect.{{blank}}(page.getByTestId('total')).toHaveText('$10');",
                accept: ["soft"],
                hint: "М'яка.",
                explanation: ["`expect.soft` — для незалежних перевірок на одній сторінці."],
                refs: [R.assertions]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Локатори", lang: "ts",
                context: "Залиш лише рядок таблиці з текстом «Ann».",
                task: "Допиши метод.",
                code: "const row = page.getByRole('row').{{blank}}({ hasText: 'Ann' });",
                accept: ["filter"],
                hint: "Відфільтрувати.",
                explanation: ["`filter` з `hasText` чи `has` — спосіб уточнити локатор без CSS."],
                refs: [R.locators]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Порівняння", lang: "text",
                context: "Стандартний протокол W3C, через який Selenium керує браузером.",
                task: "Як він називається?",
                accept: ["webdriver", "w3c webdriver"],
                hint: "Web…",
                explanation: ["WebDriver. Playwright використовує власні протоколи керування браузерами."],
                refs: [R.webdriver]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Основи", lang: "list",
                context: "Playwright підтримує три браузерні рушії.",
                task: "Назви їх через кому англійською.",
                accept: ["chromium, firefox, webkit"],
                hint: "Chrome, Firefox і Safari — під капотом.",
                explanation: ["WebKit — рушій Safari; це дає змогу ловити специфічні для Safari баги навіть на Linux."],
                refs: [R.browsers]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Тестове завдання", lang: "ts",
                context: "Тестове завдання кандидата: тест іноді падає на CI.",
                code: [
                    "test('adds a product to the cart', async ({ page }) => {",
                    "  await page.goto('/products/42');",
                    "  await page.getByRole('button', { name: 'Додати в кошик' }).click();",
                    "  expect(await page.getByTestId('cart-count').textContent()).toBe('1');",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await expect(page.getByTestId('cart-count')).toHaveText('1');",
                notes: { 2: "Відносний шлях з `baseURL` — добре.", 3: "Кнопка за роллю й назвою — добре." },
                hint: "Скільки разів читається лічильник?",
                explanation: ["Текст читається один раз. Web-first assertion повторює перевірку до таймауту."],
                refs: [R.assertions]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Тестове завдання", lang: "ts",
                context: "Тестове завдання кандидата: тест зелений, навіть коли замовлення не оформлюється.",
                code: [
                    "test('places an order', async ({ page }) => {",
                    "  await page.getByRole('button', { name: 'Оформити замовлення' }).click();",
                    "  expect(page.getByText('Замовлення оформлено')).toBeVisible();",
                    "  await expect(page).toHaveURL(/\\/orders\\/\\d+/);",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  await expect(page.getByText('Замовлення оформлено')).toBeVisible();",
                notes: { 2: "Кнопка за роллю — добре.", 4: "Перевірка URL з `await` — правильно." },
                hint: "Що повертає web-first assertion?",
                explanation: ["Web-first assertion повертає Promise. Без `await` перевірка не дочекається результату, а тест не впаде через неї. Лінтер `@typescript-eslint/no-floating-promises` ловить такі місця."],
                refs: [R.assertions]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "Відповідь на питання", lang: "text",
                context: "Відповідь кандидата на «Як Playwright чекає на елементи?». Один пункт показує нерозуміння.",
                code: [
                    "Як Playwright чекає на елементи:",
                    "- перед дією перевіряє, що елемент видимий, стабільний, enabled і отримує події;",
                    "- web-first assertions повторюють перевірку до таймауту;",
                    "- тому я додаю waitForTimeout(1000) перед кожним кліком для надійності;",
                    "- на конкретну відповідь сервера чекаю через waitForResponse, коли це потрібно."
                ].join("\n"),
                bug: 4,
                fix: "- тому паузи не потрібні: чекаю на стан (видимість, текст, URL), а не на час;",
                notes: { 2: "Правильний опис actionability checks.", 3: "Правильно.", 5: "Доречний спосіб чекати на мережу." },
                hint: "Чи потрібна пауза, якщо є auto-waiting?",
                explanation: ["Пауза суперечить попереднім пунктам: сповільнює тести й не гарантує готовності."],
                refs: [R.actionability, R.bestPractices]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Config", lang: "ts",
                context: "Config з тестового завдання. На CI пройшов набір, у якому лишився `test.only`, — запустився один тест.",
                code: [
                    "import { defineConfig, devices } from '@playwright/test';",
                    "export default defineConfig({",
                    "  testDir: './tests',",
                    "  fullyParallel: true,",
                    "  forbidOnly: !process.env.CI,",
                    "  retries: process.env.CI ? 2 : 0,",
                    "  use: { baseURL: process.env.BASE_URL, trace: 'on-first-retry' },",
                    "  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  forbidOnly: !!process.env.CI,",
                notes: { 4: "Паралельність усередині файлів — добре для ізольованих тестів.", 6: "Повтори лише на CI — типово.", 7: "baseURL з env і trace на повторі — добре." },
                hint: "Де саме має бути заборонено `test.only`?",
                explanation: ["Умову інвертовано: `test.only` заборонено локально, а на CI дозволено. Має бути навпаки."],
                refs: [R.config, R.ci]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Тестове завдання", lang: "ts",
                prompt: "Напиши тест логіну для тестового завдання.",
                code: [
                    "test('login', async ({ page }) => {",
                    "  await page.goto('https://staging.example.com/login');",
                    "  await page.locator('//div[2]/form/input[1]').fill('admin@example.com');",
                    "  await page.locator('//div[2]/form/input[2]').fill('P@ssw0rd123');",
                    "  await page.locator('button.btn-primary').click();",
                    "  await page.waitForTimeout(3000);",
                    "  expect(page.url()).toContain('/dashboard');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Крихкі XPath і CSS-класи замість `getByLabel` / `getByRole`", real: true, why: "Ламаються від зміни верстки." },
                    { text: "`waitForTimeout(3000)` замість очікування стану", real: true, why: "Повільно й не гарантує готовності." },
                    { text: "Пароль і повний URL прямо в коді", real: true, why: "Секрети — з env, адреса — через `baseURL`." },
                    { text: "`expect(page.url())` перевіряє один раз — потрібен `await expect(page).toHaveURL(/dashboard/)`", real: true, why: "Web-first assertion дочекається переходу." },
                    { text: "Тест обов'язково має бути в `test.describe`", real: false, why: "Необов'язково: `describe` — для групування." }
                ],
                explanation: [{ code: "await page.goto('/login');\nawait page.getByLabel('Email').fill(process.env.USER_EMAIL!);\nawait page.getByLabel('Пароль').fill(process.env.USER_PASSWORD!);\nawait page.getByRole('button', { name: 'Увійти' }).click();\nawait expect(page).toHaveURL(/\\/dashboard/);" }],
                refs: [R.bestPractices, R.locators]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Page Object", lang: "ts",
                prompt: "Створи Page Object для сторінки логіну.",
                code: [
                    "export class LoginPage {",
                    "  constructor(private page: Page) {}",
                    "  async login(email: string, password: string) {",
                    "    const emailInput = await this.page.$('#email');",
                    "    await emailInput!.fill(email);",
                    "    await this.page.fill('#password', password);",
                    "    await this.page.click('text=Увійти');",
                    "  }",
                    "  async isLoggedIn() {",
                    "    return await this.page.isVisible('.avatar');",
                    "  }",
                    "}",
                    "// in the test: expect(await loginPage.isLoggedIn()).toBe(true);"
                ].join("\n"),
                issues: [
                    { text: "`page.$` повертає ElementHandle — застарілий підхід; локатори лінивіші й надійніші", real: true, why: "Документація радить Locator замість ElementHandle." },
                    { text: "`isVisible` + `toBe(true)` перевіряє один раз, без очікування", real: true, why: "Краще повернути локатор аватара й у тесті `await expect(...).toBeVisible()`." },
                    { text: "Локатори за id і текстом замість ролей і label", real: true, why: "`getByLabel('Email')`, `getByRole('button', { name: 'Увійти' })`." },
                    { text: "Page Object не може приймати `page` в конструкторі", real: false, why: "Може — це стандартний підхід." },
                    { text: "Класи не можна використовувати в тестах Playwright", real: false, why: "Можна; документація має приклад POM на класах." }
                ],
                explanation: ["Тип `Page` імпортується з `@playwright/test`; у фрагменті імпорт опущено."],
                refs: [R.pom, R.locators]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Fixtures", lang: "ts",
                prompt: "Зроби fixture, що створює користувача через API для кожного тесту.",
                code: [
                    "export const test = base.extend<{ user: { id: string; email: string } }>({",
                    "  user: async ({ request }, use) => {",
                    "    const res = await request.post('/api/users', { data: { email: `u${Date.now()}@example.com` } });",
                    "    const user = await res.json();",
                    "    use(user);",
                    "  },",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Бракує `await` перед `use(user)` — тест і прибирання не синхронізовані", real: true, why: "`await use(...)` чекає завершення тесту." },
                    { text: "Немає прибирання після `use`: користувачі накопичуються", real: true, why: "Після `await use(user)` — `await request.delete(`/api/users/${user.id}`)`." },
                    { text: "Немає перевірки статусу створення", real: true, why: "`await expect(res).toBeOK()` — інакше тест впаде пізніше з незрозумілою помилкою." },
                    { text: "Ім'я fixture має починатися з `fixture`", real: false, why: "Такого правила немає." }
                ],
                explanation: [{ code: "await expect(res).toBeOK();\nconst user = await res.json();\nawait use(user);\nawait request.delete(`/api/users/${user.id}`);" }],
                refs: [R.fixtures]
            },
            {
                id: "ai-004", type: "review", level: "basic", category: "Ізоляція", lang: "ts",
                prompt: "Напиши тести: створення замовлення і його скасування.",
                code: [
                    "let orderId: string;",
                    "test.only('creates an order', async ({ page }) => {",
                    "  await page.goto('/checkout');",
                    "  await page.getByRole('button', { name: 'Оформити' }).click();",
                    "  orderId = (await page.getByTestId('order-id').textContent())!;",
                    "});",
                    "test('cancels the order', async ({ page }) => {",
                    "  await page.goto(`/orders/${orderId}`);",
                    "  await page.getByRole('button', { name: 'Скасувати' }).click();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Другий тест залежить від першого через спільну змінну — падає при паралельному запуску, повторі чи окремому запуску", real: true, why: "Кожен тест створює свої дані (наприклад, замовлення через API у fixture)." },
                    { text: "Забутий `test.only`", real: true, why: "Решта тестів не запуститься; на CI це ловить `forbidOnly`." },
                    { text: "Тест скасування нічого не перевіряє", real: true, why: "Потрібна перевірка статусу «Скасовано»." },
                    { text: "`let` на рівні модуля — синтаксична помилка", real: false, why: "Синтаксично правильно; проблема в залежності тестів." }
                ],
                explanation: ["Питання «як зробити тести незалежними?» — одне з найчастіших на скринінгу."],
                refs: [R.bestPractices, R.parallel]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "CI", lang: "yaml",
                prompt: "Налаштуй GitHub Actions для тестового завдання з Playwright.",
                code: [
                    "name: e2e",
                    "on: [push]",
                    "jobs:",
                    "  test:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - uses: actions/setup-node@v4",
                    "        with:",
                    "          node-version: 20",
                    "      - run: npm ci",
                    "      - run: npx playwright test"
                ].join("\n"),
                issues: [
                    { text: "Не встановлено браузери: бракує `npx playwright install --with-deps`", real: true, why: "Без цього тести не запустяться на чистому раннері." },
                    { text: "Звіт і trace не зберігаються як артефакти (`actions/upload-artifact` з `if: always()`)", real: true, why: "Без них впалий тест на CI не продебажити." },
                    { text: "На CI треба запускати з `--headed`", real: false, why: "Навпаки: headless за замовчуванням — норма для CI." },
                    { text: "`ubuntu-latest` не підтримує Playwright", real: false, why: "Підтримує: саме цей раннер у прикладах документації." }
                ],
                explanation: ["Документація Playwright має готовий workflow — порівняй з ним."],
                refs: [R.ci]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Як відповідати",
                task: "Розстав структуру сильної відповіді на технічне питання.",
                steps: [
                    "коротке визначення",
                    "яку проблему це розв'язує",
                    "приклад з власного проєкту",
                    "обмеження й типові помилки"
                ],
                hint: "Що → навіщо → як у мене → де обережно.",
                explanation: ["Ця структура працює для будь-якого питання: fixtures, retries, storageState."],
                refs: [R.bestPractices]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Flaky-тести",
                task: "Питання: «Тест іноді падає на CI. Твої дії?» Розстав кроки.",
                steps: [
                    "відтворити: `--repeat-each` локально чи кілька прогонів на CI",
                    "відкрити trace впалого прогону",
                    "знайти причину: перегони, спільні дані, оточення",
                    "виправити причину: очікування стану, ізоляція даних",
                    "прогнати багато разів і стежити за flaky у звітах"
                ],
                hint: "Відтворити → подивитися → зрозуміти → виправити → переконатися.",
                explanation: ["Сильна відповідь окремо каже, чого не робити: не додавати паузу й не збільшувати retries замість виправлення."],
                refs: [R.retries, R.trace]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Auto-waiting",
                front: "Як працює auto-waiting у Playwright?",
                back: ["Перед дією — actionability checks: видимий, стабільний, enabled, отримує події (для `fill` — ще editable). Web-first assertions повторюють перевірку до таймауту. Тому паузи не потрібні."],
                keyPoints: ["actionability checks", "web-first assertions", "без пауз"],
                refs: [R.actionability]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Ізоляція",
                front: "Browser, BrowserContext, Page — у чому різниця?",
                back: ["Browser — процес браузера. Context — ізольований профіль (cookies, storage); кожен тест отримує свій. Page — вкладка в context."],
                keyPoints: ["browser — процес", "context — ізоляція", "page — вкладка"],
                refs: [R.contexts]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Локатори",
                front: "Пріоритет локаторів і strict mode.",
                back: ["`getByRole` → `getByLabel` / `getByPlaceholder` → `getByText` → `getByTestId` → CSS/XPath. Strict mode: дія над кількома знайденими елементами падає — уточни локатор."],
                keyPoints: ["getByRole першим", "testid — коли немає імені", "strict mode"],
                refs: [R.locators]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Assertions",
                front: "`await expect(locator).toHaveText()` vs `expect(await locator.textContent())`?",
                back: ["Перше — web-first: повторює перевірку до таймауту. Друге читає текст один раз і падає, якщо стан ще не оновився."],
                keyPoints: ["повторює до таймауту", "читає один раз", "flaky"],
                refs: [R.assertions]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Fixtures",
                front: "Fixtures vs `beforeEach`.",
                back: ["Fixture — підготовка й прибирання навколо `await use()`, створюється лише на запит тесту, комбінується, має scope `test` або `worker`. `beforeEach` виконується для всіх тестів блоку."],
                keyPoints: ["await use", "на запит", "scope worker", "комбінуються"],
                refs: [R.fixtures]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Авторизація",
                front: "Як логінитися один раз на весь набір?",
                back: ["Setup-проєкт логіниться й зберігає `storageState` у файл; інші проєкти залежать від нього (`dependencies`) і вказують `use.storageState`. Для ролей — різні файли."],
                keyPoints: ["setup-проєкт", "storageState", "dependencies"],
                refs: [R.auth]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Flaky-тести",
                front: "Що робиш з flaky-тестом?",
                back: ["Відтворюю (`--repeat-each`), дивлюся trace, шукаю причину (перегони, спільні дані, оточення), виправляю причину, перевіряю багатьма прогонами. Retries — для діагностики, а не замість виправлення."],
                keyPoints: ["відтворити", "trace", "причина", "не пауза"],
                refs: [R.retries, R.trace]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Паралельність",
                front: "Workers, fullyParallel, sharding.",
                back: ["Workers — процеси на одній машині (за замовчуванням файли паралельно). `fullyParallel` — паралельно й тести в одному файлі. Sharding — розподіл набору між машинами, звіти зливають `merge-reports`."],
                keyPoints: ["workers — одна машина", "fullyParallel", "shard — кілька машин"],
                refs: [R.parallel, R.sharding]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Порівняння",
                front: "Playwright vs Selenium vs Cypress.",
                back: ["Selenium — WebDriver, багато мов, очікування будують самі. Cypress — у браузері, зручний дебаг, обмеження з вкладками й доменами. Playwright — auto-waiting, Chromium/Firefox/WebKit, contexts, вбудовані паралельність, trace й API-тести."],
                keyPoints: ["WebDriver", "Cypress у браузері", "auto-waiting", "три рушії"],
                refs: [R.cypressTradeoffs, R.webdriver]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Як відповідати",
                front: "Як розповідати про свій досвід на співбесіді?",
                back: ["STAR: ситуація, задача, твої дії, результат — з числами (час прогону, flaky, знайдені баги). «Я зробив», а не «ми». Не знаєш — чесно скажи й поясни, як би з'ясував."],
                keyPoints: ["STAR", "числа", "«я», а не «ми»", "чесне «не знаю»"],
                refs: [R.bestPractices]
            }
        ]
    });
})();
