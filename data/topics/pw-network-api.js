/**
 * Topic: Playwright API testing, network interception and authentication — the request fixture,
 * APIResponse checks, page.route (fulfill / abort / continue / fetch), waitForResponse,
 * storageState and the setup project.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        api: { title: "Playwright: API testing", url: `${PW}/api-testing` },
        apiRequest: { title: "Playwright: APIRequestContext", url: `${PW}/api/class-apirequestcontext` },
        apiResponse: { title: "Playwright: APIResponseAssertions", url: `${PW}/api/class-apiresponseassertions` },
        mock: { title: "Playwright: Mock APIs", url: `${PW}/mock` },
        network: { title: "Playwright: Network", url: `${PW}/network` },
        route: { title: "Playwright: Route", url: `${PW}/api/class-route` },
        auth: { title: "Playwright: Authentication", url: `${PW}/auth` },
        projects: { title: "Playwright: Projects (dependencies)", url: `${PW}/test-projects` },
        events: { title: "Playwright: Events (waitForResponse)", url: `${PW}/events` },
        mdnStatus: { title: "MDN: HTTP response status codes", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Status" }
    };

    QS.registerTopic({
        id: "pw-network-api",
        sources: [R.api, R.mock, R.network, R.auth],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Тест через UI — як перевіряти ресторан, сівши за столик. API-тест — як зайти на кухню з чорного входу й одразу спитати кухаря. `page.route` — як підмінити страву дорогою до столика, щоб побачити, як відреагує гість.",
            qa: "API-виклики роблять тести швидшими (підготовка даних без кліків), а моки відтворюють стани, яких на stage не дочекаєшся."
        },
        intro: [
            {
                title: "API-тести: fixture request",
                blocks: [
                    "Вбудована fixture `request` — APIRequestContext: HTTP-запити **без браузера**. Бере `baseURL` і `extraHTTPHeaders` з `use` у конфігу.",
                    { code: "test('creates a user', async ({ request }) => {\n  const res = await request.post('/api/users', {\n    data: { name: 'Ann', email: 'ann@example.com' },\n  });\n  expect(res.status()).toBe(201);\n  const user = await res.json();\n  expect(user).toMatchObject({ name: 'Ann' });\n});" },
                    { list: [
                        "`data` — тіло; об'єкт серіалізується в JSON автоматично;",
                        "`params` — query-параметри: `{ params: { page: 2 } }`;",
                        "`form` — urlencoded-форма, `multipart` — файли;",
                        "`headers` — заголовки саме цього запиту."
                    ] }
                ]
            },
            {
                title: "Перевірки відповіді",
                blocks: [
                    "`request.*` **не кидає помилку** на 4xx/5xx: відповідь просто повертається. Тому статус треба перевіряти явно.",
                    { list: [
                        "`await expect(res).toBeOK()` — статус 200–299; у звіті при падінні видно тіло відповіді;",
                        "`res.status()`, `res.ok()`, `res.headers()`;",
                        "`await res.json()`, `await res.text()`;",
                        "`failOnStatusCode: true` в опціях — кидати помилку на не-2xx (зручно в setup, а не в перевірках)."
                    ] },
                    "API і UI в одному тесті: створи дані через API (швидко), перевір у UI те, що бачить користувач."
                ]
            },
            {
                title: "page.route: моки",
                blocks: [
                    { simple: "Мок — як манекен у примірочній: зручно приміряти одяг (UI) у будь-якому стані, але це не жива людина. Хоча б кілька тестів мають іти зі справжнім бекендом." },
                    "`page.route(url, handler)` перехоплює запити **сторінки**. Обробник вирішує, що з запитом робити.",
                    { code: "await page.route('**/api/products', route =>\n  route.fulfill({ json: [{ id: 1, name: 'Чай' }] })\n);\nawait page.goto('/shop');\nawait expect(page.getByRole('listitem')).toHaveText(['Чай']);" },
                    { list: [
                        "`route.fulfill({ status, json, body, headers })` — відповісти самому, сервер не викликається;",
                        "`route.abort()` — обірвати запит (немає мережі, заблокувати аналітику);",
                        "`route.continue({ headers })` — пропустити далі, за потреби змінивши запит;",
                        "`route.fallback()` — віддати наступному обробнику."
                    ] },
                    "Маршрут реєструють **до** дії, що робить запит (до `goto` чи кліку). Шаблон `**/api/products` — glob; можна й RegExp чи функцію."
                ]
            },
            {
                title: "Змінити справжню відповідь",
                blocks: [
                    "Іноді потрібна справжня відповідь сервера з однією зміною: порожній список, помилка в одному полі, величезне значення.",
                    { code: "await page.route('**/api/profile', async route => {\n  const response = await route.fetch();          // the real request\n  const json = await response.json();\n  json.balance = 1_000_000;                      // the one change\n  await route.fulfill({ response, json });\n});" },
                    "Перевіряй так рідкісні стани UI: порожні списки, 500 від бекенду, повільну мережу, довгі назви. На справжньому бекенді їх важко відтворити."
                ]
            },
            {
                title: "Дочекатися запиту",
                blocks: [
                    "Щоб перевірити, що UI **надіслав** правильний запит, або дочекатися відповіді, — `page.waitForResponse` / `page.waitForRequest`.",
                    { code: "const responsePromise = page.waitForResponse('**/api/orders');\nawait page.getByRole('button', { name: 'Оформити' }).click();\nconst response = await responsePromise;\nexpect(response.status()).toBe(201);\nexpect(response.request().postDataJSON()).toMatchObject({ items: 2 });" },
                    "Очікування створюють **до** кліку, а `await` — після. Якщо почати чекати після кліку, швидка відповідь може прийти раніше, і тест зависне до timeout."
                ]
            },
            {
                title: "Авторизація: storageState",
                blocks: [
                    { simple: "storageState — як браслет на фестивалі: отримав його раз на вході — і далі проходиш до сцен без черги. Тести беруть збережений стан замість логіну в кожному." },
                    "Логінитися через UI в кожному тесті — довго. Залогінься **один раз** у setup-проєкті й збережи cookies та localStorage у файл.",
                    { code: "// auth.setup.ts\nsetup('authenticate', async ({ page }) => {\n  await page.goto('/login');\n  await page.getByLabel('Email').fill(process.env.USER_EMAIL!);\n  await page.getByLabel('Пароль').fill(process.env.USER_PASSWORD!);\n  await page.getByRole('button', { name: 'Увійти' }).click();\n  await expect(page.getByText('Мій кабінет')).toBeVisible();\n  await page.context().storageState({ path: 'playwright/.auth/user.json' });\n});" },
                    { code: "// playwright.config.ts → projects\n{ name: 'setup', testMatch: /.*\\.setup\\.ts/ },\n{\n  name: 'chromium',\n  use: { storageState: 'playwright/.auth/user.json' },\n  dependencies: ['setup'],\n}," },
                    "Папку `playwright/.auth` — у `.gitignore`: там справжня сесія. Тест без логіну: `test.use({ storageState: { cookies: [], origins: [] } })`."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "request · статус",
                scenario: "API-тест робить `await request.get('/api/users/999')`, і сервер відповідає 404.",
                question: "Що станеться в тесті?",
                options: [
                    { text: "Тест упаде: `request.get` кидає помилку на 4xx", why: "За замовчуванням не кидає: відповідь повертається як є. Кидати змушує лише `failOnStatusCode: true`." },
                    { text: "Нічого: відповідь повернеться, і статус треба перевірити самому", why: "Так: тому в API-тестах завжди є `expect(res).toBeOK()` чи `expect(res.status()).toBe(...)`." },
                    { text: "Playwright повторить запит тричі", why: "Автоматичних повторів запиту немає." },
                    { text: "Тест буде пропущено", why: "Статус відповіді не впливає на статус тесту без перевірки." }
                ],
                answer: 1,
                explanation: ["API-тест без перевірки статусу «зелений» навіть при 500. Перевірка статусу — перший рядок після запиту."],
                refs: [R.apiRequest, R.api]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "request · тіло",
                question: "Як надіслати JSON-тіло в POST-запиті через `request`?",
                options: [
                    { text: "`request.post(url, { body: JSON.stringify(obj) })`", why: "Опції `body` немає; для JSON — `data`." },
                    { text: "`request.post(url, { json: obj })`", why: "`json` — опція `route.fulfill`, а не запиту." },
                    { text: "`request.post(url, { params: obj })`", why: "`params` — query-рядок у URL, а не тіло." },
                    { text: "`request.post(url, { data: obj })`", why: "Так: об'єкт у `data` серіалізується в JSON автоматично." }
                ],
                answer: 3,
                explanation: ["`data` — JSON, `form` — urlencoded, `multipart` — файли, `params` — query."],
                refs: [R.apiRequest]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Перевірки відповіді",
                question: "Чим `await expect(res).toBeOK()` кращий за `expect(res.ok()).toBe(true)`?",
                options: [
                    { text: "При падінні у звіті видно статус і тіло відповіді, а не лише «expected true, received false»", why: "Так: одразу видно, що сервер відповів, — без додаткового логування." },
                    { text: "Він перевіряє ще й схему JSON", why: "Схему він не перевіряє: лише статус 2xx." },
                    { text: "Він чекає, поки статус стане 200", why: "Відповідь уже отримана: чекати нічого." },
                    { text: "Нічим: це однакові перевірки", why: "За результатом однакові, але повідомлення про падіння зовсім різні." }
                ],
                answer: 0,
                explanation: ["Хороші перевірки — ті, з чийого падіння одразу зрозуміло причину."],
                refs: [R.apiResponse]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "page.route · коли",
                scenario: "Тест відкриває `/shop`, а потім реєструє `page.route('**/api/products', ...)` з моком. Список товарів усе одно справжній.",
                question: "У чому причина?",
                options: [
                    { text: "Glob `**` не підтримується", why: "Підтримується: це типовий шаблон." },
                    { text: "`page.route` не працює з fetch", why: "Працює з будь-якими запитами сторінки." },
                    { text: "Маршрут зареєстровано після `goto`: запит уже пішов на сервер", why: "Так: route треба реєструвати до дії, що робить запит." },
                    { text: "Мок треба повертати через `route.continue`", why: "`continue` пропускає запит на сервер — саме те, чого мок не має робити." }
                ],
                answer: 2,
                explanation: ["Порядок: `page.route(...)` → `page.goto(...)` → перевірки."],
                refs: [R.mock]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "page.route · дії",
                scenario: "Треба перевірити, як сторінка поводиться, коли запит до `/api/products` взагалі не дійшов (немає мережі).",
                question: "Що викликати в обробнику маршруту?",
                options: [
                    { text: "`route.fulfill({ status: 200 })`", why: "Це успішна відповідь без тіла, а не обрив мережі." },
                    { text: "`route.abort()`", why: "Так: запит обривається, сторінка бачить мережеву помилку." },
                    { text: "`route.continue()`", why: "Запит піде на справжній сервер." },
                    { text: "`route.fallback()`", why: "Передасть запит наступному обробнику або на сервер." }
                ],
                answer: 1,
                explanation: ["`abort` — мережевий збій. 500 від сервера — інший випадок: `fulfill({ status: 500 })`. Варто перевірити обидва."],
                refs: [R.route, R.mock]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "route.fetch",
                scenario: "Треба перевірити, як профіль показує дуже великий баланс. Решта даних профілю має бути справжньою.",
                question: "Як це зробити найпростіше?",
                options: [
                    { text: "Отримати справжню відповідь через `route.fetch()`, змінити поле й віддати через `route.fulfill({ response, json })`", why: "Так: справжні дані з однією зміною." },
                    { text: "Повністю замокати профіль через `route.fulfill({ json })`", why: "Можна, але треба вручну підтримувати всі інші поля профілю." },
                    { text: "Змінити баланс у базі перед тестом", why: "Повільно, і змінює спільні дані стенду." },
                    { text: "`route.continue({ json })`", why: "`continue` може змінити запит, але не відповідь." }
                ],
                answer: 0,
                explanation: [{ code: "await page.route('**/api/profile', async route => {\n  const response = await route.fetch();\n  const json = await response.json();\n  json.balance = 1_000_000;\n  await route.fulfill({ response, json });\n});" }],
                refs: [R.mock, R.route]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "waitForResponse",
                question: "Який порядок правильний, щоб перевірити відповідь на запит, що робить кнопка?",
                codeOptions: true, codeLang: "ts",
                options: [
                    { text: "await page.getByRole('button').click(); const response = await page.waitForResponse('**/api/orders');", why: "Швидка відповідь може прийти до того, як почали чекати, — і тест зависне до timeout." },
                    { text: "const response = await page.waitForResponse('**/api/orders'); await page.getByRole('button').click();", why: "`await` на очікуванні до кліку: тест чекає відповідь, якої ніхто не запросить." },
                    { text: "await Promise.race([page.waitForResponse('**/api/orders'), page.getByRole('button').click()]);", why: "`race` завершиться кліком і не дасть відповіді." },
                    { text: "const responsePromise = page.waitForResponse('**/api/orders'); await page.getByRole('button').click(); const response = await responsePromise;", why: "Так: почали чекати до кліку, дочекалися після." }
                ],
                answer: 3,
                explanation: ["Те саме для `waitForRequest`, `waitForEvent('popup')`, `waitForEvent('download')`: проміс — до дії, `await` — після."],
                refs: [R.events, R.network]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "storageState",
                question: "Навіщо `storageState`?",
                options: [
                    { text: "Щоб зберігати скріншоти між запусками", why: "Скріншоти тут ні до чого." },
                    { text: "Щоб тести ділили одну вкладку", why: "Кожен тест усе одно отримує свій context; змінюється лише його початковий стан." },
                    { text: "Щоб тести стартували вже залогіненими: cookies і localStorage береться з файлу", why: "Так: логін раз у setup, а не в кожному тесті." },
                    { text: "Щоб зберегти стан бази даних", why: "Файл містить лише стан браузера: cookies і localStorage." }
                ],
                answer: 2,
                explanation: ["Ізоляція зберігається: кожен тест має новий context, просто з тими самими cookies на старті."],
                refs: [R.auth]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "storageState · setup",
                question: "Як гарантувати, що setup з логіном виконається до тестів, яким потрібен `storageState`?",
                options: [
                    { text: "Оголосити setup як окремий project, а в project тестів вказати `dependencies: ['setup']`", why: "Так: Playwright запустить setup першим, а при падінні setup залежні тести не запустяться." },
                    { text: "Назвати файл `0-auth.spec.ts`, щоб він ішов першим за алфавітом", why: "Порядок файлів не гарантований, особливо при паралельному запуску." },
                    { text: "Покласти логін у `beforeAll` кожного файлу", why: "Тоді логін виконується в кожному файлі, а не раз." },
                    { text: "Запускати з `workers: 1`", why: "Один воркер не гарантує, що setup буде першим." }
                ],
                answer: 0,
                explanation: ["Альтернатива — `globalSetup`, але setup-проєкт показується у звіті, має trace і fixtures."],
                refs: [R.auth, R.projects]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "page.route · межі",
                scenario: "Тест мокає `page.route('**/api/users', ...)` і потім викликає `request.get('/api/users')` через fixture `request`.",
                question: "Що поверне `request.get`?",
                options: [
                    { text: "Мок: route діє на всі запити тесту", why: "Не на всі: лише на запити сторінки (браузера)." },
                    { text: "Справжню відповідь сервера: `page.route` не перехоплює запити fixture `request`", why: "Так: APIRequestContext не проходить через маршрути сторінки." },
                    { text: "Помилку: не можна змішувати `page` і `request`", why: "Змішувати можна й корисно: дані через API, перевірка в UI." },
                    { text: "Порожню відповідь", why: "Запит іде на сервер як звичайно." }
                ],
                answer: 1,
                explanation: ["Моки потрібні, щоб керувати тим, що бачить **UI**. API-тести перевіряють справжній сервер."],
                refs: [R.mock, R.api]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "page.request",
                question: "Чим `page.request` відрізняється від fixture `request`?",
                options: [
                    { text: "`page.request` працює лише з GET", why: "Підтримує всі методи." },
                    { text: "Нічим: це той самий об'єкт", why: "Різниця суттєва: спільні cookies чи окремі." },
                    { text: "`page.request` не бере `baseURL`", why: "Бере, як і context сторінки." },
                    { text: "`page.request` ділить cookies з context сторінки: залогінився в UI — API-запит теж залогінений", why: "Так, і навпаки: cookies з API-відповіді потраплять у браузер." }
                ],
                answer: 3,
                explanation: ["Fixture `request` має окреме сховище cookies. `page.request` (= `page.context().request`) — спільне з браузером."],
                refs: [R.api]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "page.route · кілька обробників",
                scenario: "Зареєстровано два маршрути, що підходять під один запит: спершу загальний `**/api/**`, потім конкретний `**/api/cart`.",
                question: "Який обробник спрацює першим?",
                options: [
                    { text: "Загальний: його зареєстрували першим", why: "Навпаки: маршрути перевіряються у зворотному порядку." },
                    { text: "Обидва одночасно", why: "Обробники виконуються по черзі, а не паралельно." },
                    { text: "Конкретний `**/api/cart`: останній зареєстрований перевіряється першим; `route.fallback()` передає запит далі", why: "Так: тому специфічні моки реєструють після загальних." },
                    { text: "Той, чий шаблон довший", why: "Довжина шаблону не має значення: лише порядок реєстрації." }
                ],
                answer: 2,
                explanation: ["Загальний обробник у fixture (наприклад, блокування аналітики) + специфічні в тестах — і `fallback()`, коли тест не хоче обробляти запит сам."],
                refs: [R.route]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "storageState · безпека",
                question: "Що зробити з файлом `playwright/.auth/user.json`?",
                options: [
                    { text: "Закомітити, щоб CI не логінився", why: "У файлі справжні cookies сесії: це секрет." },
                    { text: "Додати в `.gitignore`: файл створюється заново setup-проєктом", why: "Так: сесія — це секрет, і вона все одно застаріває." },
                    { text: "Видаляти вручну після кожного запуску", why: "Не треба: setup перезаписує його щоразу." },
                    { text: "Зберігати в папці `tests`, поруч зі спеками", why: "Місце не головне; головне — не комітити." }
                ],
                answer: 1,
                explanation: ["Логін і пароль для setup — зі змінних оточення чи секретів CI, а не з коду."],
                refs: [R.auth]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Мокати чи ні",
                question: "Коли мок через `page.route` — **поганий** вибір?",
                options: [
                    { text: "Щоб показати порожній список", why: "Якраз хороший вибір: такий стан важко отримати на справжньому стенді." },
                    { text: "Щоб перевірити, як UI показує 500 від сервера", why: "Хороший вибір: справжній сервер 500 на замовлення не дасть." },
                    { text: "Щоб заблокувати сторонню аналітику й рекламу", why: "Хороший вибір: менше шуму й flaky-причин." },
                    { text: "У наскрізному тесті, що має перевірити інтеграцію фронтенду з бекендом", why: "Так: мок підмінює саме те, що тест мав перевірити." }
                ],
                answer: 3,
                explanation: ["Моки — для станів UI й ізоляції від нестабільних сторонніх сервісів. Кілька справжніх E2E мають іти без моків."],
                refs: [R.mock]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "request · POST", lang: "ts",
                context: "Створи користувача через API: POST на `/api/users` з тілом `user`.",
                task: "Допиши запит.",
                code: "const res = await {{blank}};",
                accept: ["request.post('/api/users', { data: user })"],
                mistakes: [{ match: "body:", example: "request.post('/api/users', { body: user })", say: "У `request` немає опції `body`: JSON-тіло передають у `data`." }],
                hint: "`request.post(url, { data })`",
                explanation: ["`request.post('/api/users', { data: user })` — об'єкт серіалізується в JSON, заголовок `Content-Type` ставиться сам."],
                refs: [R.apiRequest]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Перевірки відповіді", lang: "ts",
                context: "Перевір, що статус відповіді `res` у діапазоні 2xx, з зрозумілим повідомленням при падінні.",
                task: "Допиши перевірку.",
                code: "{{blank}};",
                accept: ["await expect(res).toBeOK()"],
                mistakes: [{ match: "^expect\\(res\\)\\.toBeOK", example: "expect(res).toBeOK()", say: "`toBeOK` асинхронна: без `await` тест не дочекається перевірки." }],
                hint: "Матчер для APIResponse.",
                explanation: ["`await expect(res).toBeOK()` — при падінні у звіті статус і тіло відповіді."],
                refs: [R.apiResponse]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "request · params", lang: "ts",
                context: "Отримай другу сторінку списку: GET `/api/users?page=2`, параметр через опцію, а не в рядку.",
                task: "Допиши опції запиту.",
                code: "const res = await request.get('/api/users', {{blank}});",
                accept: ["{ params: { page: 2 } }", "{ params: { page: '2' } }"],
                mistakes: [{ match: "data:", example: "{ data: { page: 2 } }", say: "`data` — тіло запиту. Query-параметри — `params`." }],
                hint: "Опція для query-рядка.",
                explanation: ["`{ params: { page: 2 } }` — Playwright сам закодує параметри в URL."],
                refs: [R.apiRequest]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "page.route · fulfill", lang: "ts",
                context: "Замокай список товарів порожнім масивом.",
                task: "Допиши відповідь у маршруті.",
                code: "await page.route('**/api/products', route => {{blank}});",
                accept: ["route.fulfill({ json: [] })"],
                mistakes: [{ match: "continue", example: "route.continue({ json: [] })", say: "`continue` пропускає запит на сервер. Відповісти самому — `fulfill`." }],
                hint: "Відповісти самому з JSON.",
                explanation: ["`route.fulfill({ json: [] })` — статус 200, тіло `[]`, `Content-Type: application/json`."],
                refs: [R.mock, R.route]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "page.route · помилка сервера", lang: "ts",
                context: "Сервер має «відповісти» 500 на створення замовлення.",
                task: "Допиши відповідь у маршруті.",
                code: "await page.route('**/api/orders', route => {{blank}});",
                accept: ["route.fulfill({ status: 500 })"],
                mistakes: [{ match: "abort", example: "route.abort()", say: "`abort` — обрив мережі, а не відповідь сервера. 500 — це `fulfill` зі статусом." }],
                hint: "`fulfill` зі статусом.",
                explanation: ["`route.fulfill({ status: 500 })`. Обрив мережі — інший сценарій: `route.abort()`."],
                refs: [R.route]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "page.route · abort", lang: "ts",
                context: "Заблокуй усі запити до сервісу аналітики.",
                task: "Допиши дію в маршруті.",
                code: "await page.route('**/analytics.example.com/**', route => {{blank}});",
                accept: ["route.abort()"],
                hint: "Обірвати запит.",
                explanation: ["`route.abort()` — запит обривається, аналітика не заважає й не сповільнює тест."],
                refs: [R.route]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "route.fetch", lang: "ts",
                context: "Отримай справжню відповідь сервера в обробнику маршруту, щоб потім змінити одне поле.",
                task: "Допиши рядок.",
                code: "await page.route('**/api/profile', async route => {\n  const response = {{blank}};\n  const json = await response.json();\n  json.balance = 1_000_000;\n  await route.fulfill({ response, json });\n});",
                accept: ["await route.fetch()"],
                mistakes: [{ match: "^route\\.fetch", example: "route.fetch()", say: "`route.fetch()` повертає проміс: без `await` у `response` буде Promise, а не відповідь." }],
                hint: "Виконати справжній запит з обробника.",
                explanation: ["`await route.fetch()` — справжній запит; потім `fulfill({ response, json })` віддає змінену відповідь."],
                refs: [R.mock]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "waitForResponse", lang: "ts",
                context: "Перед кліком почни чекати відповідь на `**/api/orders`. `await` буде після кліку.",
                task: "Допиши перший рядок.",
                code: "const responsePromise = {{blank}};\nawait page.getByRole('button', { name: 'Оформити' }).click();\nconst response = await responsePromise;",
                accept: ["page.waitForResponse('**/api/orders')"],
                mistakes: [{ match: "^await", example: "await page.waitForResponse('**/api/orders')", say: "З `await` тут тест чекатиме відповідь ще до кліку — і зависне. Проміс без `await`, а `await` — після кліку." }],
                hint: "`page.waitFor…`, без `await`.",
                explanation: ["`page.waitForResponse('**/api/orders')` — проміс до дії, `await` після."],
                refs: [R.events]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "storageState · збереження", lang: "ts",
                context: "Після логіну в setup збережи стан браузера у файл `playwright/.auth/user.json`.",
                task: "Допиши рядок.",
                code: "await expect(page.getByText('Мій кабінет')).toBeVisible();\n{{blank}};",
                accept: ["await page.context().storageState({ path: 'playwright/.auth/user.json' })"],
                hint: "Метод context: `storageState({ path })`.",
                explanation: ["`page.context().storageState({ path })` — cookies і localStorage у файл."],
                refs: [R.auth]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "storageState · config", lang: "ts",
                context: "Project `chromium` має стартувати з файлу сесії й запускатися після project `setup`.",
                task: "Допиши останню властивість.",
                code: "const project = {\n  name: 'chromium',\n  use: { storageState: 'playwright/.auth/user.json' },\n  {{blank}},\n};",
                accept: ["dependencies: ['setup']"],
                mistakes: [{ match: "^dependencies:\\s*['\"]setup", example: "dependencies: 'setup'", say: "`dependencies` — масив назв проєктів: `['setup']`." }],
                hint: "Масив назв проєктів, від яких залежить цей.",
                explanation: ["`dependencies: ['setup']` — setup запуститься першим; якщо він упаде, залежні тести не підуть."],
                refs: [R.projects, R.auth]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "storageState · без логіну", lang: "ts",
                context: "Увесь проєкт запускається залогіненим, але тести сторінки входу мають стартувати без сесії.",
                task: "Допиши рядок на початку файлу.",
                code: "{{blank}};\ntest('shows the login form', async ({ page }) => {\n  await page.goto('/login');\n});",
                accept: ["test.use({ storageState: { cookies: [], origins: [] } })"],
                hint: "`test.use` з порожнім станом: cookies і origins.",
                explanation: ["Порожній `storageState` перевизначає файл сесії з конфігу для цього файлу."],
                refs: [R.auth]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "HTTP · статус", lang: "text",
                context: "API-тест на неіснуючого користувача: `GET /api/users/999`.",
                task: "Який статус має бути в перевірці? Тільки число.",
                accept: ["404"],
                mistakes: [{ match: "^200$", example: "200", say: "200 з порожнім тілом для неіснуючого ресурсу — поширений баг API, а не очікувана поведінка." }],
                hint: "Not Found.",
                explanation: ["404 Not Found. Негативні API-тести так само важливі, як позитивні."],
                refs: [R.mdnStatus]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "page.route · порядок", lang: "ts",
                context: "Тест очікує порожній стан, але бачить справжні товари.",
                code: [
                    "test('shows an empty state', async ({ page }) => {",
                    "  await page.goto('/shop');",
                    "  await page.route('**/api/products', route => route.fulfill({ json: [] }));",
                    "  await expect(page.getByText('Товарів поки немає')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 2,
                fix: "  await page.route('**/api/products', route => route.fulfill({ json: [] }));\n  await page.goto('/shop');",
                notes: { 3: "Сам мок правильний. Питання в тому, коли він з'являється.", 4: "Текст порожнього стану перевіряється правильно — web-first assertion." },
                hint: "Коли сторінка робить запит за товарами?",
                explanation: ["Запит іде під час `goto`, а маршрут реєструється пізніше. Спершу `route`, потім `goto`."],
                refs: [R.mock]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "API · без перевірки статусу", lang: "ts",
                context: "Тест «зелений», хоча API повертає 500 з тілом `{ \"error\": \"...\" }`.",
                code: [
                    "test('creates an order', async ({ request }) => {",
                    "  const res = await request.post('/api/orders', { data: { sku: 'SKU-1042', qty: 1 } });",
                    "  const body = await res.json();",
                    "  expect(body).toBeTruthy();",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await expect(res).toBeOK();\n  expect(body).toMatchObject({ sku: 'SKU-1042', qty: 1 });",
                notes: { 2: "Тіло через `data` — правильно.", 3: "Прочитати JSON — нормально; біда в тому, що з ним роблять далі." },
                hint: "Яку відповідь пропустить ця перевірка?",
                explanation: ["`toBeTruthy()` пропустить будь-який об'єкт, зокрема `{ error }`. Перевір статус і конкретні поля."],
                refs: [R.apiResponse, R.api]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "waitForResponse · гонка", lang: "ts",
                context: "Тест іноді зависає до timeout на очікуванні відповіді, хоча запит у trace видно.",
                code: [
                    "test('places an order', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  await page.getByRole('button', { name: 'Оформити' }).click();",
                    "  const response = await page.waitForResponse('**/api/orders');",
                    "  expect(response.status()).toBe(201);",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  const response = await responsePromise; // responsePromise = page.waitForResponse(...) goes before the click",
                notes: { 3: "Клік правильний. Біда в тому, що очікування з'являється лише після нього.", 5: "201 Created — правильний статус для створення замовлення." },
                hint: "Що, якщо відповідь прийде швидше, ніж почали чекати?",
                explanation: [
                    "Почати чекати треба до кліку:",
                    { code: "const responsePromise = page.waitForResponse('**/api/orders');\nawait page.getByRole('button', { name: 'Оформити' }).click();\nconst response = await responsePromise;" }
                ],
                refs: [R.events]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "route.continue", lang: "ts",
                context: "Мок мав віддати помилку 503, але сторінка показує справжні дані.",
                code: [
                    "test('shows a maintenance banner', async ({ page }) => {",
                    "  await page.route('**/api/**', route =>",
                    "    route.continue({ headers: { 'x-status': '503' } })",
                    "  );",
                    "  await page.goto('/');",
                    "  await expect(page.getByText('Технічні роботи')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "    route.fulfill({ status: 503 })",
                notes: { 2: "Glob `**/api/**` — нормальний шаблон для всіх API-запитів.", 5: "`goto` після `route` — правильний порядок." },
                hint: "Чи дійде запит до сервера?",
                explanation: ["`continue` пропускає запит на сервер (лише зі зміненими заголовками), і сервер відповідає як завжди. Відповісти самому — `fulfill({ status: 503 })`."],
                refs: [R.route]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "API-тест", lang: "ts",
                prompt: "Напиши API-тест на створення користувача.",
                code: [
                    "test('create user', async ({ request }) => {",
                    "  const res = await request.post('https://stage.example.com/api/users', {",
                    "    data: { name: 'Test', email: 'test@example.com' },",
                    "  });",
                    "  const user = await res.json();",
                    "  expect(user.id).toBeDefined();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Статус відповіді не перевіряється", real: true, why: "Створення — це 201. Без `toBeOK()` чи `toBe(201)` тест не відрізнить успіх від дивної відповіді з полем `id`." },
                    { text: "Повна адреса стенду замість `baseURL` з конфігу", real: true, why: "Шлях `/api/users` + `baseURL` дають запускати тести на будь-якому стенді." },
                    { text: "Фіксований email: повторний запуск упаде з «email вже зайнятий»", real: true, why: "Потрібен унікальний email, і бажано видаляти користувача після тесту." },
                    { text: "Перевіряється лише наявність `id`, а не те, що збереглися надіслані дані", real: true, why: "`toMatchObject({ name, email })` перевірить, що сервер зберіг саме те, що надіслали." },
                    { text: "Треба `JSON.stringify` для `data`", real: false, why: "Об'єкт у `data` серіалізується автоматично." }
                ],
                explanation: [{ code: "test('creates a user', async ({ request }) => {\n  const email = `user-${Date.now()}@example.com`;\n  const res = await request.post('/api/users', { data: { name: 'Ann', email } });\n  expect(res.status()).toBe(201);\n  expect(await res.json()).toMatchObject({ name: 'Ann', email });\n});" }],
                refs: [R.api, R.apiResponse]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "Мок", lang: "ts",
                prompt: "Напиши тест, що перевіряє повідомлення про помилку, коли бекенд недоступний.",
                code: [
                    "test('shows an error when backend is down', async ({ page }) => {",
                    "  await page.goto('/orders');",
                    "  await page.route('**/api/orders', route => route.fulfill({ status: 200, json: [] }));",
                    "  await page.reload();",
                    "  await page.waitForTimeout(3000);",
                    "  expect(await page.getByText('Сервіс недоступний').isVisible()).toBe(true);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Мок віддає 200 з порожнім списком — це не «бекенд недоступний»", real: true, why: "Для недоступного бекенду — `route.abort()` або `fulfill({ status: 503 })`." },
                    { text: "Фіксована пауза `waitForTimeout(3000)`", real: true, why: "Web-first assertion сам дочекається тексту." },
                    { text: "`isVisible()` перевіряє один раз і не чекає", real: true, why: "`await expect(locator).toBeVisible()` повторює перевірку до timeout." },
                    { text: "`page.reload()` після `route` — зайвий крок", real: false, why: "Не зайвий: маршрут зареєстровано після першого `goto`, тож без reload мок не спрацював би. Простіше — route до `goto`." },
                    { text: "`page.route` не можна викликати після `goto`", real: false, why: "Можна: маршрут діятиме для наступних запитів. Просто перший запит уже пройшов." }
                ],
                explanation: [{ code: "test('shows an error when backend is down', async ({ page }) => {\n  await page.route('**/api/orders', route => route.fulfill({ status: 503 }));\n  await page.goto('/orders');\n  await expect(page.getByText('Сервіс недоступний')).toBeVisible();\n});" }],
                refs: [R.mock]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "storageState", lang: "ts",
                prompt: "Зроби, щоб тести не логінилися через UI кожного разу.",
                code: [
                    "// playwright.config.ts",
                    "export default defineConfig({",
                    "  globalSetup: './global-setup.ts',",
                    "  use: { storageState: 'tests/auth/admin.json' },",
                    "});",
                    "",
                    "// global-setup.ts",
                    "export default async () => {",
                    "  const browser = await chromium.launch();",
                    "  const page = await browser.newPage();",
                    "  await page.goto('https://stage.example.com/login');",
                    "  await page.fill('#email', 'admin@example.com');",
                    "  await page.fill('#password', 'Admin123!');",
                    "  await page.click('button[type=submit]');",
                    "  await page.context().storageState({ path: 'tests/auth/admin.json' });",
                    "  await browser.close();",
                    "};"
                ].join("\n"),
                issues: [
                    { text: "Пароль адміна в коді", real: true, why: "Облікові дані — зі змінних оточення чи секретів CI." },
                    { text: "Стан зберігається одразу після кліку, без перевірки, що логін завершився", real: true, why: "Якщо редирект ще не стався, у файл потрапить сесія без cookies. Перед `storageState` — `await expect(...)` на ознаку входу." },
                    { text: "Файл сесії в `tests/auth/` — легко закомітити", real: true, why: "Сесію кладуть у папку з `.gitignore`, наприклад `playwright/.auth`." },
                    { text: "Усі тести йдуть під адміном", real: true, why: "Тести звичайного користувача так не перевірити; ролі — окремі файли сесій і `test.use`." },
                    { text: "`globalSetup` не може зберігати `storageState`", real: false, why: "Може: це один із задокументованих способів. Setup-проєкт зручніший (trace, звіт), але це не помилка." }
                ],
                explanation: ["AI вибрав робочий, але застарілий спосіб і приніс у нього всі типові проблеми. Порівняй із setup-проєктом у теорії."],
                refs: [R.auth, R.projects]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "waitForResponse", lang: "ts",
                prompt: "Перевір, що кнопка «Зберегти» надсилає правильні дані на сервер.",
                code: [
                    "test('saves the profile', async ({ page }) => {",
                    "  await page.goto('/profile');",
                    "  await page.getByLabel('Ім\\'я').fill('Ann');",
                    "  await page.getByRole('button', { name: 'Зберегти' }).click();",
                    "  const request = await page.waitForRequest('**/api/profile');",
                    "  expect(request.method()).toBe('PUT');",
                    "  expect(request.postData()).toContain('Ann');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Очікування запиту починається після кліку — гонка", real: true, why: "Запит може піти раніше, ніж почали чекати. Проміс — до кліку, `await` — після." },
                    { text: "`toContain('Ann')` по сирому тілу — слабка перевірка", real: true, why: "Пройде, навіть якщо Ann потрапила не в те поле. `postDataJSON()` + `toMatchObject({ name: 'Ann' })`." },
                    { text: "Не перевіряється, що UI показав успіх", real: true, why: "Запит пішов — ще не означає, що користувач побачив «Збережено» чи що сервер відповів 200." },
                    { text: "`getByLabel` не працює з полями форми", real: false, why: "Працює: це рекомендований локатор для полів з підписом." },
                    { text: "Метод треба перевіряти через `request.method` без дужок", real: false, why: "`method()` — метод, його треба викликати." }
                ],
                explanation: [{ code: "const requestPromise = page.waitForRequest('**/api/profile');\nawait page.getByRole('button', { name: 'Зберегти' }).click();\nconst request = await requestPromise;\nexpect(request.method()).toBe('PUT');\nexpect(request.postDataJSON()).toMatchObject({ name: 'Ann' });\nawait expect(page.getByText('Збережено')).toBeVisible();" }],
                refs: [R.events, R.network]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "API + UI", lang: "ts",
                prompt: "Напиши тест: створити товар через API і перевірити, що він з'явився в каталозі.",
                code: [
                    "test('product appears in the catalog', async ({ request, page }) => {",
                    "  await request.post('/api/products', { data: { name: 'Зелений чай', price: 120 } });",
                    "  await page.goto('/catalog');",
                    "  await expect(page.getByText('Зелений чай')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Не перевіряється, що створення через API вдалося", real: true, why: "Якщо API поверне 400, тест упаде в UI з незрозумілою причиною. Після запиту — `expect(res).toBeOK()`." },
                    { text: "Товар не видаляється після тесту", real: true, why: "Каталог засмічується, а наступні запуски знайдуть старий «Зелений чай» і пройдуть навіть при зламаному створенні." },
                    { text: "Назва не унікальна: тест може знайти товар з попереднього запуску", real: true, why: "Унікальна назва (з часом чи id) робить перевірку чесною." },
                    { text: "Не можна використовувати `request` і `page` в одному тесті", real: false, why: "Можна й корисно: підготовка через API, перевірка в UI." },
                    { text: "Треба було створити товар через UI, а не API", real: false, why: "Тест перевіряє каталог, а не форму створення; API-підготовка швидша й стабільніша." }
                ],
                explanation: ["Комбінація API + UI — сильний патерн. Але дані мають бути унікальні, перевірені й прибрані — найзручніше через fixture."],
                refs: [R.api]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Мок у тесті",
                task: "Розстав кроки тесту, що перевіряє порожній стан каталогу через мок.",
                steps: [
                    "page.route('**/api/products', ...) з fulfill({ json: [] })",
                    "page.goto('/catalog')",
                    "сторінка робить запит і отримує мок",
                    "expect(текст порожнього стану).toBeVisible()"
                ],
                code: true,
                hint: "Мок має з'явитися раніше за запит.",
                explanation: ["Маршрут — до дії, що робить запит. Інакше запит піде на справжній сервер."],
                refs: [R.mock]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "storageState · setup",
                task: "Розстав, що відбувається при запуску тестів із setup-проєктом.",
                steps: [
                    "запускається project setup (auth.setup.ts)",
                    "логін через UI і перевірка, що вхід удався",
                    "storageState зберігається в playwright/.auth/user.json",
                    "запускається project chromium (dependencies: ['setup'])",
                    "кожен тест отримує новий context з cookies із файлу"
                ],
                hint: "Залежний проєкт чекає на setup.",
                explanation: ["Якщо setup упаде, залежні проєкти не запустяться — одна зрозуміла помилка замість сотні червоних тестів."],
                refs: [R.auth, R.projects]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "request",
                front: "Що таке fixture request і як вона поводиться з 4xx/5xx?",
                back: [
                    "APIRequestContext для HTTP без браузера; бере `baseURL` і `extraHTTPHeaders` з конфігу.",
                    "На 4xx/5xx **не кидає** помилку — статус треба перевіряти: `await expect(res).toBeOK()` чи `expect(res.status()).toBe(201)`."
                ],
                keyPoints: ["без браузера", "baseURL з конфігу", "не кидає на 4xx", "перевіряй статус"],
                refs: [R.api, R.apiRequest]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "request · опції",
                front: "data, params, form, multipart, headers — що для чого?",
                back: [
                    { list: [
                        "`data` — тіло, об'єкт → JSON;",
                        "`params` — query-рядок;",
                        "`form` — application/x-www-form-urlencoded;",
                        "`multipart` — файли й поля форми;",
                        "`headers` — заголовки цього запиту."
                    ] }
                ],
                keyPoints: ["data = JSON", "params = query", "form", "multipart = файли"],
                refs: [R.apiRequest]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "page.route",
                front: "Чотири дії обробника page.route.",
                back: [
                    { list: [
                        "`fulfill` — відповісти самому (`status`, `json`, `body`);",
                        "`abort` — обірвати (немає мережі, блок аналітики);",
                        "`continue` — пропустити на сервер, за потреби змінивши запит;",
                        "`fallback` — віддати наступному обробнику."
                    ] },
                    "Реєструвати — до дії, що робить запит."
                ],
                keyPoints: ["fulfill", "abort", "continue", "fallback", "до запиту"],
                refs: [R.route, R.mock]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "route.fetch",
                front: "Як змінити одне поле в справжній відповіді сервера?",
                back: [
                    "В обробнику: `const response = await route.fetch()`, `const json = await response.json()`, змінити поле, `await route.fulfill({ response, json })`.",
                    "Так перевіряють рідкісні стани UI на справжніх даних."
                ],
                keyPoints: ["route.fetch()", "змінити json", "fulfill({ response, json })"],
                refs: [R.mock]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "waitForResponse",
                front: "Як правильно дочекатися відповіді на запит, який робить клік?",
                back: [
                    "Проміс до кліку, `await` після: `const p = page.waitForResponse(url); await click(); const res = await p;`.",
                    "Інакше швидка відповідь прийде раніше, ніж почали чекати, і тест зависне. Те саме для `waitForRequest`, popup, download."
                ],
                keyPoints: ["проміс до дії", "await після", "інакше гонка"],
                refs: [R.events]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "storageState",
                front: "Що таке storageState і як його отримати?",
                back: [
                    "Знімок стану браузера: cookies і localStorage. Отримати: `await page.context().storageState({ path })` після логіну.",
                    "Використати: `use: { storageState: path }` у конфігу чи `test.use`. Кожен тест усе одно має новий context."
                ],
                keyPoints: ["cookies + localStorage", "context().storageState({ path })", "use: { storageState }"],
                refs: [R.auth]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Setup-проєкт",
                front: "Як налаштувати setup-проєкт для авторизації?",
                back: [
                    "Project `setup` з `testMatch: /.*\\.setup\\.ts/`, де логін і `storageState({ path })`. Project тестів: `use: { storageState: path }` і `dependencies: ['setup']`.",
                    "Папку з сесією — у `.gitignore`, облікові дані — зі змінних оточення."
                ],
                keyPoints: ["project setup", "dependencies", ".gitignore", "env для паролів"],
                refs: [R.auth, R.projects]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "page.request vs request",
                front: "Різниця між page.request і fixture request.",
                back: [
                    "`page.request` ділить cookies з context сторінки: залогінився в UI — API-запити теж залогінені, і навпаки.",
                    "Fixture `request` — окреме сховище. І жоден із них не проходить через `page.route`."
                ],
                keyPoints: ["спільні cookies", "окреме сховище", "не через page.route"],
                refs: [R.api]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Мокати чи ні",
                front: "Коли мокати мережу в UI-тестах, а коли ні?",
                back: [
                    "Мокати: рідкісні стани (порожньо, 500, обрив, довгі дані), нестабільні сторонні сервіси, аналітика.",
                    "Не мокати: кілька наскрізних тестів, що перевіряють інтеграцію фронтенду з бекендом, — інакше мок підмінить саме те, що треба перевірити."
                ],
                keyPoints: ["рідкісні стани", "сторонні сервіси", "E2E без моків"],
                refs: [R.mock]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Рев'ю AI",
                front: "Що найчастіше не так у згенерованих AI API-тестах і моках?",
                back: [
                    { list: [
                        "немає перевірки статусу;",
                        "слабкі перевірки (`toBeTruthy`, `toContain` по сирому тілу);",
                        "повні URL стенду замість `baseURL`;",
                        "фіксовані дані, немає прибирання;",
                        "мок не відповідає сценарію (200 замість помилки);",
                        "`waitForResponse` після кліку;",
                        "паролі в коді."
                    ] }
                ],
                keyPoints: ["статус", "сильні перевірки", "baseURL", "унікальні дані", "гонки", "секрети"],
                refs: [R.api, R.mock]
            }
        ]
    });
})();
