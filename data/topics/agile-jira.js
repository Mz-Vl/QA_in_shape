/**
 * Topic: Agile, Scrum and Jira for QA — the Agile manifesto in short, Scrum roles, events and
 * artifacts, user stories and acceptance criteria (Given/When/Then), Definition of Ready and Done,
 * the QA role across the sprint (three amigos, testing inside the sprint), Kanban and WIP limits,
 * Jira issue types, workflows and JQL.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const ATL = "https://www.atlassian.com";
    const R = {
        manifesto: { title: "Manifesto for Agile Software Development", url: "https://agilemanifesto.org/" },
        scrumGuide: { title: "The Scrum Guide (2020)", url: "https://scrumguides.org/scrum-guide.html" },
        stories: { title: "Atlassian: User stories with examples", url: `${ATL}/agile/project-management/user-stories` },
        dod: { title: "Atlassian: Definition of Done", url: `${ATL}/agile/project-management/definition-of-done` },
        kanban: { title: "Atlassian: Kanban — WIP limits", url: `${ATL}/agile/kanban/wip-limits` },
        jql: { title: "Atlassian: JQL — Jira Query Language", url: "https://support.atlassian.com/jira-software-cloud/docs/use-advanced-search-with-jira-query-language-jql/" },
        jqlFunctions: { title: "Atlassian: JQL functions", url: "https://support.atlassian.com/jira-software-cloud/docs/jql-functions/" },
        jiraApi: { title: "Jira Cloud REST API: issues", url: "https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/" },
        smartCommits: { title: "Atlassian: Reference issues in development work", url: "https://support.atlassian.com/jira-software-cloud/docs/reference-issues-in-your-development-work/" },
        threeAmigos: { title: "Agile Alliance: Three Amigos", url: "https://www.agilealliance.org/glossary/three-amigos/" },
        gherkin: { title: "Cucumber: Gherkin reference", url: "https://cucumber.io/docs/gherkin/reference/" },
        invest: { title: "Agile Alliance: INVEST", url: "https://www.agilealliance.org/glossary/invest/" }
    };

    QS.registerTopic({
        id: "agile-jira",
        sources: [R.scrumGuide, R.manifesto, R.jql, R.stories],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Scrum — як будувати будинок не цілком одразу, а кімнату за кімнатою: кожні два тижні є готова кімната, в яку можна зайти, і замовник може сказати «тут краще вікно ширше».",
            qa: "у Scrum QA працює з першого дня спринту: уточнює acceptance criteria, а не чекає готового коду в останній день."
        },
        intro: [
            {
                title: "Agile і Scrum коротко",
                blocks: [
                    { list: [
                        "Agile-маніфест: люди й взаємодія, робочий продукт, співпраця з замовником, реагування на зміни — понад процеси, документацію, контракти й план;",
                        "**Scrum** — фреймворк з короткими ітераціями (**спринт** до місяця, найчастіше 2 тижні);",
                        "ролі (accountabilities): **Product Owner** — цінність і беклог; **Scrum Master** — процес і перешкоди; **Developers** — уся команда, що робить інкремент, **включно з QA**;",
                        "артефакти: **Product Backlog**, **Sprint Backlog**, **Increment**;",
                        "у Scrum немає окремої «фази тестування»: якість — відповідальність усієї команди."
                    ] }
                ]
            },
            {
                title: "Події Scrum і роль QA в них",
                blocks: [
                    { list: [
                        "**Sprint Planning** — що й як робимо: QA оцінює зусилля на тестування, ризики, залежності від даних і стендів;",
                        "**Daily Scrum** — 15 хвилин синхронізації: блокери, що готове до тестування;",
                        "**Backlog Refinement** — уточнення історій: QA ставить питання, пропонує AC і крайні випадки;",
                        "**Sprint Review** — демо інкременту стейкхолдерам;",
                        "**Retrospective** — як покращити процес: escaped bugs, flaky-тести, вузькі місця тестування."
                    ] }
                ]
            },
            {
                title: "User story й acceptance criteria",
                blocks: [
                    { simple: "User story — побажання клієнта кравцю: «хочу костюм на весілля». Acceptance criteria — мірки й умови: розмір 48, темно-синій, готовий до суботи. Без мірок «готово» в кожного своє." },
                    { list: [
                        "формат: **As a** <роль> **I want** <що> **so that** <навіщо>;",
                        "**INVEST**: Independent, Negotiable, Valuable, Estimable, Small, Testable;",
                        "**acceptance criteria** — перевірювані умови прийняття; часто у форматі Given / When / Then;",
                        "**three amigos** — PO, розробник і QA разом обговорюють історію до розробки: що будуємо, як зламати, як перевірити."
                    ] },
                    { code: "Story: As a shopper I want to apply a promo code so that I pay less.\n\nAC1:\n  Given a cart total of 1000 UAH\n  When I apply the code SALE10\n  Then the total is 900 UAH\nAC2:\n  Given the code SALE10 is already applied\n  When I apply it again\n  Then I see \"Код уже застосовано\" and the total stays 900 UAH" }
                ]
            },
            {
                title: "Definition of Ready і Definition of Done",
                blocks: [
                    { simple: "Definition of Ready — усі інгредієнти на столі, перш ніж почати готувати. Definition of Done — страву скуштовано, подано й кухню прибрано. «Майже готово» не рахується." },
                    { list: [
                        "**DoR** — коли історію можна брати в спринт: зрозуміла мета, AC, дизайн, залежності відомі, оцінено;",
                        "**DoD** — коли інкремент готовий: код пройшов рев'ю, тести в CI зелені, AC перевірено, автотести додано, документацію оновлено;",
                        "DoD спільний для всієї команди й однаковий для всіх історій; AC — свої для кожної історії;",
                        "історію без перевірки не можна вважати Done — «done, але не протестовано» не буває."
                    ] }
                ]
            },
            {
                title: "Kanban і тестування в потоці",
                blocks: [
                    { list: [
                        "**Kanban** — безперервний потік без спринтів: дошка зі стовпцями і **WIP-ліміти** (скільки задач одночасно в стовпці);",
                        "якщо стовпець «In Testing» переповнений — команда допомагає тестувати, а не бере нові задачі;",
                        "метрики потоку: **lead time** (від створення до готовності), **cycle time** (від початку роботи), throughput;",
                        "тестувати в межах спринту чи потоку, а не «наступним спринтом»: інакше баги повертаються вже після переключення контексту."
                    ] }
                ]
            },
            {
                title: "Jira для QA",
                blocks: [
                    { list: [
                        "типи задач: Epic → Story / Task / Bug → Sub-task; зв'язки: `blocks`, `relates to`, `is caused by`;",
                        "workflow: To Do → In Progress → In Review → In Testing → Done (кожна команда налаштовує свій);",
                        "**JQL** — мова запитів: `project = SHOP AND type = Bug AND status != Done ORDER BY priority DESC`;",
                        "корисні функції: `currentUser()`, `openSprints()`, `startOfWeek()`, `-7d`;",
                        "ключ задачі в гілці, коміті чи PR (`SHOP-123`) пов'язує код із задачею."
                    ] },
                    { code: "project = SHOP AND type = Bug AND created >= -7d AND priority in (Highest, High)\nproject = SHOP AND sprint in openSprints() AND status = \"In Testing\"\nassignee = currentUser() AND resolution = Unresolved ORDER BY updated DESC" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Scrum",
                question: "До якої ролі (accountability) Scrum належить QA-інженер?",
                options: [
                    { text: "Product Owner", why: "PO відповідає за цінність і беклог." },
                    { text: "Scrum Master", why: "SM відповідає за процес." },
                    { text: "Developers — усі, хто створює інкремент", why: "Так: у Scrum немає окремої ролі тестувальника." },
                    { text: "Стейкхолдер", why: "QA — частина команди." }
                ],
                answer: 2,
                explanation: ["«Developers» у Scrum Guide — не лише програмісти."],
                refs: [R.scrumGuide]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "DoR і DoD",
                question: "Чим Definition of Done відрізняється від acceptance criteria?",
                options: [
                    { text: "DoD — спільний чекліст якості для всіх історій; AC — умови конкретної історії", why: "Так." },
                    { text: "Це синоніми", why: "Різні рівні." },
                    { text: "AC пише Scrum Master", why: "Зазвичай PO разом з командою." },
                    { text: "DoD потрібен лише для багів", why: "Для всього інкременту." }
                ],
                answer: 0,
                explanation: ["Історія Done, коли виконано і її AC, і загальний DoD."],
                refs: [R.dod]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Події",
                question: "На якій події QA найкорисніше ставити питання про крайні випадки історії?",
                options: [
                    { text: "Sprint Review", why: "Пізно: історія вже зроблена." },
                    { text: "Retrospective", why: "Це про процес, а не про історії." },
                    { text: "Daily Scrum", why: "15 хвилин синхронізації, не для деталей історій." },
                    { text: "Backlog Refinement (і three amigos)", why: "Так: до розробки." }
                ],
                answer: 3,
                explanation: ["Питання на refinement дешевші за баги після розробки."],
                refs: [R.threeAmigos, R.scrumGuide]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "User story",
                question: "Що означає «T» в INVEST?",
                options: [
                    { text: "Timeboxed", why: "Ні." },
                    { text: "Testable — є чіткі умови, за якими можна перевірити історію", why: "Так." },
                    { text: "Technical", why: "Ні." },
                    { text: "Tracked", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Independent, Negotiable, Valuable, Estimable, Small, Testable."],
                refs: [R.invest]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Jira",
                question: "Який JQL знайде відкриті баги проєкту SHOP, створені за останній тиждень?",
                options: [
                    { text: "`SELECT * FROM SHOP WHERE bug`", why: "Це SQL, не JQL." },
                    { text: "`bugs in SHOP last week`", why: "Невалідний синтаксис." },
                    { text: "`project = SHOP AND type = Bug AND created >= -7d AND resolution = Unresolved`", why: "Так." },
                    { text: "`project:SHOP type:bug`", why: "Не JQL." }
                ],
                answer: 2,
                explanation: ["Відносні дати: `-7d`, `startOfWeek()`."],
                refs: [R.jql]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Тестування в спринті",
                scenario: "Команда тестує історії «наступним спринтом»: розробники вже на нових задачах, коли QA знаходить баги.",
                question: "Що не так?",
                options: [
                    { text: "Історії не стають Done у спринті, баги повертаються з запізненням і переключенням контексту", why: "Так: тестування має бути в тому самому спринті." },
                    { text: "Нічого, це стандарт Scrum", why: "Ні: інкремент має бути Done в кінці спринту." },
                    { text: "QA має тестувати лише в продакшені", why: "Ні." },
                    { text: "Треба подовжити спринт до 2 місяців", why: "Проблема не в тривалості." }
                ],
                answer: 0,
                explanation: ["Рішення: менші історії, тестування паралельно з розробкою, автотести в PR."],
                refs: [R.scrumGuide]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Kanban",
                question: "У стовпці «In Testing» 9 задач при WIP-ліміті 4. Що має робити команда за Kanban?",
                options: [
                    { text: "Підняти ліміт до 10", why: "Ліміт показує вузьке місце; його не ховають." },
                    { text: "Брати нові задачі в роботу", why: "Затор лише зросте." },
                    { text: "Ігнорувати ліміт", why: "Тоді він марний." },
                    { text: "Припинити брати нові задачі й допомогти розвантажити тестування", why: "Так: stop starting, start finishing." }
                ],
                answer: 3,
                explanation: ["Розробники можуть допомогти: автотести, перевірка чужих задач, фікси багів."],
                refs: [R.kanban]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "User story",
                question: "Який AC найкращий?",
                options: [
                    { text: "«Промокод має працювати добре»", why: "Не перевірювано." },
                    { text: "«Given кошик на 1000 грн, When застосовую SALE10, Then сума 900 грн»", why: "Так: конкретні дані, дія й результат." },
                    { text: "«Протестувати промокоди»", why: "Це задача, а не критерій." },
                    { text: "«Як у конкурентів»", why: "Не перевірювано." }
                ],
                answer: 1,
                explanation: ["AC у форматі Given/When/Then легко перетворити на автотест."],
                refs: [R.gherkin, R.stories]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "DoR і DoD",
                question: "Що з цього — пункт Definition of Ready?",
                options: [
                    { text: "У історії є зрозумілі acceptance criteria", why: "Так: без них не почати." },
                    { text: "Код пройшов рев'ю", why: "Це DoD." },
                    { text: "Автотести зелені в CI", why: "Це DoD." },
                    { text: "Фічу показано на Sprint Review", why: "Це вже після." }
                ],
                answer: 0,
                explanation: ["DoR захищає від історій, які «не зрозуміло, як робити й перевіряти»."],
                refs: [R.dod]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Jira",
                question: "Як пов'язати PR з задачею Jira SHOP-123?",
                options: [
                    { text: "Неможливо", why: "Можливо." },
                    { text: "Лише вручну скопіювати посилання в коментар", why: "Можна, але є простіше." },
                    { text: "Вказати ключ `SHOP-123` у назві гілки, коміті чи PR (при підключеній інтеграції)", why: "Так." },
                    { text: "Назвати репозиторій SHOP-123", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Тоді в задачі видно гілки, коміти, PR і статус збірок."],
                refs: [R.smartCommits]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Події",
                question: "Що QA варто принести на ретроспективу?",
                options: [
                    { text: "Список розробників, які зробили найбільше багів", why: "Ретро — про процес, а не пошук винних." },
                    { text: "Нічого: ретро для розробників", why: "QA — частина команди." },
                    { text: "Повний звіт про всі тест-кейси", why: "Занадто детально." },
                    { text: "Факти про процес: escaped bugs, flaky-тести, вузькі місця тестування, і пропозиції", why: "Так." }
                ],
                answer: 3,
                explanation: ["Кожна ретро — 1–2 конкретні дії з власником."],
                refs: [R.scrumGuide]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Scrum",
                question: "Хто відповідає за порядок задач у Product Backlog?",
                options: [
                    { text: "Scrum Master", why: "SM допомагає з процесом." },
                    { text: "Product Owner", why: "Так." },
                    { text: "QA", why: "QA впливає через ризики й питання, але не впорядковує беклог." },
                    { text: "Хто перший створив задачу", why: "Ні." }
                ],
                answer: 1,
                explanation: ["QA може аргументувати пріоритет бага, але рішення — за PO."],
                refs: [R.scrumGuide]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Three amigos",
                question: "Хто бере участь у «three amigos»?",
                options: [
                    { text: "Бізнес (PO), розробка і тестування", why: "Так: три погляди на історію." },
                    { text: "Три тестувальники", why: "Ні." },
                    { text: "Три менеджери", why: "Ні." },
                    { text: "Scrum Master і два стейкхолдери", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Що будуємо, як це зробити, як це може зламатися."],
                refs: [R.threeAmigos]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Jira",
                question: "Що поверне `assignee = currentUser() AND sprint in openSprints() AND status = \"In Testing\"`?",
                options: [
                    { text: "Усі задачі всіх користувачів", why: "Є фільтр за виконавцем." },
                    { text: "Закриті задачі минулого спринту", why: "openSprints — поточні." },
                    { text: "Нічого: функції в JQL не підтримуються", why: "Підтримуються." },
                    { text: "Задачі, призначені на мене, в активних спринтах, що чекають тестування", why: "Так." }
                ],
                answer: 3,
                explanation: ["Такий фільтр зручно зберегти й вивести на дашборд."],
                refs: [R.jqlFunctions]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "User story", lang: "text",
                context: "Формат історії: «As a <роль> I want <що> so … <навіщо>».",
                task: "Яке слово пропущено?",
                accept: ["that", "so that"],
                hint: "so …",
                explanation: ["«So that» — цінність, без неї історія втрачає сенс."],
                refs: [R.stories]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "User story", lang: "list",
                context: "Три ключові слова acceptance criteria у стилі Gherkin.",
                task: "Перелічи через кому по порядку.",
                accept: ["given, when, then"],
                hint: "Передумова, дія, результат.",
                explanation: ["Ще є `And` і `But` для додаткових кроків."],
                refs: [R.gherkin]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "DoR і DoD", lang: "text",
                context: "Чекліст: коли історію можна брати в спринт.",
                task: "Абревіатура?",
                accept: ["dor", "definition of ready"],
                mistakes: [{ match: "^dod$", example: "DoD", say: "DoD — коли готово; коли можна брати в роботу — DoR." }],
                hint: "Definition of …",
                explanation: ["Зрозуміла мета, AC, дизайн, залежності, оцінка."],
                refs: [R.dod]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Jira", lang: "text",
                context: "Знайди всі баги проєкту SHOP.",
                task: "Допиши JQL.",
                code: "project = SHOP AND {{blank}} = Bug",
                accept: ["type", "issuetype"],
                hint: "Тип задачі.",
                explanation: ["`type` — скорочення від `issuetype`."],
                refs: [R.jql]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Jira", lang: "text",
                context: "Задачі в активних спринтах.",
                task: "Допиши функцію JQL.",
                code: "project = SHOP AND sprint in {{blank}}()",
                accept: ["openSprints"],
                mistakes: [{ match: "^closedsprints$", example: "closedSprints", say: "`closedSprints()` — завершені; активні — `openSprints()`." }],
                hint: "Відкриті спринти.",
                explanation: ["Є ще `futureSprints()` і `closedSprints()`."],
                refs: [R.jqlFunctions]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Jira", lang: "text",
                context: "Задачі, призначені на того, хто виконує запит.",
                task: "Допиши функцію.",
                code: "assignee = {{blank}}() AND resolution = Unresolved",
                accept: ["currentUser"],
                hint: "Поточний користувач.",
                explanation: ["Один фільтр працює для кожного члена команди."],
                refs: [R.jqlFunctions]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "Jira", lang: "text",
                context: "Баги, створені за останні 7 днів.",
                task: "Допиши відносну дату.",
                code: "project = SHOP AND type = Bug AND created >= {{blank}}",
                accept: ["-7d", "-1w", "\"-7d\"", "-168h"],
                hint: "Мінус сім днів.",
                explanation: ["Або `startOfWeek()` для поточного тижня."],
                refs: [R.jql]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Jira", lang: "text",
                context: "Відсортуй баги від найвищого пріоритету.",
                task: "Допиши напрям сортування.",
                code: "project = SHOP AND type = Bug ORDER BY priority {{blank}}",
                accept: ["DESC"],
                mistakes: [{ match: "^asc$", example: "ASC", say: "ASC поставить першими найнижчі пріоритети." }],
                hint: "За спаданням.",
                explanation: ["Можна кілька полів: `ORDER BY priority DESC, created ASC`."],
                refs: [R.jql]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Kanban", lang: "text",
                context: "Обмеження кількості задач, що одночасно перебувають у стовпці Kanban-дошки.",
                task: "Як воно називається (англійською)?",
                accept: ["wip limit", "wip", "work in progress limit", "wip-limit", "work-in-progress limit"],
                hint: "Work in progress.",
                explanation: ["Показує вузькі місця потоку."],
                refs: [R.kanban]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Scrum", lang: "text",
                context: "Ітерація Scrum фіксованої тривалості до одного місяця.",
                task: "Як вона називається (англійською)?",
                accept: ["sprint", "спринт"],
                hint: "Біг на коротку дистанцію.",
                explanation: ["Найчастіше 2 тижні."],
                refs: [R.scrumGuide]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "User story", lang: "text",
                context: "Критерії хорошої user story: Independent, Negotiable, Valuable, Estimable, Small, Testable.",
                task: "Абревіатура?",
                accept: ["invest"],
                hint: "Інвестувати.",
                explanation: ["QA особливо дивиться на Testable і Small."],
                refs: [R.invest]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Kanban", lang: "text",
                context: "Час від моменту, коли задачу взяли в роботу, до її завершення.",
                task: "Як він називається (англійською)?",
                accept: ["cycle time"],
                mistakes: [{ match: "^lead time$", example: "lead time", say: "Lead time рахують від створення задачі; від початку роботи — cycle time." }],
                hint: "Не lead time.",
                explanation: ["Lead time ≥ cycle time: він включає очікування в беклозі."],
                refs: [R.kanban]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "User story", lang: "text",
                context: "Acceptance criteria історії про промокод. Один критерій неможливо перевірити.",
                code: [
                    "Story: As a shopper I want to apply a promo code so that I pay less.",
                    "AC1: Given a cart of 1000 UAH, When I apply SALE10, Then the total is 900 UAH.",
                    "AC2: Given SALE10 is applied, When I apply it again, Then the total stays 900 UAH.",
                    "AC3: The promo code feature should be user-friendly.",
                    "AC4: Given an expired code, When I apply it, Then I see \"Термін дії коду минув\"."
                ].join("\n"),
                bug: 4,
                fix: "AC3: Given an unknown code, When I apply it, Then I see \"Код не знайдено\" and the total does not change.",
                notes: { 1: "Роль, дія, цінність.", 2: "Конкретні дані й результат.", 3: "Крайній випадок.", 5: "Негативний сценарій." },
                hint: "Як перевірити «user-friendly»?",
                explanation: ["AC має бути перевірюваним: конкретна умова, дія, результат."],
                refs: [R.stories, R.invest]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "DoR і DoD", lang: "text",
                context: "Definition of Done команди. Один пункт робить «Done» нечесним.",
                code: [
                    "Definition of Done:",
                    "- код пройшов рев'ю щонайменше одного розробника;",
                    "- автотести в CI зелені;",
                    "- тестування можна перенести на наступний спринт, якщо не встигли;",
                    "- acceptance criteria перевірено на staging."
                ].join("\n"),
                bug: 4,
                fix: "- нові автотести на AC історії додано й проходять у CI;",
                notes: { 2: "Якість коду.", 3: "Регресія.", 5: "Приймання." },
                hint: "Чи може неперевірене бути Done?",
                explanation: ["Done означає перевірене. Перенос тестування — це «не Done»."],
                refs: [R.dod]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Jira", lang: "text",
                context: "Збережені фільтри QA в Jira. Один повертає не те, що обіцяє назва.",
                code: [
                    "Збережені фільтри:",
                    "Мої задачі на тестування: assignee = currentUser() AND status = \"In Testing\"",
                    "Нові критичні баги: type = Bug AND priority = Highest AND created >= -1d",
                    "Відкриті баги поточного спринту: type = Bug AND sprint in closedSprints()",
                    "Баги без виконавця: type = Bug AND assignee is EMPTY AND resolution = Unresolved"
                ].join("\n"),
                bug: 4,
                fix: "Відкриті баги поточного спринту: type = Bug AND sprint in openSprints() AND resolution = Unresolved",
                notes: { 2: "Правильно.", 3: "Правильно.", 5: "Правильно: `is EMPTY`." },
                hint: "Який спринт поточний?",
                explanation: ["`closedSprints()` — завершені спринти. Поточні — `openSprints()`, і ще треба відсіяти закриті баги."],
                refs: [R.jqlFunctions]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Події", lang: "text",
                context: "Порядок денний ретроспективи. Один пункт руйнує довіру в команді.",
                code: [
                    "Ретроспектива, спринт 21:",
                    "- що спрацювало добре;",
                    "- що заважало: 3 escaped bugs, нестабільний staging;",
                    "- рейтинг розробників за кількістю багів у їхніх задачах;",
                    "- 1–2 дії на наступний спринт з власниками."
                ].join("\n"),
                bug: 4,
                fix: "- розбір причин escaped bugs: чого не вистачило в процесі;",
                notes: { 2: "Позитив.", 3: "Факти про процес.", 5: "Конкретні дії." },
                hint: "Ретро — про людей чи процес?",
                explanation: ["Пошук винних вбиває відкритість. Розбирають причини в процесі, а не рейтинги людей."],
                refs: [R.scrumGuide]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "User story", lang: "ts",
                prompt: "Перетвори AC «Given SALE10 is applied, When I apply it again, Then the total stays 900 UAH» на тест.",
                code: [
                    "test('promo applied twice', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  await page.getByLabel('Промокод').fill('SALE10');",
                    "  await page.getByRole('button', { name: 'Застосувати' }).click();",
                    "  await expect(page.getByTestId('total')).toHaveText('900 ₴');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Немає кроку When: повторного застосування коду", real: true, why: "Тест перевіряє AC1, а не AC2." },
                    { text: "Немає Given: кошик на 1000 грн не підготовлено", real: true, why: "Сума залежить від випадкового стану кошика." },
                    { text: "Назва тесту не посилається на історію (наприклад, SHOP-123)", real: true, why: "Зв'язок тесту з вимогою спрощує трасування." },
                    { text: "`toHaveText` не можна використовувати для сум", real: false, why: "Можна." }
                ],
                explanation: ["Given / When / Then — готовий план тесту; кожен крок має бути в коді."],
                refs: [R.gherkin]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Jira", lang: "ts",
                prompt: "Після падіння E2E-тесту в CI автоматично створи баг у Jira.",
                code: [
                    "await fetch('https://company.atlassian.net/rest/api/3/issue', {",
                    "  method: 'POST',",
                    "  headers: { Authorization: 'Basic cWFAY29tcGFueS5jb206c2VjcmV0', 'Content-Type': 'application/json' },",
                    "  body: JSON.stringify({ fields: { project: { key: 'SHOP' }, issuetype: { name: 'Bug' }, summary: 'Test failed' } }),",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Облікові дані захардкоджено в коді (base64 — не шифрування)", real: true, why: "Секрети CI." },
                    { text: "Кожне падіння створить новий баг — дублікати від flaky і повторних прогонів", real: true, why: "Шукати наявний баг за назвою тесту перед створенням." },
                    { text: "Summary «Test failed» без назви тесту, помилки й посилання на звіт", real: true, why: "Баг має бути інформативним." },
                    { text: "Відповідь API не перевіряється", real: true, why: "Перевірити `res.ok`." },
                    { text: "Jira не має REST API для створення задач", real: false, why: "Має: `POST /rest/api/3/issue`." }
                ],
                explanation: ["Автостворення багів — корисно лише з дедуплікацією й контекстом."],
                refs: [R.jiraApi]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Jira", lang: "bash",
                prompt: "Створи гілку й коміт для задачі SHOP-123 так, щоб вони з'явилися в Jira.",
                code: [
                    "git switch -c fix-promo",
                    "git add .",
                    "git commit -m \"fix promo code\"",
                    "git push -u origin fix-promo"
                ].join("\n"),
                issues: [
                    { text: "Ані в гілці, ані в коміті немає ключа `SHOP-123` — Jira не пов'яже їх", real: true, why: "`SHOP-123-fix-promo` і `SHOP-123 fix promo code`." },
                    { text: "`git add .` може додати зайве", real: true, why: "Переглянути `git status` і додати потрібне." },
                    { text: "`git switch -c` не існує", real: false, why: "Існує з Git 2.23." },
                    { text: "Push нової гілки потребує `-u`", real: false, why: "`-u` лише налаштовує upstream; не обов'язковий." }
                ],
                explanation: ["Ключ задачі в гілці/коміті/PR — найпростіша трасованість."],
                refs: [R.smartCommits]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Тестування в спринті", lang: "yaml",
                prompt: "Налаштуй CI, щоб історія не потрапляла в Done без тестів.",
                code: [
                    "name: pr-checks",
                    "on: [pull_request]",
                    "jobs:",
                    "  test:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npm run lint",
                    "      - run: npx playwright test --grep @smoke || true"
                ].join("\n"),
                issues: [
                    { text: "`|| true` — тести ніколи не валять job", real: true, why: "Прибрати: червоні тести мають блокувати мердж." },
                    { text: "Не встановлено браузери (`npx playwright install --with-deps`)", real: true, why: "Без них тести не запустяться." },
                    { text: "Звіт не зберігається як артефакт", real: true, why: "`upload-artifact` з `if: always()`." },
                    { text: "`npm run lint` у CI — погана практика", real: false, why: "Лінт у CI — хороша практика." }
                ],
                explanation: ["DoD працює, коли його перевіряє CI, а не лише совість."],
                refs: [R.dod]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "User story", lang: "ts",
                prompt: "Згенеруй тест-кейси з історії «As a shopper I want to filter products by price».",
                code: [
                    "test('filter by price', async ({ page }) => {",
                    "  await page.goto('/catalog');",
                    "  await page.getByLabel('Ціна від').fill('100');",
                    "  await page.getByLabel('Ціна до').fill('500');",
                    "  await page.getByRole('button', { name: 'Застосувати' }).click();",
                    "  await expect(page.getByTestId('product-card').first()).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Не перевірено, що всі ціни в діапазоні 100–500", real: true, why: "Перевіряти ціни кожної картки." },
                    { text: "Немає крайніх випадків: «від» > «до», від'ємні, порожні, межі 100 і 500", real: true, why: "AC мають їх покривати; якщо не покривають — питання до PO." },
                    { text: "Тест залежить від поточного каталогу на стенді", real: true, why: "Підготувати дані або мокати відповідь." },
                    { text: "`.first()` заборонено використовувати", real: false, why: "Дозволено, але тут він ховає перевірку решти карток." }
                ],
                explanation: ["Історія без AC → тест без меж. Питання про межі — на refinement."],
                refs: [R.stories]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Події",
                task: "Розстав події Scrum у межах спринту.",
                steps: [
                    "Sprint Planning",
                    "Daily Scrum (щодня)",
                    "Sprint Review",
                    "Sprint Retrospective"
                ],
                hint: "Планування → щоденна синхронізація → демо → покращення.",
                explanation: ["Refinement — безперервна активність, не окрема подія спринту."],
                refs: [R.scrumGuide]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Тестування в спринті",
                task: "Розстав шлях історії з погляду QA.",
                steps: [
                    "three amigos і питання на refinement",
                    "погодити acceptance criteria",
                    "підготувати тест-ідеї й дані паралельно з розробкою",
                    "перевірити AC і крайні випадки на стенді",
                    "додати автотести й закрити історію за DoD"
                ],
                hint: "Уточнити → погодити → підготуватися → перевірити → закріпити.",
                explanation: ["QA залучений від початку, а не «коли вже все зроблено»."],
                refs: [R.threeAmigos, R.dod]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Scrum",
                front: "Ролі, події й артефакти Scrum.",
                back: ["Ролі: PO, Scrum Master, Developers. Події: Sprint, Planning, Daily, Review, Retro. Артефакти: Product Backlog, Sprint Backlog, Increment."],
                keyPoints: ["PO", "SM", "Developers", "події", "артефакти"],
                refs: [R.scrumGuide]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Події",
                front: "Роль QA в подіях Scrum.",
                back: ["Planning — оцінка тестування й ризиків; Daily — блокери; Refinement — питання й AC; Review — демо; Retro — escaped bugs, flaky, вузькі місця."],
                keyPoints: ["ризики", "питання", "AC", "процес"],
                refs: [R.scrumGuide]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "User story",
                front: "User story й AC.",
                back: ["As a … I want … so that …. AC — перевірювані умови, часто Given / When / Then. INVEST: Independent, Negotiable, Valuable, Estimable, Small, Testable."],
                keyPoints: ["as a / I want / so that", "Given/When/Then", "INVEST"],
                refs: [R.stories, R.invest]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "DoR і DoD",
                front: "DoR vs DoD vs AC.",
                back: ["DoR — коли історію можна брати в роботу. DoD — спільний чекліст «готово» для всіх історій. AC — умови конкретної історії."],
                keyPoints: ["готова до роботи", "готово", "конкретна історія"],
                refs: [R.dod]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Three amigos",
                front: "Що таке three amigos?",
                back: ["PO, розробник і QA до розробки обговорюють історію: що будуємо, як зробити, як може зламатися. Результат — уточнені AC і приклади."],
                keyPoints: ["PO + dev + QA", "до розробки", "AC і приклади"],
                refs: [R.threeAmigos]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Kanban",
                front: "Kanban і WIP-ліміти.",
                back: ["Безперервний потік, дошка, WIP-ліміт на стовпець. Переповнений стовпець — команда допомагає його розвантажити, а не бере нове."],
                keyPoints: ["потік", "WIP-ліміт", "stop starting, start finishing"],
                refs: [R.kanban]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Kanban",
                front: "Lead time vs cycle time.",
                back: ["Lead time — від створення задачі до готовності. Cycle time — від початку роботи до готовності. Lead time включає очікування."],
                keyPoints: ["від створення", "від початку роботи"],
                refs: [R.kanban]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Jira",
                front: "Основи JQL.",
                back: ["`поле оператор значення` + AND / OR + ORDER BY. Наприклад: `project = SHOP AND type = Bug AND resolution = Unresolved ORDER BY priority DESC`."],
                keyPoints: ["project", "type", "resolution", "ORDER BY"],
                refs: [R.jql]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Jira",
                front: "Корисні функції й значення JQL.",
                back: ["`currentUser()`, `openSprints()`, `closedSprints()`, `startOfWeek()`, відносні дати `-7d`, `is EMPTY`, `in (...)`."],
                keyPoints: ["currentUser", "openSprints", "-7d", "is EMPTY"],
                refs: [R.jqlFunctions]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Тестування в спринті",
                front: "Чому не тестувати «наступним спринтом»?",
                back: ["Історія не Done у своєму спринті, баги повертаються після переключення контексту, інкремент не готовий до релізу. Рішення: менші історії, тести паралельно, автотести в PR."],
                keyPoints: ["не Done", "переключення контексту", "менші історії"],
                refs: [R.scrumGuide]
            }
        ]
    });
})();
