/**
 * Topic: structure of an automation project — folders and layers (tests, page objects, API
 * clients, fixtures, data, utils), test data (factories, builders, faker with a seed, API seeding,
 * cleanup), environment configs (env files, baseURL per environment, secrets), naming and tags,
 * path aliases and linting, test independence, DRY vs DAMP.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        bestPractices: { title: "Playwright: Best practices", url: `${PW}/best-practices` },
        fixtures: { title: "Playwright: Fixtures", url: `${PW}/test-fixtures` },
        pom: { title: "Playwright: Page object models", url: `${PW}/pom` },
        params: { title: "Playwright: Parameterize tests (env variables)", url: `${PW}/test-parameterize#passing-environment-variables` },
        config: { title: "Playwright: Test configuration", url: `${PW}/test-configuration` },
        projects: { title: "Playwright: Projects", url: `${PW}/test-projects` },
        annotations: { title: "Playwright: Annotations and tags", url: `${PW}/test-annotations` },
        apiTesting: { title: "Playwright: API testing", url: `${PW}/api-testing` },
        tsPaths: { title: "TypeScript: paths (module resolution)", url: "https://www.typescriptlang.org/tsconfig/#paths" },
        eslintPw: { title: "eslint-plugin-playwright", url: "https://github.com/playwright-community/eslint-plugin-playwright" },
        faker: { title: "Faker: Reproducible results (seed)", url: "https://fakerjs.dev/guide/usage.html#reproducible-results" },
        dotenv: { title: "dotenv on npm", url: "https://www.npmjs.com/package/dotenv" },
        ghSecrets: { title: "GitHub Docs: Using secrets in GitHub Actions", url: "https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions" },
        damp: { title: "Google Testing Blog: DAMP, not DRY", url: "https://testing.googleblog.com/2019/12/testing-on-toilet-tests-too-dry-make.html" }
    };

    QS.registerTopic({
        id: "test-architecture",
        sources: [R.bestPractices, R.fixtures, R.config, R.damp],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Архітектура автотестів — як організація кухні ресторану: окремі місця для заготовок (тестові дані), інструментів (helpers) і рецептів (тести). Коли кухарів (тестів) стає сто, без порядку кухня зупиняється.",
            qa: "добра структура дає додати новий тест за хвилини, а зміну в UI виправити в одному місці."
        },
        intro: [
            {
                title: "Структура проєкту",
                blocks: [
                    { list: [
                        "тести групують **за фічами**, а не за типом дій: `tests/checkout/`, `tests/auth/`;",
                        "окремо — те, що тести використовують: page objects, API-клієнти, fixtures, фабрики даних, утиліти;",
                        "тест читається як сценарій; деталі (локатори, URL, JSON) — у нижчих шарах;",
                        "конфіги середовищ і секрети — поза кодом тестів."
                    ] },
                    { code: "tests/\n  auth/login.spec.ts\n  checkout/promo.spec.ts\n  api/orders.spec.ts\nsrc/\n  pages/CheckoutPage.ts\n  api/OrdersClient.ts\n  fixtures/index.ts        // test = base.extend({...})\n  data/userFactory.ts\n  utils/money.ts\nplaywright.config.ts\n.env.example              // names only, no secrets" }
                ]
            },
            {
                title: "Шари",
                blocks: [
                    { simple: "Шари — як у ресторані: гість (тест) говорить з офіціантом (Page Object), офіціант — з кухнею (API, БД). Гість не лізе на кухню сам, тож плиту можна переставити непомітно для нього." },
                    { list: [
                        "**тести** — що перевіряємо: кроки й assertions бізнес-рівня;",
                        "**page objects / компоненти** — як взаємодіяти з UI: локатори й дії;",
                        "**API-клієнти** — підготовка даних і перевірки через API;",
                        "**fixtures** — збирають усе разом і дають тестам готові об'єкти (`checkoutPage`, `api`, `user`);",
                        "залежності йдуть лише вниз: page object не імпортує тести, API-клієнт не знає про UI;",
                        "assertions зазвичай у тестах, щоб було видно, що саме перевіряється."
                    ] },
                    { code: "// src/fixtures/index.ts\nexport const test = base.extend<{ api: OrdersClient; checkout: CheckoutPage }>({\n  api: async ({ request }, use) => { await use(new OrdersClient(request)); },\n  checkout: async ({ page }, use) => { await use(new CheckoutPage(page)); },\n});" }
                ]
            },
            {
                title: "Тестові дані",
                blocks: [
                    { list: [
                        "кожен тест **створює свої дані** і не залежить від інших тестів чи «того самого користувача на стенді»;",
                        "**фабрика / builder** дає валідний об'єкт за замовчуванням, тест змінює лише важливе: `buildUser({ role: 'admin' })`;",
                        "унікальні значення: `qa+${Date.now()}@example.com` або faker;",
                        "faker із **seed** робить дані відтворюваними при дебагу;",
                        "створювати дані через **API**, а не через UI — швидше й стабільніше;",
                        "прибирати за собою (teardown у fixture) або використовувати ізольовані дані, що не заважають іншим."
                    ] },
                    { code: "export function buildUser(overrides: Partial<User> = {}): User {\n  return {\n    email: `qa+${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`,\n    name: 'Test User',\n    role: 'customer',\n    ...overrides,\n  };\n}" }
                ]
            },
            {
                title: "Конфіги середовищ і секрети",
                blocks: [
                    { list: [
                        "одна кодова база тестів — різні середовища через змінні: `TEST_ENV=staging npx playwright test`;",
                        "`baseURL` у config береться зі змінної середовища; у тестах — відносні шляхи `page.goto('/cart')`;",
                        "`.env` для локального запуску (у `.gitignore`), `.env.example` з **назвами** змінних — у репозиторії;",
                        "на CI — секрети (`secrets.*`), ніколи паролі в коді чи в логах;",
                        "різні projects у config для браузерів, пристроїв чи наборів (`smoke`, `regression`)."
                    ] },
                    { code: "// playwright.config.ts\nconst ENVS = {\n  local: 'http://localhost:3000',\n  staging: 'https://staging.shop.example.com',\n} as const;\nconst env = (process.env.TEST_ENV ?? 'local') as keyof typeof ENVS;\n\nexport default defineConfig({\n  use: { baseURL: ENVS[env] },\n});" }
                ]
            },
            {
                title: "Назви, теги, aliases, лінтинг",
                blocks: [
                    { list: [
                        "назва тесту описує поведінку: `promo code cannot be applied twice`, а не `test 3`;",
                        "теги: `{ tag: ['@smoke', '@checkout'] }` — вибіркові запуски (`--grep @smoke`);",
                        "path aliases у `tsconfig.json` (`@pages/*`) замість `../../../pages`;",
                        "**eslint-plugin-playwright** ловить забуті `await`, `waitForTimeout`, `test.only`, порожні тести;",
                        "`forbidOnly: !!process.env.CI` у config — забутий `test.only` не пройде на CI."
                    ] },
                    { code: "// tsconfig.json\n{\n  \"compilerOptions\": {\n    \"baseUrl\": \".\",\n    \"paths\": { \"@pages/*\": [\"src/pages/*\"], \"@data/*\": [\"src/data/*\"] }\n  }\n}" }
                ]
            },
            {
                title: "Незалежність і DRY vs DAMP",
                blocks: [
                    { simple: "DAMP у тестах — як інструкція до меблів, де кожен крок намальовано повністю: трохи повторів, зате читається без гортання. DRY доречний у допоміжному коді, але не ціною зрозумілості сценарію." },
                    { list: [
                        "тести не залежать від порядку запуску: кожен готує власний стан (`fullyParallel: true` це швидко покаже);",
                        "жодного спільного змінюваного стану між тестами (глобальні змінні, «тест 1 створює, тест 2 видаляє»);",
                        "**DRY** (don't repeat yourself) — для технічних деталей: локатори, клієнти, фабрики;",
                        "**DAMP** (descriptive and meaningful phrases) — для самих тестів: краще трохи повторити кроки, ніж ховати сценарій за «розумними» хелперами з десятком прапорців;",
                        "хелпер `doEverything(true, false, 'x')` гірший за три зрозумілі рядки в тесті."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Структура",
                question: "Як краще групувати spec-файли у великому проєкті?",
                options: [
                    { text: "За типом дій: `clicks.spec.ts`, `forms.spec.ts`", why: "Сценарій однієї фічі розсипається по файлах." },
                    { text: "За фічами: `tests/checkout/`, `tests/auth/`", why: "Так: легко знайти й запустити тести фічі." },
                    { text: "Усі тести в одному файлі", why: "Неможливо підтримувати." },
                    { text: "За іменем автора", why: "Автори змінюються, фічі лишаються." }
                ],
                answer: 1,
                explanation: ["Тоді `npx playwright test tests/checkout` запускає все про оформлення."],
                refs: [R.bestPractices]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Тестові дані",
                question: "Тести падають, коли запускаються паралельно: усі логіняться як `test@test.com` і змінюють один кошик. Що виправити?",
                options: [
                    { text: "Вимкнути паралельність", why: "Лікує симптом і сповільнює прогін." },
                    { text: "Додати `waitForTimeout`", why: "Гонку не прибере." },
                    { text: "Додати повтори", why: "Сховає проблему." },
                    { text: "Кожен тест створює власного користувача й дані через API", why: "Так: ізоляція." }
                ],
                answer: 3,
                explanation: ["Ізольовані дані — основа стабільних паралельних тестів."],
                refs: [R.bestPractices, R.apiTesting]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Конфіги",
                question: "Як запускати ті самі тести на local і staging?",
                options: [
                    { text: "`baseURL` зі змінної середовища в config і відносні шляхи в тестах", why: "Так." },
                    { text: "Копія тестів для кожного середовища", why: "Подвійна підтримка." },
                    { text: "Повний URL staging у кожному `page.goto`", why: "Тоді local не запустити." },
                    { text: "Міняти URL вручну перед кожним запуском", why: "Забудеш і зламаєш." }
                ],
                answer: 0,
                explanation: [{ code: "TEST_ENV=staging npx playwright test" }],
                refs: [R.params, R.config]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Конфіги",
                question: "Де зберігати пароль тестового адміна для CI?",
                options: [
                    { text: "У `playwright.config.ts`", why: "Потрапить у репозиторій." },
                    { text: "У закоміченому `.env`", why: "Те саме." },
                    { text: "У секретах CI (`secrets.ADMIN_PASSWORD`), локально — у `.env` під `.gitignore`", why: "Так." },
                    { text: "У коментарі в тесті", why: "Ні." }
                ],
                answer: 2,
                explanation: ["У репозиторії — лише `.env.example` з назвами змінних."],
                refs: [R.ghSecrets, R.dotenv]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Шари",
                question: "Де мають бути локатори кнопок сторінки оформлення?",
                options: [
                    { text: "У кожному тесті окремо", why: "Зміна верстки — правки в десятках місць." },
                    { text: "У page object (або компоненті) сторінки оформлення", why: "Так: одне місце змін." },
                    { text: "У фабриці даних", why: "Фабрика — про дані, не про UI." },
                    { text: "У `playwright.config.ts`", why: "Config — про запуск." }
                ],
                answer: 1,
                explanation: ["Тест каже «що», page object знає «як»."],
                refs: [R.pom]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Тестові дані",
                question: "Навіщо фабрика `buildUser(overrides)`?",
                options: [
                    { text: "Дає валідний об'єкт за замовчуванням; тест змінює лише те, що важливо для сценарію", why: "Так: тест показує суть." },
                    { text: "Щоб тести працювали без бази даних", why: "Не про це." },
                    { text: "Щоб генерувати HTML-звіт", why: "Ні." },
                    { text: "Щоб замінити page objects", why: "Різні шари." }
                ],
                answer: 0,
                explanation: [{ code: "const admin = buildUser({ role: 'admin' });" }],
                refs: [R.fixtures]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "DRY і DAMP",
                question: "Хелпер `runCheckout(true, false, 'SALE10', 3, null)` використовують у 40 тестах. У чому проблема?",
                options: [
                    { text: "Хелпери заборонені", why: "Ні." },
                    { text: "Він занадто короткий", why: "Ні." },
                    { text: "У TypeScript не можна передавати `null`", why: "Можна." },
                    { text: "Тест більше не читається: неясно, що означають прапорці, і зміна хелпера ламає всі 40", why: "Так: DAMP для тестів." }
                ],
                answer: 3,
                explanation: ["Краще кілька зрозумілих кроків або об'єкт параметрів з назвами."],
                refs: [R.damp]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Незалежність",
                question: "Тест «delete order» проходить лише після тесту «create order». Що не так?",
                options: [
                    { text: "Нічого, це нормальний порядок", why: "Тести мають бути незалежними." },
                    { text: "Треба перейменувати тести", why: "Не про назви." },
                    { text: "Тест залежить від іншого: при паралельному чи окремому запуску впаде; має створювати замовлення сам", why: "Так." },
                    { text: "Треба об'єднати в `test.describe.serial` назавжди", why: "Крайній захід; краще незалежність." }
                ],
                answer: 2,
                explanation: ["Перевірка: запусти тест окремо і з `--repeat-each`."],
                refs: [R.bestPractices]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Лінтинг",
                question: "Як не дати забутому `test.only` пройти на CI?",
                options: [
                    { text: "`forbidOnly: !!process.env.CI` у config (і правило ESLint)", why: "Так: CI впаде." },
                    { text: "Покладатися на рев'ю", why: "Люди пропускають." },
                    { text: "Видаляти `.only` перед кожним комітом вручну", why: "Забудеш." },
                    { text: "Не можна", why: "Можна." }
                ],
                answer: 0,
                explanation: ["Інакше CI запустить один тест і покаже зелений результат."],
                refs: [R.config, R.eslintPw]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Тестові дані",
                question: "Навіщо задавати seed для faker?",
                options: [
                    { text: "Щоб дані були гарнішими", why: "Ні." },
                    { text: "Щоб упалий тест можна було відтворити з тими самими «випадковими» даними", why: "Так." },
                    { text: "Щоб faker працював швидше", why: "Ні." },
                    { text: "Щоб дані збігалися з продакшеном", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Логуй seed у звіті — і баг стане відтворюваним."],
                refs: [R.faker]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Шари",
                question: "Як тестам отримувати готові page objects і API-клієнти?",
                options: [
                    { text: "Глобальні змінні в окремому файлі", why: "Спільний стан між тестами." },
                    { text: "Створювати вручну в кожному тесті через `new`", why: "Повтори; але працює." },
                    { text: "Через `beforeAll` з одним об'єктом на весь файл", why: "Об'єкт `page` — свій на кожен тест." },
                    { text: "Через custom fixtures (`base.extend`)", why: "Так: ізольовано, ліниво, з teardown." }
                ],
                answer: 3,
                explanation: [{ code: "test('promo', async ({ checkout, api }) => { ... });" }],
                refs: [R.fixtures]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Структура",
                question: "Що краще для імпорту page object з глибоко вкладеного тесту?",
                options: [
                    { text: "`import { CheckoutPage } from '../../../../src/pages/CheckoutPage'`", why: "Крихко при переміщенні файлів." },
                    { text: "Скопіювати клас у тест", why: "Дублювання." },
                    { text: "Path alias: `import { CheckoutPage } from '@pages/CheckoutPage'`", why: "Так: через `paths` у tsconfig." },
                    { text: "`require` замість `import`", why: "Не вирішує проблему шляху." }
                ],
                answer: 2,
                explanation: ["Playwright підтримує `paths` з tsconfig без додаткових налаштувань."],
                refs: [R.tsPaths]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Тестові дані",
                question: "Як найкраще прибирати дані, створені тестом?",
                options: [
                    { text: "У teardown fixture після `use()` — виконається навіть при падінні тесту", why: "Так." },
                    { text: "Останнім рядком тесту", why: "Не виконається, якщо тест упав раніше." },
                    { text: "Ніколи, хай накопичуються", why: "Засмічує стенд і впливає на інші тести." },
                    { text: "Окремим тестом «cleanup», що йде останнім", why: "Залежність від порядку." }
                ],
                answer: 0,
                explanation: [{ code: "user: async ({ api }, use) => {\n  const u = await api.createUser(buildUser());\n  await use(u);\n  await api.deleteUser(u.id);\n}," }],
                refs: [R.fixtures]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Назви і теги",
                question: "Яка назва тесту найкраща?",
                options: [
                    { text: "`test 17`", why: "Нічого не каже." },
                    { text: "`checkout`", why: "Занадто широко." },
                    { text: "`click button and check`", why: "Описує дії, а не поведінку." },
                    { text: "`promo code cannot be applied twice`", why: "Так: поведінка, яку перевіряємо." }
                ],
                answer: 3,
                explanation: ["Назва — перше, що бачать у звіті при падінні."],
                refs: [R.bestPractices]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Шари", lang: "ts",
                context: "Розшир базовий test власними fixtures.",
                task: "Допиши метод.",
                code: "export const test = base.{{blank}}<{ checkout: CheckoutPage }>({\n  checkout: async ({ page }, use) => { await use(new CheckoutPage(page)); },\n});",
                accept: ["extend"],
                hint: "Розширити.",
                explanation: ["Fixtures створюються ліниво — лише для тестів, що їх просять."],
                refs: [R.fixtures]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Конфіги", lang: "ts",
                context: "Візьми базовий URL зі змінної середовища.",
                task: "Допиши об'єкт Node зі змінними середовища.",
                code: "export default defineConfig({\n  use: { baseURL: process.{{blank}}.BASE_URL ?? 'http://localhost:3000' },\n});",
                accept: ["env"],
                hint: "Environment.",
                explanation: ["Тоді `BASE_URL=https://staging... npx playwright test`."],
                refs: [R.params]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Конфіги", lang: "bash",
                context: "Запусти тести на staging через змінну `TEST_ENV`.",
                task: "Допиши значення.",
                code: "TEST_ENV={{blank}} npx playwright test",
                accept: ["staging"],
                hint: "Середовище перед продакшеном.",
                explanation: ["Config обирає baseURL за цією змінною."],
                refs: [R.params]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Конфіги", lang: "text",
                context: "Файл з локальними секретами, який не можна комітити, має бути в списку ігнорованих Git.",
                task: "Назва файлу зі списком?",
                accept: [".gitignore", "gitignore"],
                hint: "git…",
                explanation: ["У репозиторій — лише `.env.example` з назвами змінних."],
                refs: [R.dotenv]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Тестові дані", lang: "ts",
                context: "Фабрика: значення за замовчуванням, перевизначені переданими полями.",
                task: "Допиши оператор, що розгортає `overrides`.",
                code: "export const buildUser = (overrides: Partial<User> = {}): User => ({\n  email: `qa+${Date.now()}@example.com`,\n  role: 'customer',\n  {{blank}}overrides,\n});",
                accept: ["..."],
                hint: "Три крапки.",
                explanation: ["Поля після spread перезаписують попередні."],
                refs: [R.fixtures]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "Тестові дані", lang: "ts",
                context: "Зроби дані faker відтворюваними.",
                task: "Допиши метод.",
                code: "faker.{{blank}}(42);\nconst name = faker.person.fullName();",
                accept: ["seed"],
                hint: "Зерно.",
                explanation: ["Однаковий seed — однакова послідовність значень."],
                refs: [R.faker]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Лінтинг", lang: "ts",
                context: "На CI забутий `test.only` має валити прогін.",
                task: "Допиши опцію config.",
                code: "export default defineConfig({\n  {{blank}}: !!process.env.CI,\n});",
                accept: ["forbidOnly"],
                hint: "Заборонити only.",
                explanation: ["Ще корисно правило `playwright/no-focused-test`."],
                refs: [R.config]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Назви і теги", lang: "ts",
                context: "Познач тест двома тегами.",
                task: "Допиши властивість.",
                code: "test('promo code cannot be applied twice', { {{blank}}: ['@smoke', '@checkout'] }, async ({ page }) => {\n  await page.goto('/cart');\n});",
                accept: ["tag"],
                hint: "Мітка.",
                explanation: ["Запуск: `--grep @checkout`."],
                refs: [R.annotations]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Структура", lang: "text",
                context: "Опція `compilerOptions` у tsconfig, що задає aliases на кшталт `@pages/*`.",
                task: "Назва опції?",
                accept: ["paths"],
                hint: "Шляхи.",
                explanation: ["Разом з `baseUrl`."],
                refs: [R.tsPaths]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "DRY і DAMP", lang: "text",
                context: "Принцип для тестів: «описові й змістовні фрази» замість максимального уникнення повторів.",
                task: "Абревіатура?",
                accept: ["damp"],
                mistakes: [{ match: "^dry$", example: "DRY", say: "DRY — для технічних деталей; для читабельних тестів — DAMP." }],
                hint: "Протилежність DRY.",
                explanation: ["Descriptive And Meaningful Phrases."],
                refs: [R.damp]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Тестові дані", lang: "ts",
                context: "Унікальний email для кожного запуску.",
                task: "Допиши виклик, що повертає поточний час у мілісекундах.",
                code: "const email = `qa+${Date.{{blank}}()}@example.com`;",
                accept: ["now"],
                hint: "Зараз.",
                explanation: ["При паралельних тестах додай ще випадковий суфікс або індекс воркера."],
                refs: [R.bestPractices]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Незалежність", lang: "bash",
                context: "Перевір, що тест стабільний і не залежить від інших: запусти його 10 разів.",
                task: "Допиши прапорець.",
                code: "npx playwright test tests/checkout/promo.spec.ts --{{blank}}=10",
                accept: ["repeat-each"],
                hint: "Повторити кожен.",
                explanation: ["Разом з `--workers` виявляє гонки й залежності."],
                refs: [R.bestPractices]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Конфіги", lang: "ts",
                context: "Тест не запускається на local: завжди йде на staging.",
                code: [
                    "test('cart shows promo discount', async ({ page }) => {",
                    "  await page.goto('https://staging.shop.example.com/cart');",
                    "  await page.getByLabel('Промокод').fill('SALE10');",
                    "  await page.getByRole('button', { name: 'Застосувати' }).click();",
                    "  await expect(page.getByTestId('discount')).toHaveText('-100 ₴');",
                    "});"
                ].join("\n"),
                bug: 2,
                fix: "  await page.goto('/cart');",
                notes: { 3: "Дія.", 4: "Дія.", 5: "Перевірка суми." },
                hint: "Звідки має братися домен?",
                explanation: ["Повний URL ігнорує `baseURL`. Відносний шлях працює на будь-якому середовищі."],
                refs: [R.config]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Незалежність", lang: "ts",
                context: "Тести падають при паралельному запуску й при запуску окремо.",
                code: [
                    "let orderId: string;",
                    "test('create order', async ({ api }) => {",
                    "  orderId = (await api.createOrder({ sku: 'A1' })).id;",
                    "});",
                    "test('cancel order', async ({ api }) => {",
                    "  const res = await api.cancelOrder(orderId);",
                    "  expect(res.status).toBe('cancelled');",
                    "});"
                ].join("\n"),
                bug: 6,
                fix: "  const res = await api.cancelOrder((await api.createOrder({ sku: 'A1' })).id);",
                notes: { 2: "Окремий тест створення — нормально.", 3: "Створення через API — добре.", 7: "Перевірка статусу." },
                hint: "Звідки береться `orderId` у другому тесті?",
                explanation: ["Другий тест залежить від першого через спільну змінну. Кожен тест готує свої дані."],
                refs: [R.bestPractices]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Тестові дані", lang: "ts",
                context: "Fixture створює користувача, але тести часто отримують уже видаленого користувача й падають з 404.",
                code: [
                    "export const test = base.extend<{ user: User }>({",
                    "  user: async ({ api }, use) => {",
                    "    const user = await api.createUser(buildUser());",
                    "    use(user);",
                    "    await api.deleteUser(user.id);",
                    "  },",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "    await use(user);",
                notes: { 2: "Fixture залежить від api — добре.", 3: "Створення через API.", 5: "Прибирання після тесту — правильне місце." },
                hint: "Коли виконається рядок 5?",
                explanation: ["Без `await` fixture не чекає завершення тесту, і видалення стартує одразу. `await use()` повертається лише після тесту."],
                refs: [R.fixtures]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Конфіги", lang: "text",
                context: "Розділ README про налаштування тестів. Один пункт небезпечний.",
                code: [
                    "Налаштування:",
                    "1. Скопіюйте .env.example у .env.",
                    "2. Заповніть BASE_URL і TEST_USER_EMAIL.",
                    "3. Закомітьте заповнений .env, щоб колеги мали ті самі паролі.",
                    "4. Запустіть npx playwright test."
                ].join("\n"),
                bug: 4,
                fix: "3. Паролі отримайте в менеджері секретів команди; .env не комітьте (він у .gitignore).",
                notes: { 2: "Шаблон з назвами змінних.", 3: "Локальні значення.", 5: "Запуск." },
                hint: "Куди потрапить пароль?",
                explanation: ["Секрети в репозиторії — витік. Для команди — менеджер секретів, для CI — secrets."],
                refs: [R.ghSecrets, R.dotenv]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Шари", lang: "ts",
                prompt: "Напиши page object для сторінки кошика.",
                code: [
                    "export class CartPage {",
                    "  constructor(private page: Page) {}",
                    "  async applyPromo(code: string) {",
                    "    await this.page.locator('#app > div:nth-child(2) input').fill(code);",
                    "    await this.page.getByRole('button', { name: 'Застосувати' }).click();",
                    "    await expect(this.page.getByTestId('discount')).toHaveText('-100 ₴');",
                    "  }",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Крихкий CSS-локатор зі структурою DOM", real: true, why: "`getByLabel('Промокод')`." },
                    { text: "Жорстка перевірка суми всередині дії — метод не перевикористати для інших кодів", real: true, why: "Assertion у тесті або окремий метод." },
                    { text: "Page object не може приймати `page` у конструкторі", real: false, why: "Стандартний підхід." },
                    { text: "`private` у параметрі конструктора — синтаксична помилка", real: false, why: "Це TS-скорочення для поля." }
                ],
                explanation: ["Page object знає «як», тест вирішує «що очікуємо»."],
                refs: [R.pom]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Конфіги", lang: "ts",
                prompt: "Налаштуй config для local, staging і prod.",
                code: [
                    "export default defineConfig({",
                    "  use: {",
                    "    baseURL: 'https://staging.shop.example.com',",
                    "    httpCredentials: { username: 'admin', password: 'P@ssw0rd' },",
                    "  },",
                    "  retries: 3,",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "baseURL захардкоджено — немає вибору середовища", real: true, why: "Зі змінної `TEST_ENV` / `BASE_URL`." },
                    { text: "Пароль у config — потрапить у репозиторій", real: true, why: "`process.env.BASIC_AUTH_PASSWORD`." },
                    { text: "`retries: 3` і локально — ховає flaky під час розробки", real: true, why: "`process.env.CI ? 1 : 0`." },
                    { text: "`httpCredentials` не існує в Playwright", real: false, why: "Існує: HTTP Basic auth." }
                ],
                explanation: ["Config — одне джерело правди про запуск; секрети — поза ним."],
                refs: [R.config, R.params]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "DRY і DAMP", lang: "ts",
                prompt: "Зроби тести коротшими: винеси все в хелпер.",
                code: [
                    "export async function flow(page, a, b, c, d) {",
                    "  if (a) await page.goto('/login');",
                    "  if (b) await page.getByRole('button', { name: 'Кошик' }).click();",
                    "  if (c) await page.getByLabel('Промокод').fill(c);",
                    "  if (d) await expect(page.getByTestId('total')).toHaveText(d);",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Безіменні позиційні параметри `a, b, c, d` — тест `flow(page, true, true, 'X', '900 ₴')` не читається", real: true, why: "Окремі методи або об'єкт параметрів з назвами." },
                    { text: "Один хелпер робить усе й нічого конкретного — порушено DAMP", real: true, why: "Сценарій має бути видно в тесті." },
                    { text: "Параметри без типів у TS-проєкті", real: true, why: "Типи ловлять помилки виклику." },
                    { text: "Хелпери не можуть містити `expect`", real: false, why: "Можуть, але краще тримати ключові перевірки в тестах." }
                ],
                explanation: ["Коротший тест не завжди кращий: важливо, чи зрозуміло, що він перевіряє."],
                refs: [R.damp]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Тестові дані", lang: "ts",
                prompt: "Створи тестового користувача для кожного тесту.",
                code: [
                    "const user = { email: 'qa@example.com', password: 'Test123!' };",
                    "test.beforeAll(async ({ request }) => {",
                    "  await request.post('/api/users', { data: user });",
                    "});",
                    "test('profile', async ({ page }) => {",
                    "  await page.goto('/profile');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Однаковий email — другий прогін чи паралельний воркер отримає «користувач уже існує»", real: true, why: "Унікальний email (час, воркер, випадковий суфікс)." },
                    { text: "`beforeAll` створює одного користувача на файл — не «для кожного тесту»", real: true, why: "Fixture з областю тесту." },
                    { text: "Користувач ніколи не видаляється", real: true, why: "Teardown після `use()`." },
                    { text: "Відповідь створення не перевіряється", real: true, why: "`expect(res.ok()).toBeTruthy()`." },
                    { text: "`request` недоступний у `beforeAll`", real: false, why: "Доступний." }
                ],
                explanation: ["Fixture `user` з унікальними даними й прибиранням розв'язує всі чотири проблеми."],
                refs: [R.fixtures, R.apiTesting]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Структура", lang: "yaml",
                prompt: "Налаштуй CI: smoke на PR для staging.",
                code: [
                    "name: e2e",
                    "on: [pull_request]",
                    "jobs:",
                    "  smoke:",
                    "    runs-on: ubuntu-latest",
                    "    env:",
                    "      TEST_ENV: staging",
                    "      TEST_USER_PASSWORD: Test123!",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx playwright install --with-deps",
                    "      - run: npx playwright test --grep @smoke"
                ].join("\n"),
                issues: [
                    { text: "Пароль відкритим текстом у workflow", real: true, why: "`${{ secrets.TEST_USER_PASSWORD }}`." },
                    { text: "Звіт не зберігається як артефакт", real: true, why: "`upload-artifact` з `if: always()`." },
                    { text: "`TEST_ENV` у `env` job'а — неправильне місце", real: false, why: "Звичайний спосіб передати змінну всім крокам." },
                    { text: "`--grep @smoke` не працює", real: false, why: "Працює з тегами." }
                ],
                explanation: ["Середовище — через змінні, секрети — через secrets."],
                refs: [R.ghSecrets]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Шари",
                task: "Розстав шари автотестів від верхнього до нижнього.",
                steps: [
                    "тест (сценарій і перевірки)",
                    "fixtures (збирають об'єкти для тесту)",
                    "page objects і API-клієнти",
                    "Playwright API (page, request)"
                ],
                hint: "Від «що» до «як».",
                explanation: ["Залежності йдуть лише вниз."],
                refs: [R.fixtures, R.pom]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Тестові дані",
                task: "Розстав життєвий цикл fixture з тестовими даними.",
                steps: [
                    "побудувати дані фабрикою з унікальними значеннями",
                    "створити їх через API",
                    "передати тесту через use()",
                    "тест виконується",
                    "видалити дані після use()"
                ],
                hint: "Побудувати → створити → віддати → тест → прибрати.",
                explanation: ["Код після `use()` виконується навіть при падінні тесту."],
                refs: [R.fixtures]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Структура",
                front: "Типова структура проєкту автотестів.",
                back: ["`tests/<фіча>/` — spec-файли; `src/pages`, `src/api`, `src/fixtures`, `src/data`, `src/utils`; `playwright.config.ts`; `.env.example`."],
                keyPoints: ["за фічами", "окремі шари", "config", ".env.example"],
                refs: [R.bestPractices]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Шари",
                front: "Шари автотестів.",
                back: ["Тест (що) → fixtures (збирають) → page objects і API-клієнти (як) → Playwright API. Залежності — лише вниз, assertions — переважно в тестах."],
                keyPoints: ["тест", "fixtures", "page objects / API", "вниз"],
                refs: [R.fixtures, R.pom]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Тестові дані",
                front: "Правила тестових даних.",
                back: ["Кожен тест — свої дані; фабрики з overrides; унікальні значення; створення через API; прибирання після use(); seed для faker."],
                keyPoints: ["свої дані", "фабрики", "унікальність", "API", "teardown"],
                refs: [R.fixtures, R.faker]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Конфіги",
                front: "Як керувати середовищами?",
                back: ["Змінна `TEST_ENV` / `BASE_URL` → baseURL у config; відносні шляхи в тестах; `.env` локально (у .gitignore), secrets на CI."],
                keyPoints: ["змінні середовища", "baseURL", "відносні шляхи", "secrets"],
                refs: [R.params, R.config]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "DRY і DAMP",
                front: "DRY vs DAMP у тестах.",
                back: ["DRY — для технічних деталей (локатори, клієнти, фабрики). DAMP — для тестів: сценарій має читатися, навіть ціною повторів."],
                keyPoints: ["DRY — деталі", "DAMP — тести", "читабельність"],
                refs: [R.damp]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Незалежність",
                front: "Як перевірити незалежність тестів?",
                back: ["Запуск окремо, `fullyParallel: true`, `--repeat-each`, різна кількість воркерів. Жодних спільних змінних між тестами."],
                keyPoints: ["окремо", "паралельно", "repeat-each", "без спільного стану"],
                refs: [R.bestPractices]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Лінтинг",
                front: "Що ловить eslint-plugin-playwright?",
                back: ["Забуті `await`, `waitForTimeout`, `test.only`, порожні тести, небажані локатори. Разом з `forbidOnly` на CI."],
                keyPoints: ["missing await", "waitForTimeout", "test.only"],
                refs: [R.eslintPw]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Структура",
                front: "Path aliases.",
                back: ["`paths` + `baseUrl` у tsconfig: `@pages/*` → `src/pages/*`. Імпорти не ламаються при переміщенні тестів."],
                keyPoints: ["paths", "baseUrl", "без ../../.."],
                refs: [R.tsPaths]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Назви і теги",
                front: "Назви й теги тестів.",
                back: ["Назва описує поведінку (`promo code cannot be applied twice`). Теги `@smoke`, `@checkout` — для вибіркових запусків через `--grep`."],
                keyPoints: ["поведінка", "теги", "--grep"],
                refs: [R.annotations]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Шари",
                front: "Чому fixtures, а не beforeEach з глобальними змінними?",
                back: ["Fixtures ізольовані на тест, створюються ліниво, мають гарантований teardown, компонуються й типізуються."],
                keyPoints: ["ізоляція", "лінивість", "teardown", "типи"],
                refs: [R.fixtures]
            }
        ]
    });
})();
