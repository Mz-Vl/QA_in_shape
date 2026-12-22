/**
 * Topic: Playwright fixtures and Page Object Model — test.extend, use(), teardown, scope,
 * auto and option fixtures, test isolation, Page Objects, POM as fixtures, mergeTests.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        fixtures: { title: "Playwright: Fixtures", url: `${PW}/test-fixtures` },
        isolation: { title: "Playwright: Isolation", url: `${PW}/browser-contexts` },
        pom: { title: "Playwright: Page object models", url: `${PW}/pom` },
        parameterize: { title: "Playwright: Parameterize tests (option fixtures)", url: `${PW}/test-parameterize` },
        timeouts: { title: "Playwright: Timeouts", url: `${PW}/test-timeouts` },
        hooks: { title: "Playwright: Test hooks", url: `${PW}/api/class-test` },
        parallel: { title: "Playwright: Parallelism", url: `${PW}/test-parallel` },
        bestPractices: { title: "Playwright: Best practices", url: `${PW}/best-practices` },
        locators: { title: "Playwright: Locators", url: `${PW}/locators` },
        apiTesting: { title: "Playwright: API testing", url: `${PW}/api-testing` }
    };

    QS.registerTopic({
        id: "pw-fixtures-pom",
        sources: [R.fixtures, R.pom, R.isolation, R.parallel],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Fixture — як офіціант: ти кажеш «мені `page` і залогіненого користувача», він приносить, а після тесту прибирає зі столу. Тобі не треба знати, як усе готували на кухні.",
            qa: "fixtures і Page Object прибирають дублювання: підготовка даних і робота зі сторінкою описані в одному місці, а тести читаються як сценарії."
        },
        intro: [
            {
                title: "Що таке fixture",
                blocks: [
                    "Fixture — підготовка й прибирання, прив'язані до тесту. Тест просто **запитує** потрібне через деструктуризацію: `async ({ page, request }) => ...`.",
                    "Вбудовані: `page`, `context`, `browser`, `browserName`, `request`. Кожен тест отримує **новий** `context` і `page` — cookies й localStorage не перетікають між тестами (ізоляція).",
                    "На відміну від `beforeEach`, fixture можна перевикористати в різних файлах, вона типізована й прибирає за собою в тому самому місці, де створила."
                ]
            },
            {
                title: "Власна fixture: test.extend і use",
                blocks: [
                    { code: "import { test as base } from '@playwright/test';\nimport { TodoPage } from './todo-page';\n\nexport const test = base.extend<{ todoPage: TodoPage }>({\n  todoPage: async ({ page }, use) => {\n    const todoPage = new TodoPage(page);   // setup\n    await todoPage.goto();\n    await use(todoPage);                   // the test runs here\n    await todoPage.removeAll();            // teardown\n  },\n});\nexport { expect } from '@playwright/test';" },
                    { diagram: "fixture-lifecycle" },
                    "Усе до `await use(value)` — setup, після — teardown. Teardown виконується, **навіть якщо тест упав**.",
                    "Без `await` перед `use` teardown почнеться одразу, ще поки тест іде."
                ]
            },
            {
                title: "Лінивість і залежності",
                blocks: [
                    { simple: "Лінива fixture — як страва під замовлення: її готують, лише коли хтось замовив. Тест, якому не потрібна база, не чекає, поки вона підніметься." },
                    "Fixture створюється лише для тих тестів, які її **запитали**. Не запитав `todoPage` — сторінка не відкривається.",
                    "Fixture може запитувати інші fixtures: `loggedInPage: async ({ page, account }, use) => ...`. Playwright сам вибудує порядок і прибере у зворотному.",
                    "Винятки: `{ auto: true }` — fixture запускається для кожного тесту, навіть якщо її ніхто не запитав (логування, перевірка помилок консолі)."
                ]
            },
            {
                title: "Scope, option, timeout",
                blocks: [
                    { list: [
                        "`scope: 'test'` (за замовчуванням) — нова для кожного тесту.",
                        "`scope: 'worker'` — одна на воркер-процес: дорогі ресурси (акаунт на воркер, запуск сервера). Може залежати лише від worker-fixtures (`browser`), а не від `page`.",
                        "`{ option: true }` — налаштування зі значенням за замовчуванням, яке змінюють через `test.use({ role: 'admin' })` або в конфігу проєкту.",
                        "`{ timeout: 60_000 }` — окремий timeout для повільної fixture, щоб вона не з'їдала timeout тесту."
                    ] },
                    { code: "export const test = base.extend<{}, { account: Account }>({\n  account: [async ({ browser }, use, workerInfo) => {\n    const account = await createAccount(`user-${workerInfo.workerIndex}`);\n    await use(account);\n    await deleteAccount(account);\n  }, { scope: 'worker', timeout: 60_000 }],\n});" }
                ]
            },
            {
                title: "Page Object Model",
                blocks: [
                    { simple: "Page Object — як пульт від телевізора: кнопки «гучніше» й «наступний канал» замість дротів усередині. Тест викликає `loginPage.login(user)`, а не шукає поля щоразу заново." },
                    "Page Object — клас, що ховає структуру сторінки: локатори й дії. Тест читається як сценарій, а при зміні верстки правиш одне місце.",
                    { code: "export class LoginPage {\n  readonly email: Locator;\n  readonly password: Locator;\n  readonly submit: Locator;\n\n  constructor(readonly page: Page) {\n    this.email = page.getByLabel('Email');\n    this.password = page.getByLabel('Пароль');\n    this.submit = page.getByRole('button', { name: 'Увійти' });\n  }\n\n  async goto() {\n    await this.page.goto('/login');\n  }\n\n  async login(email: string, password: string) {\n    await this.email.fill(email);\n    await this.password.fill(password);\n    await this.submit.click();\n  }\n}" },
                    { list: [
                        "локатори — `readonly` поля, створені в конструкторі (вони ліниві: нічого не шукають, доки не використаєш);",
                        "методи — дії бізнес-рівня: `login()`, `addToCart()`, а не `clickButton()`;",
                        "перевірки — переважно в тестах, щоб тест було видно як специфікацію;",
                        "жодних `waitForTimeout` — лише auto-waiting і web-first assertions."
                    ] }
                ]
            },
            {
                title: "Page Objects як fixtures",
                blocks: [
                    "Найзручніше — віддавати Page Objects через fixtures: тест не створює їх сам.",
                    { code: "test('user logs in', async ({ loginPage, page }) => {\n  await loginPage.goto();\n  await loginPage.login('ann@example.com', 'secret');\n  await expect(page).toHaveURL(/dashboard/);\n});" },
                    "Набори fixtures з різних файлів поєднує `mergeTests(dbTest, a11yTest)`. Тести імпортують `test` і `expect` з власного `fixtures.ts`, а не з `@playwright/test`.",
                    "Спільний стан через змінні модуля (`let userId`) ламається при паралельному запуску, retry чи запуску одного тесту. Дані — через fixtures."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Fixture · teardown",
                question: "Де у fixture має бути код прибирання (teardown)?",
                options: [
                    { text: "У `test.afterAll` у кожному файлі", why: "Тоді прибирання відірване від створення й повторюється по файлах; fixture для того й існує, щоб тримати їх разом." },
                    { text: "Перед `await use(value)`", why: "Код перед `use` — це setup: він виконується до тесту." },
                    { text: "Після `await use(value)`", why: "Так: `use` повертає керування, коли тест завершився, і далі йде teardown." },
                    { text: "В окремій fixture з назвою `cleanup`", why: "Можна, але незручно: прибирання краще поруч зі створенням того самого ресурсу." }
                ],
                answer: 2,
                explanation: ["Setup → `await use(value)` → teardown. Teardown виконається навіть після падіння тесту."],
                refs: [R.fixtures]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Fixture · лінивість",
                scenario: "У `fixtures.ts` оголошено `todoPage`, яка відкриває сторінку справ. Тест `test('...', async ({ page }) => ...)` її не згадує.",
                question: "Чи виконається setup `todoPage` для цього тесту?",
                options: [
                    { text: "Ні: fixture створюється лише для тестів, які її запитали", why: "Так: fixtures ліниві. Виняток — `{ auto: true }`." },
                    { text: "Так: усі fixtures з `test.extend` виконуються для кожного тесту", why: "Тоді кожен тест платив би за всю підготовку. Fixtures створюються на запит." },
                    { text: "Так, але лише в першому тесті файлу", why: "Це поведінка, схожа на `beforeAll`, а не на fixture." },
                    { text: "Залежить від порядку оголошення fixtures", why: "Порядок оголошення не впливає: впливає, що запитав тест." }
                ],
                answer: 0,
                explanation: ["Лінивість — одна з головних переваг fixtures над `beforeEach`: кожен тест отримує рівно те, що йому потрібно."],
                refs: [R.fixtures]
            },
            {
                id: "mc-003", type: "mc", level: "advanced", category: "Fixture · scope",
                question: "Коли доречний `scope: 'worker'`?",
                options: [
                    { text: "Для `page`, щоб тести працювали швидше", why: "Спільна сторінка між тестами ламає ізоляцію; `page` — test-scoped." },
                    { text: "Для будь-якої fixture: це завжди швидше", why: "Швидше, але дані стають спільними для тестів воркера — ризик залежностей між тестами." },
                    { text: "Коли тест має бачити зміни попереднього тесту", why: "Залежність тестів одне від одного — антипатерн незалежно від scope." },
                    { text: "Для дорогих ресурсів, які безпечно ділити між тестами воркера: акаунт на воркер, запущений сервер", why: "Так: створюється раз на воркер-процес, а тести не мають спільного змінюваного стану." }
                ],
                answer: 3,
                explanation: ["Типовий приклад з документації — окремий акаунт для кожного воркера: `user-${workerInfo.workerIndex}`. Паралельні воркери не заважають один одному."],
                refs: [R.fixtures, R.parallel]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Fixture · teardown при падінні",
                scenario: "Тест упав на середині. Fixture створила користувача і мала видалити його після `await use(user)`.",
                question: "Що станеться з видаленням?",
                options: [
                    { text: "Не виконається: тест упав", why: "Fixtures для того й потрібні, щоб прибирання не залежало від результату тесту." },
                    { text: "Виконається: teardown після `use` запускається незалежно від результату тесту", why: "Так: тому прибирання у fixture надійніше, ніж у кінці тіла тесту." },
                    { text: "Виконається лише при retry", why: "Retry — новий запуск тесту зі своїм setup і teardown." },
                    { text: "Виконається лише з `{ auto: true }`", why: "`auto` про те, чи запускати fixture без запиту, а не про teardown." }
                ],
                answer: 1,
                explanation: ["Прибирання в кінці тіла тесту не виконається, якщо тест упав раніше. У fixture — виконається."],
                refs: [R.fixtures]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Fixture · залежності scope",
                scenario: "Worker-fixture `adminToken` запитує `page`, щоб залогінитись через UI.",
                question: "Що станеться?",
                options: [
                    { text: "Усе спрацює: fixture може запитувати будь-які інші", why: "Не будь-які: worker-fixture живе довше за тест." },
                    { text: "Спрацює, але сторінка закриється після першого тесту", why: "До запуску не дійде: Playwright перевіряє залежності." },
                    { text: "Помилка: worker-fixture не може залежати від test-fixture `page`; можна взяти `browser` і створити сторінку самому", why: "Так: `page` створюється для кожного тесту, а worker-fixture — раз на воркер." },
                    { text: "Playwright автоматично зробить `page` worker-scoped", why: "Такої магії немає: це зламало б ізоляцію тестів." }
                ],
                answer: 2,
                explanation: [
                    { code: "adminToken: [async ({ browser }, use) => {\n  const page = await browser.newPage();\n  // log in, read the token\n  await use(token);\n  await page.close();\n}, { scope: 'worker' }]," },
                    "Ще краще — отримати токен через API, без UI."
                ],
                refs: [R.fixtures]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Fixture · auto",
                scenario: "Треба, щоб кожен тест падав, якщо на сторінці була неперехоплена JS-помилка, — навіть тести, які про це не знають.",
                question: "Як це зробити?",
                options: [
                    { text: "Додати перевірку в кінець кожного тесту", why: "Легко забути, і копія коду в кожному тесті." },
                    { text: "Fixture з `{ auto: true }`, яка слухає `pageerror` і перевіряє після `use`", why: "Так: auto-fixture запускається для кожного тесту без запиту." },
                    { text: "`beforeAll` у кожному файлі", why: "`beforeAll` не має доступу до `page` і виконується раз на файл." },
                    { text: "Опцію `retries: 0` у конфігу", why: "Retries не пов'язані з помилками сторінки." }
                ],
                answer: 1,
                explanation: [{ code: "failOnPageErrors: [async ({ page }, use) => {\n  const errors: string[] = [];\n  page.on('pageerror', e => errors.push(e.message));\n  await use();\n  expect(errors).toEqual([]);\n}, { auto: true }]," }],
                refs: [R.fixtures]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Fixture · option",
                scenario: "Fixture `loggedInPage` логінить користувача з роллю з fixture `role` (за замовчуванням `'customer'`). Тести адмінки мають працювати під адміном.",
                question: "Як найпростіше змінити роль для групи тестів?",
                options: [
                    { text: "Оголосити `role` як `['customer', { option: true }]` і в групі написати `test.use({ role: 'admin' })`", why: "Так: option-fixture задає значення за замовчуванням, а `test.use` перевизначає його для файлу чи describe." },
                    { text: "Скопіювати `loggedInPage` в `loggedInAdminPage`", why: "Працює, але дублює код для кожної ролі." },
                    { text: "Змінити глобальну змінну перед тестами адмінки", why: "Глобальний стан ламається при паралельному запуску." },
                    { text: "Передати роль аргументом у `test()`", why: "У `test()` немає такого параметра: значення fixtures задають через `test.use` або конфіг." }
                ],
                answer: 0,
                explanation: ["Те саме значення можна задати й для projects у `playwright.config.ts`: `use: { role: 'admin' }`."],
                refs: [R.parameterize, R.fixtures]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "POM · локатори",
                question: "Як найкраще оголосити елементи сторінки в Page Object?",
                options: [
                    { text: "У конструкторі: `this.submit = await page.$('.btn')`", why: "`await` у конструкторі неможливий, а `page.$` повертає ElementHandle, що застаріває." },
                    { text: "Зберігати рядки-селектори і викликати `page.click(selector)`", why: "Працює, але це старий стиль: CSS-селектори крихкі, а локатори з auto-waiting зручніші." },
                    { text: "Шукати елементи наново в кожному методі через XPath", why: "Розкидані крихкі селектори — саме те, від чого POM має рятувати." },
                    { text: "`readonly submit: Locator`, створений у конструкторі: `page.getByRole('button', { name: 'Увійти' })`", why: "Так: локатор лінивий, нічого не шукає до використання й щоразу знаходить актуальний елемент." }
                ],
                answer: 3,
                explanation: ["Локатор — це опис, як знайти елемент, а не сам елемент. Тому його безпечно створити один раз у конструкторі."],
                refs: [R.pom, R.locators]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "POM · методи",
                question: "Який метод Page Object найкраще відповідає ідеї POM?",
                options: [
                    { text: "`clickBlueButton()`", why: "Прив'язаний до вигляду, а не до дії: колір зміниться — назва збреше." },
                    { text: "`fillInput(selector, value)`", why: "Просто обгортка над Playwright: тест усе одно знає про селектори." },
                    { text: "`login(email, password)`", why: "Так: дія бізнес-рівня. Тест каже «що», а Page Object знає «як»." },
                    { text: "`waitTwoSeconds()`", why: "Фіксовані паузи — антипатерн, а не дія сторінки." }
                ],
                answer: 2,
                explanation: ["Хороший Page Object читається як мова продукту: `cart.addItem('Чай')`, `checkout.payWithCard(card)`."],
                refs: [R.pom]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "Ізоляція",
                scenario: "Тест A у файлі залогінився. Тест B іде після нього в тому самому файлі.",
                question: "Чи буде тест B залогіненим?",
                options: [
                    { text: "Так: тести одного файлу ділять браузер", why: "Браузер — так, але кожен тест отримує новий BrowserContext з порожніми cookies." },
                    { text: "Ні: кожен тест отримує новий context, тож cookies і localStorage порожні", why: "Так: ізоляція тестів. Для швидкого логіну — `storageState` або fixture." },
                    { text: "Так, якщо тести в одному `describe`", why: "`describe` групує тести, але не ділить між ними context." },
                    { text: "Лише при `workers: 1`", why: "Кількість воркерів не впливає на ізоляцію контекстів." }
                ],
                answer: 1,
                explanation: ["Ізоляція робить тести незалежними: їх можна запускати окремо, у будь-якому порядку й паралельно."],
                refs: [R.isolation]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Спільний стан",
                scenario: "Перший тест створює користувача і записує id у `let userId` на рівні файлу, другий — видаляє його за цим id.",
                question: "Коли це зламається?",
                options: [
                    { text: "Ніколи: тести у файлі йдуть по черзі", why: "Лише за певних умов, і вони часто трапляються." },
                    { text: "Лише на Windows", why: "ОС тут ні до чого." },
                    { text: "Лише якщо змінна оголошена через `const`", why: "Через `const` присвоєння в тесті не скомпілюється взагалі; проблема в самій залежності." },
                    { text: "При запуску другого тесту окремо, при retry чи паралельному запуску (`fullyParallel`)", why: "Так: у другого тесту не буде id. Кожен тест має сам створювати свої дані — через fixture." }
                ],
                answer: 3,
                explanation: ["Окремий воркер, retry, `--grep` чи `test.only` — і змінна `undefined`. Fixture `user` з видаленням після `use` вирішує все."],
                refs: [R.parallel, R.fixtures]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "mergeTests",
                scenario: "У проєкті є два набори fixtures: `dbTest` (тестові дані) і `a11yTest` (перевірки доступності). Потрібні обидва в одному тесті.",
                question: "Як їх поєднати?",
                options: [
                    { text: "`const test = mergeTests(dbTest, a11yTest);`", why: "Так: `mergeTests` поєднує fixtures з кількох `test.extend` в один `test`." },
                    { text: "Викликати `dbTest` і `a11yTest` у тесті по черзі", why: "Тест оголошується однією функцією `test`; дві не поєднати." },
                    { text: "Скопіювати всі fixtures в один файл", why: "Працює, але втрачається модульність." },
                    { text: "`test.use(dbTest, a11yTest)`", why: "`test.use` задає значення опцій, а не поєднує набори fixtures." }
                ],
                answer: 0,
                explanation: ["Те саме для кастомних матчерів: `mergeExpects`."],
                refs: [R.fixtures]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Fixture · типізація",
                question: "Як правильно типізувати fixture `loginPage`?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "const test = base.extend({ loginPage: LoginPage });", why: "Передається клас, а не функція fixture, і тип не вказано." },
                    { text: "const test = base.extend<{ loginPage: LoginPage }>({ loginPage: async ({ page }, use) => { await use(new LoginPage(page)); } });", why: "Так: тип fixtures — у generic, значення — функція з `use`." },
                    { text: "const test = base.extend<LoginPage>({});", why: "Generic описує **об'єкт** fixtures (назва → тип), а не тип однієї з них." },
                    { text: "const test: LoginPage = base.extend({});", why: "`base.extend` повертає новий `test`, а не Page Object." }
                ],
                answer: 1,
                explanation: ["Перший generic — test-fixtures, другий — worker-fixtures: `base.extend<{ todoPage: TodoPage }, { account: Account }>(...)`."],
                refs: [R.fixtures]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Fixture · timeout",
                scenario: "Worker-fixture наповнює базу тестовими даними ~60 секунд, і перший тест кожного воркера падає за timeout.",
                question: "Що зробити?",
                options: [
                    { text: "Збільшити timeout усіх тестів до 2 хвилин", why: "Тоді справжні зависання тестів ловитимуться вдвічі довше." },
                    { text: "Перенести наповнення в кожен тест", why: "Ще повільніше: 60 секунд на кожен тест." },
                    { text: "Дати fixture окремий timeout: `[fn, { scope: 'worker', timeout: 60_000 }]`", why: "Так: повільна fixture отримує свій час і не з'їдає timeout тесту." },
                    { text: "Додати `retries: 2`", why: "Retry повторить те саме падіння." }
                ],
                answer: 2,
                explanation: ["За замовчуванням fixture ділить timeout з тестом. Для повільних, особливо worker-fixtures, — окремий `timeout`."],
                refs: [R.fixtures, R.timeouts]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Fixture · use", lang: "ts",
                context: "Fixture відкриває сторінку справ, віддає її тесту й прибирає після.",
                task: "Допиши рядок, що віддає `todoPage` тесту.",
                code: "const test = base.extend<{ todoPage: TodoPage }>({\n  todoPage: async ({ page }, use) => {\n    const todoPage = new TodoPage(page);\n    await todoPage.goto();\n    {{blank}};\n    await todoPage.removeAll();\n  },\n});",
                accept: ["await use(todoPage)"],
                mistakes: [{ match: "^use\\(", example: "use(todoPage)", say: "Без `await` teardown (`removeAll`) почнеться одразу, ще поки тест іде." }],
                hint: "Функція другого аргументу, і не забудь чекати.",
                explanation: ["`await use(todoPage)` — тест виконується, поки цей виклик не завершиться; потім іде teardown."],
                refs: [R.fixtures]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Fixture · scope", lang: "ts",
                context: "Акаунт має створюватися один раз на воркер-процес, а не для кожного тесту.",
                task: "Допиши опції fixture.",
                code: "const fixtures = {\n  account: [async ({ browser }, use) => {\n    await use(await createAccount());\n  }, {{blank}}],\n};",
                accept: ["{ scope: 'worker' }"],
                mistakes: [{ match: "scope:\\s*['\"`]test", example: "{ scope: 'test' }", say: "`test` — scope за замовчуванням: акаунт створювався б для кожного тесту." }],
                hint: "`{ scope: ... }`",
                explanation: ["`{ scope: 'worker' }`. Worker-fixtures оголошують у другому generic: `base.extend<{}, { account: Account }>`."],
                refs: [R.fixtures]
            },
            {
                id: "w-003", type: "write", level: "advanced", category: "Fixture · auto", lang: "ts",
                context: "Fixture має працювати в кожному тесті, навіть якщо тест її не запитує.",
                task: "Допиши опції fixture.",
                code: "const fixtures = {\n  failOnPageErrors: [async ({ page }, use) => {\n    const errors: string[] = [];\n    page.on('pageerror', e => errors.push(e.message));\n    await use();\n    expect(errors).toEqual([]);\n  }, {{blank}}],\n};",
                accept: ["{ auto: true }"],
                hint: "Опція «запускати автоматично».",
                explanation: ["`{ auto: true }` — fixture запускається для кожного тесту без запиту."],
                refs: [R.fixtures]
            },
            {
                id: "w-004", type: "write", level: "advanced", category: "Fixture · option", lang: "ts",
                context: "Option-fixture `role` за замовчуванням `'customer'`. Тести цього describe мають іти під адміном.",
                task: "Допиши рядок у describe.",
                code: "test.describe('admin area', () => {\n  {{blank}};\n  test('sees all users', async ({ loggedInPage }) => {\n    await loggedInPage.goto('/admin/users');\n  });\n});",
                accept: ["test.use({ role: 'admin' })"],
                hint: "`test.use({ ... })`",
                explanation: ["`test.use` перевизначає значення option-fixtures для файлу чи describe."],
                refs: [R.parameterize]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "POM · локатор", lang: "ts",
                context: "Кнопка «Увійти» на сторінці логіну.",
                task: "Допиши створення локатора в конструкторі Page Object.",
                code: "class LoginPage {\n  readonly submit: Locator;\n  constructor(readonly page: Page) {\n    this.submit = {{blank}};\n  }\n}",
                accept: ["page.getByRole('button', { name: 'Увійти' })", "this.page.getByRole('button', { name: 'Увійти' })"],
                mistakes: [
                    { match: "^await", example: "await page.getByRole('button', { name: 'Увійти' })", say: "Локатор не треба чекати: він лінивий. Та й `await` у конструкторі неможливий." },
                    { match: "locator\\(", example: "page.locator('.btn-primary')", say: "CSS-клас — крихкий локатор. Для кнопки — `getByRole` з назвою." }
                ],
                hint: "`getByRole` з назвою кнопки.",
                explanation: ["`page.getByRole('button', { name: 'Увійти' })` — локатор створюється один раз і щоразу знаходить актуальний елемент."],
                refs: [R.pom, R.locators]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "POM · метод", lang: "ts",
                context: "Метод `login` має дочекатися натискання кнопки `submit`.",
                task: "Допиши останній рядок методу.",
                code: "class LoginPage {\n  async login(email: string, password: string) {\n    await this.email.fill(email);\n    await this.password.fill(password);\n    {{blank}};\n  }\n}",
                accept: ["await this.submit.click()"],
                mistakes: [{ match: "^this\\.submit\\.click", example: "this.submit.click()", say: "Без `await` метод завершиться раніше, ніж клік, і тест піде далі." }],
                hint: "Клік по полю `submit`, дочеканий.",
                explanation: ["`await this.submit.click()` — інакше `await loginPage.login(...)` не дочекається кліку."],
                refs: [R.pom]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Fixture · запит", lang: "ts",
                context: "Тест використовує fixture `todoPage`.",
                task: "Допиши, що тест запитує.",
                code: "test('adds a todo', async ({ {{blank}} }) => {\n  await todoPage.add('Buy milk');\n  await expect(todoPage.items).toHaveText(['Buy milk']);\n});",
                accept: ["todoPage"],
                mistakes: [{ match: "^page$", example: "page", say: "Тест використовує `todoPage` — її й треба запросити: fixtures створюються лише на запит." }],
                hint: "Назва fixture, яку використовує тіло тесту.",
                explanation: ["Деструктуризація першого аргументу — це і є запит fixture."],
                refs: [R.fixtures]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Fixture · залежність", lang: "ts",
                context: "Fixture `loggedInPage` має використати іншу fixture `account` з даними для входу.",
                task: "Допиши, що ще запитує fixture.",
                code: "const fixtures = {\n  loggedInPage: async ({ page, {{blank}} }, use) => {\n    await new LoginPage(page).login(account.email, account.password);\n    await use(page);\n  },\n};",
                accept: ["account"],
                hint: "Назва fixture з даними для входу.",
                explanation: ["Fixtures запитують інші fixtures так само, як тести. Порядок setup і teardown Playwright вибудує сам."],
                refs: [R.fixtures]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Fixture · scope", lang: "text",
                context: "Fixture оголошено без опції `scope`.",
                task: "Який у неї scope? Одне слово.",
                accept: ["test"],
                mistakes: [{ match: "^worker$", example: "worker", say: "Worker-scope треба вмикати явно. За замовчуванням fixture створюється для кожного тесту." }],
                hint: "Для кожного …",
                explanation: ["`test` — нова fixture для кожного тесту."],
                refs: [R.fixtures]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Вбудовані fixtures", lang: "text",
                context: "Вбудована fixture для HTTP-запитів до API без відкриття сторінки.",
                task: "Як вона називається?",
                accept: ["request"],
                mistakes: [{ match: "^page$", example: "page", say: "`page` відкриває браузерну сторінку. Для API без браузера — інша fixture." }],
                hint: "Те, що надсилають на сервер.",
                explanation: ["`request` — APIRequestContext: `await request.post('/api/users', { data })`."],
                refs: [R.apiTesting]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "mergeTests", lang: "ts",
                context: "Є два набори fixtures: `dbTest` і `a11yTest`.",
                task: "Поєднай їх в один `test`.",
                code: "const test = {{blank}};",
                accept: ["mergeTests(dbTest, a11yTest)", "mergeTests(a11yTest, dbTest)"],
                hint: "Функція merge…",
                explanation: ["`mergeTests(dbTest, a11yTest)` — один `test` з fixtures обох наборів."],
                refs: [R.fixtures]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Fixture · timeout", lang: "ts",
                context: "Worker-fixture наповнює базу ~60 секунд. Їй потрібен окремий timeout 60 секунд.",
                task: "Допиши опції fixture.",
                code: "const fixtures = {\n  seededDb: [async ({}, use) => {\n    await use(await seedDatabase());\n  }, {{blank}}],\n};",
                accept: ["{ scope: 'worker', timeout: 60_000 }", "{ scope: 'worker', timeout: 60000 }", "{ timeout: 60_000, scope: 'worker' }", "{ timeout: 60000, scope: 'worker' }"],
                hint: "Дві опції: scope і timeout у мілісекундах.",
                explanation: ["`{ scope: 'worker', timeout: 60_000 }` — fixture не з'їдає timeout першого тесту воркера."],
                refs: [R.fixtures, R.timeouts]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Fixture · await use", lang: "ts",
                context: "Тести з `todoPage` падають: справи зникають одразу після додавання.",
                code: [
                    "const test = base.extend<{ todoPage: TodoPage }>({",
                    "  todoPage: async ({ page }, use) => {",
                    "    const todoPage = new TodoPage(page);",
                    "    await todoPage.goto();",
                    "    use(todoPage);",
                    "    await todoPage.removeAll();",
                    "  },",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "    await use(todoPage);",
                notes: { 6: "Прибирання після `use` — правильне місце для teardown. Біда в тому, що воно почалося зарано." },
                hint: "Коли саме починається teardown?",
                explanation: ["Без `await` fixture не чекає завершення тесту і одразу видаляє справи — тест бачить порожній список."],
                refs: [R.fixtures]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "POM · забутий await", lang: "ts",
                context: "Після `await cart.removeItem('Чай')` тест іноді ще бачить товар у кошику.",
                code: [
                    "class CartPage {",
                    "  constructor(readonly page: Page) {}",
                    "  async removeItem(name: string) {",
                    "    const row = this.page.getByRole('row').filter({ hasText: name });",
                    "    row.getByRole('button', { name: 'Видалити' }).click();",
                    "  }",
                    "}"
                ].join("\n"),
                bug: 5,
                fix: "    await row.getByRole('button', { name: 'Видалити' }).click();",
                notes: { 4: "Фільтр рядка за текстом — правильний спосіб знайти потрібний рядок; локатор не треба чекати." },
                hint: "Чи чекає метод на дію всередині?",
                explanation: ["`await cart.removeItem(...)` чекає лише те, що чекає сам метод. Без `await` перед `click()` метод завершується одразу."],
                refs: [R.pom]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Fixture · scope", lang: "ts",
                context: "Playwright падає ще до тестів: worker fixture «adminToken» cannot depend on a test fixture «page».",
                code: [
                    "const test = base.extend<{}, { adminToken: string }>({",
                    "  adminToken: [async ({ page }, use) => {",
                    "    await page.goto('/login');",
                    "    await use(await page.evaluate(() => localStorage.getItem('token') ?? ''));",
                    "  }, { scope: 'worker' }],",
                    "});"
                ].join("\n"),
                bug: 2,
                fix: "  adminToken: [async ({ browser }, use) => {\n    const page = await browser.newPage();",
                notes: { 5: "Worker-scope для токена — правильно: логін раз на воркер." },
                hint: "Від яких fixtures може залежати worker-fixture?",
                explanation: ["`page` — test-scoped. Worker-fixture бере `browser` і створює сторінку сама (і закриває після `use`). Ще краще — токен через API."],
                refs: [R.fixtures]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Хуки · beforeAll", lang: "ts",
                context: "Playwright падає з помилкою про те, що `page` недоступна в `beforeAll`.",
                code: [
                    "test.describe('reports', () => {",
                    "  test.beforeAll(async ({ page }) => {",
                    "    await page.goto('/reports/seed');",
                    "  });",
                    "  test('shows totals', async ({ page }) => {",
                    "    await page.goto('/reports');",
                    "    await expect(page.getByTestId('total')).toHaveText('42');",
                    "  });",
                    "});"
                ].join("\n"),
                bug: 2,
                fix: "  test.beforeAll(async ({ browser }) => {\n    const page = await browser.newPage();",
                notes: { 5: "У тесті `page` доступна — це звичайна test-fixture." },
                hint: "`beforeAll` виконується раз на воркер, а `page` — для кожного тесту.",
                explanation: ["У `beforeAll` доступні лише worker-fixtures (`browser`). Для підготовки даних краще API або worker-fixture."],
                refs: [R.hooks, R.fixtures]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Fixture · тестові дані", lang: "ts",
                prompt: "Напиши fixture, що створює тестового користувача через API для тесту.",
                code: [
                    "const test = base.extend<{ user: { id: string; email: string } }>({",
                    "  user: async ({ request }, use) => {",
                    "    const res = await request.post('/api/users', { data: { email: 'test@example.com' } });",
                    "    const user = await res.json();",
                    "    await use(user);",
                    "  },",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Користувача ніхто не видаляє після тесту", real: true, why: "Після `await use(user)` має бути видалення: інакше дані накопичуються і впливають на інші тести." },
                    { text: "Фіксований email: паралельні тести й повторні запуски конфліктуватимуть", real: true, why: "Унікальний email (з id воркера чи часом) — інакше «email вже зайнятий»." },
                    { text: "Не перевіряється, що створення вдалося", real: true, why: "Без `expect(res.ok()).toBeTruthy()` тест упаде пізніше й незрозуміло де." },
                    { text: "`request` не можна використовувати у fixtures", real: false, why: "Можна: `request` — звичайна вбудована fixture." },
                    { text: "Тип користувача треба оголосити окремим interface", real: false, why: "Inline-тип цілком нормальний; interface — справа смаку." }
                ],
                explanation: [{ code: "user: async ({ request }, use, testInfo) => {\n  const email = `user-${testInfo.workerIndex}-${Date.now()}@example.com`;\n  const res = await request.post('/api/users', { data: { email } });\n  expect(res.ok()).toBeTruthy();\n  const user = await res.json();\n  await use(user);\n  await request.delete(`/api/users/${user.id}`);\n}," }],
                refs: [R.fixtures, R.apiTesting]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "POM", lang: "ts",
                prompt: "Напиши Page Object для сторінки логіну.",
                code: [
                    "class LoginPage {",
                    "  constructor(private page: Page) {}",
                    "  async login(email: string, password: string) {",
                    "    await this.page.fill('#email', email);",
                    "    await this.page.fill('#password', password);",
                    "    await this.page.click('.btn-primary');",
                    "    await this.page.waitForTimeout(2000);",
                    "  }",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "CSS-селектори замість локаторів за роллю й підписом", real: true, why: "`#email`, `.btn-primary` ламаються від верстки. Краще `getByLabel('Email')`, `getByRole('button', { name: 'Увійти' })`." },
                    { text: "Фіксована пауза `waitForTimeout(2000)`", real: true, why: "Або замала, або марна. Тест має чекати конкретного стану через web-first assertion." },
                    { text: "Селектори розкидані по методу, а не винесені в поля", real: true, why: "Локатори як `readonly` поля в конструкторі — одне місце для змін." },
                    { text: "Метод `login` має бути синхронним", real: false, why: "Дії Playwright асинхронні, тому метод — `async`." },
                    { text: "`private page` — помилка: тести не зможуть отримати сторінку", real: false, why: "Тест і так має `page` з fixture; приховати її в Page Object — нормальний вибір." }
                ],
                explanation: ["Згенерований Page Object часто «працює», але повторює антипатерни з навчальних прикладів: CSS-селектори й паузи. Порівняй з прикладом у теорії."],
                refs: [R.pom, R.bestPractices]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Спільний стан", lang: "ts",
                prompt: "Напиши тести кошика так, щоб не створювати кошик у кожному тесті.",
                code: [
                    "let cartId: string;",
                    "test('creates a cart', async ({ request }) => {",
                    "  const res = await request.post('/api/carts');",
                    "  cartId = (await res.json()).id;",
                    "});",
                    "test('adds an item', async ({ request }) => {",
                    "  const res = await request.post(`/api/carts/${cartId}/items`, { data: { sku: 'SKU-1042' } });",
                    "  expect(res.status()).toBe(201);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Другий тест залежить від першого: окремо, паралельно чи після retry він упаде", real: true, why: "Без першого тесту `cartId` — `undefined`. Дані — через fixture." },
                    { text: "Кошик ніхто не видаляє", real: true, why: "Тестові дані треба прибирати — найзручніше в teardown fixture." },
                    { text: "Перший тест нічого не перевіряє", real: true, why: "Немає жодного `expect`: тест «зелений», навіть якщо API повернув 500." },
                    { text: "`res.json()` не можна викликати для відповіді POST", real: false, why: "Можна для будь-якої відповіді з JSON-тілом." },
                    { text: "201 — неправильний статус для додавання товару", real: false, why: "Додавання створює ресурс (позицію в кошику), 201 тут доречний." }
                ],
                explanation: ["Запит «не створювати в кожному тесті» AI виконав через спільну змінну — найгірший спосіб. Правильно: fixture `cart` (за потреби worker-scoped, якщо тести не змінюють кошик)."],
                refs: [R.fixtures, R.parallel]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Worker-fixture · секрети", lang: "ts",
                prompt: "Додай worker-fixture з адмін-токеном, щоб не логінитися в кожному тесті.",
                code: [
                    "const test = base.extend<{}, { adminToken: string }>({",
                    "  adminToken: [async ({}, use) => {",
                    "    const res = await fetch('https://stage.example.com/api/login', {",
                    "      method: 'POST',",
                    "      body: JSON.stringify({ email: 'admin@example.com', password: 'Admin123!' }),",
                    "    });",
                    "    const { token } = await res.json();",
                    "    await use(token);",
                    "  }, { scope: 'worker' }],",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Пароль адміна прямо в коді — потрапить у репозиторій", real: true, why: "Секрети — зі змінних оточення чи секретів CI: `process.env.ADMIN_PASSWORD`." },
                    { text: "Адреса стенду захардкоджена замість `baseURL`", real: true, why: "Тести не запустиш на іншому стенді без правки коду." },
                    { text: "Немає заголовка `Content-Type: application/json`", real: true, why: "`fetch` з рядком у `body` надсилає `text/plain`; сервер може не розпізнати JSON. Простіше — `playwright.request` з `data`." },
                    { text: "Worker-scope тут недоречний", real: false, why: "Навпаки: токен раз на воркер — саме те, що просили." },
                    { text: "`{}` у параметрах — синтаксична помилка", real: false, why: "Порожня деструктуризація валідна і типова для fixtures без залежностей." }
                ],
                explanation: ["Зверни увагу: AI виконав запит дослівно, але приніс секрет у код і захардкодив середовище. Такі речі рев'юер має ловити першими."],
                refs: [R.fixtures, R.apiTesting]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "Fixture · auto", lang: "ts",
                prompt: "Зроби fixture, що для всіх тестів перевіряє відсутність помилок у консолі.",
                code: [
                    "const test = base.extend<{ consoleErrors: string[] }>({",
                    "  consoleErrors: async ({ page }, use) => {",
                    "    const errors: string[] = [];",
                    "    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });",
                    "    await use(errors);",
                    "    expect(errors).toEqual([]);",
                    "  },",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Fixture не auto: спрацює лише в тестах, які запитали `consoleErrors`", real: true, why: "«Для всіх тестів» — це `[fn, { auto: true }]`." },
                    { text: "Не ловляться неперехоплені винятки сторінки (`pageerror`)", real: true, why: "`console.error` і uncaught exception — різні події; потрібна й `page.on('pageerror', ...)`." },
                    { text: "`expect` у teardown fixture заборонений", real: false, why: "Дозволений: падіння перевірки позначить тест як упалий." },
                    { text: "`page.on` треба викликати після `use`", real: false, why: "Навпаки: підписатися треба до тесту, інакше помилки не потраплять у список." }
                ],
                explanation: [{ code: "failOnConsoleErrors: [async ({ page }, use) => {\n  const errors: string[] = [];\n  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });\n  page.on('pageerror', e => errors.push(e.message));\n  await use();\n  expect(errors).toEqual([]);\n}, { auto: true }]," }],
                refs: [R.fixtures]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "advanced", category: "Життєвий цикл fixtures",
                context: "Тест запитує test-fixture `todoPage`, яка залежить від worker-fixture `account`. Це перший тест воркера.",
                task: "Розстав, у якому порядку все виконається.",
                steps: [
                    "account: setup (раз на воркер)",
                    "todoPage: код до await use()",
                    "тіло тесту",
                    "todoPage: код після use() (teardown)",
                    "account: teardown, коли воркер завершує роботу"
                ],
                code: true,
                hint: "Worker-fixture живе довше за будь-який тест.",
                explanation: ["Залежності створюються першими й прибираються останніми. Наступні тести цього воркера вже не створюють `account` заново."],
                refs: [R.fixtures]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "POM як fixture",
                task: "Розстав кроки: від Page Object до тесту, що його використовує.",
                steps: [
                    "Створити клас LoginPage з page у конструкторі",
                    "Оголосити локатори як readonly поля",
                    "Додати методи-дії: goto(), login()",
                    "Підключити як fixture через test.extend",
                    "Запросити loginPage у тесті через деструктуризацію"
                ],
                hint: "Спершу клас, потім fixture, потім тест.",
                explanation: ["Тести імпортують `test` з власного `fixtures.ts` — і отримують готові Page Objects без `new` у кожному тесті."],
                refs: [R.pom, R.fixtures]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Fixtures",
                front: "Що таке fixture у Playwright і чим вона краща за beforeEach?",
                back: [
                    "Підготовка й прибирання, прив'язані до тесту: тест запитує її в деструктуризації, setup — до `await use()`, teardown — після.",
                    "Переваги: перевикористання між файлами, типізація, лінивість (лише для тих, хто запитав), прибирання поруч зі створенням і навіть після падіння тесту."
                ],
                keyPoints: ["setup → use → teardown", "лінива", "типізована", "teardown навіть після падіння"],
                refs: [R.fixtures]
            },
            {
                id: "f-002", type: "flash", level: "advanced", category: "Scope",
                front: "Test scope vs worker scope: різниця й приклади.",
                back: [
                    "Test (за замовчуванням) — нова для кожного тесту: `page`, тестовий користувач. Worker — одна на воркер-процес: акаунт на воркер, запущений сервер, наповнена база.",
                    "Worker-fixture може залежати лише від worker-fixtures (`browser`), не від `page`."
                ],
                keyPoints: ["test — для кожного", "worker — раз на процес", "worker не бачить page"],
                refs: [R.fixtures]
            },
            {
                id: "f-003", type: "flash", level: "advanced", category: "Опції fixtures",
                front: "Що роблять опції auto, option і timeout?",
                back: [
                    { list: [
                        "`auto: true` — запускати для кожного тесту без запиту (логування, перевірка помилок консолі);",
                        "`option: true` — значення за замовчуванням, яке змінюють через `test.use()` чи конфіг проєкту;",
                        "`timeout` — окремий час для повільної fixture."
                    ] }
                ],
                keyPoints: ["auto", "option + test.use", "окремий timeout"],
                refs: [R.fixtures, R.parameterize]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Ізоляція",
                front: "Що таке ізоляція тестів у Playwright?",
                back: [
                    "Кожен тест отримує новий BrowserContext: порожні cookies, localStorage, кеш. Тести не впливають один на одного й можуть іти в будь-якому порядку та паралельно.",
                    "Щоб не логінитися щоразу через UI — `storageState` або fixture з логіном через API."
                ],
                keyPoints: ["новий context", "порожні cookies", "будь-який порядок", "storageState"],
                refs: [R.isolation]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "POM",
                front: "Що таке Page Object Model і які в нього правила?",
                back: [
                    "Клас, що ховає структуру сторінки: локатори — `readonly` поля з конструктора, методи — дії бізнес-рівня (`login`, `addToCart`).",
                    "Перевірки — переважно в тестах. Жодних пауз. Зміна верстки — правка в одному місці."
                ],
                keyPoints: ["локатори в полях", "дії бізнес-рівня", "перевірки в тестах", "без пауз"],
                refs: [R.pom]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "POM",
                front: "Чому локатори можна створювати один раз у конструкторі Page Object?",
                back: [
                    "Локатор лінивий: це опис, як знайти елемент, а не сам елемент. Пошук відбувається щоразу в момент дії чи перевірки, тому він завжди знаходить актуальний DOM.",
                    "ElementHandle (`page.$`) — навпаки, посилання на конкретний вузол, яке застаріває після перемальовування."
                ],
                keyPoints: ["лінивий", "пошук у момент дії", "ElementHandle застаріває"],
                refs: [R.locators, R.pom]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Спільний стан",
                front: "Чому не можна передавати дані між тестами через змінні модуля?",
                back: [
                    "Ламається при запуску одного тесту, retry, паралельному запуску (`fullyParallel`) чи в іншому воркері: змінна буде `undefined`.",
                    "Рішення — fixture, яка створює дані для тесту й прибирає їх після `use`."
                ],
                keyPoints: ["окремий запуск", "retry", "паралельність", "fixture замість змінної"],
                refs: [R.parallel, R.fixtures]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Організація",
                front: "Як організувати fixtures у проєкті?",
                back: [
                    "Окремий `fixtures.ts` з `base.extend<...>()`, що експортує `test` і `expect`; тести імпортують їх звідти. Великі набори — по файлах і `mergeTests(...)`.",
                    "Page Objects — як fixtures, тестові дані — як fixtures з прибиранням, перевірки для всіх тестів — auto-fixtures."
                ],
                keyPoints: ["fixtures.ts", "експорт test і expect", "mergeTests", "POM як fixtures"],
                refs: [R.fixtures]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Хуки vs fixtures",
                front: "Що доступно в beforeAll і чому там немає page?",
                back: [
                    "`beforeAll` виконується раз на воркер для групи — тому там доступні лише worker-fixtures (`browser`, `browserName`). `page` створюється для кожного тесту.",
                    "Для спільної дорогої підготовки краще worker-fixture з `scope: 'worker'`."
                ],
                keyPoints: ["раз на воркер", "лише worker-fixtures", "browser.newPage()", "worker-fixture краще"],
                refs: [R.hooks, R.fixtures]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Рев'ю AI",
                front: "Що найчастіше не так у згенерованих AI fixtures і Page Objects?",
                back: [
                    { list: [
                        "немає teardown — тестові дані накопичуються;",
                        "фіксовані дані (email) — конфлікти при паралельному запуску;",
                        "CSS-селектори й `waitForTimeout`;",
                        "секрети й адреси стендів у коді;",
                        "спільний стан між тестами замість fixtures;",
                        "забутий `await`."
                    ] }
                ],
                keyPoints: ["teardown", "унікальні дані", "локатори й очікування", "секрети", "await"],
                refs: [R.fixtures, R.bestPractices]
            }
        ]
    });
})();
