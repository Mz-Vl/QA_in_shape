/**
 * Topic: Playwright MCP and Playwright Test Agents in practice — init-agents and the --loop
 * targets, the repo layout (agent definitions, specs/, tests/, seed.spec.ts), the planner /
 * generator / healer inputs and outputs, reviewing plans, generated tests and healer patches,
 * Playwright MCP configuration (isolated profile, storage state, capabilities, output dir) and
 * its tools, and the security caveats. Concepts of agents and MCP live in agents-mcp.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        agents: { title: "Playwright: Test agents", url: `${PW}/test-agents` },
        mcp: { title: "Playwright MCP (GitHub)", url: "https://github.com/microsoft/playwright-mcp" },
        locators: { title: "Playwright: Locators", url: `${PW}/locators` },
        assertions: { title: "Playwright: Assertions", url: `${PW}/test-assertions` },
        fixtures: { title: "Playwright: Fixtures", url: `${PW}/test-fixtures` },
        auth: { title: "Playwright: Authentication", url: `${PW}/auth` },
        bestPractices: { title: "Playwright: Best Practices", url: `${PW}/best-practices` },
        annotations: { title: "Playwright: Annotations (skip, fixme)", url: `${PW}/test-annotations` },
        mcpSecurity: { title: "Model Context Protocol: Security best practices", url: "https://modelcontextprotocol.io/specification/draft/basic/security_best_practices" }
    };

    QS.registerTopic({
        id: "pw-agents",
        sources: [R.agents, R.mcp, R.bestPractices, R.mcpSecurity],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Агенти Playwright — як команда стажистів: planner складає план тестування, generator пише тести за планом, healer лагодить зламані. Працюють швидко, але кожну їхню роботу має переглянути хтось досвідчений.",
            qa: "агенти економлять час на рутині, а QA лишається відповідальним за те, що саме перевіряється і чи перевіряється правильно."
        },
        intro: [
            {
                title: "Два інструменти",
                blocks: [
                    { list: [
                        "**Playwright MCP** — MCP-сервер, що дає будь-якому агенту браузер: відкрити сторінку, клікнути, заповнити форму, подивитися консоль і мережу;",
                        "**Playwright Test Agents** — три готові агенти для створення тестів: **planner** (план у Markdown), **generator** (тести з плану), **healer** (лагодить упалі тести);",
                        "агентів додають командою `npx playwright init-agents --loop=<інструмент>`; варіанти `--loop`: `vscode`, `claude`, `codex`, `opencode`;",
                        "визначення агентів — це інструкції й набір MCP-інструментів; їх **перегенеровують після оновлення Playwright**, щоб отримати нові інструменти;",
                        "агентів можна запускати окремо, по черзі чи ланцюжком; результат — звичайні файли в репозиторії, які проходять рев'ю."
                    ] },
                    { code: "repo/\n  .github/            # agent definitions\n  specs/              # human-readable test plans (Markdown)\n    checkout.md\n  tests/              # generated Playwright tests\n    seed.spec.ts      # seed test: environment and fixtures\n    checkout/guest-checkout.spec.ts\n  playwright.config.ts" }
                ]
            },
            {
                title: "Seed і planner",
                blocks: [
                    { list: [
                        "**seed-тест** (`seed.spec.ts`) готує середовище: global setup, залежності проєктів, fixtures і hooks; planner його запускає й бере за зразок для згенерованих тестів;",
                        "якщо seed імпортує `test` з твоїх fixtures, згенеровані тести теж їх використовуватимуть (логін, тестові дані);",
                        "**вхід planner**: чіткий запит («план для guest checkout»), seed-тест, за бажанням — PRD (опис вимог);",
                        "**вихід**: Markdown-план у `specs/` — сценарії, кроки, очікувані результати, дані;",
                        "план **рев'юїть людина**: чи є негативні сценарії й межі, чи очікувані результати конкретні («лічильник показує 1»), а не «сторінка працює», чи не вигадано поведінку."
                    ] },
                    { code: "import { test, expect } from './fixtures';\n\ntest('seed', async ({ page }) => {\n  // uses custom fixtures: logged-in user, test data, baseURL\n});" }
                ]
            },
            {
                title: "Generator",
                blocks: [
                    { list: [
                        "бере план із `specs/` і створює тести в `tests/`, по можливості один до одного зі сценаріями;",
                        "виконує сценарій у живому браузері й **перевіряє локатори й assertions на ходу**;",
                        "у файлі зазвичай є коментарі `// spec:` і `// seed:` — звідки тест походить;",
                        "згенеровані тести можуть містити помилки — їх лагодить healer або людина;",
                        "**рев'ю**: локатори через ролі й назви, кожен очікуваний результат плану має `expect`, немає `waitForTimeout`, тести незалежні й не залежать від порядку, дані не «прибиті» до стенду."
                    ] },
                    { code: "// spec: specs/checkout.md\n// seed: tests/seed.spec.ts\nimport { test, expect } from '../fixtures';\n\ntest('guest checkout', async ({ page }) => {\n  await page.getByRole('button', { name: 'Додати в кошик' }).click();\n  await page.getByRole('link', { name: 'Кошик' }).click();\n  await expect(page.getByTestId('total')).toHaveText('900 ₴');\n});" }
                ]
            },
            {
                title: "Healer",
                blocks: [
                    { simple: "Healer — як автокоректор: часто виправляє правильно, але інколи «лагодить» тест так, що той перестає перевіряти те, що мав. Кожну правку варто дивитися в diff." },
                    { list: [
                        "**вхід** — назва впалого тесту;",
                        "повторює кроки, дивиться поточний UI, шукає еквівалентні елементи, пропонує патч (локатор, очікування, дані) і перезапускає, доки тест не пройде або не спрацюють обмеження;",
                        "**вихід** — тест, що проходить, або **skipped**-тест, якщо healer вважає, що зламана сама функціональність;",
                        "ризик: «вилікувати» тест, підігнавши очікуване значення під баг чи послабивши перевірку;",
                        "**рев'ю diff**: чи не змінилися очікувані значення без зміни вимог, чи не з'явився skip чи fixme, чи не замінено перевірку на `toBeVisible`; skipped-тест — сигнал завести баг."
                    ] }
                ]
            },
            {
                title: "Playwright MCP на практиці",
                blocks: [
                    { simple: "Playwright MCP — як дати асистенту руки й очі: замість вгадувати сторінку з опису, він сам відкриває браузер і бачить accessibility-дерево." },
                    { list: [
                        "за замовчуванням сторінку видно через **accessibility snapshot** (ролі й назви), а не пікселі; `--caps=vision` вмикає інструменти з координатами;",
                        "типові інструменти: `browser_navigate`, `browser_snapshot`, `browser_click`, `browser_type`, `browser_fill_form`, `browser_take_screenshot`, `browser_console_messages`, `browser_network_requests`;",
                        "`--headless` — без вікна; `--browser` — chrome, firefox, webkit, msedge;",
                        "`--isolated` — профіль у пам'яті; разом з `--storage-state` — старт уже залогіненим;",
                        "постійний профіль може використовувати лише один браузер одночасно — для кількох клієнтів `--isolated` або різні `--user-data-dir`;",
                        "`--caps` — додаткові можливості (`vision`, `pdf`, `devtools`); `--output-dir` — куди зберігати скриншоти й інші файли."
                    ] },
                    { code: "{\n  \"mcpServers\": {\n    \"playwright\": {\n      \"command\": \"npx\",\n      \"args\": [\"@playwright/mcp@latest\", \"--isolated\", \"--storage-state=auth/qa-user.json\"]\n    }\n  }\n}" }
                ]
            },
            {
                title: "Де агенти добрі, де помиляються, і безпека",
                blocks: [
                    { list: [
                        "**добре**: дослідити незнайому сторінку, накидати план і чернетку тестів, відтворити баг за кроками, полагодити застарілий локатор;",
                        "**помиляються**: вигадують очікувані результати, пропускають негативи й межі, підганяють тест під поточну (можливо, баговану) поведінку, створюють залежні тести;",
                        "Playwright MCP **не є межею безпеки**; `--allowed-origins` і `--blocked-origins` теж не захист;",
                        "інструменти з довільним кодом (`browser_run_code_unsafe`) рівнозначні виконанню будь-якого коду на машині;",
                        "працювати з тестовим середовищем і тестовими обліковими записами, без продакшен-даних і секретів; текст на сторінці може містити prompt injection."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Основи",
                question: "Чим Playwright MCP відрізняється від Playwright Test Agents?",
                options: [
                    { text: "Це одне й те саме", why: "Ні." },
                    { text: "MCP — браузер для будь-якого агента; Test Agents — готові planner, generator і healer для створення тестів", why: "Так." },
                    { text: "Test Agents працюють без браузера", why: "Вони використовують браузерні інструменти." },
                    { text: "MCP лише запускає тести на CI", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Test Agents використовують MCP-інструменти Playwright під капотом."],
                refs: [R.agents, R.mcp]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Planner",
                question: "Що дає planner на виході?",
                options: [
                    { text: "Готові spec-файли", why: "Це generator." },
                    { text: "HTML-звіт", why: "Ні." },
                    { text: "Патч до впалого тесту", why: "Це healer." },
                    { text: "Markdown-план у `specs/`: сценарії, кроки, очікувані результати", why: "Так." }
                ],
                answer: 3,
                explanation: ["План читає людина й передає generator."],
                refs: [R.agents]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Seed",
                question: "Навіщо потрібен `seed.spec.ts`?",
                options: [
                    { text: "Готує середовище (setup, fixtures, hooks) і слугує зразком для згенерованих тестів", why: "Так." },
                    { text: "Заповнює БД випадковими даними", why: "Не обов'язково." },
                    { text: "Містить усі тести проєкту", why: "Ні." },
                    { text: "Налаштовує CI", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Planner запускає seed перед дослідженням застосунку."],
                refs: [R.agents]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Healer",
                scenario: "Healer не зміг полагодити тест і позначив його як skipped з коментарем, що функціональність, схоже, зламана.",
                question: "Що робити?",
                options: [
                    { text: "Змерджити — тест же не падає", why: "Skipped приховує проблему." },
                    { text: "Видалити тест", why: "Втратиш перевірку." },
                    { text: "Відтворити вручну, завести баг і повернути тест, коли виправлять", why: "Так: skipped — сигнал." },
                    { text: "Запустити healer ще раз, доки не стане зеленим", why: "Може підігнати під баг." }
                ],
                answer: 2,
                explanation: ["Тест знайшов, можливо, справжній баг."],
                refs: [R.agents, R.annotations]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Основи",
                question: "Коли треба перегенерувати визначення агентів (`init-agents`)?",
                options: [
                    { text: "Ніколи", why: "Ні." },
                    { text: "Після оновлення Playwright", why: "Так: нові інструменти й інструкції." },
                    { text: "Перед кожним запуском тестів", why: "Зайве." },
                    { text: "Лише при зміні браузера", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Визначення — інструкції й MCP-інструменти конкретної версії."],
                refs: [R.agents]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Generator",
                question: "Як generator перевіряє, що локатори й assertions правильні?",
                options: [
                    { text: "Виконує сценарій у живому браузері й перевіряє їх на ходу", why: "Так." },
                    { text: "Ніяк — це лише текст", why: "Ні." },
                    { text: "Читає вихідний код фронтенду", why: "Ні." },
                    { text: "Порівнює зі скриншотами", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Але «працює зараз» не означає «перевіряє вимогу»."],
                refs: [R.agents]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Healer",
                scenario: "Тест очікував суму `900 ₴` після знижки. Healer змінив очікування на `1000 ₴`, і тест став зеленим. Вимоги не змінювалися.",
                question: "Що сталося?",
                options: [
                    { text: "Healer виправив застарілий тест", why: "Вимога та сама." },
                    { text: "Змінився дизайн", why: "Сума — не дизайн." },
                    { text: "Нічого страшного", why: "Тест тепер перевіряє баг як норму." },
                    { text: "Healer підігнав тест під баг: знижка не застосовується", why: "Так — відхилити патч і завести баг." }
                ],
                answer: 3,
                explanation: ["Очікувані значення змінюються лише разом з вимогами."],
                refs: [R.agents]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "MCP",
                question: "Як Playwright MCP за замовчуванням «бачить» сторінку?",
                options: [
                    { text: "За скриншотами", why: "Це опція `--caps=vision`." },
                    { text: "Через вихідний HTML", why: "Ні." },
                    { text: "Через accessibility snapshot — ролі й назви елементів", why: "Так." },
                    { text: "Через логи сервера", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Доступна розмітка допомагає агенту так само, як `getByRole`."],
                refs: [R.mcp]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "MCP",
                question: "Як дати агенту стартувати вже залогіненим у тестовому акаунті?",
                options: [
                    { text: "`--isolated` разом з `--storage-state=<файл>`", why: "Так." },
                    { text: "Вписати пароль у промпт", why: "Секрет у промпті." },
                    { text: "Дати продакшен-cookies", why: "Ні." },
                    { text: "Неможливо", why: "Можна." }
                ],
                answer: 0,
                explanation: ["Той самий storageState, що й у тестах."],
                refs: [R.mcp, R.auth]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "MCP",
                scenario: "Два агенти одночасно підключаються до Playwright MCP з одним постійним профілем, і другий падає.",
                question: "Чому і як виправити?",
                options: [
                    { text: "MCP не підтримує два агенти взагалі", why: "Підтримує з окремими профілями." },
                    { text: "Потрібен інший браузер", why: "Ні." },
                    { text: "Треба вимкнути headless", why: "Ні." },
                    { text: "Постійний профіль — для одного браузера; використати `--isolated` або різні `--user-data-dir`", why: "Так." }
                ],
                answer: 3,
                explanation: ["Як окремі browser contexts для паралельних тестів."],
                refs: [R.mcp]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Безпека",
                question: "Чи захищає `--allowed-origins` від того, що агент піде на сторонній сайт?",
                options: [
                    { text: "Так, повністю", why: "Документація каже інакше." },
                    { text: "Так, якщо додати `--headless`", why: "Ні." },
                    { text: "Ні: це не межа безпеки й не впливає на редіректи; ізоляцію дає середовище", why: "Так." },
                    { text: "Цієї опції не існує", why: "Існує." }
                ],
                answer: 2,
                explanation: ["Playwright MCP загалом не є межею безпеки."],
                refs: [R.mcp, R.mcpSecurity]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Planner",
                question: "Що перевірити в плані від planner перед генерацією тестів?",
                options: [
                    { text: "Лише орфографію", why: "Не головне." },
                    { text: "Негативні сценарії й межі, конкретні очікувані результати, відсутність вигаданої поведінки", why: "Так." },
                    { text: "Кількість сценаріїв — чим більше, тим краще", why: "Якість важливіша." },
                    { text: "Нічого — generator сам розбереться", why: "Generator виконає план як є." }
                ],
                answer: 1,
                explanation: ["Помилка в плані потрапить у тести."],
                refs: [R.agents]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Основи",
                question: "Яке значення `--loop` додасть агентів для Claude Code?",
                options: [
                    { text: "`--loop=claude`", why: "Так." },
                    { text: "`--loop=anthropic`", why: "Немає." },
                    { text: "`--loop=mcp`", why: "Немає." },
                    { text: "`--loop=cli`", why: "Немає." }
                ],
                answer: 0,
                explanation: ["Також є `vscode`, `codex`, `opencode`."],
                refs: [R.agents]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Generator",
                question: "Згенеровані тести проходять, але кожен залежить від даних, створених попереднім. Що не так?",
                options: [
                    { text: "Нічого, так швидше", why: "Залежні тести ламаються ланцюжком." },
                    { text: "Треба вимкнути паралельність", why: "Лікує симптом." },
                    { text: "Треба додати retries", why: "Ні." },
                    { text: "Тести мають бути незалежними: кожен готує свої дані (fixtures, API)", why: "Так." }
                ],
                answer: 3,
                explanation: ["Типова помилка агентів, що йдуть сценарієм «одним потоком»."],
                refs: [R.bestPractices, R.fixtures]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Основи", lang: "bash",
                context: "Додай визначення Playwright Test Agents для VS Code.",
                task: "Допиши значення параметра.",
                code: "npx playwright init-agents --loop={{blank}}",
                accept: ["vscode"],
                hint: "Назва редактора.",
                explanation: ["Інші варіанти: claude, codex, opencode."],
                refs: [R.agents]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Planner", lang: "text",
                context: "Папка, куди planner зберігає Markdown-плани.",
                task: "Назва папки?",
                accept: ["specs", "specs/"],
                mistakes: [{ match: "^tests", example: "tests", say: "У tests/ лежать згенеровані тести; плани — у specs/." }],
                hint: "Специфікації.",
                explanation: ["Плани в specs/, тести в tests/."],
                refs: [R.agents]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Seed", lang: "text",
                context: "Файл, що готує середовище й слугує зразком для згенерованих тестів.",
                task: "Назва файлу?",
                accept: ["seed.spec.ts", "tests/seed.spec.ts"],
                hint: "seed…",
                explanation: ["Planner запускає його першим."],
                refs: [R.agents]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Seed", lang: "ts",
                context: "Seed має використовувати власні fixtures проєкту, щоб їх успадкували згенеровані тести.",
                task: "Допиши шлях імпорту.",
                code: "import { test, expect } from {{blank}};\n\ntest('seed', async ({ page }) => {});",
                accept: ["'./fixtures'"],
                mistakes: [{ match: "@playwright/test", example: "'@playwright/test'", say: "Так тести втратять власні fixtures (логін, дані); імпортуй з './fixtures'." }],
                hint: "Локальний файл fixtures.",
                explanation: ["Згенеровані тести копіюють імпорт seed."],
                refs: [R.agents, R.fixtures]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "MCP", lang: "bash",
                context: "Запусти Playwright MCP з профілем у пам'яті й уже залогіненим станом.",
                task: "Допиши опцію.",
                code: "npx @playwright/mcp@latest {{blank}} --storage-state=auth/qa-user.json",
                accept: ["--isolated"],
                hint: "Ізольований профіль.",
                explanation: ["Профіль не зберігається на диск."],
                refs: [R.mcp]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "MCP", lang: "bash",
                context: "Увімкни інструменти з координатами (робота зі скриншотами) у Playwright MCP.",
                task: "Допиши значення.",
                code: "npx @playwright/mcp@latest --caps={{blank}}",
                accept: ["vision"],
                hint: "Зір.",
                explanation: ["Інші можливості: pdf, devtools."],
                refs: [R.mcp]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "MCP", lang: "text",
                context: "Інструмент Playwright MCP, що повертає accessibility snapshot поточної сторінки.",
                task: "Назва інструмента?",
                accept: ["browser_snapshot"],
                hint: "browser_…",
                explanation: ["Головний «зір» агента."],
                refs: [R.mcp]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Основи", lang: "list",
                context: "Три Playwright Test Agents.",
                task: "Перелічи в порядку роботи через кому.",
                accept: ["planner, generator, healer"],
                hint: "План → тести → лагодження.",
                explanation: ["Можна запускати й окремо."],
                refs: [R.agents]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Healer", lang: "text",
                context: "Статус, який healer ставить тесту, якщо вважає, що зламана сама функціональність.",
                task: "Як він називається англійською?",
                accept: ["skipped", "skip"],
                hint: "Пропущений.",
                explanation: ["Сигнал перевірити й завести баг."],
                refs: [R.agents]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Generator", lang: "ts",
                context: "Generator має перетворити очікуваний результат плану «лічильник показує 1 item left» на перевірку.",
                task: "Допиши matcher.",
                code: "await expect(page.getByTestId('todo-count')).{{blank}}('1 item left');",
                accept: ["toHaveText", "toContainText"],
                mistakes: [{ match: "toBeVisible", example: "toBeVisible", say: "Видимість не перевіряє текст лічильника." }],
                hint: "Текст елемента.",
                explanation: ["Кожен очікуваний результат — окремий expect."],
                refs: [R.assertions]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "MCP", lang: "bash",
                context: "Запусти Playwright MCP у Firefox.",
                task: "Допиши опцію.",
                code: "npx @playwright/mcp@latest {{blank}}=firefox",
                accept: ["--browser"],
                hint: "Браузер.",
                explanation: ["Значення: chrome, firefox, webkit, msedge."],
                refs: [R.mcp]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Planner", lang: "text",
                context: "Необов'язковий документ з вимогами, який можна дати planner для контексту.",
                task: "Абревіатура англійською?",
                accept: ["prd", "product requirement document", "product requirements document"],
                hint: "Product Requirement …",
                explanation: ["Допомагає не вигадувати очікувану поведінку."],
                refs: [R.agents]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Seed", lang: "ts",
                context: "Seed-тест проєкту. Згенеровані тести не бачать фікстуру `loggedInPage` і щоразу логіняться через UI.",
                code: [
                    "import { test, expect } from '@playwright/test';",
                    "",
                    "test('seed', async ({ page }) => {",
                    "  await page.goto('/');",
                    "  await expect(page).toHaveTitle(/Shop/);",
                    "});"
                ].join("\n"),
                bug: 1,
                fix: "import { test, expect } from './fixtures';",
                notes: { 3: "Seed-тест.", 4: "Відкриває застосунок.", 5: "Перевірка, що все піднялося." },
                hint: "Звідки імпортовано `test`?",
                explanation: ["Generator бере seed за зразок: імпорт з '@playwright/test' обходить власні fixtures."],
                refs: [R.agents, R.fixtures]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Planner", lang: "text",
                context: "Фрагмент плану від planner. Один очікуваний результат не можна перетворити на перевірку.",
                code: [
                    "#### 2.1 Apply promo code",
                    "**Steps:** add item for 1000 UAH, enter SALE10, click Apply.",
                    "**Expected Results:**",
                    "- the page works correctly",
                    "- the promo field is cleared"
                ].join("\n"),
                bug: 4,
                fix: "- the total shows 900 UAH and the discount line shows -100 UAH",
                notes: { 1: "Сценарій.", 2: "Кроки.", 5: "Конкретний результат." },
                hint: "Що саме має перевірити `expect`?",
                explanation: ["«Працює коректно» — не перевірка. Generator або пропустить її, або вигадає слабку."],
                refs: [R.agents]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Healer", lang: "ts",
                context: "Healer «полагодив» тест знижки. План вимагає суму 900 ₴; вимоги не змінювалися.",
                code: [
                    "test('promo applies once', async ({ page }) => {",
                    "  await page.goto('/cart?preset=1000');",
                    "  await page.getByLabel('Промокод').fill('SALE10');",
                    "  await page.getByRole('button', { name: 'Застосувати' }).click();",
                    "  await expect(page.getByTestId('total')).toHaveText('1000 ₴');",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  await expect(page.getByTestId('total')).toHaveText('900 ₴');",
                notes: { 2: "Кошик на 1000.", 3: "Промокод.", 4: "Застосування." },
                hint: "Скільки має бути після знижки 10%?",
                explanation: ["Healer підігнав очікування під баг: знижка не застосовується. Патч відхилити, баг завести."],
                refs: [R.agents]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Безпека", lang: "text",
                context: "Правила використання Playwright MCP у команді. Один пункт дає хибне відчуття безпеки.",
                code: [
                    "Playwright MCP у команді QA:",
                    "- лише тестове середовище й тестові облікові записи;",
                    "- старт через --isolated і storage state тестового користувача;",
                    "- --allowed-origins гарантує, що агент не піде на сторонні сайти;",
                    "- згенеровані тести й патчі healer проходять рев'ю."
                ].join("\n"),
                bug: 4,
                fix: "- --allowed-origins не межа безпеки: ізоляцію дає саме середовище;",
                notes: { 2: "Ізоляція даних.", 3: "Логін без пароля в промпті.", 5: "Рев'ю." },
                hint: "Що про цю опцію каже документація?",
                explanation: ["Allowed/blocked origins не є межею безпеки й не впливають на редіректи."],
                refs: [R.mcp]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Generator", lang: "ts",
                prompt: "Generator створив тест за планом «2.1 Apply promo code» (очікується сума 900 ₴ і рядок знижки -100 ₴).",
                code: [
                    "// spec: specs/checkout.md",
                    "test('Apply promo code', async ({ page }) => {",
                    "  await page.goto('https://staging.shop.example.com/cart?preset=1000');",
                    "  await page.locator('#promo').fill('SALE10');",
                    "  await page.locator('div > button.btn-primary').click();",
                    "  await expect(page.getByTestId('total')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Очікувані суми з плану не перевіряються — лише видимість", real: true, why: "`toHaveText('900 ₴')` і перевірка рядка знижки." },
                    { text: "CSS-локатори замість ролей і назв", real: true, why: "`getByLabel('Промокод')`, `getByRole('button', { name: 'Застосувати' })`." },
                    { text: "Хардкод URL стенду замість baseURL", real: true, why: "`page.goto('/cart?preset=1000')`." },
                    { text: "Коментар `// spec:` треба видалити", real: false, why: "Він корисний: показує, з якого плану тест." }
                ],
                explanation: ["Кожен очікуваний результат плану — окремий конкретний expect."],
                refs: [R.agents, R.locators]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Healer", lang: "ts",
                prompt: "Healer запропонував патч до впалого тесту оформлення замовлення.",
                code: [
                    "test('checkout shows confirmation', async ({ page }) => {",
                    "  test.fixme(true, 'confirmation page seems broken');",
                    "  await page.getByRole('button', { name: 'Оформити' }).click();",
                    "  await page.waitForTimeout(5000);",
                    "  await expect(page.getByText(/Дякуємо|Thank/)).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Тест вимкнено (`fixme`) — можливий справжній баг сховано", real: true, why: "Відтворити, завести баг, не мерджити мовчки." },
                    { text: "Додано `waitForTimeout` замість очікування стану", real: true, why: "Web-first assertions вже чекають." },
                    { text: "Перевірку послаблено до регулярного виразу з двома варіантами", real: true, why: "Перевірити конкретний текст і номер замовлення." },
                    { text: "`getByRole` з `name` — поганий локатор", real: false, why: "Це рекомендований локатор." }
                ],
                explanation: ["Diff від healer читають так само уважно, як від колеги."],
                refs: [R.agents, R.annotations]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "MCP", lang: "bash",
                prompt: "Налаштуй Playwright MCP для дослідження продакшену агентом.",
                code: [
                    "export PROD_ADMIN_PASSWORD='S3cret!'",
                    "npx @playwright/mcp@latest --host 0.0.0.0 --port 8931 --user-data-dir ~/chrome-main-profile",
                    "echo \"Log in to https://admin.shop.example.com with $PROD_ADMIN_PASSWORD\""
                ].join("\n"),
                issues: [
                    { text: "Продакшен і пароль адміна — замість тестового середовища й тестового акаунта", real: true, why: "Staging і storage state тестового користувача." },
                    { text: "`--host 0.0.0.0` відкриває сервер на всіх мережевих інтерфейсах", real: true, why: "Слухати лише localhost." },
                    { text: "Особистий профіль браузера з усіма сесіями", real: true, why: "`--isolated` або окремий профіль." },
                    { text: "Пароль друкується в лог і передається агенту текстом", real: true, why: "Не передавати секрети в промпт і логи." },
                    { text: "Playwright MCP не можна запускати через npx", real: false, why: "Можна — це стандартний спосіб." }
                ],
                explanation: ["Агент з браузером — це доступ до всього, що відкриває цей браузер."],
                refs: [R.mcp, R.mcpSecurity]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Generator", lang: "ts",
                prompt: "Generator створив два тести за планом «Керування списком задач».",
                code: [
                    "test('add todo', async ({ page }) => {",
                    "  await page.getByRole('textbox', { name: 'What needs to be done?' }).fill('Buy milk');",
                    "  await page.keyboard.press('Enter');",
                    "  await expect(page.getByText('Buy milk')).toBeVisible();",
                    "});",
                    "",
                    "test('complete todo', async ({ page }) => {",
                    "  await page.getByRole('checkbox', { name: 'Toggle Todo' }).check();",
                    "  await expect(page.getByText('0 items left')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Другий тест залежить від задачі, створеної першим", real: true, why: "Кожен тест готує свої дані." },
                    { text: "Немає `page.goto` чи seed-фікстури — неясний стартовий стан", real: true, why: "Імпорт з fixtures, як у seed." },
                    { text: "Немає перевірки, що задача саме позначена (`toBeChecked`)", real: true, why: "Перевірити стан чекбокса." },
                    { text: "`getByRole('textbox', { name })` — неправильний локатор для поля", real: false, why: "Правильний і рекомендований." }
                ],
                explanation: ["Generator часто пише тести «одним потоком», як ішов сценарій."],
                refs: [R.bestPractices]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Основи", lang: "yaml",
                prompt: "Додай у CI крок, що запускає healer на кожен впалий тест і автоматично комітить патчі в main.",
                code: [
                    "on:",
                    "  push:",
                    "    branches: [main]",
                    "jobs:",
                    "  heal:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npx playwright test || npx ai-agent run healer --auto-commit --push main"
                ].join("\n"),
                issues: [
                    { text: "Патчі healer потрапляють у main без рев'ю людини", real: true, why: "Окрема гілка й PR з diff на рев'ю." },
                    { text: "Healer може підігнати тест під баг — автоматичний push це закріплює", real: true, why: "Людина вирішує, баг це чи застарілий тест." },
                    { text: "Впалі тести «зникають» з результатів CI", real: true, why: "CI має лишатися червоним, доки людина не розбереться." },
                    { text: "У GitHub Actions не можна запускати npx", real: false, why: "Можна." }
                ],
                explanation: ["Healer — помічник для людини, а не автоматичний «зеленитель» CI."],
                refs: [R.agents]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Основи",
                task: "Розстав кроки першого запуску Playwright Test Agents у проєкті.",
                steps: [
                    "додати визначення: `npx playwright init-agents --loop=claude`",
                    "написати seed-тест з власними fixtures",
                    "попросити planner скласти план і відрев'юїти його",
                    "попросити generator створити тести за планом",
                    "запустити тести й відрев'юїти код і патчі healer"
                ],
                hint: "Визначення → seed → план → тести → рев'ю.",
                explanation: ["Людина перевіряє кожен артефакт."],
                refs: [R.agents]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Healer",
                task: "Розстав кроки роботи healer з упалим тестом.",
                steps: [
                    "повторює кроки впалого тесту",
                    "аналізує поточний UI й шукає еквівалентні елементи",
                    "пропонує патч: локатор, очікування чи дані",
                    "перезапускає тест",
                    "повертає тест, що проходить, або позначає його skipped"
                ],
                hint: "Відтворити → проаналізувати → патч → перезапуск → результат.",
                explanation: ["Обмеження зупиняють цикл, якщо полагодити не вдається."],
                refs: [R.agents]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Основи",
                front: "Playwright MCP vs Test Agents.",
                back: ["MCP — браузер для будь-якого агента. Test Agents — planner, generator, healer; додаються через `npx playwright init-agents --loop=…` і перегенеровуються після оновлення Playwright."],
                keyPoints: ["MCP = браузер", "planner/generator/healer", "init-agents"],
                refs: [R.agents]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Основи",
                front: "Структура файлів агентів.",
                back: ["Визначення агентів (наприклад, у .github/), плани в specs/, тести в tests/, seed — tests/seed.spec.ts."],
                keyPoints: ["specs/", "tests/", "seed.spec.ts"],
                refs: [R.agents]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Seed",
                front: "Seed-тест.",
                back: ["Готує середовище (global setup, залежності, fixtures, hooks) і слугує зразком. Імпортуй `test` з власних fixtures — їх успадкують згенеровані тести."],
                keyPoints: ["середовище", "зразок", "власні fixtures"],
                refs: [R.agents]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Planner",
                front: "Planner: вхід, вихід, рев'ю.",
                back: ["Вхід: запит, seed, за бажанням PRD. Вихід: Markdown-план у specs/. Рев'ю: негативи й межі, конкретні очікувані результати, без вигаданої поведінки."],
                keyPoints: ["запит + seed + PRD", "specs/", "конкретні результати"],
                refs: [R.agents]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Generator",
                front: "Generator і рев'ю його тестів.",
                back: ["План → тести в tests/, локатори й assertions перевіряє в живому браузері. Рев'ю: ролі й назви, expect на кожен результат, без waitForTimeout, незалежні тести."],
                keyPoints: ["живий браузер", "expect на кожен результат", "незалежні тести"],
                refs: [R.agents]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Healer",
                front: "Healer і його ризики.",
                back: ["Повторює кроки, шукає елементи, патчить і перезапускає; повертає зелений або skipped-тест. Ризик: підігнати очікування під баг, послабити перевірку, сховати тест."],
                keyPoints: ["патч і перезапуск", "skipped", "підгонка під баг"],
                refs: [R.agents]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "MCP",
                front: "Ключові опції Playwright MCP.",
                back: ["--headless, --browser, --isolated + --storage-state, --user-data-dir, --caps (vision, pdf, devtools), --output-dir."],
                keyPoints: ["isolated", "storage-state", "caps", "output-dir"],
                refs: [R.mcp]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "MCP",
                front: "Інструменти Playwright MCP.",
                back: ["browser_navigate, browser_snapshot, browser_click, browser_type, browser_fill_form, browser_take_screenshot, browser_console_messages, browser_network_requests."],
                keyPoints: ["navigate", "snapshot", "click/type", "console/network"],
                refs: [R.mcp]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Безпека",
                front: "Безпека Playwright MCP.",
                back: ["Не межа безпеки; allowed/blocked origins — теж ні. Інструменти з довільним кодом = виконання коду. Лише тестове середовище, тестові акаунти, без секретів у промптах."],
                keyPoints: ["не межа безпеки", "тестове середовище", "без секретів"],
                refs: [R.mcp, R.mcpSecurity]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Основи",
                front: "Де агенти добрі, а де помиляються?",
                back: ["Добре: дослідження, план і чернетка, відтворення бага, застарілі локатори. Погано: вигадані очікування, пропущені негативи, підгонка під поточну поведінку, залежні тести."],
                keyPoints: ["чернетка", "вигадані очікування", "підгонка", "залежні тести"],
                refs: [R.bestPractices]
            }
        ]
    });
})();
