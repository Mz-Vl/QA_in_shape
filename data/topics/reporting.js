/**
 * Topic: test reports — Playwright reporters (list, line, dot, html, json, junit, github, blob)
 * and merging shard reports, artifacts on failure (screenshot, video, trace), test.step and
 * attachments, annotations, Allure (labels, history, severity), what a useful report contains,
 * publishing reports in CI and sending short summaries instead of noise.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        reporters: { title: "Playwright: Reporters", url: `${PW}/test-reporters` },
        htmlReporter: { title: "Playwright: HTML reporter", url: `${PW}/test-reporters#html-reporter` },
        blob: { title: "Playwright: Merging reports from multiple shards", url: `${PW}/test-sharding#merging-reports-from-multiple-shards` },
        useOptions: { title: "Playwright: Recording options (screenshot, video, trace)", url: `${PW}/test-use-options#recording-options` },
        trace: { title: "Playwright: Trace viewer", url: `${PW}/trace-viewer` },
        testInfo: { title: "Playwright: TestInfo.attach", url: `${PW}/api/class-testinfo#test-info-attach` },
        step: { title: "Playwright: test.step", url: `${PW}/api/class-test#test-step` },
        annotations: { title: "Playwright: Annotations", url: `${PW}/test-annotations` },
        allure: { title: "Allure Report: Playwright integration", url: "https://allurereport.org/docs/playwright/" },
        allureHistory: { title: "Allure Report: History and retries", url: "https://allurereport.org/docs/history-and-retries/" },
        ghArtifacts: { title: "GitHub Docs: Storing workflow data as artifacts", url: "https://docs.github.com/en/actions/using-workflows/storing-workflow-data-as-artifacts" },
        ghSummary: { title: "GitHub Docs: Adding a job summary", url: "https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/workflow-commands-for-github-actions#adding-a-job-summary" },
        junit: { title: "Playwright: JUnit reporter", url: `${PW}/test-reporters#junit-reporter` }
    };

    QS.registerTopic({
        id: "reporting",
        sources: [R.reporters, R.trace, R.allure, R.blob],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Звіт про тести — як висновок лікаря після обстеження: не стос аналізів, а «ось що добре, ось що треба лікувати, ось знімки». Його читають люди, які тести не запускали.",
            qa: "корисний звіт економить години: падіння з trace, скриншотом і зрозумілою назвою тесту розбирається за хвилини."
        },
        intro: [
            {
                title: "Reporters у Playwright",
                blocks: [
                    { list: [
                        "`list` / `line` / `dot` — у консоль, від детального до найкоротшого;",
                        "`html` — інтерактивний звіт з кроками, скриншотами, відео й trace; відкрити — `npx playwright show-report`;",
                        "`json` і `junit` — машиночитані: для CI, дашбордів, Jira/TMS-інтеграцій;",
                        "`github` — анотації помилок прямо в PR;",
                        "`blob` — для шардів: кожен шард пише blob, потім `npx playwright merge-reports` збирає один HTML;",
                        "кілька reporters одночасно: `reporter: [['list'], ['html', { open: 'never' }]]`."
                    ] },
                    { code: "export default defineConfig({\n  reporter: process.env.CI\n    ? [['github'], ['blob'], ['junit', { outputFile: 'results/junit.xml' }]]\n    : [['list'], ['html', { open: 'on-failure' }]],\n});" }
                ]
            },
            {
                title: "Докази при падінні",
                blocks: [
                    { simple: "Скриншот, відео й trace — як чорна скринька літака: зберігаються для аварій, і без них розслідування перетворюється на здогадки." },
                    { list: [
                        "`screenshot: 'only-on-failure'` — скриншот у момент падіння;",
                        "`video: 'retain-on-failure'` — відео лишається лише для впалих тестів;",
                        "`trace: 'on-first-retry'` або `'retain-on-failure'` — trace з DOM-знімками, мережею й консоллю на кожен крок;",
                        "**trace** — найкорисніший артефакт: `npx playwright show-trace trace.zip` або trace.playwright.dev;",
                        "`'on'` для всього — дорого: повільніше й багато місця; на CI — лише при падінні чи повторі."
                    ] },
                    { code: "use: {\n  screenshot: 'only-on-failure',\n  video: 'retain-on-failure',\n  trace: 'on-first-retry',\n}," }
                ]
            },
            {
                title: "Кроки, вкладення, анотації",
                blocks: [
                    { simple: "`test.step` — як розділи у звіті: замість суцільного тексту видно «Логін ✓ → Кошик ✓ → Оплата ✕», і одразу ясно, де зупинились." },
                    { list: [
                        "`test.step('Apply promo code', async () => { ... })` — групує дії у звіті людськими назвами;",
                        "`testInfo.attach('response', { body, contentType })` — прикласти JSON відповіді, лог чи файл;",
                        "анотації: `test.info().annotations.push({ type: 'issue', description: 'SHOP-123' })` — посилання на баг;",
                        "`test.fixme` / `test.skip` з причиною — видно у звіті, чому тест не виконувався;",
                        "теги (`@smoke`, `@checkout`) — фільтри у звіті й у запуску."
                    ] },
                    { code: "test('promo applies once', async ({ page }, testInfo) => {\n  await test.step('Open cart with 1000 UAH', async () => {\n    await page.goto('/cart?preset=1000');\n  });\n  await test.step('Apply SALE10 twice', async () => {\n    await page.getByLabel('Промокод').fill('SALE10');\n    await page.getByRole('button', { name: 'Застосувати' }).click();\n    await page.getByRole('button', { name: 'Застосувати' }).click();\n  });\n  await testInfo.attach('cart', { body: await page.content(), contentType: 'text/html' });\n  await expect(page.getByTestId('total')).toHaveText('900 ₴');\n});" }
                ]
            },
            {
                title: "Allure",
                blocks: [
                    { list: [
                        "`allure-playwright` — reporter, що пише `allure-results`; `allure generate` / `allure serve` будує звіт;",
                        "**history**: тренди між прогонами, якщо зберігати теку history попереднього звіту;",
                        "мітки: epic / feature / story, severity, owner — групування й фільтри для менеджменту;",
                        "categories — автоматичне групування падінь за текстом помилки (product bug vs test defect);",
                        "Allure зручний для стейкхолдерів і історії; HTML Playwright — для дебагу з trace."
                    ] },
                    { code: "// playwright.config.ts\nreporter: [['line'], ['allure-playwright', { resultsDir: 'allure-results' }]],\n\n// in a test\nimport * as allure from 'allure-js-commons';\nawait allure.feature('Checkout');\nawait allure.severity('critical');" }
                ]
            },
            {
                title: "Що має бути в корисному звіті",
                blocks: [
                    { list: [
                        "**контекст**: середовище, URL, версія/коміт застосунку, браузери, дата, хто запустив;",
                        "**підсумок**: passed / failed / flaky / skipped і тривалість;",
                        "**для кожного падіння**: назва-поведінка, крок, помилка, expected/actual, скриншот, trace;",
                        "**flaky окремо**: тести, що пройшли з повтору, — сигнал, а не «зелене»;",
                        "**тренди**: як змінюються падіння, flaky й тривалість — не лише один прогін;",
                        "звіт для розробника (дебаг) і для менеджера (стан якості) — різні рівні деталізації."
                    ] }
                ]
            },
            {
                title: "Публікація й сповіщення",
                blocks: [
                    { list: [
                        "на CI: `actions/upload-artifact` з `if: always()` — звіт є і коли тести впали;",
                        "постійне посилання: GitHub Pages / S3 для HTML чи Allure, з історією;",
                        "**job summary** (`$GITHUB_STEP_SUMMARY`) — короткий підсумок прямо на сторінці прогону;",
                        "сповіщення в Slack/Teams: коротко (скільки впало, посилання на звіт), лише для важливих гілок і падінь — інакше команда перестане читати;",
                        "секрети, токени й персональні дані не мають потрапляти в скриншоти, логи й вкладення звітів."
                    ] },
                    { code: "- uses: actions/upload-artifact@v4\n  if: ${{ !cancelled() }}\n  with:\n    name: playwright-report\n    path: playwright-report/\n    retention-days: 14" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Reporters",
                question: "Яка команда відкриває HTML-звіт Playwright після прогону?",
                options: [
                    { text: "`npx playwright open`", why: "Відкриває браузер для запису, не звіт." },
                    { text: "`npx playwright show-report`", why: "Так." },
                    { text: "`npx playwright report --html`", why: "Немає такої команди." },
                    { text: "`npm run report`", why: "Лише якщо самі налаштували скрипт." }
                ],
                answer: 1,
                explanation: ["За замовчуванням звіт у теці `playwright-report`."],
                refs: [R.htmlReporter]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Докази",
                question: "Який артефакт найкраще показує, що відбувалося на кожному кроці впалого тесту?",
                options: [
                    { text: "Консольний вивід `list`", why: "Лише назви й помилка." },
                    { text: "JUnit XML", why: "Машиночитаний підсумок." },
                    { text: "Скриншот у момент падіння", why: "Лише останній стан." },
                    { text: "Trace: DOM-знімки, мережа, консоль і дії по кроках", why: "Так." }
                ],
                answer: 3,
                explanation: ["`npx playwright show-trace trace.zip`."],
                refs: [R.trace]
            },
            {
                id: "mc-003", type: "mc", level: "advanced", category: "Докази",
                question: "Яке налаштування trace найрозумніше для CI?",
                options: [
                    { text: "`trace: 'on-first-retry'` або `'retain-on-failure'`", why: "Так: є там, де потрібно, без зайвих витрат." },
                    { text: "`trace: 'on'` для всіх тестів", why: "Повільніше й багато місця." },
                    { text: "`trace: 'off'`", why: "Падіння на CI важко буде розібрати." },
                    { text: "Trace на CI неможливий", why: "Можливий." }
                ],
                answer: 0,
                explanation: ["`on-first-retry` працює разом з `retries` ≥ 1."],
                refs: [R.useOptions]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Шарди",
                question: "Тести запущено в 4 шардах. Як отримати один HTML-звіт?",
                options: [
                    { text: "Відкрити 4 звіти по черзі", why: "Незручно, немає цілісної картини." },
                    { text: "Неможливо", why: "Можливо." },
                    { text: "Кожен шард пише `blob`, потім `npx playwright merge-reports --reporter html ./all-blob-reports`", why: "Так." },
                    { text: "Запускати без шардів", why: "Втрачаємо швидкість." }
                ],
                answer: 2,
                explanation: ["Blob-звіти шардів збирають як артефакти й зливають в окремому job."],
                refs: [R.blob]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Кроки",
                question: "Навіщо `test.step`?",
                options: [
                    { text: "Пришвидшує тести", why: "Ні." },
                    { text: "Групує дії у звіті людськими назвами — видно, на якому кроці сценарію впав тест", why: "Так." },
                    { text: "Запускає кроки паралельно", why: "Кроки йдуть послідовно." },
                    { text: "Замінює assertions", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Крок теж можна використовувати в page objects."],
                refs: [R.step]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Публікація",
                question: "Чому крок upload-artifact має бути з `if: always()` (або `!cancelled()`)?",
                options: [
                    { text: "Інакше при впалих тестах крок не виконається — і звіту не буде саме тоді, коли він потрібен", why: "Так." },
                    { text: "Щоб пришвидшити CI", why: "Ні." },
                    { text: "Без нього артефакт не стиснеться", why: "Ні." },
                    { text: "Так вимагає GitHub для всіх кроків", why: "Ні." }
                ],
                answer: 0,
                explanation: ["За замовчуванням кроки після впалого не виконуються."],
                refs: [R.ghArtifacts]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Вміст звіту",
                question: "Тест пройшов з другої спроби. Як його показувати у звіті?",
                options: [
                    { text: "Як passed, бо зрештою зелений", why: "Ховає нестабільність." },
                    { text: "Як failed", why: "Фінальний результат — пройшов." },
                    { text: "Не показувати", why: "Втрачаємо сигнал." },
                    { text: "Окремо як flaky — сигнал нестабільності, який треба розібрати", why: "Так." }
                ],
                answer: 3,
                explanation: ["Playwright сам позначає такі тести як flaky."],
                refs: [R.reporters]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Reporters",
                question: "Який reporter потрібен для імпорту результатів у Jenkins чи TMS?",
                options: [
                    { text: "`dot`", why: "Консольний." },
                    { text: "`list`", why: "Консольний." },
                    { text: "`junit` (XML)", why: "Так: стандартний формат для CI-систем." },
                    { text: "`html`", why: "Для людей, не для імпорту." }
                ],
                answer: 2,
                explanation: [{ code: "['junit', { outputFile: 'results/junit.xml' }]" }],
                refs: [R.junit]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Вкладення",
                question: "Як прикласти JSON відповіді API до звіту тесту?",
                options: [
                    { text: "`testInfo.attach('response', { body: JSON.stringify(json), contentType: 'application/json' })`", why: "Так." },
                    { text: "`console.log(json)`", why: "Буде у stdout, але не як вкладення." },
                    { text: "`page.screenshot()`", why: "Це зображення сторінки." },
                    { text: "Неможливо", why: "Можливо." }
                ],
                answer: 0,
                explanation: ["Вкладення видно в HTML-звіті й Allure."],
                refs: [R.testInfo]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Allure",
                question: "Що потрібно, щоб Allure показував тренди між прогонами?",
                options: [
                    { text: "Нічого, тренди є завжди", why: "Потрібна історія." },
                    { text: "Зберігати й підкладати теку history попереднього звіту перед генерацією нового", why: "Так." },
                    { text: "Запускати тести двічі", why: "Ні." },
                    { text: "Вимкнути retries", why: "Не про історію." }
                ],
                answer: 1,
                explanation: ["На CI історію зазвичай тримають у gh-pages чи S3."],
                refs: [R.allureHistory]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Сповіщення",
                question: "Бот пише в Slack про кожен прогін кожної гілки, і всі ігнорують канал. Що змінити?",
                options: [
                    { text: "Додати більше емодзі", why: "Не допоможе." },
                    { text: "Писати ще детальніше", why: "Ще більше шуму." },
                    { text: "Вимкнути сповіщення зовсім", why: "Втрачаємо сигнал про важливе." },
                    { text: "Сповіщати лише про падіння в main/релізних гілках коротким підсумком з посиланням на звіт", why: "Так." }
                ],
                answer: 3,
                explanation: ["Сповіщення цінне, коли на нього реагують."],
                refs: [R.ghSummary]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Вміст звіту",
                question: "Чого найбільше бракує звіту «15 passed, 2 failed» для менеджера?",
                options: [
                    { text: "Кольору", why: "Не головне." },
                    { text: "Кількості рядків коду тестів", why: "Неважливо." },
                    { text: "Контексту: середовище, версія, які фічі зачеплені падіннями і наскільки критично", why: "Так." },
                    { text: "Імен авторів тестів", why: "Не про стан якості." }
                ],
                answer: 2,
                explanation: ["Менеджеру важливо «чи можна релізити», а не стек помилки."],
                refs: [R.allure]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Докази",
                question: "Відео записується для всіх тестів, артефакти CI займають гігабайти. Що налаштувати?",
                options: [
                    { text: "`video: 'retain-on-failure'`", why: "Так: відео лише для впалих." },
                    { text: "Вимкнути звіти", why: "Втратимо докази." },
                    { text: "`video: 'on'`", why: "Це й є проблема." },
                    { text: "Видаляти артефакти вручну", why: "Краще не створювати зайве; ще можна `retention-days`." }
                ],
                answer: 0,
                explanation: ["Плюс `retention-days` в upload-artifact."],
                refs: [R.useOptions, R.ghArtifacts]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Безпека",
                question: "Що перевірити перед публікацією HTML-звіту на публічний GitHub Pages?",
                options: [
                    { text: "Розмір шрифту", why: "Ні." },
                    { text: "Кількість тестів", why: "Неважливо." },
                    { text: "Чи є темна тема", why: "Ні." },
                    { text: "Що в trace, скриншотах, логах і вкладеннях немає токенів, паролів і персональних даних", why: "Так: trace містить мережеві запити з заголовками." }
                ],
                answer: 3,
                explanation: ["Для приватних даних — приватне сховище звітів."],
                refs: [R.trace]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Reporters", lang: "bash",
                context: "Відкрий HTML-звіт останнього прогону.",
                task: "Допиши команду.",
                code: "npx playwright {{blank}}",
                accept: ["show-report"],
                hint: "show-…",
                explanation: ["Можна вказати шлях: `show-report my-report`."],
                refs: [R.htmlReporter]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Докази", lang: "bash",
                context: "Відкрий збережений trace впалого тесту.",
                task: "Допиши команду.",
                code: "npx playwright {{blank}} test-results/checkout/trace.zip",
                accept: ["show-trace"],
                hint: "show-…",
                explanation: ["Або перетягнути файл на trace.playwright.dev."],
                refs: [R.trace]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Докази", lang: "ts",
                context: "Зберігай відео лише для впалих тестів.",
                task: "Допиши значення.",
                code: "export default defineConfig({\n  use: { video: '{{blank}}' },\n});",
                accept: ["retain-on-failure"],
                mistakes: [{ match: "^on$", example: "on", say: "`on` зберігає відео всіх тестів — багато місця." }],
                hint: "retain-…",
                explanation: ["Відео записується, але видаляється для пройдених."],
                refs: [R.useOptions]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Докази", lang: "ts",
                context: "Записуй trace лише при першому повторі впалого тесту.",
                task: "Допиши значення.",
                code: "export default defineConfig({\n  use: { trace: '{{blank}}' },\n});",
                accept: ["on-first-retry"],
                hint: "on-first-…",
                explanation: ["Потрібні `retries` ≥ 1."],
                refs: [R.useOptions]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Кроки", lang: "ts",
                context: "Згрупуй дії у звіті під назвою кроку.",
                task: "Допиши метод.",
                code: "await test.{{blank}}('Apply promo code', async () => {\n  await page.getByLabel('Промокод').fill('SALE10');\n});",
                accept: ["step"],
                hint: "Крок.",
                explanation: ["Кроки можна вкладати один в одний."],
                refs: [R.step]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "Вкладення", lang: "ts",
                context: "Приклади JSON відповіді до звіту.",
                task: "Допиши метод testInfo.",
                code: "await testInfo.{{blank}}('order', { body: JSON.stringify(order), contentType: 'application/json' });",
                accept: ["attach"],
                hint: "Прикріпити.",
                explanation: ["Можна передати `path` замість `body`."],
                refs: [R.testInfo]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "Шарди", lang: "bash",
                context: "Злий blob-звіти всіх шардів в один HTML.",
                task: "Допиши команду.",
                code: "npx playwright {{blank}} --reporter html ./all-blob-reports",
                accept: ["merge-reports"],
                hint: "merge-…",
                explanation: ["Кожен шард має писати reporter `blob`."],
                refs: [R.blob]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Reporters", lang: "ts",
                context: "Reporter для шардів, звіти якого потім зливають.",
                task: "Допиши назву.",
                code: "export default defineConfig({\n  reporter: process.env.CI ? [['{{blank}}']] : [['html']],\n});",
                accept: ["blob"],
                hint: "Пляма, крапля.",
                explanation: ["Потім `merge-reports`."],
                refs: [R.blob]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Reporters", lang: "ts",
                context: "Reporter, що додає анотації помилок прямо в PR на GitHub.",
                task: "Допиши назву.",
                code: "export default defineConfig({\n  reporter: [['{{blank}}'], ['html', { open: 'never' }]],\n});",
                accept: ["github"],
                hint: "Платформа.",
                explanation: ["Корисний лише в GitHub Actions."],
                refs: [R.reporters]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Публікація", lang: "text",
                context: "Змінна середовища GitHub Actions — файл, у який пишуть Markdown-підсумок прогону.",
                task: "Назва змінної?",
                accept: ["GITHUB_STEP_SUMMARY", "$GITHUB_STEP_SUMMARY"],
                hint: "GITHUB_STEP_…",
                explanation: [{ code: "echo \"### 2 tests failed\" >> \"$GITHUB_STEP_SUMMARY\"" }],
                refs: [R.ghSummary]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Allure", lang: "bash",
                context: "Згенеруй і відкрий Allure-звіт з результатів локально.",
                task: "Допиши підкоманду.",
                code: "allure {{blank}} allure-results",
                accept: ["serve"],
                mistakes: [{ match: "^open$", example: "open", say: "`open` відкриває вже згенерований звіт; з результатів одразу — `serve`." }],
                hint: "Обслужити.",
                explanation: ["Для CI — `allure generate` у теку й публікація."],
                refs: [R.allure]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Докази", lang: "ts",
                context: "Скриншот лише при падінні.",
                task: "Допиши значення.",
                code: "export default defineConfig({\n  use: { screenshot: '{{blank}}' },\n});",
                accept: ["only-on-failure"],
                hint: "only-…",
                explanation: ["Додається до звіту автоматично."],
                refs: [R.useOptions]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Публікація", lang: "yaml",
                context: "Коли тести падають, у прогоні немає артефакту зі звітом.",
                code: [
                    "steps:",
                    "  - uses: actions/checkout@v4",
                    "  - run: npm ci",
                    "  - run: npx playwright install --with-deps",
                    "  - run: npx playwright test",
                    "  - uses: actions/upload-artifact@v4",
                    "    if: success()",
                    "    with:",
                    "      name: playwright-report",
                    "      path: playwright-report/"
                ].join("\n"),
                bug: 7,
                fix: "    if: ${{ !cancelled() }}",
                notes: { 2: "Код.", 3: "Залежності.", 4: "Браузери.", 5: "Тести.", 9: "Назва артефакту.", 10: "Тека звіту." },
                hint: "Коли виконується крок з `success()`?",
                explanation: ["`success()` — лише якщо попередні кроки пройшли. Звіт потрібен саме при падінні."],
                refs: [R.ghArtifacts]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Шарди", lang: "ts",
                context: "Після 4 шардів `merge-reports` каже, що немає що зливати.",
                code: [
                    "export default defineConfig({",
                    "  fullyParallel: true,",
                    "  retries: process.env.CI ? 1 : 0,",
                    "  reporter: process.env.CI ? [['html', { open: 'never' }]] : [['list']],",
                    "  use: { trace: 'on-first-retry' },",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  reporter: process.env.CI ? [['blob']] : [['list']],",
                notes: { 2: "Паралельність.", 3: "Один повтор на CI.", 5: "Trace при повторі." },
                hint: "Що зливає `merge-reports`?",
                explanation: ["`merge-reports` працює з blob-звітами. Кожен шард має писати `blob`."],
                refs: [R.blob]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Докази", lang: "ts",
                context: "Падіння на CI не можна розібрати: у звіті немає trace, хоча тести повторюються.",
                code: [
                    "export default defineConfig({",
                    "  retries: process.env.CI ? 1 : 0,",
                    "  reporter: [['html', { open: 'never' }]],",
                    "  use: {",
                    "    trace: 'off',",
                    "    screenshot: 'only-on-failure',",
                    "  },",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "    trace: 'on-first-retry',",
                notes: { 2: "Повтор на CI.", 3: "HTML-звіт.", 6: "Скриншоти при падінні — добре." },
                hint: "Який артефакт найкорисніший для дебагу?",
                explanation: ["Trace вимкнено. `on-first-retry` запише його саме для проблемних тестів."],
                refs: [R.useOptions, R.trace]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Вміст звіту", lang: "text",
                context: "Шаблон щоденного звіту про регрес для команди. Один пункт ховає проблему.",
                code: [
                    "Звіт регресу:",
                    "- середовище, версія застосунку й коміт;",
                    "- passed / failed / skipped і тривалість;",
                    "- тести, що пройшли з повтору, рахуємо як passed і не згадуємо;",
                    "- для кожного падіння: крок, помилка, посилання на trace і баг."
                ].join("\n"),
                bug: 4,
                fix: "- flaky (пройшли з повтору) — окремим списком з власниками;",
                notes: { 2: "Контекст.", 3: "Підсумок.", 5: "Докази." },
                hint: "Що означає «пройшов з повтору»?",
                explanation: ["Flaky — сигнал нестабільності тестів або продукту. Його не ховають у passed."],
                refs: [R.reporters]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Reporters", lang: "ts",
                prompt: "Налаштуй reporters і артефакти для CI.",
                code: [
                    "export default defineConfig({",
                    "  reporter: [['html', { open: 'always' }]],",
                    "  use: {",
                    "    trace: 'on',",
                    "    video: 'on',",
                    "    screenshot: 'on',",
                    "  },",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`open: 'always'` на CI намагається відкрити браузер зі звітом", real: true, why: "`open: 'never'` на CI." },
                    { text: "Trace, відео й скриншоти для всіх тестів — повільно й гігабайти артефактів", real: true, why: "`on-first-retry` / `retain-on-failure` / `only-on-failure`." },
                    { text: "Немає консольного reporter — у лозі CI не видно прогресу", real: true, why: "Додати `list` або `github`." },
                    { text: "HTML reporter не можна використовувати на CI", real: false, why: "Можна, як артефакт." }
                ],
                explanation: ["Артефакти мають бути там, де потрібні: при падіннях."],
                refs: [R.reporters, R.useOptions]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Шарди", lang: "yaml",
                prompt: "Запусти тести в 4 шардах і збери один звіт.",
                code: [
                    "jobs:",
                    "  test:",
                    "    runs-on: ubuntu-latest",
                    "    strategy:",
                    "      matrix:",
                    "        shard: [1, 2, 3, 4]",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci && npx playwright install --with-deps",
                    "      - run: npx playwright test --shard=${{ matrix.shard }}/4",
                    "      - uses: actions/upload-artifact@v4",
                    "        with:",
                    "          name: blob-report",
                    "          path: blob-report"
                ].join("\n"),
                issues: [
                    { text: "Однакова назва артефакту в усіх шардах — у v4 це конфлікт", real: true, why: "`name: blob-report-${{ matrix.shard }}`." },
                    { text: "Немає `if: ${{ !cancelled() }}` — при падінні шарду blob не завантажиться", real: true, why: "Додати умову." },
                    { text: "Немає job, що завантажує всі blob і робить `merge-reports`", real: true, why: "Окремий job з `needs: test`." },
                    { text: "За замовчуванням `fail-fast: true` скасує інші шарди при першому падінні", real: true, why: "`fail-fast: false` — щоб бачити всі падіння." },
                    { text: "`--shard=1/4` — неправильний синтаксис", real: false, why: "Правильний." }
                ],
                explanation: ["Шардування = швидкість; злиття звітів = цілісна картина."],
                refs: [R.blob]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Кроки", lang: "ts",
                prompt: "Додай кроки у тест оформлення замовлення для звіту.",
                code: [
                    "test('checkout', async ({ page }) => {",
                    "  test.step('step 1', async () => {",
                    "    await page.goto('/cart');",
                    "  });",
                    "  await test.step('step 2', async () => {",
                    "    await page.getByRole('button', { name: 'Оформити' }).click();",
                    "  });",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Перший `test.step` без `await` — крок може не завершитися до наступного", real: true, why: "`await test.step(...)`." },
                    { text: "Назви кроків `step 1`, `step 2` нічого не кажуть у звіті", real: true, why: "«Open cart», «Place order»." },
                    { text: "У тесті немає жодної перевірки", real: true, why: "Додати `expect` результату." },
                    { text: "`test.step` не можна вкладати в тест", real: false, why: "Саме там його й використовують." }
                ],
                explanation: ["Кроки — для людей, тож назви мають бути людськими."],
                refs: [R.step]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Безпека", lang: "ts",
                prompt: "Прикладай до звіту всі запити й відповіді для дебагу.",
                code: [
                    "test.beforeEach(async ({ page }, testInfo) => {",
                    "  page.on('response', async (res) => {",
                    "    const headers = JSON.stringify(res.request().headers());",
                    "    await testInfo.attach(res.url(), { body: headers + (await res.text()), contentType: 'text/plain' });",
                    "  });",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "У звіт потрапляють заголовки з Authorization і cookies — секрети у звіті", real: true, why: "Фільтрувати чутливі заголовки або не прикладати їх." },
                    { text: "Вкладення для кожного запиту, включно зі статикою, — величезні звіти", real: true, why: "Лише API і лише при падінні; або просто trace." },
                    { text: "`res.text()` для бінарних відповідей і редиректів може кидати помилку", real: true, why: "Обробляти помилки, фільтрувати типи." },
                    { text: "`testInfo` недоступний у `beforeEach`", real: false, why: "Доступний другим аргументом." }
                ],
                explanation: ["Trace уже містить мережу; ручні вкладення — точково й без секретів."],
                refs: [R.testInfo, R.trace]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Сповіщення", lang: "bash",
                prompt: "Надсилай у Slack результат кожного прогону.",
                code: [
                    "curl -X POST https://hooks.slack.com/services/T000/B000/XXXXSECRET \\",
                    "  -H 'Content-Type: application/json' \\",
                    "  -d \"{\\\"text\\\": \\\"$(cat test-results/output.log)\\\"}\""
                ].join("\n"),
                issues: [
                    { text: "URL вебхука (секрет) захардкоджено в скрипті", real: true, why: "`$SLACK_WEBHOOK_URL` із secrets." },
                    { text: "Увесь лог у повідомленні — нечитабельно, а лапки в лозі зламають JSON", real: true, why: "Короткий підсумок і посилання на звіт; JSON через `jq`." },
                    { text: "Повідомлення про кожен прогін — шум", real: true, why: "Лише падіння в main/релізах." },
                    { text: "cURL не вміє POST", real: false, why: "Вміє: `-X POST` / `-d`." }
                ],
                explanation: ["Хороше сповіщення: що впало, де, посилання — і нічого зайвого."],
                refs: [R.ghSummary]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Публікація",
                task: "Розстав кроки від прогону до звіту на CI.",
                steps: [
                    "запустити тести з потрібними reporters",
                    "завантажити звіт як артефакт (навіть при падінні)",
                    "записати короткий підсумок у job summary",
                    "опублікувати звіт за постійним посиланням",
                    "надіслати коротке сповіщення при падінні в main"
                ],
                hint: "Прогін → артефакт → підсумок → публікація → сповіщення.",
                explanation: ["Кожен рівень — для різної аудиторії."],
                refs: [R.ghArtifacts, R.ghSummary]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Докази",
                task: "Розстав кроки розбору впалого тесту за звітом.",
                steps: [
                    "відкрити HTML-звіт і знайти падіння",
                    "прочитати помилку й крок, на якому впав тест",
                    "подивитися скриншот і відео",
                    "відкрити trace: DOM, мережа, консоль",
                    "визначити причину й оформити баг або виправити тест"
                ],
                hint: "Звіт → помилка → картинка → trace → висновок.",
                explanation: ["Trace зазвичай відповідає на «чому», скриншот — лише на «що»."],
                refs: [R.trace]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Reporters",
                front: "Вбудовані reporters Playwright.",
                back: ["list, line, dot — консоль; html — інтерактивний звіт; json, junit — машиночитані; github — анотації в PR; blob — для злиття шардів."],
                keyPoints: ["консольні", "html", "junit", "github", "blob"],
                refs: [R.reporters]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Докази",
                front: "Налаштування доказів для CI.",
                back: ["`screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`, `trace: 'on-first-retry'` (з retries ≥ 1). Не `on` для всього."],
                keyPoints: ["only-on-failure", "retain-on-failure", "on-first-retry"],
                refs: [R.useOptions]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Докази",
                front: "Що є в trace?",
                back: ["Дії по кроках, DOM-знімки до й після, мережеві запити, консоль, помилки, джерело тесту. Відкрити: `show-trace` або trace.playwright.dev."],
                keyPoints: ["кроки", "DOM", "мережа", "консоль"],
                refs: [R.trace]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Шарди",
                front: "Один звіт із шардів.",
                back: ["Кожен шард: reporter `blob` + артефакт з унікальною назвою. Окремий job: завантажити всі, `npx playwright merge-reports --reporter html`."],
                keyPoints: ["blob", "унікальні артефакти", "merge-reports"],
                refs: [R.blob]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Кроки",
                front: "test.step і attach.",
                back: ["`await test.step('Людська назва', ...)` — структура звіту. `testInfo.attach(name, { body | path, contentType })` — JSON, логи, файли."],
                keyPoints: ["await", "людські назви", "attach"],
                refs: [R.step, R.testInfo]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Allure",
                front: "Коли Allure, а коли HTML Playwright?",
                back: ["HTML Playwright — дебаг з trace. Allure — історія, тренди, мітки (feature, severity), categories, звіт для стейкхолдерів."],
                keyPoints: ["дебаг", "історія й тренди", "мітки"],
                refs: [R.allure]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Вміст звіту",
                front: "Що має бути в корисному звіті?",
                back: ["Контекст (середовище, версія, коміт), підсумок і тривалість, падіння з доказами, flaky окремо, тренди."],
                keyPoints: ["контекст", "підсумок", "докази", "flaky", "тренди"],
                refs: [R.reporters]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Публікація",
                front: "Звіт на CI.",
                back: ["upload-artifact з `if: ${{ !cancelled() }}` і `retention-days`; job summary; постійне посилання (Pages/S3)."],
                keyPoints: ["!cancelled()", "retention-days", "job summary"],
                refs: [R.ghArtifacts, R.ghSummary]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Сповіщення",
                front: "Хороші сповіщення про тести.",
                back: ["Лише важливі гілки й падіння; коротко: скільки впало, де, посилання на звіт. Вебхук — у secrets."],
                keyPoints: ["лише важливе", "коротко", "посилання", "secrets"],
                refs: [R.ghSummary]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Безпека",
                front: "Безпека звітів.",
                back: ["Trace, скриншоти, вкладення й логи можуть містити токени, cookies і персональні дані. Публічно — лише очищене; інакше приватне сховище."],
                keyPoints: ["trace з мережею", "секрети", "приватне сховище"],
                refs: [R.trace]
            }
        ]
    });
})();
