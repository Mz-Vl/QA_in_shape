/**
 * Topic: Playwright config and parallelism — playwright.config.ts, timeouts, use (baseURL, trace,
 * screenshot, video), projects and devices, workers and fullyParallel, retries and flaky tests,
 * serial mode, sharding and merged reports, webServer, tags and grep, CI settings.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        config: { title: "Playwright: Test configuration", url: `${PW}/test-configuration` },
        use: { title: "Playwright: Test use options", url: `${PW}/test-use-options` },
        projects: { title: "Playwright: Projects", url: `${PW}/test-projects` },
        parallel: { title: "Playwright: Parallelism", url: `${PW}/test-parallel` },
        retries: { title: "Playwright: Retries", url: `${PW}/test-retries` },
        timeouts: { title: "Playwright: Timeouts", url: `${PW}/test-timeouts` },
        sharding: { title: "Playwright: Sharding", url: `${PW}/test-sharding` },
        webServer: { title: "Playwright: Web server", url: `${PW}/test-webserver` },
        annotations: { title: "Playwright: Annotations (tags)", url: `${PW}/test-annotations` },
        cli: { title: "Playwright: Command line", url: `${PW}/test-cli` },
        ci: { title: "Playwright: Continuous Integration", url: `${PW}/ci` },
        traceViewer: { title: "Playwright: Trace viewer", url: `${PW}/trace-viewer` }
    };

    QS.registerTopic({
        id: "pw-config",
        sources: [R.config, R.projects, R.parallel, R.retries],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "`playwright.config.ts` — як налаштування кавомашини: один раз задаєш міцність, об'єм і температуру, і кожна чашка (тест) готується однаково без повторних пояснень.",
            qa: "у конфігу вирішується, як швидко, на яких браузерах і з якими повторами йдуть тести, а від цього залежать і час CI, і довіра до результатів."
        },
        intro: [
            {
                title: "playwright.config.ts",
                blocks: [
                    "Один файл описує, **де** лежать тести, **як** їх запускати й **у яких** браузерах. Тест не має знати про стенд, браузер чи кількість повторів — це все в конфігу.",
                    { code: "import { defineConfig, devices } from '@playwright/test';\n\nexport default defineConfig({\n  testDir: './tests',\n  fullyParallel: true,\n  forbidOnly: !!process.env.CI,\n  retries: process.env.CI ? 2 : 0,\n  workers: process.env.CI ? 1 : undefined,\n  reporter: 'html',\n  use: {\n    baseURL: 'http://localhost:3000',\n    trace: 'on-first-retry',\n  },\n  projects: [\n    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },\n    { name: 'mobile', use: { ...devices['Pixel 7'] } },\n  ],\n});" },
                    "`forbidOnly` на CI ловить забутий `test.only`: без нього CI «зелений», запустивши один тест."
                ]
            },
            {
                title: "Timeouts",
                blocks: [
                    { simple: "Timeouts вкладені, як матрьошка: на дію, на assertion, на тест, на весь прогін. Першим спрацьовує найменший, тож важливо знати, який саме вичерпався." },
                    { list: [
                        "`timeout` — на один тест разом з fixtures і хуками; за замовчуванням **30 секунд**;",
                        "`expect: { timeout }` — скільки web-first assertion повторює перевірку; за замовчуванням **5 секунд**;",
                        "`use: { actionTimeout, navigationTimeout }` — на одну дію чи перехід; за замовчуванням без ліміту (обмежує timeout тесту);",
                        "`globalTimeout` — на весь запуск, щоб завислий CI не крутився годинами."
                    ] },
                    "У тесті: `test.slow()` — утричі більший timeout, `test.setTimeout(60_000)` — конкретне значення.",
                    "Збільшувати timeout, щоб «полагодити» flaky-тест, — погана ідея: це ховає справжню причину."
                ]
            },
            {
                title: "use: спільні налаштування тестів",
                blocks: [
                    { list: [
                        "`baseURL` — тоді в тестах `page.goto('/login')` і `request.get('/api/users')`;",
                        "`trace: 'on-first-retry'` — trace лише для повторів, щоб розібрати flaky-падіння;",
                        "`screenshot: 'only-on-failure'`, `video: 'retain-on-failure'` — артефакти лише для впалих тестів;",
                        "`viewport`, `locale`, `timezoneId`, `colorScheme`, `storageState`, `extraHTTPHeaders`."
                    ] },
                    "`use` на верхньому рівні — для всіх, у project — лише для нього, `test.use()` у файлі — для файлу чи describe.",
                    "Адресу стенду беруть зі змінної оточення: `baseURL: process.env.BASE_URL ?? 'http://localhost:3000'`."
                ]
            },
            {
                title: "Projects",
                blocks: [
                    { simple: "Projects — як випікати те саме печиво в різних духовках: рецепт (тести) один, а результат перевіряєш у Chromium, Firefox і в «мобільній» духовці." },
                    "Project — той самий набір тестів з іншими налаштуваннями: браузер, пристрій, стенд, роль. Запустити один: `npx playwright test --project=chromium`.",
                    { list: [
                        "`use: { ...devices['iPhone 15'] }` — viewport, userAgent, touch, deviceScaleFactor;",
                        "`testMatch` / `testIgnore` — які файли належать project;",
                        "`dependencies: ['setup']` — спершу інший project (логін, підготовка даних);",
                        "`teardown: 'cleanup'` — project, що виконається після всіх залежних."
                    ] }
                ]
            },
            {
                title: "Паралельність, retries, serial",
                blocks: [
                    { simple: "Workers — як каси в супермаркеті: що більше відкрито, то швидше рухається черга. Але якщо всі покупці хочуть той самий останній товар (спільні дані), паралельність породжує сварки." },
                    { list: [
                        "**Workers** — окремі процеси. За замовчуванням — половина ядер CPU (8 ядер → 4 workers); `workers: 4`, `'50%'` чи `--workers=1`.",
                        "За замовчуванням паралельно йдуть **файли**, а тести одного файлу — по черзі в одному воркері. `fullyParallel: true` — паралельно й тести всередині файлу.",
                        "**Retries**: впалий тест перезапускається в новому воркері. Пройшов на повторі — у звіті **flaky**, а не passed: це сигнал, а не успіх.",
                        "`test.describe.configure({ mode: 'serial' })` — тести групи по черзі; упав один — решта пропускаються, retry повторює всю групу. Крайній випадок: краще незалежні тести."
                    ] },
                    "`--repeat-each=20` і `--workers` побільше — спосіб упіймати flaky-тест локально."
                ]
            },
            {
                title: "CI: шардинг, webServer, теги",
                blocks: [
                    "**Шардинг** ділить тести між машинами: `npx playwright test --shard=1/4` … `--shard=4/4` (400 тестів на 4 машини — приблизно по 100 на кожну). Кожен шард пише `blob`-звіт, а `npx playwright merge-reports --reporter html ./all-blob-reports` зводить їх в один.",
                    { code: "webServer: {\n  command: 'npm run start',\n  url: 'http://localhost:3000',\n  reuseExistingServer: !process.env.CI,\n}," },
                    "`webServer` запускає застосунок перед тестами й чекає, поки `url` відповість. `reuseExistingServer` локально бере вже запущений сервер.",
                    "**Теги**: `test('checkout', { tag: '@smoke' }, async ({ page }) => ...)` і `--grep @smoke`; `--grep-invert @slow` — все, крім. `--last-failed` — перезапустити лише впалі."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Timeouts",
                question: "Який timeout одного тесту в Playwright за замовчуванням?",
                options: [
                    { text: "5 секунд", why: "Це timeout `expect` — скільки assertion повторює перевірку." },
                    { text: "Без обмеження", why: "Без обмеження — `actionTimeout` за замовчуванням, а тест обмежений." },
                    { text: "30 секунд, разом з fixtures і хуками", why: "Так: `timeout: 30_000`. Змінити — у конфігу, `test.setTimeout()` чи `test.slow()`." },
                    { text: "60 секунд", why: "Не за замовчуванням; таке значення часто ставлять для повільних наборів." }
                ],
                answer: 2,
                explanation: ["Тест — 30 с, `expect` — 5 с, дія й навігація — без власного ліміту (їх обмежує timeout тесту)."],
                refs: [R.timeouts]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "baseURL",
                scenario: "У конфігу `use: { baseURL: 'https://stage.example.com' }`.",
                question: "Куди перейде `await page.goto('/login')`?",
                options: [
                    { text: "`https://stage.example.com/login`", why: "Так: відносний шлях доповнюється `baseURL`." },
                    { text: "`/login` у поточній вкладці без домену — помилка", why: "Помилка була б без `baseURL`; з ним шлях відносний до стенду." },
                    { text: "`http://localhost/login`", why: "localhost нізвідки не береться: діє `baseURL`." },
                    { text: "`https://stage.example.com` — шлях ігнорується", why: "Шлях додається до адреси." }
                ],
                answer: 0,
                explanation: ["Те саме для `request.get('/api/users')`. Тести не знають стенду — його задає конфіг або змінна оточення."],
                refs: [R.use]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Retries",
                scenario: "`retries: 2`. Тест упав з першої спроби й пройшов з другої.",
                question: "Як його покаже звіт?",
                options: [
                    { text: "Passed — головне, що пройшов", why: "Playwright розрізняє: стабільний прохід і прохід після падіння." },
                    { text: "Failed — бо була помилка", why: "Запуск не червоний: тест зрештою пройшов." },
                    { text: "Skipped", why: "Тест виконувався двічі, а не пропускався." },
                    { text: "Flaky: пройшов лише на повторі — сигнал розібратися", why: "Так: retries не лікують нестабільність, а лише не дають їй зірвати весь запуск." }
                ],
                answer: 3,
                explanation: ["З `trace: 'on-first-retry'` для такого тесту буде trace першого повтору — з ним і розбираються."],
                refs: [R.retries]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Паралельність",
                scenario: "`fullyParallel` не задано, `workers: 4`. У файлі `cart.spec.ts` п'ять тестів.",
                question: "Як вони виконаються?",
                options: [
                    { text: "Усі п'ять паралельно в чотирьох воркерах", why: "Так було б з `fullyParallel: true`." },
                    { text: "По черзі в одному воркері; паралельно йдуть різні файли", why: "Так: за замовчуванням паралельність на рівні файлів." },
                    { text: "У випадковому порядку", why: "Порядок у файлі зберігається." },
                    { text: "Кожен тест у своєму воркері, але по черзі", why: "Тести одного файлу ділять воркер." }
                ],
                answer: 1,
                explanation: ["Якщо тест упав, воркер перезапускається, і решта тестів файлу продовжуються в новому процесі."],
                refs: [R.parallel]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "forbidOnly",
                question: "Навіщо `forbidOnly: !!process.env.CI`?",
                options: [
                    { text: "Щоб на CI падав запуск, якщо в коді лишився `test.only`", why: "Так: інакше CI запустить один тест і буде «зеленим»." },
                    { text: "Щоб заборонити запуск одного файлу", why: "Запуск одного файлу з CLI тут ні до чого." },
                    { text: "Щоб тести не йшли паралельно на CI", why: "Паралельність — `workers` і `fullyParallel`." },
                    { text: "Щоб на CI пропускати тести з `test.skip`", why: "`skip` і так пропускається; йдеться про `only`." }
                ],
                answer: 0,
                explanation: ["Локально `test.only` зручний, тому заборона лише на CI."],
                refs: [R.config]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Projects",
                question: "Як запустити тести лише в project `mobile`?",
                options: [
                    { text: "`npx playwright test mobile`", why: "Аргумент без прапорця — фільтр за шляхом файлу, а не project." },
                    { text: "`npx playwright test --grep mobile`", why: "`--grep` фільтрує за назвою тесту й тегами." },
                    { text: "`npx playwright test --project=mobile`", why: "Так: можна кілька — `--project=chromium --project=mobile`." },
                    { text: "`npx playwright test --device=mobile`", why: "Такого прапорця немає: пристрій задається в project." }
                ],
                answer: 2,
                explanation: ["Project може бути браузер, пристрій, стенд чи роль — і кожен запускається окремо."],
                refs: [R.projects, R.cli]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Trace",
                question: "Яке значення `trace` найкраще для CI з `retries: 2`?",
                options: [
                    { text: "`'on'` — trace для кожного тесту", why: "Корисно для дебагу, але дорого: кожен тест повільніший, артефакти величезні." },
                    { text: "`'off'` — щоб не сповільнювати", why: "Тоді flaky-падіння на CI нічим розібрати." },
                    { text: "`'retain-on-failure'` для локального запуску", why: "Питання про CI з retries; `retain-on-failure` записує все, а зберігає впалі — теж дорожче." },
                    { text: "`'on-first-retry'` — trace лише для першого повтору впалого тесту", why: "Так: зелені тести не платять за trace, а впалі мають запис." }
                ],
                answer: 3,
                explanation: ["Trace — найкращий інструмент для падінь на CI: DOM-знімки, мережа, консоль на кожному кроці."],
                refs: [R.traceViewer, R.use]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Шардинг",
                scenario: "800 тестів ідуть на CI 40 хвилин. Є можливість запустити 4 машини.",
                question: "Як поділити тести між ними?",
                options: [
                    { text: "`workers: 4` в конфігу", why: "Воркери — процеси на одній машині, а не кілька машин." },
                    { text: "`--shard=1/4` … `--shard=4/4` на кожній машині, потім `merge-reports` з blob-звітів", why: "Так: кожна машина бере свою чверть, звіт зводиться в один." },
                    { text: "Розкласти тести вручну по чотирьох папках", why: "Працює, але баланс зламається з першим новим тестом." },
                    { text: "`retries: 4`", why: "Retries повторюють впалі тести, а не ділять набір." }
                ],
                answer: 1,
                explanation: ["У GitHub Actions — matrix `shardIndex: [1, 2, 3, 4]` і `--shard=${{ matrix.shardIndex }}/4`. З `fullyParallel: true` шарди рівніші: ділення йде по тестах, а не по файлах."],
                refs: [R.sharding]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "webServer",
                question: "Що робить `webServer` у конфігу?",
                options: [
                    { text: "Мокає всі запити до сервера", why: "Моки — `page.route`. `webServer` запускає справжній застосунок." },
                    { text: "Відкриває браузер з адресою сервера", why: "Браузер відкривають тести; `webServer` — про застосунок." },
                    { text: "Запускає застосунок перед тестами, чекає, поки `url` відповість, і зупиняє після", why: "Так: тести на CI не залежать від того, чи хтось запустив сервер." },
                    { text: "Задає `baseURL`", why: "`baseURL` — окрема опція в `use`, хоча часто збігається з `url`." }
                ],
                answer: 2,
                explanation: ["`reuseExistingServer: !process.env.CI` — локально береться вже запущений `npm run dev`, на CI завжди свіжий."],
                refs: [R.webServer]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Serial",
                scenario: "Група з `test.describe.configure({ mode: 'serial' })`: тести A, B, C. B упав.",
                question: "Що станеться з C?",
                options: [
                    { text: "C буде пропущено; при retry група повториться з A", why: "Так: serial — тести залежать один від одного, тому без B немає сенсу запускати C." },
                    { text: "C виконається як звичайно", why: "Так було б у звичайному режимі; serial зупиняє групу." },
                    { text: "C виконається в іншому воркері", why: "У serial уся група — в одному воркері." },
                    { text: "Повториться лише B", why: "Повторюється вся група, бо B міг залежати від стану після A." }
                ],
                answer: 0,
                explanation: ["Serial — крайній випадок. Незалежні тести з fixtures надійніші й швидші."],
                refs: [R.parallel, R.retries]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Теги",
                question: "Як позначити тест тегом `@smoke` і запустити лише такі?",
                options: [
                    { text: "`test.smoke('...')` і `--smoke`", why: "Такого API немає." },
                    { text: "`test('...', { tag: '@smoke' }, ...)` і `npx playwright test --grep @smoke`", why: "Так. Старий спосіб — тег у назві тесту: `--grep` теж його знайде." },
                    { text: "Покласти тест у папку `smoke` і `--project=smoke`", why: "Можна через окремий project, але це не тег, і теги для цього зручніші." },
                    { text: "`test.describe('@smoke')` і `--tag smoke`", why: "Прапорця `--tag` немає: фільтрують `--grep`." }
                ],
                answer: 1,
                explanation: ["`--grep-invert @slow` — усе, крім позначених. У конфігу project: `grep: /@smoke/`."],
                refs: [R.annotations, R.cli]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Workers на CI",
                question: "Чому в шаблоні Playwright `workers: process.env.CI ? 1 : undefined`?",
                options: [
                    { text: "Бо на CI паралельність заборонена", why: "Не заборонена; шардинг — це теж паралельність." },
                    { text: "Бо на CI тести мають іти в певному порядку", why: "Порядок — не мета: тести мають бути незалежні." },
                    { text: "Бо так швидше", why: "Один воркер — повільніше; це вибір на користь стабільності." },
                    { text: "Типові CI-машини слабкі, і кілька браузерів одночасно дають нестабільність; швидкість добирають шардингом", why: "Так: це обережний старт. На потужному runner воркерів можна збільшити." }
                ],
                answer: 3,
                explanation: ["Почни з 1, виміряй, піднімай — і стеж за flaky. Якщо тести падають лише паралельно, вони залежать один від одного."],
                refs: [R.ci, R.parallel]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Конфіг середовищ",
                question: "Як запускати ті самі тести на dev і stage без правки коду?",
                options: [
                    { text: "`baseURL: process.env.BASE_URL ?? 'http://localhost:3000'` і змінна оточення в CI", why: "Так: середовище — параметр запуску, а не код." },
                    { text: "Дві копії тестів для кожного стенду", why: "Подвійна підтримка без жодної користі." },
                    { text: "`if (stage)` у кожному тесті", why: "Логіка середовищ розповзається по тестах." },
                    { text: "Міняти `baseURL` у конфігу перед кожним запуском", why: "Ручні правки забувають, і вони потрапляють у коміти." }
                ],
                answer: 0,
                explanation: ["Альтернатива — окремі projects (`dev`, `stage`) з різним `baseURL`. Секрети — лише зі змінних оточення."],
                refs: [R.use, R.ci]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Flaky",
                scenario: "Тест іноді падає на CI. Колега пропонує `retries: 5` і `timeout: 120_000`.",
                question: "Що з цим не так?",
                options: [
                    { text: "Нічого: так тест стане стабільним", why: "Він стане зеленим, а не стабільним. Причина лишиться." },
                    { text: "5 повторів — замало", why: "Проблема не в кількості повторів." },
                    { text: "Це ховає причину і сповільнює запуск; треба відкрити trace, знайти причину (гонка, дані, очікування) і виправити", why: "Так: retries — запобіжник, а не ліки." },
                    { text: "Retries не можна вмикати на CI", why: "Можна й варто — з невеликим числом і обов'язковим розбором flaky." }
                ],
                answer: 2,
                explanation: ["Типові причини: немає очікування стану, спільні дані між тестами, залежність від порядку, анімації, стороння мережа. Відтворити: `--repeat-each=20`."],
                refs: [R.retries, R.traceViewer]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Retries", lang: "ts",
                context: "На CI — 2 повтори, локально — без повторів.",
                task: "Допиши значення.",
                code: "export default defineConfig({\n  retries: {{blank}},\n});",
                accept: ["process.env.CI ? 2 : 0"],
                hint: "Тернарний оператор від `process.env.CI`.",
                explanation: ["`process.env.CI ? 2 : 0` — CI-системи виставляють змінну `CI` автоматично."],
                refs: [R.retries]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "baseURL", lang: "ts",
                context: "Адреса стенду береться зі змінної `BASE_URL`, а якщо її немає — `http://localhost:3000`.",
                task: "Допиши значення.",
                code: "export default defineConfig({\n  use: {\n    baseURL: {{blank}},\n  },\n});",
                accept: ["process.env.BASE_URL ?? 'http://localhost:3000'", "process.env.BASE_URL || 'http://localhost:3000'"],
                hint: "Змінна оточення і значення за замовчуванням.",
                explanation: ["`process.env.BASE_URL ?? 'http://localhost:3000'` — середовище задається при запуску: `BASE_URL=https://stage.example.com npx playwright test`."],
                refs: [R.use]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Trace", lang: "ts",
                context: "Trace має записуватися лише для першого повтору впалого тесту.",
                task: "Допиши значення.",
                code: "export default defineConfig({\n  use: {\n    trace: {{blank}},\n  },\n});",
                accept: ["'on-first-retry'"],
                mistakes: [{ match: "^['\"`]on['\"`]$", example: "'on'", say: "`'on'` записує trace для кожного тесту — дорого. Потрібен лише перший повтор." }],
                hint: "on-…-retry",
                explanation: ["`'on-first-retry'` — зелені тести не платять за запис."],
                refs: [R.traceViewer]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Projects", lang: "ts",
                context: "Project `mobile` має емулювати пристрій `Pixel 7`.",
                task: "Допиши `use`.",
                code: "const project = {\n  name: 'mobile',\n  use: {{blank}},\n};",
                accept: ["{ ...devices['Pixel 7'] }", "devices['Pixel 7']"],
                hint: "`devices['…']`, розгорнутий у `use`.",
                explanation: ["`{ ...devices['Pixel 7'] }` — viewport, userAgent, touch і deviceScaleFactor пристрою. Spread дає додати свої опції поруч."],
                refs: [R.projects]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Паралельність", lang: "ts",
                context: "Тести всередині кожного файлу теж мають іти паралельно.",
                task: "Допиши опцію.",
                code: "export default defineConfig({\n  {{blank}},\n});",
                accept: ["fullyParallel: true"],
                mistakes: [{ match: "^workers", example: "workers: 4", say: "`workers` — скільки процесів. Паралельність усередині файлу вмикає інша опція." }],
                hint: "fully…",
                explanation: ["`fullyParallel: true` — кожен тест може піти в будь-який воркер."],
                refs: [R.parallel]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Шардинг", lang: "bash",
                context: "Набір ділиться на 4 частини. Це друга машина.",
                task: "Допиши прапорець.",
                code: "npx playwright test {{blank}}",
                accept: ["--shard=2/4"],
                hint: "--shard=номер/усього",
                explanation: ["`--shard=2/4` — друга чверть тестів. Звіти — `blob`, потім `merge-reports`."],
                refs: [R.sharding]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Теги", lang: "bash",
                context: "Запусти лише тести з тегом `@smoke`.",
                task: "Допиши прапорець.",
                code: "npx playwright test {{blank}}",
                accept: ["--grep @smoke", "--grep=@smoke", "-g @smoke"],
                hint: "Фільтр за назвою й тегами.",
                explanation: ["`--grep @smoke`; навпаки — `--grep-invert @smoke`."],
                refs: [R.cli, R.annotations]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Serial", lang: "ts",
                context: "Тести цієї групи мають іти по черзі: упав один — решта пропускаються.",
                task: "Допиши рядок.",
                code: "test.describe('checkout flow', () => {\n  {{blank}};\n  test('adds to cart', async ({ page }) => {});\n  test('pays', async ({ page }) => {});\n});",
                accept: ["test.describe.configure({ mode: 'serial' })"],
                hint: "`test.describe.configure({ mode: ... })`",
                explanation: ["`test.describe.configure({ mode: 'serial' })`. Краще — зробити тести незалежними, і тоді serial не потрібен."],
                refs: [R.parallel]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "webServer", lang: "ts",
                context: "Локально використовувати вже запущений сервер, а на CI завжди стартувати новий.",
                task: "Допиши значення.",
                code: "export default defineConfig({\n  webServer: {\n    command: 'npm run start',\n    url: 'http://localhost:3000',\n    reuseExistingServer: {{blank}},\n  },\n});",
                accept: ["!process.env.CI"],
                hint: "Заперечення змінної `CI`.",
                explanation: ["`!process.env.CI` — `true` локально, `false` на CI."],
                refs: [R.webServer]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Timeouts", lang: "ts",
                context: "Цей тест повільний: йому потрібен утричі більший timeout.",
                task: "Допиши перший рядок тесту.",
                code: "test('exports a big report', async ({ page }) => {\n  {{blank}};\n  await page.goto('/reports');\n});",
                accept: ["test.slow()"],
                mistakes: [{ match: "waitForTimeout", example: "await page.waitForTimeout(60000)", say: "Пауза не збільшує timeout, а з'їдає його. Потрібна позначка повільного тесту." }],
                hint: "Позначка «повільний тест».",
                explanation: ["`test.slow()` — timeout × 3. Конкретне значення — `test.setTimeout(90_000)`."],
                refs: [R.timeouts, R.annotations]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Flaky", lang: "bash",
                context: "Підозрюєш, що тест `cart.spec.ts` flaky. Прожени його 20 разів поспіль.",
                task: "Допиши прапорець.",
                code: "npx playwright test cart.spec.ts {{blank}}",
                accept: ["--repeat-each=20", "--repeat-each 20"],
                mistakes: [{ match: "retries", example: "--retries=20", say: "`--retries` повторює лише впалі тести. Щоб прогнати кожен 20 разів — інший прапорець." }],
                hint: "--repeat-…",
                explanation: ["`--repeat-each=20` — кожен тест 20 разів. Разом з `--workers=4` ще краще ловить гонки."],
                refs: [R.cli]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Timeouts", lang: "text",
                context: "Скільки за замовчуванням web-first assertion (`await expect(locator).toBeVisible()`) повторює перевірку?",
                task: "Кількість секунд, лише число.",
                accept: ["5"],
                mistakes: [{ match: "^30$", example: "30", say: "30 секунд — timeout тесту. Для `expect` — свій, менший." }],
                hint: "Менше за 10.",
                explanation: ["5 секунд; змінюється через `expect: { timeout }` у конфігу або `{ timeout }` в окремій перевірці."],
                refs: [R.timeouts]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "forbidOnly", lang: "ts",
                context: "На CI запуск «зелений» за 3 секунди, хоча тестів сотні. У коді хтось залишив `test.only`.",
                code: [
                    "export default defineConfig({",
                    "  testDir: './tests',",
                    "  forbidOnly: !process.env.CI,",
                    "  retries: process.env.CI ? 2 : 0,",
                    "  use: { baseURL: process.env.BASE_URL },",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  forbidOnly: !!process.env.CI,",
                notes: { 4: "Повтори лише на CI — правильно.", 5: "`baseURL` зі змінної оточення — правильно." },
                hint: "Коли саме `forbidOnly` стає `true`?",
                explanation: ["`!process.env.CI` — `true` локально й `false` на CI: навпаки до потрібного. Треба `!!process.env.CI`."],
                refs: [R.config]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Projects · devices", lang: "ts",
                context: "Project `mobile` відкривається з десктопним розміром вікна.",
                code: [
                    "export default defineConfig({",
                    "  projects: [",
                    "    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },",
                    "    { name: 'mobile', use: { devices: 'Pixel 7' } },",
                    "  ],",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "    { name: 'mobile', use: { ...devices['Pixel 7'] } },",
                notes: { 3: "Десктопний project оголошено правильно — порівняй з ним." },
                hint: "Як передано пристрій у сусідньому project?",
                explanation: ["У `use` немає опції `devices`: треба розгорнути налаштування пристрою — `{ ...devices['Pixel 7'] }`."],
                refs: [R.projects]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Шардинг · звіти", lang: "bash",
                context: "Після шардингу на 4 машини в артефактах лише звіт однієї з них.",
                code: [
                    "# each of 4 CI jobs runs:",
                    "npx playwright test --shard=${SHARD}/4 --reporter=html",
                    "# then a final job:",
                    "npx playwright merge-reports --reporter html ./all-blob-reports"
                ].join("\n"),
                bug: 2,
                fix: "npx playwright test --shard=${SHARD}/4 --reporter=blob",
                notes: { 4: "Зведення в HTML — правильний фінальний крок; йому потрібні blob-звіти з шардів." },
                hint: "Що має зібрати `merge-reports`?",
                explanation: ["Кожен шард має писати `blob`-звіт; `merge-reports` зводить їх в один HTML. HTML-звіти шардів перезаписують один одного."],
                refs: [R.sharding]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "webServer", lang: "ts",
                context: "Перший тест на CI падає з `net::ERR_CONNECTION_REFUSED`: сервер ще не піднявся.",
                code: [
                    "export default defineConfig({",
                    "  use: { baseURL: 'http://localhost:3000' },",
                    "  webServer: {",
                    "    command: 'npm run start',",
                    "    port: 3001,",
                    "    reuseExistingServer: !process.env.CI,",
                    "  },",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "    url: 'http://localhost:3000',",
                notes: { 2: "`baseURL` на порт 3000 — правильний, саме там застосунок.", 6: "Повторне використання сервера лише локально — правильно." },
                hint: "На що Playwright чекає перед тестами?",
                explanation: ["Playwright чекає, поки відповість `url` (або відкриється `port`). Тут він чекав на 3001, а застосунок слухає 3000 — тест іде, поки сервер ще стартує."],
                refs: [R.webServer]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Config", lang: "ts",
                prompt: "Напиши playwright.config.ts для нашого проєкту з CI.",
                code: [
                    "export default defineConfig({",
                    "  testDir: './tests',",
                    "  timeout: 300_000,",
                    "  retries: 5,",
                    "  use: {",
                    "    baseURL: 'https://stage.example.com',",
                    "    trace: 'on',",
                    "    video: 'on',",
                    "  },",
                    "  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Timeout тесту 5 хвилин: завислі тести довго блокуватимуть CI", real: true, why: "Стандартні 30 с, а для повільних — `test.slow()` чи окремий project." },
                    { text: "5 повторів і локально, і на CI — ховають flaky", real: true, why: "Типово `process.env.CI ? 2 : 0`; локально flaky має бути видно одразу." },
                    { text: "trace і video для кожного тесту — повільно й важкі артефакти", real: true, why: "`trace: 'on-first-retry'`, `video: 'retain-on-failure'`." },
                    { text: "Стенд захардкоджено, немає `forbidOnly` на CI", real: true, why: "`baseURL` — зі змінної оточення; `forbidOnly: !!process.env.CI` ловить забутий `test.only`." },
                    { text: "Один project — помилка: Playwright вимагає кілька браузерів", real: false, why: "Один project — нормальний старт; браузери додають за потреби." }
                ],
                explanation: ["Порівняй з конфігом у теорії: там ті самі опції, але залежні від `process.env.CI`."],
                refs: [R.config, R.use, R.retries]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Flaky · retries", lang: "ts",
                prompt: "Тест checkout іноді падає на CI. Виправ.",
                code: [
                    "test.describe('checkout', () => {",
                    "  test.describe.configure({ retries: 5 });",
                    "  test('pays by card', async ({ page }) => {",
                    "    test.setTimeout(120_000);",
                    "    await page.goto('/checkout');",
                    "    await page.getByRole('button', { name: 'Оплатити' }).click();",
                    "    await page.waitForTimeout(5000);",
                    "    await expect(page.getByText('Оплачено')).toBeVisible();",
                    "  });",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "«Виправлення» — це повтори й більший timeout, а причину не знайдено", real: true, why: "Спершу trace падіння: що саме не встигло чи пішло не так." },
                    { text: "Фіксована пауза `waitForTimeout(5000)`", real: true, why: "Web-first assertion і так чекає; пауза лише сповільнює тест." },
                    { text: "Збільшений timeout приховає справжнє зависання", real: true, why: "Якщо оплата реально зависає на хвилину — це баг продукту, а не тесту." },
                    { text: "`test.describe.configure` не підтримує `retries`", real: false, why: "Підтримує: `test.describe.configure({ retries: 2 })` для групи." },
                    { text: "`getByRole('button', { name })` — ненадійний локатор", real: false, why: "Навпаки, рекомендований." }
                ],
                explanation: ["Типова відповідь AI на «тест іноді падає» — маскування. Рев'юер має вимагати причину: trace, `--repeat-each`, перевірку даних і очікувань."],
                refs: [R.retries, R.traceViewer]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Projects", lang: "ts",
                prompt: "Додай запуск тестів у трьох браузерах і на мобільному.",
                code: [
                    "export default defineConfig({",
                    "  fullyParallel: true,",
                    "  workers: 16,",
                    "  projects: [",
                    "    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },",
                    "    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },",
                    "    { name: 'webkit', use: { ...devices['Desktop Safari'] } },",
                    "    { name: 'mobile', use: { ...devices['Pixel 7'] } },",
                    "  ],",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`workers: 16` захардкоджено і для локальної машини, і для CI", real: true, why: "На слабкому CI-runner 16 браузерів дадуть нестабільність. Краще за замовчуванням чи `process.env.CI ? 2 : undefined`." },
                    { text: "Усі тести вчетверо — CI сповільниться; часто достатньо smoke у решті браузерів", real: true, why: "Наприклад, повний набір у chromium, а в інших — `grep: /@smoke/`." },
                    { text: "Немає `baseURL`, `retries` і `trace` — запит виконано, а базу конфігу видалено", real: true, why: "AI переписав конфіг цілком і загубив потрібні налаштування — перевіряй diff, а не лише нову частину." },
                    { text: "`devices['Desktop Safari']` не існує", real: false, why: "Існує: це WebKit з налаштуваннями десктопного Safari." },
                    { text: "`fullyParallel` несумісний з кількома projects", real: false, why: "Сумісний: projects і паралельність незалежні." }
                ],
                explanation: ["Запит «додай» AI часто виконує як «перепиши». На рев'ю конфігу дивись, що зникло."],
                refs: [R.projects, R.parallel]
            },
            {
                id: "ai-004", type: "review", level: "basic", category: "CI workflow", lang: "ts",
                prompt: "Налаштуй запуск smoke-тестів перед деплоєм.",
                code: [
                    "export default defineConfig({",
                    "  forbidOnly: !!process.env.CI,",
                    "  retries: process.env.CI ? 2 : 0,",
                    "  use: { baseURL: process.env.BASE_URL, trace: 'on-first-retry' },",
                    "  projects: [",
                    "    { name: 'smoke', grep: /smoke/, use: { ...devices['Desktop Chrome'] } },",
                    "  ],",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`/smoke/` знайде й тести, де «smoke» просто в назві, а не тег", real: true, why: "Для тегів — `/@smoke/`: так фільтр не зачепить випадкові збіги." },
                    { text: "Якщо `BASE_URL` не задано, `baseURL` буде `undefined` і всі `goto('/')` впадуть з незрозумілою помилкою", real: true, why: "Значення за замовчуванням або явна перевірка змінної дають зрозумілу помилку." },
                    { text: "`trace: 'on-first-retry'` даремний без retries", real: false, why: "Retries є на CI (`2`), тож trace запишеться для повторів." },
                    { text: "`forbidOnly` треба вимикати на CI", real: false, why: "Навпаки: саме на CI він і потрібен." }
                ],
                explanation: ["Хороший конфіг з двома тонкими місцями: точність фільтра й поведінка без змінної оточення."],
                refs: [R.annotations, R.use]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "Serial", lang: "ts",
                prompt: "Тести профілю конфліктують при паралельному запуску. Виправ.",
                code: [
                    "test.describe.configure({ mode: 'serial' });",
                    "",
                    "test('changes the name', async ({ page }) => {",
                    "  await page.goto('/profile');",
                    "  await page.getByLabel('Ім\\'я').fill('Ann');",
                    "  await page.getByRole('button', { name: 'Зберегти' }).click();",
                    "});",
                    "",
                    "test('shows the new name', async ({ page }) => {",
                    "  await page.goto('/profile');",
                    "  await expect(page.getByLabel('Ім\\'я')).toHaveValue('Ann');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Serial лише ховає проблему: тести ділять одного користувача", real: true, why: "Справжнє виправлення — окремий користувач на тест чи воркер (fixture), тоді паралельність безпечна." },
                    { text: "Другий тест залежить від першого: окремо чи після retry він упаде", real: true, why: "Кожен тест має сам готувати свої дані." },
                    { text: "Перший тест нічого не перевіряє", real: true, why: "Немає перевірки, що збереження вдалося — наприклад, повідомлення «Збережено»." },
                    { text: "`mode: 'serial'` на рівні файлу заборонено — лише всередині describe", real: false, why: "Можна й на рівні файлу: тоді serial — увесь файл." },
                    { text: "`toHaveValue` не працює з полями, знайденими через `getByLabel`", real: false, why: "Працює: `getByLabel` повертає саме поле вводу." }
                ],
                explanation: ["Конфлікти при паралельному запуску — симптом спільних даних. Лікується ізоляцією даних, а не вимиканням паралельності."],
                refs: [R.parallel]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "advanced", category: "Шардинг на CI",
                task: "Розстав кроки CI з шардингом на 4 машини.",
                steps: [
                    "matrix запускає 4 jobs з shardIndex 1…4",
                    "кожен job: npx playwright test --shard=N/4 --reporter=blob",
                    "кожен job завантажує blob-report як артефакт",
                    "фінальний job завантажує всі артефакти в одну папку",
                    "npx playwright merge-reports --reporter html ./all-blob-reports"
                ],
                hint: "Спершу шарди, потім зведення.",
                explanation: ["Фінальний job запускають з `if: always()`, щоб звіт був і при червоних шардах."],
                refs: [R.sharding]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Розбір flaky-тесту",
                task: "Розстав кроки розбору тесту, що іноді падає на CI.",
                steps: [
                    "побачити у звіті статус flaky",
                    "відкрити trace першого повтору",
                    "знайти причину: очікування, дані, порядок, мережа",
                    "відтворити локально з --repeat-each=20",
                    "виправити причину і перевірити тим самим прогоном"
                ],
                hint: "Від симптому до перевіреного виправлення.",
                explanation: ["Retries і timeout — не кроки цього списку: вони не виправляють причину."],
                refs: [R.retries, R.traceViewer]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Timeouts",
                front: "Які timeouts є в Playwright і їхні значення за замовчуванням?",
                back: [
                    { list: [
                        "тест (`timeout`) — 30 с, разом з fixtures і хуками;",
                        "`expect` — 5 с на повтори перевірки;",
                        "`actionTimeout` / `navigationTimeout` — без власного ліміту;",
                        "`globalTimeout` — на весь запуск, за замовчуванням без ліміту."
                    ] },
                    "У тесті: `test.slow()` (×3), `test.setTimeout()`."
                ],
                keyPoints: ["тест 30 с", "expect 5 с", "test.slow()", "globalTimeout"],
                refs: [R.timeouts]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "use",
                front: "Що зазвичай кладуть в use конфігу?",
                back: [
                    "`baseURL` (зі змінної оточення), `trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`, а також `viewport`, `locale`, `timezoneId`, `storageState`.",
                    "Рівні: конфіг → project → `test.use()` у файлі."
                ],
                keyPoints: ["baseURL", "trace on-first-retry", "артефакти лише для впалих", "три рівні"],
                refs: [R.use]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Projects",
                front: "Що таке project у Playwright і для чого їх використовують?",
                back: [
                    "Той самий набір тестів з іншими налаштуваннями: браузер, пристрій (`devices`), стенд, роль, набір файлів (`testMatch`).",
                    "`dependencies` — порядок (setup перед тестами), `--project=name` — запуск одного."
                ],
                keyPoints: ["браузер / пристрій / стенд", "devices", "dependencies", "--project"],
                refs: [R.projects]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Паралельність",
                front: "Як Playwright розпаралелює тести?",
                back: [
                    "Workers — окремі процеси (за замовчуванням половина ядер). Без `fullyParallel` паралельно йдуть файли, а тести файлу — по черзі. З `fullyParallel: true` — кожен тест окремо.",
                    "Між машинами — шардинг `--shard=N/M`."
                ],
                keyPoints: ["workers = процеси", "файли паралельно", "fullyParallel", "шардинг"],
                refs: [R.parallel]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Retries",
                front: "Що означає статус flaky і як до нього ставитися?",
                back: [
                    "Тест упав, але пройшов на повторі. Запуск зелений, але це сигнал нестабільності: тест або продукт поводиться недетерміновано.",
                    "Розбір: trace першого повтору → причина → відтворення `--repeat-each` → виправлення. Retries — запобіжник, не ліки."
                ],
                keyPoints: ["пройшов на повторі", "сигнал, не успіх", "trace", "--repeat-each"],
                refs: [R.retries]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Serial",
                front: "Що робить mode: 'serial' і чому це крайній випадок?",
                back: [
                    "Тести групи йдуть по черзі в одному воркері; упав один — решта пропускаються, retry повторює всю групу.",
                    "Це визнання залежності між тестами. Краще незалежні тести з fixtures."
                ],
                keyPoints: ["по черзі", "решта skipped", "retry всієї групи", "краще незалежні"],
                refs: [R.parallel]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Шардинг",
                front: "Як працює шардинг і як отримати один звіт?",
                back: [
                    "Кожна машина запускає `--shard=N/M` зі своїм N. Репортер `blob` на шардах, потім `npx playwright merge-reports --reporter html <папка>` зводить звіти.",
                    "`fullyParallel: true` робить шарди рівнішими."
                ],
                keyPoints: ["--shard=N/M", "blob", "merge-reports", "fullyParallel"],
                refs: [R.sharding]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "webServer",
                front: "Навіщо webServer у конфігу?",
                back: [
                    "Запускає застосунок (`command`), чекає, поки відповість `url`, і зупиняє після тестів.",
                    "`reuseExistingServer: !process.env.CI` — локально бере вже запущений сервер."
                ],
                keyPoints: ["command", "url — чекати готовності", "reuseExistingServer"],
                refs: [R.webServer]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "CI",
                front: "Типові налаштування конфігу, залежні від CI.",
                back: [
                    { list: [
                        "`forbidOnly: !!process.env.CI`;",
                        "`retries: process.env.CI ? 2 : 0`;",
                        "`workers: process.env.CI ? 1 : undefined` — обережний старт;",
                        "`reuseExistingServer: !process.env.CI`;",
                        "`baseURL` і секрети — зі змінних оточення."
                    ] }
                ],
                keyPoints: ["forbidOnly", "retries", "workers", "reuseExistingServer", "env"],
                refs: [R.ci, R.config]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Корисні прапорці CLI",
                front: "Корисні прапорці npx playwright test.",
                back: [
                    { list: [
                        "`--project=name`, `--grep @tag`, `--grep-invert`;",
                        "`--workers=N`, `--shard=N/M`;",
                        "`--repeat-each=N` — ловити flaky;",
                        "`--last-failed` — лише впалі минулого разу;",
                        "`--ui`, `--debug`, `--headed` — для дебагу."
                    ] }
                ],
                keyPoints: ["--project", "--grep", "--repeat-each", "--last-failed", "--ui"],
                refs: [R.cli]
            }
        ]
    });
})();
