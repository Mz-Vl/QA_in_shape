/**
 * Topic: Playwright locators & web-first assertions (with TypeScript in the snippets).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 * APIs checked against @playwright/test 1.65 type definitions.
 */
(function () {
    const DOCS = "https://playwright.dev/docs";
    const R = {
        locators: { title: "Playwright: Locators", url: `${DOCS}/locators` },
        byRole: { title: "Playwright: getByRole", url: `${DOCS}/locators#locate-by-role` },
        byLabel: { title: "Playwright: getByLabel", url: `${DOCS}/locators#locate-by-label` },
        byText: { title: "Playwright: getByText", url: `${DOCS}/locators#locate-by-text` },
        byTestId: { title: "Playwright: getByTestId", url: `${DOCS}/locators#locate-by-test-id` },
        filter: { title: "Playwright: Filtering locators", url: `${DOCS}/locators#filtering-locators` },
        strict: { title: "Playwright: Strictness", url: `${DOCS}/locators#strictness` },
        lists: { title: "Playwright: Lists", url: `${DOCS}/locators#lists` },
        locatorApi: { title: "Playwright: Locator API", url: `${DOCS}/api/class-locator` },
        actionability: { title: "Playwright: Auto-waiting", url: `${DOCS}/actionability` },
        assertions: { title: "Playwright: Assertions", url: `${DOCS}/test-assertions` },
        locatorAssertions: { title: "Playwright: LocatorAssertions", url: `${DOCS}/api/class-locatorassertions` },
        pageAssertions: { title: "Playwright: PageAssertions", url: `${DOCS}/api/class-pageassertions` },
        soft: { title: "Playwright: Soft assertions", url: `${DOCS}/test-assertions#soft-assertions` },
        poll: { title: "Playwright: expect.poll", url: `${DOCS}/test-assertions#expectpoll` },
        bestPractices: { title: "Playwright: Best practices", url: `${DOCS}/best-practices` },
        pom: { title: "Playwright: Page object models", url: `${DOCS}/pom` },
        timeouts: { title: "Playwright: Timeouts", url: `${DOCS}/test-timeouts` },
        testIdAttr: { title: "Playwright: testIdAttribute", url: `${DOCS}/locators#set-a-custom-test-id-attribute` },
        aria: { title: "MDN: ARIA roles", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles" }
    };

    QS.registerTopic({
        id: "pw-locators",
        sources: [R.locators, R.actionability, R.assertions, R.locatorAssertions, R.bestPractices],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Локатор — як пояснити другу, яку кнопку натиснути: «зелена кнопка Зберегти внизу форми», а не «третій div у п'ятому div». Перший опис переживе редизайн, другий — ні.",
            qa: "стабільні локатори — головна причина, чому тести не ламаються від кожної зміни верстки."
        },
        intro: [
            {
                title: "Який локатор обрати",
                blocks: [
                    "Головна ідея: шукай елемент так, як його бачить **користувач** (роль, підпис, текст), а не так, як його зверстав розробник (класи, вкладеність `div`).",
                    { list: [
                        "`getByRole` — кнопки, посилання, поля, чекбокси, заголовки. Перший вибір майже завжди.",
                        "`getByLabel` — поле форми за підписом `<label>` або `aria-label`.",
                        "`getByPlaceholder` — поле без підпису, але з placeholder.",
                        "`getByText` — неінтерактивний текст: повідомлення, абзац.",
                        "`getByAltText` — картинка за `alt`; `getByTitle` — за атрибутом `title`.",
                        "`getByTestId` — коли user-facing ознак немає або вони нестабільні (переклади, динамічний текст)."
                    ] },
                    "CSS і XPath (`page.locator('.btn-primary')`) — крайній варіант: вони ламаються від рефакторингу верстки, хоча поведінка для користувача не змінилася."
                ]
            },
            {
                title: "getByRole: роль + accessible name",
                blocks: [
                    "Роль береться з accessibility tree: `<button>` — `button`, `<a href>` — `link`, `<input type=checkbox>` — `checkbox`, `<h2>` — `heading` з `level: 2`.",
                    "**name** — accessible name: текст кнопки, `<label>` поля, `aria-label`, `alt` картинки.",
                    { code: "page.getByRole('button', { name: 'Зберегти' })\npage.getByRole('heading', { name: 'Кошик', level: 2 })\npage.getByRole('checkbox', { name: 'Запам\\'ятати мене' })" },
                    "За замовчуванням `name` шукається **без урахування регістру й як підрядок**: `{ name: 'Save' }` знайде і «Save draft». `exact: true` — точний збіг з регістром. Для гнучкості є RegExp: `{ name: /save/i }`.",
                    "Інші опції: `checked`, `disabled`, `expanded`, `pressed`, `selected`, `level`, `includeHidden`. Приховані елементи `getByRole` за замовчуванням **не бачить**.",
                    "Бонус: якщо `getByRole` не знаходить кнопку, часто це справжній баг accessibility (кнопка-`div` без ролі чи іконка без підпису)."
                ]
            },
            {
                title: "Звуження: chaining і filter",
                blocks: [
                    "Локатори можна ланцюжити: пошук іде **всередині** попереднього.",
                    { code: "const row = page.getByRole('row').filter({ hasText: 'Ann' });\nawait row.getByRole('button', { name: 'Видалити' }).click();" },
                    { list: [
                        "`filter({ hasText })` / `filter({ hasNotText })` — за текстом усередині.",
                        "`filter({ has })` / `filter({ hasNot })` — за вкладеним локатором (він шукається відносно зовнішнього).",
                        "`filter({ visible: true })` — лише видимі.",
                        "`and()` — обидві умови для того самого елемента; `or()` — будь-який з двох (наприклад, діалог або банер)."
                    ] },
                    "`first()`, `last()`, `nth(i)` працюють, але прив'язують тест до порядку на сторінці. Краще звузити за змістом, а індекси лишити для справді впорядкованих списків."
                ]
            },
            {
                title: "Strictness: один локатор — один елемент",
                blocks: [
                    { simple: "Strictness — як кур'єр, що не віддає посилку, коли в під'їзді дві квартири 12: краще перепитати, ніж віддати не тому." },
                    "Дія (`click`, `fill`) або перевірка одного елемента, коли локатор знайшов **кілька**, падає з помилкою **strict mode violation**.",
                    "Це захист, а не перешкода: тест не клікне випадково не ту з двох кнопок «Видалити».",
                    "Виправлення — точніший локатор (chaining, filter, `exact`), а не механічний `first()`.",
                    "Для кількох елементів є свої інструменти: `toHaveCount`, `toHaveText([...])`, `count()`, `all()`."
                ]
            },
            {
                title: "Auto-waiting і actionability",
                blocks: [
                    { simple: "Auto-waiting — як людина, що чекає, поки двері ліфта повністю відчиняться, і лише тоді заходить. Перед кліком Playwright чекає, поки елемент видимий, стабільний і доступний." },
                    "Перед дією Playwright **сам чекає**, поки елемент готовий. Для `click()`: visible, stable (не анімується), receives events (не перекритий), enabled. Для `fill()`: visible, enabled, editable.",
                    "Тому `waitForTimeout(2000)` перед кліком не потрібен і шкідливий: тест стає і повільнішим, і нестабільним (іноді 2 секунд мало).",
                    "Локатор лінивий: `page.getByRole(...)` нічого не шукає одразу, пошук відбувається при кожній дії чи перевірці. Тому один локатор можна переюзати, навіть коли DOM перемальовується.",
                    "`force: true` пропускає частину перевірок. Це крайній захід, бо так можна клікнути те, що користувач клікнути не може."
                ]
            },
            {
                title: "Web-first assertions",
                blocks: [
                    { simple: "Web-first assertion — як чекати автобус, поглядаючи на табло кожні кілька секунд, а не глянути раз і піти. Перевірка повторюється, доки умова не виконається або не мине timeout." },
                    "`await expect(locator).toBeVisible()` **повторює перевірку**, доки вона не пройде або не мине timeout (за замовчуванням 5 секунд).",
                    "А `expect(await locator.isVisible()).toBe(true)` перевіряє **один раз, зараз**: якщо елемент з'являється через 300 мс, тест упаде. Такі перевірки — головне джерело flaky-тестів.",
                    { list: [
                        "Видимість і стан: `toBeVisible`, `toBeHidden`, `toBeEnabled`, `toBeDisabled`, `toBeChecked`, `toBeFocused`, `toBeAttached`.",
                        "Текст: `toHaveText` (повний текст), `toContainText` (підрядок). Поле вводу — `toHaveValue`.",
                        "Атрибути й кількість: `toHaveAttribute`, `toHaveClass`, `toHaveCount`, `toHaveAccessibleName`.",
                        "Сторінка: `toHaveURL`, `toHaveTitle`."
                    ] },
                    "Ще два інструменти: `expect.soft` — тест не зупиняється на першій помилці; `expect.poll(() => ...)` — повторює функцію, що повертає звичайне значення (наприклад, відповідь API)."
                ]
            },
            {
                title: "TypeScript у Page Object",
                blocks: [
                    "Типи `Page` і `Locator` імпортуються з `@playwright/test`. Локатори в page object створюються один раз у конструкторі: вони ліниві, тож це дешево і безпечно.",
                    { code: "import { type Page, type Locator, expect } from '@playwright/test';\n\nexport class LoginPage {\n  readonly email: Locator;\n  readonly submit: Locator;\n\n  constructor(readonly page: Page) {\n    this.email = page.getByLabel('Email');\n    this.submit = page.getByRole('button', { name: 'Увійти' });\n  }\n\n  async login(email: string) {\n    await this.email.fill(email);\n    await this.submit.click();\n  }\n}" },
                    "`readonly` не дає випадково перезаписати локатор у тесті, а `type` в імпорті показує, що це лише тип: у JavaScript він зникне."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer (multiple choice)
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Вибір локатора",
                scenario: "На формі логіну кнопка `<button class=\"btn btn-primary mt-2\">Увійти</button>`.",
                question: "Який локатор найстійкіший до змін верстки?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "page.locator('.btn.btn-primary')", why: "Класи стилів міняються при редизайні, хоча кнопка лишається тією самою. До того ж `btn-primary` може бути на кількох кнопках." },
                    { text: "page.locator('form > div:nth-child(3) > button')", why: "Прив'язка до структури DOM: обгортка `div` зайва чи нова — і тест упав без жодної зміни поведінки." },
                    { text: "page.getByRole('button', { name: 'Увійти' })", why: "Так: шукає так, як бачить користувач. Зміна класів і вкладеності на нього не впливає." },
                    { text: "page.locator('//button[1]')", why: "XPath за індексом — найкрихкіший варіант: перша кнопка в документі може змінитися будь-коли." }
                ],
                answer: 2,
                explanation: ["Пріоритет: `getByRole` → `getByLabel` → `getByPlaceholder` → `getByText` → `getByTestId`. CSS і XPath — лише коли інших варіантів немає."],
                refs: [R.locators, R.bestPractices]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "getByRole · name",
                scenario: "На сторінці дві кнопки: «Save» і «Save draft».",
                question: "Що станеться з `await page.getByRole('button', { name: 'Save' }).click()`?",
                options: [
                    { text: "Клікне «Save», бо збіг точніший", why: "Playwright не обирає «найкращий» збіг. За замовчуванням name — підрядок без регістру, тож підходять обидві." },
                    { text: "Впаде зі strict mode violation: знайдено 2 елементи", why: "Так: `name` шукається як підрядок, тому «Save draft» теж підходить, а дія з кількома елементами заборонена." },
                    { text: "Клікне першу кнопку на сторінці", why: "Так поводилися старі інструменти. Playwright навмисно падає, щоб тест не клікнув не те." },
                    { text: "Клікне обидві кнопки по черзі", why: "Дія завжди виконується над одним елементом." }
                ],
                answer: 1,
                explanation: ["Виправлення: `getByRole('button', { name: 'Save', exact: true })`. `exact` вмикає точний збіг з урахуванням регістру."],
                refs: [R.byRole, R.strict]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Web-first assertions",
                scenario: "Після кліку «Зберегти» тост «Збережено» з'являється приблизно через 500 мс.",
                question: "Яка перевірка надійна?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "expect(await page.getByText('Збережено').isVisible()).toBe(true);", why: "`isVisible()` перевіряє один раз, у цю мить. Тост ще не з'явився — тест упаде. Класичний flaky." },
                    { text: "await page.waitForTimeout(1000);\nexpect(await page.getByText('Збережено').isVisible()).toBe(true);", why: "Спрацює, поки сервер швидкий. На повільному CI 1 секунди може забракнути, а на швидкому вона просто марнує час." },
                    { text: "await expect(page.getByText('Збережено')).toBeVisible();", why: "Так: web-first assertion повторює перевірку до timeout (5 секунд за замовчуванням) і проходить, щойно тост з'явився." },
                    { text: "expect(page.getByText('Збережено')).toBeTruthy();", why: "Локатор — це об'єкт, він завжди truthy. Перевірка проходить, навіть якщо тосту немає зовсім." }
                ],
                answer: 2,
                explanation: ["Правило: для елементів сторінки — `await expect(locator).to...()`. Значення, отримане через `await locator.isVisible()` чи `textContent()`, — це знімок, а не очікування."],
                refs: [R.assertions, R.locatorAssertions]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Auto-waiting",
                scenario: "Кнопка «Оплатити» спершу disabled, а стає активною після валідації форми.",
                question: "Що робить `await page.getByRole('button', { name: 'Оплатити' }).click()`?",
                options: [
                    { text: "Чекає, поки кнопка стане visible, stable, enabled і не перекрита, і клікає", why: "Так: actionability checks виконуються автоматично перед кожною дією." },
                    { text: "Одразу клікає і падає, бо кнопка disabled", why: "Ні, Playwright чекає enabled-стану в межах timeout." },
                    { text: "Клікає disabled-кнопку, нічого не відбувається, тест іде далі", why: "Без `force: true` Playwright не клікає disabled-елемент, а чекає." },
                    { text: "Чекає рівно 30 секунд перед кліком", why: "Чекання триває рівно стільки, скільки треба. Ліміт — timeout, а не фіксована пауза." }
                ],
                answer: 0,
                explanation: ["`click()`: visible, stable, receives events, enabled. Тому явні паузи перед діями не потрібні."],
                refs: [R.actionability]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Текст · toHaveText vs toContainText",
                scenario: "Заголовок сторінки — «Вітаємо, Ann!».",
                question: "Яка перевірка пройде?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "await expect(heading).toHaveText('Вітаємо');", why: "`toHaveText` з рядком порівнює **увесь** текст (з нормалізацією пробілів). «Вітаємо» ≠ «Вітаємо, Ann!»." },
                    { text: "await expect(heading).toHaveValue('Вітаємо, Ann!');", why: "`toHaveValue` — для полів вводу (`input`, `textarea`, `select`), а не для тексту заголовка." },
                    { text: "await expect(heading).toContainText('вітаємо');", why: "`toContainText` чутливий до регістру за замовчуванням. Для ігнорування — `{ ignoreCase: true }` або RegExp з `/i`." },
                    { text: "await expect(heading).toContainText('Вітаємо');", why: "Так: підрядок з правильним регістром." }
                ],
                answer: 3,
                explanation: ["`toHaveText` — повний текст; `toContainText` — частина; `toHaveText(/Вітаємо/)` з RegExp — теж частковий збіг."],
                refs: [R.locatorAssertions]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Поля форм · toHaveValue",
                scenario: "Після автозаповнення поле Email має містити `ann@example.com`.",
                question: "Як це перевірити?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "await expect(page.getByLabel('Email')).toHaveValue('ann@example.com');", why: "Так: значення поля вводу — це `value`, для нього `toHaveValue`." },
                    { text: "await expect(page.getByLabel('Email')).toHaveText('ann@example.com');", why: "`toHaveText` читає текстовий вміст елемента. У `input` його немає, значення живе у властивості `value`." },
                    { text: "await expect(page.getByLabel('Email')).toHaveAttribute('value', 'ann@example.com');", why: "Атрибут `value` — початкове значення з HTML. Те, що ввів користувач чи скрипт, змінює властивість, а атрибут може лишитися старим." },
                    { text: "expect(await page.getByLabel('Email').inputValue()).toBe('ann@example.com');", why: "Значення правильне, але це одноразовий знімок без повторних спроб. Якщо автозаповнення трохи запізниться — flaky." }
                ],
                answer: 0,
                explanation: ["Для `<select multiple>` — `toHaveValues([...])`, для чекбоксів — `toBeChecked()`."],
                refs: [R.locatorAssertions]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "getByLabel",
                scenario: "Розмітка: `<label for=\"pwd\">Пароль</label> <input id=\"pwd\" type=\"password\">`.",
                question: "Який локатор найприродніший для цього поля?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "page.getByText('Пароль')", why: "Знайде сам `<label>`, а не поле. `fill()` на label, до речі, спрацює (Playwright перенаправить у пов'язане поле), але намір у коді менш очевидний, і є ризик збігу з іншим текстом «Пароль»." },
                    { text: "page.locator('#pwd')", why: "Працює, але id — деталь реалізації. User-facing підпис стабільніший і перевіряє, що label справді прив'язаний." },
                    { text: "page.getByLabel('Пароль')", why: "Так: поле за його підписом, як його бачить користувач (і screen reader)." },
                    { text: "page.getByRole('password')", why: "Ролі `password` немає. Поле пароля не має ARIA-ролі `textbox`, тому для нього якраз зручний `getByLabel`." }
                ],
                answer: 2,
                explanation: ["`getByLabel` знаходить поле за `<label>`, `aria-labelledby` або `aria-label`. Якщо він не знаходить поле — можливо, label не прив'язаний: це баг accessibility."],
                refs: [R.byLabel]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Звуження · filter",
                scenario: "Таблиця користувачів, у кожному рядку кнопка «Видалити». Треба видалити саме Ann.",
                question: "Який варіант найкращий?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "await page.getByRole('button', { name: 'Видалити' }).nth(2).click();", why: "Індекс прив'язує тест до порядку рядків. Сортування чи новий користувач — і видалено не того." },
                    { text: "await page.getByRole('row').filter({ hasText: 'Ann' }).getByRole('button', { name: 'Видалити' }).click();", why: "Так: знайти рядок за змістом, потім кнопку всередині нього." },
                    { text: "await page.getByText('Ann').getByRole('button', { name: 'Видалити' }).click();", why: "`getByText('Ann')` знайде клітинку з іменем, а кнопка лежить в іншій клітинці — всередині тексту її немає." },
                    { text: "await page.locator('tr:has-text(\"Ann\") button').first().click();", why: "Ідея правильна, але це CSS-рядок замість user-facing локаторів, і `first()` маскує ситуацію, коли кнопок у рядку кілька." }
                ],
                answer: 1,
                explanation: ["Схема «контейнер за змістом → елемент усередині»: `row.filter({ hasText })` або `filter({ has: page.getByText('Ann', { exact: true }) })`, якщо «Ann» може бути частиною «Joanna»."],
                refs: [R.filter]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Strictness",
                scenario: "Тест падає: `strict mode violation: getByRole('link', { name: 'Docs' }) resolved to 2 elements` — одне посилання в хедері, друге у футері.",
                question: "Яке виправлення правильне?",
                options: [
                    { text: "Додати `.first()`, щоб тест пройшов", why: "Тест пройде, але завтра порядок зміниться, і він клікне не те. `first()` ховає неоднозначність, а не усуває її." },
                    { text: "Вимкнути strict mode у конфігу", why: "Такого перемикача для локаторів немає, і він був би шкідливим: strictness захищає від кліку не по тому елементу." },
                    { text: "Замінити на CSS-селектор `header a`", why: "Звуження правильне, але через CSS. Те саме можна зробити user-facing способом." },
                    { text: "Звузити область: `page.getByRole('banner').getByRole('link', { name: 'Docs' })`", why: "Так: шукаємо всередині хедера (роль `banner` у `<header>` верхнього рівня). Тепер локатор однозначний і читається як намір." }
                ],
                answer: 3,
                explanation: ["Landmark-ролі допомагають звужувати: `banner` (header), `navigation` (nav), `main`, `contentinfo` (footer), `dialog`."],
                refs: [R.strict, R.aria]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "Антипатерни",
                scenario: "У тесті перед кожним кліком стоїть `await page.waitForTimeout(3000);` «щоб не падало».",
                question: "Чому це погано?",
                options: [
                    { text: "Тест повільніший на 3 секунди на крок і все одно нестабільний: колись 3 секунд не вистачить", why: "Так: фіксована пауза завжди або задовга, або закоротка. Auto-waiting чекає рівно стільки, скільки треба." },
                    { text: "`waitForTimeout` видалено з Playwright", why: "Метод існує, але документація прямо радить не використовувати його в тестах." },
                    { text: "Пауза блокує браузер, і сторінка не завантажується", why: "Пауза не блокує сторінку: вона просто змушує тест чекати." },
                    { text: "Нічим, це хороша практика стабілізації", why: "Це маскування симптому. Причину нестабільності треба знайти: неправильна перевірка, гонка з мережею, анімація." }
                ],
                answer: 0,
                explanation: ["Замість пауз: web-first assertions (`await expect(...).toBeVisible()`), чекання відповіді (`page.waitForResponse`) або стану URL (`toHaveURL`)."],
                refs: [R.bestPractices, R.actionability]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Кількість · toHaveCount",
                scenario: "Після фільтра «Оплачені» в списку має лишитися 3 замовлення. Список оновлюється асинхронно.",
                question: "Яка перевірка надійна?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "expect(await page.getByRole('listitem').count()).toBe(3);", why: "`count()` повертає кількість у цю мить. Якщо список ще не оновився, буде стара кількість — flaky." },
                    { text: "expect(page.getByRole('listitem')).toHaveLength(3);", why: "`toHaveLength` — для масивів і рядків. Локатор не масив, і перевірка не чекає." },
                    { text: "await expect(page.getByRole('listitem')).toHaveCount(3);", why: "Так: повторює підрахунок, доки не стане 3 або не мине timeout." },
                    { text: "await expect(page.getByRole('listitem').nth(2)).toBeVisible();", why: "Перевіряє лише, що є третій елемент. Четвертий і п'ятий теж пройдуть." }
                ],
                answer: 2,
                explanation: ["Для текстів усіх елементів одразу: `await expect(items).toHaveText(['A', 'B', 'C'])` — і кількість, і порядок, і вміст."],
                refs: [R.locatorAssertions, R.lists]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Await",
                scenario: "AI згенерував тест. Він завжди зелений, навіть коли повідомлення про помилку на сторінці немає.",
                question: "Що найімовірніше не так у рядку нижче?",
                snippet: "expect(page.getByText('Невірний пароль')).toBeVisible();",
                snippetLang: "ts",
                options: [
                    { text: "Треба `getByRole('alert')` замість `getByText`", why: "Можливо, кращий локатор, але проблема не в ньому: з `getByRole` тест так само проходив би завжди." },
                    { text: "Бракує `await`: асинхронна перевірка не дочікується, тест закінчується раніше, ніж вона впаде", why: "Так: web-first assertion повертає Promise. Без `await` тест її не чекає, і помилка губиться або вилазить в іншому місці." },
                    { text: "`toBeVisible` не працює з текстом", why: "Працює з будь-яким локатором." },
                    { text: "Треба додати `{ timeout: 10000 }`", why: "Timeout не допоможе, якщо перевірку ніхто не чекає." }
                ],
                answer: 1,
                explanation: [
                    "Матчери для локаторів і сторінки (`toBeVisible`, `toHaveText`, `toHaveURL`...) асинхронні — завжди з `await`. Матчери для звичайних значень (`toBe`, `toEqual`) синхронні.",
                    "Захист: ESLint-правило `@typescript-eslint/no-floating-promises` знаходить такі рядки ще до запуску."
                ],
                refs: [R.assertions]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Зникнення елемента",
                scenario: "Після збереження спінер має зникнути.",
                question: "Яка перевірка надійно чекає зникнення?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "expect(await spinner.isVisible()).toBe(false);", why: "Один знімок. Якщо спінер ще крутиться — падіння; якщо ще не з'явився — хибний успіх." },
                    { text: "await expect(spinner).toBeHidden();", why: "Так: чекає, доки елемент стане невидимим або зникне з DOM (`.not.toBeVisible()` працює так само)." },
                    { text: "await spinner.waitFor();", why: "`waitFor()` без опцій чекає стану `visible` — тобто протилежного." },
                    { text: "await expect(spinner).toHaveCount(1);", why: "Перевіряє, що спінер **є**, а треба, щоб його не було." }
                ],
                answer: 1,
                explanation: ["`toBeHidden` проходить і для прихованого, і для відсутнього в DOM елемента. Якщо треба саме «видалено з DOM» — `toHaveCount(0)` або `not.toBeAttached()`."],
                refs: [R.locatorAssertions]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "getByTestId",
                scenario: "Кнопка — іконка без тексту, а підпис кнопок перекладається на 5 мов.",
                question: "Коли `getByTestId` — правильний вибір?",
                options: [
                    { text: "Завжди: test id найстабільніший, user-facing локатори не потрібні", why: "Test id не перевіряє, що користувач бачить і може натиснути елемент. Він не впаде, якщо підпис зник, а кнопка-`div` не має ролі." },
                    { text: "Ніколи: це антипатерн", why: "Ні, документація прямо називає test id нормальним вибором, коли user-facing ознаки нестабільні." },
                    { text: "Коли немає стабільної ролі чи тексту (переклади, динамічний вміст, іконки), а з командою домовлено про атрибут", why: "Так: test id — явний контракт між тестами й розробкою." },
                    { text: "Лише для елементів усередині iframe", why: "Iframe тут ні до чого: для нього є `contentFrame()` і будь-які локатори всередині." }
                ],
                answer: 2,
                explanation: ["За замовчуванням `getByTestId` шукає `data-testid`. Інший атрибут задається в конфігу: `use: { testIdAttribute: 'data-qa' }`."],
                refs: [R.byTestId, R.testIdAttr]
            },
            {
                id: "mc-015", type: "mc", level: "advanced", category: "getByText · exact",
                scenario: "На сторінці є тексти «Ann» і «Joanna».",
                question: "Що знайде `page.getByText('ann')`?",
                options: [
                    { text: "Нічого: регістр не збігається", why: "За замовчуванням `getByText` нечутливий до регістру." },
                    { text: "Лише «Ann»: це точний збіг", why: "Точний збіг — лише з `exact: true`. За замовчуванням — підрядок." },
                    { text: "Помилку синтаксису", why: "Синтаксис правильний." },
                    { text: "Обидва елементи: підрядок без урахування регістру", why: "Так: «Joanna» містить «anna» → «ann». Дія над таким локатором упаде зі strict mode violation." }
                ],
                answer: 3,
                explanation: ["`getByText('Ann', { exact: true })` — точний збіг з регістром (пробіли все одно нормалізуються). RegExp дає повний контроль: `getByText(/^Ann$/)`."],
                refs: [R.byText]
            },
            {
                id: "mc-016", type: "mc", level: "advanced", category: "Soft assertions",
                scenario: "Перевіряєш на сторінці профілю 6 полів. Хочеш бачити всі розбіжності за один прогін, а не лише першу.",
                question: "Що для цього є в Playwright?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "await expect.soft(page.getByLabel('Імʼя')).toHaveValue('Ann');", why: "Так: soft assertion позначає тест як упалий, але не зупиняє його — наступні перевірки теж виконаються." },
                    { text: "await expect(page.getByLabel('Імʼя')).toHaveValue('Ann', { soft: true });", why: "Такої опції в матчера немає. Soft вмикається через `expect.soft(...)`." },
                    { text: "try { await expect(page.getByLabel('Імʼя')).toHaveValue('Ann'); } catch {}", why: "Так помилка просто проковтнеться, і тест буде зеленим. Це гірше за відсутність перевірки." },
                    { text: "test.fail();", why: "`test.fail()` позначає тест як «очікувано падає». Це про відомі баги, а не про збір помилок." }
                ],
                answer: 0,
                explanation: ["Soft assertions зручні для перевірки багатьох незалежних полів. Для кроків, від яких залежить решта тесту (логін, навігація), лишай звичайні: далі йти немає сенсу."],
                refs: [R.soft]
            },
            {
                id: "mc-017", type: "mc", level: "advanced", category: "expect.poll",
                scenario: "Після кліку «Сформувати звіт» бекенд готує звіт асинхронно. Перевіряєш через API, що статус став `ready`.",
                question: "Як зробити повторювану перевірку для значення, яке не є локатором?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "await expect((await request.get('/reports/7')).json()).resolves.toMatchObject({ status: 'ready' });", why: "Запит виконується один раз. Якщо звіт ще не готовий — падіння без повторів." },
                    { text: "await page.waitForTimeout(5000);", why: "Фіксована пауза: повільно і без гарантії." },
                    { text: "await expect(async () => (await request.get('/reports/7')).json()).toHaveProperty('status', 'ready');", why: "`expect` з функцією не викликає її: перевіряється сама функція, а не результат." },
                    { text: "await expect.poll(async () => (await (await request.get('/reports/7')).json()).status).toBe('ready');", why: "Так: `expect.poll` викликає функцію знову й знову, доки значення не пройде перевірку або не мине timeout." }
                ],
                answer: 3,
                explanation: ["Ще є `await expect(async () => { ...кілька перевірок... }).toPass()` — повторює цілий блок коду."],
                refs: [R.poll]
            },
            {
                id: "mc-018", type: "mc", level: "basic", category: "Сторінка · toHaveURL",
                scenario: "Після логіну має відкритися `/dashboard` (з query-параметрами, які змінюються).",
                question: "Як перевірити перехід?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "expect(page.url()).toContain('/dashboard');", why: "`page.url()` — знімок у цю мить. Переадресація може ще не завершитися." },
                    { text: "await expect(page).toHaveURL(/\\/dashboard/);", why: "Так: web-first, чекає потрібного URL; RegExp ігнорує змінні query-параметри." },
                    { text: "await page.waitForTimeout(2000); expect(page.url()).toBe('/dashboard');", why: "Пауза + неправильне очікування: `page.url()` повертає повний URL з доменом." },
                    { text: "await expect(page.getByText('dashboard')).toBeVisible();", why: "Перевіряє текст на сторінці, а не адресу. Слово «dashboard» може взагалі не відображатися." }
                ],
                answer: 1,
                explanation: ["`toHaveURL` приймає рядок (повний URL або відносний, якщо задано `baseURL`), RegExp або функцію-предикат."],
                refs: [R.pageAssertions]
            },
            {
                id: "mc-019", type: "mc", level: "advanced", category: "getByRole · приховані",
                scenario: "Меню з кнопкою «Профіль» сховане (`display: none`), доки його не розгорнути.",
                question: "Що поверне `await page.getByRole('button', { name: 'Профіль' }).count()` до розгортання?",
                options: [
                    { text: "1: елемент є в DOM", why: "Він є в DOM, але `getByRole` за замовчуванням не бачить прихованих елементів." },
                    { text: "Помилку: елемент прихований", why: "`count()` не падає, він просто рахує." },
                    { text: "0: getByRole за замовчуванням ігнорує приховані елементи", why: "Так: як і screen reader. Щоб врахувати приховані — `includeHidden: true`." },
                    { text: "undefined", why: "`count()` завжди повертає число." }
                ],
                answer: 2,
                explanation: ["Корисна властивість: getByRole знаходить те, що користувач справді може використати. Якщо для мобільної й десктопної версії є дві однакові кнопки, видимою буде лише одна."],
                refs: [R.byRole]
            },
            {
                id: "mc-020", type: "mc", level: "advanced", category: "Локатори · or",
                scenario: "Після кліку «Купити» з'являється або діалог підтвердження, або банер «Товар закінчився».",
                question: "Як дочекатися будь-якого з двох станів одним рядком?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "await expect(page.getByRole('dialog').or(page.getByText('Товар закінчився'))).toBeVisible();", why: "Так: `or()` збігається з будь-яким із двох; перевірка чекає, поки з'явиться хоча б один." },
                    { text: "await expect(page.getByRole('dialog').and(page.getByText('Товар закінчився'))).toBeVisible();", why: "`and()` вимагає, щоб **один і той самий** елемент відповідав обом умовам. Тут таких немає." },
                    { text: "if (await page.getByRole('dialog').isVisible()) { /* ... */ } else { /* ... */ }", why: "Знімок без чекання: одразу після кліку ще нічого не видно, і гілка обереться випадково." },
                    { text: "await Promise.all([expect(dialog).toBeVisible(), expect(banner).toBeVisible()]);", why: "`Promise.all` чекає **обидва** стани, а з'являється лише один — тест упаде за timeout." }
                ],
                answer: 0,
                explanation: ["Якщо видимі обидва, локатор з `or()` знайде два елементи, і перевірка видимості впаде зі strict mode violation. Тоді додай `.first()` або перевір стан окремо."],
                refs: [R.locatorApi]
            },
            {
                id: "mc-021", type: "mc", level: "basic", category: "TypeScript · типи",
                scenario: "Пишеш page object на TypeScript.",
                question: "Як правильно типізувати поле з локатором?",
                codeOptions: true, // class members, not statements: no codeLang, so the parser check is skipped
                options: [
                    { text: "readonly saveButton: ElementHandle;", why: "`ElementHandle` — старий API з прив'язкою до конкретного DOM-вузла. Документація радить локатори." },
                    { text: "readonly saveButton: Promise<Locator>;", why: "Локатор створюється синхронно: `page.getByRole(...)` повертає `Locator`, а не Promise." },
                    { text: "readonly saveButton: HTMLButtonElement;", why: "Це тип DOM у браузері. Тест працює в Node і має доступ до елементів лише через Locator." },
                    { text: "readonly saveButton: Locator;", why: "Так: тип `Locator` з `@playwright/test`, створений у конструкторі." }
                ],
                answer: 3,
                explanation: ["Імпорт: `import { type Page, type Locator } from '@playwright/test';`. Методи page object, що виконують дії, — `async` і повертають `Promise<void>`."],
                refs: [R.pom, R.locatorApi]
            },
            {
                id: "mc-022", type: "mc", level: "advanced", category: "Timeouts",
                scenario: "Звіт формується 12 секунд, а перевірка `await expect(page.getByText('Звіт готовий')).toBeVisible()` падає за 5 секунд.",
                question: "Яке рішення точкове і правильне?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "await expect(page.getByText('Звіт готовий')).toBeVisible({ timeout: 20_000 });", why: "Так: довший timeout лише для цієї повільної операції, решта тестів і далі ловить проблеми за 5 секунд." },
                    { text: "// playwright.config.ts\ndefineConfig({ expect: { timeout: 60_000 } });", why: "Спрацює, але для всіх перевірок: кожен справжній баг тепер чекатиме хвилину, перш ніж упасти." },
                    { text: "await page.waitForTimeout(12_000);", why: "Фіксована пауза: звіт за 13 секунд — і знову падіння." },
                    { text: "test.setTimeout(5_000);", why: "Це timeout усього тесту (за замовчуванням 30 секунд). Зменшення лише пришвидшить падіння." }
                ],
                answer: 0,
                explanation: ["Timeout перевірки (5 с) і timeout тесту (30 с) — різні речі. Якщо очікування довше за timeout тесту, тест упаде за ним, хоч би яким був timeout перевірки."],
                refs: [R.timeouts]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "getByRole", lang: "ts",
                context: "Кнопка з текстом «Зберегти».",
                task: "Напиши локатор кнопки через роль.",
                code: "await page.{{blank}}.click();",
                accept: ["getByRole('button', { name: 'Зберегти' })", "getByRole('button', { name: 'Зберегти', exact: true })"],
                mistakes: [
                    { match: "^locator\\(", example: "locator('.save-btn')", say: "CSS-локатор прив'язаний до верстки. Спробуй user-facing: роль і name." },
                    { match: "^getByText", example: "getByText('Зберегти')", say: "Працює, але для кнопки роль точніша: `getByText` знайде й абзац з таким словом." },
                    { match: "getByRole\\(\\s*['\"`]button['\"`]\\s*,\\s*['\"`]", example: "getByRole('button', 'Зберегти')", say: "Другий аргумент — об'єкт опцій: `{ name: '...' }`." }
                ],
                hint: "`getByRole('роль', { name: '...' })`",
                explanation: ["`getByRole('button', { name: 'Зберегти' })`. Name шукається як підрядок без регістру; `exact: true` — точний збіг."],
                refs: [R.byRole]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "getByLabel", lang: "ts",
                context: "Поле з підписом `<label for=\"email\">Email</label>`.",
                task: "Заповни поле, знайшовши його за підписом.",
                code: "await page.{{blank}}.fill('ann@example.com');",
                accept: ["getByLabel('Email')", "getByLabel('Email', { exact: true })", "getByRole('textbox', { name: 'Email' })"],
                mistakes: [
                    { match: "^getByText", example: "getByText('Email')", say: "`getByText` знайде сам підпис. Для поля за підписом є окремий метод." },
                    { match: "^getByPlaceholder", example: "getByPlaceholder('Email')", say: "Тут немає placeholder, є `<label>`." }
                ],
                hint: "Метод `getBy...`, що шукає поле за `<label>`.",
                explanation: ["`getByLabel('Email')`. Варіант `getByRole('textbox', { name: 'Email' })` теж правильний: name поля береться з label."],
                refs: [R.byLabel]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Web-first assertions", lang: "ts",
                context: "Після збереження має з'явитися текст «Збережено».",
                task: "Напиши повну перевірку видимості.",
                code: "{{blank}};",
                accept: ["await expect(page.getByText('Збережено')).toBeVisible()", "await expect(page.getByText('Збережено', { exact: true })).toBeVisible()"],
                mistakes: [
                    { match: "isVisible", example: "expect(await page.getByText('Збережено').isVisible()).toBe(true)", say: "`isVisible()` — одноразовий знімок без повторів. Потрібна web-first перевірка." },
                    { match: "toBeTruthy", example: "expect(page.getByText('Збережено')).toBeTruthy()", say: "Локатор — об'єкт, він завжди truthy. Така перевірка нічого не перевіряє." }
                ],
                hint: "`await expect(локатор).toBe...()`",
                explanation: ["`await expect(page.getByText('Збережено')).toBeVisible()` — повторює перевірку до timeout."],
                refs: [R.assertions]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Текст", lang: "ts",
                context: "Банер має містити слово «Оплачено» (решта тексту змінюється: сума, дата).",
                task: "Допиши матчер.",
                code: "await expect(page.getByRole('status')).{{blank}};",
                accept: ["toContainText('Оплачено')", "toHaveText(/Оплачено/)"],
                mistakes: [{ match: "^toHaveText\\(\\s*['\"`]", example: "toHaveText('Оплачено')", say: "`toHaveText` з рядком порівнює **весь** текст. Тут потрібен частковий збіг." }],
                hint: "Матчер, що перевіряє частину тексту.",
                explanation: ["`toContainText('Оплачено')` або `toHaveText(/Оплачено/)` — RegExp теж дає частковий збіг."],
                refs: [R.locatorAssertions]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Поля форм", lang: "ts",
                context: "Поле «Місто» має містити значення `Kyiv`.",
                task: "Допиши матчер для значення поля.",
                code: "await expect(page.getByLabel('Місто')).{{blank}};",
                accept: ["toHaveValue('Kyiv')"],
                mistakes: [{ match: "^toHaveText", example: "toHaveText('Kyiv')", say: "У `input` немає текстового вмісту: значення поля — це `value`." }],
                hint: "toHave...",
                explanation: ["`toHaveValue('Kyiv')` — для `input`, `textarea`, `select`."],
                refs: [R.locatorAssertions]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "Звуження · filter", lang: "ts",
                context: "Таблиця замовлень. Треба знайти рядок із номером `#1042`.",
                task: "Допиши фільтр рядка за текстом.",
                code: "const row = page.getByRole('row').{{blank}};\nawait row.getByRole('button', { name: 'Скасувати' }).click();",
                accept: ["filter({ hasText: '#1042' })"],
                mistakes: [
                    { match: "^nth\\(|^first\\(", example: "nth(3)", say: "Індекс прив'язує тест до порядку рядків. Звузь за змістом." },
                    { match: "filter\\(\\s*['\"`]", example: "filter('#1042')", say: "`filter` приймає об'єкт опцій: `{ hasText: ... }`." },
                    { match: "\\{\\s*text\\s*:", example: "filter({ text: '#1042' })", say: "Опція називається `hasText`." }
                ],
                hint: "`filter({ ...: '#1042' })`",
                explanation: ["`filter({ hasText: '#1042' })`. Далі пошук усередині рядка: `row.getByRole(...)`."],
                refs: [R.filter]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "getByRole · exact", lang: "ts",
                context: "Є кнопки «Save» і «Save draft». Потрібна саме «Save».",
                task: "Допиши опції getByRole для точного збігу.",
                code: "page.getByRole('button', {{blank}})",
                accept: ["{ name: 'Save', exact: true }", "{ exact: true, name: 'Save' }", "{ name: /^Save$/ }"],
                mistakes: [{ match: "^\\{\\s*name\\s*:\\s*['\"`]Save['\"`]\\s*\\}$", example: "{ name: 'Save' }", say: "За замовчуванням name — підрядок, тож «Save draft» теж підійде. Потрібна ще одна опція." }],
                hint: "Опція `exact`.",
                explanation: ["`{ name: 'Save', exact: true }` або RegExp з якорями `{ name: /^Save$/ }`."],
                refs: [R.byRole]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Кількість", lang: "ts",
                context: "У кошику мають бути рівно 3 товари (`listitem`).",
                task: "Допиши перевірку кількості.",
                code: "await expect(page.getByRole('listitem')).{{blank}};",
                accept: ["toHaveCount(3)"],
                mistakes: [{ match: "toHaveLength", example: "toHaveLength(3)", say: "`toHaveLength` — для масивів і рядків. Для локатора є свій матчер." }],
                hint: "toHave...",
                explanation: ["`toHaveCount(3)` повторює підрахунок до timeout. `expect(await items.count()).toBe(3)` — одноразовий знімок."],
                refs: [R.locatorAssertions]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Сторінка · URL", lang: "ts",
                context: "Після логіну має відкритися сторінка, URL якої містить `/dashboard`.",
                task: "Напиши перевірку URL з RegExp.",
                code: "{{blank}};",
                accept: ["await expect(page).toHaveURL(/\\/dashboard/)", "await expect(page).toHaveURL(/dashboard/)"],
                mistakes: [{ match: "page\\.url\\(\\)", example: "expect(page.url()).toContain('/dashboard')", say: "`page.url()` — знімок у цю мить. Потрібна перевірка, що чекає." }],
                hint: "`await expect(page).toHave...(/.../)`",
                explanation: ["`await expect(page).toHaveURL(/\\/dashboard/)` — чекає переадресації; RegExp ігнорує домен і query."],
                refs: [R.pageAssertions]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Стан елемента", lang: "ts",
                context: "Чекбокс «Погоджуюсь з умовами» має бути відмічений.",
                task: "Допиши перевірку.",
                code: "await expect(page.getByRole('checkbox', { name: 'Погоджуюсь з умовами' })).{{blank}};",
                accept: ["toBeChecked()"],
                mistakes: [{ match: "toHaveValue", example: "toHaveValue('on')", say: "`value` чекбокса не змінюється від відмітки. Для стану є окремий матчер." }],
                hint: "toBe...",
                explanation: ["`toBeChecked()`; протилежне — `not.toBeChecked()` або `toBeChecked({ checked: false })`."],
                refs: [R.locatorAssertions]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Зникнення", lang: "ts",
                context: "Після завантаження спінер (`page.getByRole('progressbar')`) має зникнути.",
                task: "Допиши матчер.",
                code: "await expect(page.getByRole('progressbar')).{{blank}};",
                accept: ["toBeHidden()", "not.toBeVisible()"],
                mistakes: [{ match: "toHaveCount\\(\\s*1", example: "toHaveCount(1)", say: "Це перевірка, що спінер **є**." }],
                hint: "Протилежність toBeVisible.",
                explanation: ["`toBeHidden()` — проходить і для невидимого, і для видаленого з DOM елемента."],
                refs: [R.locatorAssertions]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Soft assertions", lang: "ts",
                context: "Перевіряєш кілька незалежних полів профілю і хочеш бачити всі розбіжності за прогін.",
                task: "Допиши початок перевірки.",
                code: "await {{blank}}(page.getByLabel('Місто')).toHaveValue('Kyiv');",
                accept: ["expect.soft"],
                mistakes: [{ match: "^softExpect|^soft$", example: "softExpect", say: "Soft — це метод самого `expect`." }],
                hint: "`expect.____`",
                explanation: ["`expect.soft(...)`: тест позначиться як упалий, але продовжить виконання."],
                refs: [R.soft]
            },
            {
                id: "w-013", type: "write", level: "basic", category: "Ланцюжок", lang: "ts",
                context: "У діалозі (`dialog`) є кнопка «Підтвердити». Така сама є і на сторінці за діалогом.",
                task: "Допиши локатор кнопки всередині діалогу.",
                code: "await page.getByRole('dialog').{{blank}}.click();",
                accept: ["getByRole('button', { name: 'Підтвердити' })"],
                mistakes: [{ match: "^locator\\(", example: "locator('button')", say: "Усередині діалогу теж можна шукати user-facing локатором." }],
                hint: "Ланцюжок: ще один `getByRole` усередині діалогу.",
                explanation: ["Пошук іде всередині діалогу, тож кнопка на сторінці за ним не заважає."],
                refs: [R.locators]
            },
            {
                id: "w-014", type: "write", level: "basic", category: "TypeScript · імпорт", lang: "ts",
                context: "Файл page object на TypeScript. Потрібні типи сторінки й локатора.",
                task: "Допиши імпорт лише типів.",
                code: "import { {{blank}} } from '@playwright/test';",
                accept: ["type Page, type Locator", "type Locator, type Page"],
                mistakes: [{ match: "^Page, Locator$|^Locator, Page$", example: "Page, Locator", say: "Працює, але `type` показує, що це лише типи: вони зникнуть із JavaScript (корисно з `verbatimModuleSyntax`)." }],
                hint: "Ключове слово `type` перед кожною назвою.",
                explanation: ["`import { type Page, type Locator } from '@playwright/test';`, або `import type { Page, Locator } from ...`."],
                refs: [R.pom]
            },
            {
                id: "w-015", type: "write", level: "advanced", category: "TypeScript · page object", lang: "ts",
                context: "У page object поле `submit` — локатор кнопки, його не можна перезаписувати.",
                task: "Допиши оголошення поля в класі.",
                code: "export class LoginPage {\n  {{blank}};\n  constructor(readonly page: Page) {\n    this.submit = page.getByRole('button', { name: 'Увійти' });\n  }\n}",
                accept: ["readonly submit: Locator"],
                mistakes: [
                    { match: "Promise<", example: "readonly submit: Promise<Locator>", say: "Локатор створюється синхронно, Promise тут немає." },
                    { match: "^submit\\s*:", example: "submit: Locator", say: "Працює, але поле можна перезаписати. Додай модифікатор, що це забороняє." }
                ],
                hint: "Модифікатор, назва, тип.",
                explanation: ["`readonly submit: Locator;` — тип з `@playwright/test`, `readonly` захищає від перезапису."],
                refs: [R.pom]
            },
            {
                id: "w-016", type: "write", level: "advanced", category: "Timeouts", lang: "ts",
                context: "Звіт генерується до 15 секунд. Лише для цієї перевірки потрібен timeout 20 секунд.",
                task: "Допиши аргумент матчера.",
                code: "await expect(page.getByText('Звіт готовий')).toBeVisible({{blank}});",
                accept: ["{ timeout: 20000 }", "{ timeout: 20_000 }"],
                mistakes: [{ match: "^\\s*20", example: "20000", say: "Матчер приймає об'єкт опцій: `{ timeout: ... }`." }],
                hint: "Об'єкт з однією опцією, значення в мілісекундах.",
                explanation: ["`{ timeout: 20_000 }` — у мілісекундах. Глобальний `expect.timeout` у конфігу краще не роздувати заради одного повільного місця."],
                refs: [R.timeouts]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Вибір локатора",
                front: "Назви пріоритет локаторів у Playwright і поясни, чому CSS — останній.",
                back: [
                    "`getByRole` → `getByLabel` → `getByPlaceholder` → `getByText` → `getByAltText` / `getByTitle` → `getByTestId` → CSS/XPath.",
                    "User-facing локатори відображають те, що бачить користувач, тож переживають рефакторинг верстки. CSS і XPath прив'язані до класів і структури DOM, які змінюються без зміни поведінки."
                ],
                keyPoints: ["getByRole перший", "test id — контракт для складних випадків", "CSS/XPath ламаються від верстки"],
                refs: [R.locators, R.bestPractices]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Web-first assertions",
                front: "Чим `await expect(locator).toBeVisible()` відрізняється від `expect(await locator.isVisible()).toBe(true)`?",
                back: [
                    "Перший варіант **повторює** перевірку, доки вона не пройде або не мине timeout (5 с за замовчуванням).",
                    "Другий бере **знімок** у цю мить. Якщо елемент з'являється трохи пізніше — тест падає. Головне джерело flaky-тестів."
                ],
                keyPoints: ["retry до timeout", "знімок vs очікування", "default expect timeout 5 с"],
                refs: [R.assertions]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Auto-waiting",
                front: "Що Playwright перевіряє перед `click()` і навіщо?",
                back: [
                    "Actionability checks: елемент **visible**, **stable** (не анімується), **receives events** (не перекритий іншим), **enabled**.",
                    "Навіщо: клік відбудеться лише тоді, коли користувач теж зміг би клікнути. Тому явні паузи перед діями не потрібні."
                ],
                keyPoints: ["visible", "stable", "receives events", "enabled", "без waitForTimeout"],
                refs: [R.actionability]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Strictness",
                front: "Що таке strict mode violation і як його правильно виправляти?",
                back: [
                    "Дія чи перевірка одного елемента, коли локатор знайшов кілька, — помилка. Захист від кліку не по тому елементу.",
                    "Виправлення: точніший локатор (ланцюжок від контейнера, `filter`, `exact`). `first()` — лише якщо порядок справді важливий, а не щоб «прибрати помилку»."
                ],
                keyPoints: ["кілька збігів → помилка", "звузити, а не first()", "toHaveCount для кількох"],
                refs: [R.strict]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "getByRole",
                front: "Як `getByRole` матчить `name` за замовчуванням і що змінює `exact: true`?",
                back: [
                    "За замовчуванням — **підрядок без урахування регістру**: `{ name: 'Save' }` знайде «Save draft» і «save».",
                    "`exact: true` — точний збіг з регістром. Для гнучких випадків — RegExp: `{ name: /^save$/i }`."
                ],
                keyPoints: ["підрядок", "без регістру", "exact: true", "RegExp"],
                refs: [R.byRole]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Текст",
                front: "`toHaveText` vs `toContainText` vs `toHaveValue` — коли який?",
                back: [
                    "`toHaveText('...')` — **повний** текст елемента (пробіли нормалізуються).",
                    "`toContainText('...')` — частина тексту.",
                    "`toHaveValue('...')` — значення поля вводу (`input`, `textarea`, `select`): у них немає текстового вмісту."
                ],
                keyPoints: ["повний текст", "підрядок", "value полів"],
                refs: [R.locatorAssertions]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Звуження",
                front: "Як знайти кнопку «Видалити» в рядку таблиці з користувачем Ann — без індексів?",
                back: [
                    { code: "page.getByRole('row')\n  .filter({ hasText: 'Ann' })\n  .getByRole('button', { name: 'Видалити' })" },
                    "Спершу контейнер за змістом, потім елемент усередині. Якщо «Ann» може бути частиною іншого імені — `filter({ has: page.getByRole('cell', { name: 'Ann', exact: true }) })`."
                ],
                keyPoints: ["контейнер за змістом", "filter hasText / has", "ланцюжок усередину", "без nth()"],
                refs: [R.filter]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Retry-інструменти",
                front: "Три способи повторювати перевірку, поки вона не пройде. Коли який?",
                back: [
                    "`await expect(locator).toBe...()` — для елементів і сторінки.",
                    "`await expect.poll(() => value).toBe(...)` — для звичайного значення, яке треба отримувати знову (API, БД, файл).",
                    "`await expect(async () => { ...кілька expect... }).toPass()` — повторює цілий блок."
                ],
                keyPoints: ["web-first", "expect.poll", "toPass"],
                refs: [R.assertions, R.poll]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Антипатерни",
                front: "Назви 5 антипатернів у локаторах і перевірках.",
                back: [
                    { list: [
                        "`waitForTimeout` замість очікування стану;",
                        "CSS за класами стилів і XPath за індексом;",
                        "`nth()` / `first()`, щоб «прибрати» strict mode violation;",
                        "перевірка знімка: `expect(await locator.isVisible()).toBe(true)`, `count()`, `textContent()`;",
                        "`expect(...)` без `await` для асинхронних матчерів."
                    ] }
                ],
                keyPoints: ["паузи", "крихкі селектори", "індекси", "знімки", "без await"],
                refs: [R.bestPractices]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Timeouts",
                front: "Які timeouts є в Playwright Test і їхні значення за замовчуванням?",
                back: [
                    "**Test timeout** — 30 с на тест (разом з fixtures і хуками). `test.setTimeout()` або `timeout` у конфігу.",
                    "**Expect timeout** — 5 с на web-first перевірку. `expect: { timeout }` у конфігу або `{ timeout }` у конкретному матчері.",
                    "**Action / navigation timeout** — за замовчуванням не задані окремо (обмежує test timeout); налаштовуються через `actionTimeout`, `navigationTimeout`."
                ],
                keyPoints: ["test 30 с", "expect 5 с", "точковий timeout у матчері"],
                refs: [R.timeouts]
            },
            {
                id: "f-011", type: "flash", level: "basic", category: "getByTestId",
                front: "Коли доречний `getByTestId` і як змінити атрибут?",
                back: [
                    "Коли немає стабільної ролі чи тексту: переклади, динамічний вміст, іконки без підпису. Test id — явний контракт з розробкою.",
                    "Мінус: не перевіряє, що користувач бачить елемент і може ним скористатися.",
                    "Атрибут за замовчуванням — `data-testid`; змінити: `use: { testIdAttribute: 'data-qa' }`."
                ],
                keyPoints: ["контракт", "не перевіряє accessibility", "testIdAttribute"],
                refs: [R.byTestId, R.testIdAttr]
            },
            {
                id: "f-012", type: "flash", level: "advanced", category: "Accessibility",
                front: "Чому падіння `getByRole` іноді — знахідка, а не проблема тесту?",
                back: [
                    "`getByRole` шукає в accessibility tree — так, як бачить сторінку screen reader.",
                    "Якщо кнопку не знайдено за роллю й name, часто це справжній баг: `div` з onclick замість `button`, іконка без `aria-label`, поле без прив'язаного `<label>`.",
                    "Такий баг варто завести, а не обходити CSS-селектором."
                ],
                keyPoints: ["accessibility tree", "div замість button", "іконка без підпису", "звітувати, а не обходити"],
                refs: [R.byRole, R.aria]
            },
            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Assertions · забутий await", lang: "ts",
                context: "Тест завжди зелений, навіть коли повідомлення «Збережено» не з'являється.",
                code: [
                    "test('user saves profile', async ({ page }) => {",
                    "  await page.goto('/profile');",
                    "  await page.getByLabel('Імʼя').fill('Ann');",
                    "  await page.getByRole('button', { name: 'Зберегти' }).click();",
                    "  expect(page.getByText('Збережено')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  await expect(page.getByText('Збережено')).toBeVisible();",
                notes: { 4: "Клік з `await` — правильно: Playwright сам дочекається, поки кнопка стане клікабельною." },
                hint: "Чи всі асинхронні виклики дочекані?",
                explanation: ["Web-first assertion повертає Promise. Без `await` тест закінчується раніше, ніж перевірка встигне впасти, — і він зелений завжди. Ловить ESLint `no-floating-promises`."],
                refs: [R.locatorAssertions]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Очікування · фіксована пауза", lang: "ts",
                context: "Тест іноді падає на CI, а локально проходить.",
                code: [
                    "test('report is generated', async ({ page }) => {",
                    "  await page.goto('/reports');",
                    "  await page.getByRole('button', { name: 'Згенерувати' }).click();",
                    "  await page.waitForTimeout(3000);",
                    "  await expect(page.getByTestId('report-status')).toHaveText('Готово');",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  // removed: toHaveText on the next line retries until the text appears",
                notes: { 5: "Web-first assertion: сама повторює перевірку, доки текст не з'явиться або не мине timeout." },
                hint: "Який рядок робить тест залежним від швидкості машини?",
                explanation: ["Фіксована пауза або замала (повільний CI → падіння), або завелика (марно витрачений час). `toHaveText` уже чекає. Якщо звіт генерується довше за 5 секунд — `toHaveText('Готово', { timeout: 15_000 })`."],
                refs: [R.assertions, R.bestPractices]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "Локатори · крихкий CSS", lang: "ts",
                context: "Після редизайну картки товару тест упав, хоча кнопка «Купити» на місці.",
                code: [
                    "test('adds product to cart', async ({ page }) => {",
                    "  await page.goto('/products/42');",
                    "  await page.locator('div.card > div:nth-child(3) > button').click();",
                    "  await expect(page.getByTestId('cart-count')).toHaveText('1');",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  await page.getByRole('button', { name: 'Купити' }).click();",
                notes: { 4: "`getByTestId` — стабільний локатор: test id не залежить від верстки." },
                hint: "Який локатор прив'язаний до структури DOM, а не до того, що бачить користувач?",
                explanation: ["Локатор за вкладеністю й `nth-child` ламається від будь-якої зміни верстки. `getByRole` з назвою описує елемент так, як його бачить користувач, і переживає редизайн."],
                refs: [R.byRole, R.bestPractices]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "Локатори · strict mode", lang: "ts",
                context: "Тест падає з `strict mode violation: getByRole('button', { name: 'Видалити' }) resolved to 5 elements`.",
                code: [
                    "test('deletes the order of Ann', async ({ page }) => {",
                    "  await page.goto('/orders');",
                    "  const row = page.getByRole('row').filter({ hasText: 'Ann' });",
                    "  await expect(row).toBeVisible();",
                    "  await page.getByRole('button', { name: 'Видалити' }).click();",
                    "  await expect(row).toBeHidden();",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  await row.getByRole('button', { name: 'Видалити' }).click();",
                notes: { 3: "Правильно: `filter({ hasText })` звужує список рядків до рядка з Ann." },
                hint: "Кнопок «Видалити» стільки ж, скільки рядків. Від чого треба шукати?",
                explanation: ["Локатор, знайдений від `page`, бачить усі кнопки таблиці. Ланцюжок `row.getByRole(...)` шукає лише всередині потрібного рядка."],
                refs: [R.strict, R.filter]
            },
            {
                id: "b-005", type: "bug", level: "advanced", category: "Assertions · знімок без повторів", lang: "ts",
                context: "Тест падає приблизно в одному з десяти запусків: лічильник ще «0».",
                code: [
                    "test('cart counter updates', async ({ page }) => {",
                    "  await page.goto('/products/42');",
                    "  await page.getByRole('button', { name: 'Купити' }).click();",
                    "  expect(await page.getByTestId('cart-count').textContent()).toBe('1');",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await expect(page.getByTestId('cart-count')).toHaveText('1');",
                hint: "Який рядок перевіряє стан один раз і не чекає?",
                explanation: ["`textContent()` бере знімок у момент виклику, а `toBe` порівнює його один раз. Якщо лічильник оновиться на 50 мс пізніше — падіння. `toHaveText` повторює перевірку до timeout."],
                refs: [R.locatorAssertions, R.assertions]
            },
            {
                id: "b-006", type: "bug", level: "advanced", category: "Assertions · кількість", lang: "ts",
                context: "Сторінка тарифів вантажить картки з API. Тест іноді бачить 0 карток замість 3.",
                code: [
                    "test('shows three plans', async ({ page }) => {",
                    "  await page.goto('/pricing');",
                    "  const plans = page.getByTestId('plan-card');",
                    "  expect(await plans.count()).toBe(3);",
                    "  await expect(plans.first()).toContainText('Free');",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await expect(plans).toHaveCount(3);",
                notes: { 3: "Локатор лінивий: тут ще нічого не шукається, тож і чекати нема чого." },
                hint: "`count()` — це знімок чи перевірка з повторами?",
                explanation: ["`count()` рахує елементи один раз, зараз. `toHaveCount(3)` чекає, поки їх стане три."],
                refs: [R.locatorAssertions]
            },
            {
                id: "b-007", type: "bug", level: "basic", category: "Запуск · test.only", lang: "ts",
                context: "Локально з цілого файлу запускається лише один тест.",
                code: [
                    "test.describe('checkout', () => {",
                    "  test('pays with card', async ({ page }) => {",
                    "    await page.goto('/checkout');",
                    "  });",
                    "  test.only('pays with PayPal', async ({ page }) => {",
                    "    await page.goto('/checkout?method=paypal');",
                    "  });",
                    "  test('shows total', async ({ page }) => {",
                    "    await page.goto('/checkout');",
                    "  });",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  test('pays with PayPal', async ({ page }) => {",
                hint: "Шукай слово, яке залишають після дебагу.",
                explanation: ["`test.only` запускає лише позначені тести. Щоб він не потрапив у CI непоміченим, у конфігу ставлять `forbidOnly: !!process.env.CI`: тоді CI падає, якщо знайде `.only`."],
                refs: [R.bestPractices]
            },
            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Хуки",
                context: "У файлі є `beforeAll`, `beforeEach`, `afterEach`, `afterAll` і один тест.",
                task: "Розстав, у якому порядку вони виконаються.",
                steps: ["test.beforeAll", "test.beforeEach", "тіло тесту", "test.afterEach", "test.afterAll"],
                code: true,
                hint: "`All` обгортає весь файл, `Each` — кожен тест.",
                explanation: ["`beforeAll`/`afterAll` — раз на воркер для групи, `beforeEach`/`afterEach` — навколо кожного тесту. У Playwright спільну підготовку частіше роблять fixtures: вони ще й прибирають за собою."],
                refs: [R.bestPractices]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Flaky-тест",
                context: "Тест падає на CI приблизно раз на десять запусків.",
                task: "Розстав кроки розбору по порядку.",
                steps: [
                    "Відтворити локально: npx playwright test --repeat-each=20",
                    "Відкрити trace упалого запуску",
                    "Знайти крок, де стан сторінки не той, і чому",
                    "Виправити причину: очікування, дані чи ізоляцію тестів",
                    "Підтвердити: знову --repeat-each=20 без падінь"
                ],
                hint: "Не можна виправити те, чого не бачиш.",
                explanation: ["`retries` приховують flaky, а не лікують. Trace показує DOM, мережу й консоль на кожному кроці — зазвичай причину видно одразу: гонка, спільні дані, забутий `await`."],
                refs: [R.bestPractices]
            },
            {
                id: "o-003", type: "order", level: "basic", category: "Структура тесту",
                task: "Розстав кроки E2E-тесту «користувач змінює телефон у профілі».",
                steps: [
                    "Arrange: створити тестового користувача через API",
                    "Увійти й відкрити сторінку профілю",
                    "Act: заповнити поле «Телефон» і зберегти",
                    "Assert: web-first перевірка повідомлення й нового значення",
                    "Cleanup: видалити тестового користувача"
                ],
                hint: "Arrange → Act → Assert, і прибрати за собою.",
                explanation: ["Підготовка через API швидша й стабільніша за UI. Кожен тест сам створює свої дані й сам прибирає — тоді тести незалежні й можуть іти паралельно."],
                refs: [R.bestPractices, R.assertions]
            }
        ]
    });
})();
