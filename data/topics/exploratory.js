/**
 * Topic: exploratory testing — what it is (and is not), charters, session-based test management,
 * time boxes, heuristics and tours (SFDIPOT, CRUD, boundaries, interruptions, "goldilocks"), note
 * taking during a session, debriefs, and how exploratory work feeds automation.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const R = {
        bach: { title: "James Bach: Exploratory Testing Explained", url: "https://www.satisfice.com/download/what-is-exploratory-testing" },
        sbtm: { title: "Jonathan Bach: Session-Based Test Management", url: "https://www.satisfice.com/download/session-based-test-management" },
        hendrickson: { title: "Elisabeth Hendrickson: Explore It! (charter template)", url: "https://pragprog.com/titles/ehxta/explore-it/" },
        cheatsheet: { title: "Test Heuristics Cheat Sheet (Hendrickson, Lyndsay, Emery)", url: "https://www.ministryoftesting.com/articles/test-heuristics-cheat-sheet" },
        htsm: { title: "James Bach: Heuristic Test Strategy Model (SFDIPOT)", url: "https://www.satisfice.com/download/heuristic-test-strategy-model" },
        fowler: { title: "Martin Fowler: Exploratory Testing", url: "https://martinfowler.com/bliki/ExploratoryTesting.html" },
        istqb: { title: "ISTQB Glossary: exploratory testing", url: "https://glossary.istqb.org/" },
        codegen: { title: "Playwright: Test generator (codegen)", url: "https://playwright.dev/docs/codegen" },
        devtools: { title: "Chrome DevTools: Network panel", url: "https://developer.chrome.com/docs/devtools/network" }
    };

    QS.registerTopic({
        id: "exploratory",
        sources: [R.bach, R.sbtm, R.hendrickson, R.cheatsheet],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Скриптове тестування — як їхати за навігатором маршрутом, прокладеним заздалегідь. Exploratory — як досліджувати нове місто з картою й метою: сам обираєш, куди звернути, і змінюєш план, щойно помітив щось цікаве.",
            qa: "так знаходять баги, яких ніхто не передбачив у тест-кейсах, — особливо в новій або погано задокументованій фічі."
        },
        intro: [
            {
                title: "Що таке exploratory testing",
                blocks: [
                    { list: [
                        "одночасне **навчання, дизайн тестів і виконання**: кожен наступний крок залежить від того, що побачив на попередньому;",
                        "це **не** «тицяти навмання» (ad hoc): є мета, часові рамки й нотатки;",
                        "сильні сторони: нові фічі без детальних вимог, складні взаємодії, пошук того, про що ніхто не подумав;",
                        "доповнює скриптові тести й автоматизацію: автотести ловлять відомі регресії, дослідження — невідомі проблеми."
                    ] }
                ]
            },
            {
                title: "Charter — місія сесії",
                blocks: [
                    { simple: "Charter — як завдання для експедиції: «дослідити північний берег, шукаємо джерела води», а не «погуляти лісом». Мета задає напрям, але не диктує кожен крок." },
                    "Charter коротко каже, що досліджуємо, чим і що хочемо дізнатися. Шаблон Елізабет Гендріксон:",
                    { code: "Explore <ціль: фіча, екран, API>\nwith <ресурси: дані, інструменти, техніки>\nto discover <яку інформацію шукаємо: ризики, баги, поведінку>" },
                    { list: [
                        "приклад: «Explore оформлення замовлення **with** промокодами й повільною мережею **to discover** проблеми з розрахунком суми»;",
                        "занадто широкий charter («протестувати застосунок») не дає фокусу; занадто вузький («клікнути кнопку Х») — це вже тест-кейс;",
                        "charters беруть із ризиків, змін у релізі, баг-репортів, питань команди."
                    ] }
                ]
            },
            {
                title: "Сесії (SBTM)",
                blocks: [
                    { list: [
                        "**Session-Based Test Management**: робота ділиться на сесії з charter і **таймбоксом** (зазвичай 60–120 хвилин) без відволікань;",
                        "у звіті сесії: charter, час, що покрито, знайдені баги, **питання** й **ризики**, ідеї наступних charters;",
                        "час грубо ділять: дизайн і виконання тестів / дослідження й репорт багів / налаштування середовища — це показує, що заважає тестувати;",
                        "**debrief** після сесії — коротка розмова з лідом чи командою: що знайшли, що лишилося, що далі."
                    ] }
                ]
            },
            {
                title: "Евристики й тури",
                blocks: [
                    { simple: "Тури — як екскурсії містом з різною темою: музеї, ринки, старі вулиці. «Тур грошей» і «тур помилок» показують той самий застосунок з різних боків." },
                    { list: [
                        "**SFDIPOT** (Bach): Structure, Function, Data, Interfaces, Platform, Operations, Time — що взагалі є в продукті;",
                        "**CRUD**: створити, прочитати, змінити, видалити — і в різному порядку;",
                        "**межі й «Goldilocks»**: занадто мало, занадто багато, саме так; порожнє, нуль, максимум, спецсимволи, емодзі;",
                        "**переривання**: оновити сторінку, назад, закрити вкладку, втратити мережу посеред дії, подвійний клік;",
                        "**конкурентність**: дві вкладки, два користувачі змінюють одне й те саме;",
                        "**тури**: «турист» по всіх екранах, «гроші» — ключові для бізнесу сценарії, «нічна зміна» — фонові задачі й таймаути."
                    ] }
                ]
            },
            {
                title: "Нотатки під час сесії",
                blocks: [
                    { list: [
                        "записувати **все**: кроки, дані, час, що здивувало — не лише баги;",
                        "мітки допомагають: `BUG`, `Q` (питання), `RISK`, `IDEA` (наступний charter), `NOTE`;",
                        "відкриті DevTools: Network і Console показують помилки, які UI ховає;",
                        "скриншоти, записи екрану, HAR — докази для баг-репорту;",
                        "одразу після сесії перетворити нотатки на баг-репорти й список питань, поки контекст свіжий."
                    ] },
                    { code: "10:05 NOTE checkout, user with 2 saved cards\n10:12 BUG promo SALE10 applied twice after Back + Apply\n10:20 Q   should the promo survive a page reload?\n10:31 RISK no limit on quantity field (tried 99999)\n10:40 IDEA charter: checkout on slow 3G" }
                ]
            },
            {
                title: "Від дослідження до автоматизації",
                blocks: [
                    { list: [
                        "знайдений баг — кандидат на регресійний автотест (спершу відтворити, потім автоматизувати);",
                        "повторювані перевірки з сесій варто автоматизувати, щоб звільнити час на нове дослідження;",
                        "`npx playwright codegen` допомагає швидко записати кроки знайденого сценарію як чернетку тесту;",
                        "метрики exploratory — не «кількість кліків», а знайдені ризики, питання й покриті charters;",
                        "автоматизація не замінює дослідження: скрипт не помітить «дивного»."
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
                question: "Чим exploratory testing відрізняється від ad hoc «тицяння»?",
                options: [
                    { text: "Нічим, це синоніми", why: "Exploratory має структуру." },
                    { text: "Exploratory завжди автоматизоване", why: "Ні, це переважно ручна інтелектуальна робота." },
                    { text: "Має мету (charter), таймбокс і нотатки; наступні кроки базуються на тому, що дізнався", why: "Так: керована розвідка." },
                    { text: "Ad hoc проводять лише розробники", why: "Не залежить від ролі." }
                ],
                answer: 2,
                explanation: ["Структура не обмежує свободу дій — вона робить результат відтворюваним і звітним."],
                refs: [R.bach]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Charter",
                question: "Який charter найкращий?",
                options: [
                    { text: "Explore оформлення замовлення with промокодами й повільною мережею to discover помилки в розрахунку суми", why: "Так: ціль, ресурси, що шукаємо." },
                    { text: "Протестувати весь застосунок", why: "Без фокусу." },
                    { text: "Натиснути кнопку «Оплатити» і перевірити, що з'явився текст «Дякуємо»", why: "Це тест-кейс, а не дослідження." },
                    { text: "Знайти 10 багів", why: "Кількість багів — не мета дослідження." }
                ],
                answer: 0,
                explanation: ["Шаблон: Explore <ціль> with <ресурси> to discover <інформація>."],
                refs: [R.hendrickson]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Сесії",
                question: "Яка типова тривалість сесії в SBTM?",
                options: [
                    { text: "5 хвилин", why: "Замало, щоб заглибитися." },
                    { text: "Цілий тиждень", why: "Це вже не сесія." },
                    { text: "Скільки вийде, без рамок", why: "Таймбокс — ключова частина методу." },
                    { text: "Близько 60–120 хвилин без відволікань", why: "Так." }
                ],
                answer: 3,
                explanation: ["Короткі, середні й довгі сесії — близько 60, 90 і 120 хвилин."],
                refs: [R.sbtm]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Евристики",
                question: "Тестувальник оновлює сторінку посеред оплати, тисне «Назад» і вимикає мережу. Яку евристику застосовано?",
                options: [
                    { text: "CRUD", why: "CRUD — про операції з даними." },
                    { text: "Переривання (interruptions)", why: "Так: перервати дію на півдорозі." },
                    { text: "Goldilocks", why: "Це про значення: замало, забагато, саме так." },
                    { text: "Тур туриста", why: "Це огляд усіх екранів." }
                ],
                answer: 1,
                explanation: ["Переривання ловлять подвійні списання, втрачений стан і «завислі» замовлення."],
                refs: [R.cheatsheet]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Нотатки",
                question: "Що варто записувати під час сесії?",
                options: [
                    { text: "Лише знайдені баги", why: "Питання, ризики й ідеї теж цінні." },
                    { text: "Нічого: головне — встигнути більше натиснути", why: "Без нотаток результат неможливо відтворити й передати." },
                    { text: "Кроки, дані, час, баги, питання, ризики й ідеї наступних charters", why: "Так." },
                    { text: "Лише кількість відкритих екранів", why: "Не корисна метрика." }
                ],
                answer: 2,
                explanation: ["Мітки `BUG`, `Q`, `RISK`, `IDEA` роблять нотатки швидкими для розбору."],
                refs: [R.sbtm]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Сесії",
                question: "Що таке debrief у SBTM?",
                options: [
                    { text: "Коротка розмова після сесії: що знайшли, що не встигли, які ризики й наступні charters", why: "Так." },
                    { text: "Брифінг перед релізом для клієнта", why: "Ні." },
                    { text: "Видалення нотаток після сесії", why: "Ні." },
                    { text: "Автоматичний звіт CI", why: "Ні, це розмова людей." }
                ],
                answer: 0,
                explanation: ["Debrief перетворює індивідуальну сесію на знання команди."],
                refs: [R.sbtm]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Евристики",
                question: "Що означає «D» у SFDIPOT?",
                options: [
                    { text: "Design", why: "Ні." },
                    { text: "Debug", why: "Ні." },
                    { text: "Deploy", why: "Ні." },
                    { text: "Data — які дані продукт приймає, зберігає й видає", why: "Так: Structure, Function, Data, Interfaces, Platform, Operations, Time." }
                ],
                answer: 3,
                explanation: ["SFDIPOT нагадує, які аспекти продукту ще не досліджено."],
                refs: [R.htsm]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Коли застосовувати",
                question: "Коли exploratory testing дає найбільше?",
                options: [
                    { text: "Для щоденної перевірки одних і тих самих сценаріїв", why: "Це краще автоматизувати." },
                    { text: "Нова фіча з неповними вимогами, де ризики ще невідомі", why: "Так: тут треба вчитися й одразу тестувати." },
                    { text: "Для навантажувального тестування", why: "Потрібні інструменти й вимірні цілі." },
                    { text: "Лише після релізу", why: "Корисне на будь-якому етапі." }
                ],
                answer: 1,
                explanation: ["Результат сесій часто стає основою для тест-кейсів і автотестів."],
                refs: [R.fowler]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Інструменти",
                scenario: "Під час сесії кнопка «Зберегти» нічого не показує, але й помилки на екрані немає.",
                question: "Що перевірити першим?",
                options: [
                    { text: "DevTools: Network (статус запиту) і Console (помилки JS)", why: "Так: UI міг проковтнути помилку." },
                    { text: "Перевстановити браузер", why: "Передчасно." },
                    { text: "Одразу закрити сесію", why: "Це цікава знахідка, її треба дослідити." },
                    { text: "Написати автотест", why: "Спершу треба зрозуміти, що відбувається." }
                ],
                answer: 0,
                explanation: ["Відкриті DevTools — стандарт для сесії: багато багів видно лише там."],
                refs: [R.devtools]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "Евристики",
                question: "Поле «Кількість»: тестувальник пробує 0, 1, 99999, -1 і порожнє значення. Що це за евристика?",
                options: [
                    { text: "Переривання", why: "Тут не перериваємо дію." },
                    { text: "Тур «нічна зміна»", why: "Це про фонові процеси." },
                    { text: "Межі й Goldilocks: замало, забагато, саме так", why: "Так." },
                    { text: "Конкурентність", why: "Тут один користувач." }
                ],
                answer: 2,
                explanation: ["Ця евристика близька до технік граничних значень і класів еквівалентності."],
                refs: [R.cheatsheet]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Від дослідження до автоматизації",
                question: "Під час сесії знайдено баг з подвійним застосуванням промокоду. Що далі?",
                options: [
                    { text: "Нічого: баг уже відомий", why: "Без регресійного тесту він може повернутися." },
                    { text: "Видалити нотатки", why: "Ні." },
                    { text: "Лише усно сказати розробнику", why: "Без репорту баг загубиться." },
                    { text: "Баг-репорт з кроками й доказами, а після фіксу — регресійний автотест на цей сценарій", why: "Так." }
                ],
                answer: 3,
                explanation: ["Exploratory знаходить, автоматизація закріплює."],
                refs: [R.fowler]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Сесії",
                question: "Тестувальник 70% часу сесії налаштовував стенд і дані. Що це показує?",
                options: [
                    { text: "Що тестувальник повільний", why: "Проблема не в людині." },
                    { text: "Перешкоди процесу: середовище чи тестові дані треба покращити", why: "Так: розбивка часу в SBTM саме для цього." },
                    { text: "Що сесії не потрібні", why: "Ні." },
                    { text: "Що треба подовжити сесію", why: "Це не прибере перешкоду." }
                ],
                answer: 1,
                explanation: ["Розбивка часу — сигнал для менеджменту, куди інвестувати."],
                refs: [R.sbtm]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Евристики",
                question: "Двоє користувачів одночасно редагують одне замовлення у двох вкладках. Що досліджуємо?",
                options: [
                    { text: "Конкурентність: хто «виграє», чи не губляться зміни", why: "Так." },
                    { text: "Доступність", why: "Інша характеристика." },
                    { text: "Локалізацію", why: "Ні." },
                    { text: "Продуктивність", why: "Не основна мета." }
                ],
                answer: 0,
                explanation: ["Гонки станів важко знайти скриптами — дослідження тут дуже корисне."],
                refs: [R.cheatsheet]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Від дослідження до автоматизації",
                question: "Як швидко зафіксувати кроки знайденого сценарію як чернетку Playwright-тесту?",
                options: [
                    { text: "`npx playwright show-report`", why: "Це перегляд звіту." },
                    { text: "`npx playwright install`", why: "Встановлює браузери." },
                    { text: "`npx playwright test --ui`", why: "Запускає наявні тести." },
                    { text: "`npx playwright codegen <url>` — записує дії й генерує код", why: "Так; потім код треба почистити." }
                ],
                answer: 3,
                explanation: ["Codegen дає чернетку; локатори й перевірки варто переглянути."],
                refs: [R.codegen]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Charter", lang: "text",
                context: "Шаблон charter: «Explore <ціль> with <ресурси> to … <що хочемо дізнатися>».",
                task: "Яке слово пропущено?",
                accept: ["discover", "to discover"],
                hint: "Відкрити, виявити.",
                explanation: ["Explore … with … to discover …"],
                refs: [R.hendrickson]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Сесії", lang: "text",
                context: "Метод організації exploratory-роботи сесіями з charter і таймбоксом.",
                task: "Абревіатура?",
                accept: ["sbtm", "session-based test management", "session based test management"],
                hint: "Session-Based …",
                explanation: ["Автори — Джонатан і Джеймс Бах."],
                refs: [R.sbtm]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Сесії", lang: "text",
                context: "Розмова після сесії: що знайшли, що лишилося, що далі.",
                task: "Як вона називається (англійською)?",
                accept: ["debrief", "debriefing"],
                hint: "de…",
                explanation: ["Зазвичай 10–15 хвилин."],
                refs: [R.sbtm]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Сесії", lang: "text",
                context: "Фіксоване обмеження часу на сесію, після якого зупиняємося й підсумовуємо.",
                task: "Як воно називається (англійською)?",
                accept: ["timebox", "time box", "time-box", "timeboxing"],
                hint: "Коробка часу.",
                explanation: ["Тримає фокус і робить роботу планованою."],
                refs: [R.sbtm]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Евристики", lang: "text",
                context: "Евристика Баха про аспекти продукту: Structure, Function, Data, Interfaces, Platform, Operations, Time.",
                task: "Абревіатура?",
                accept: ["sfdipot", "sfdpot"],
                hint: "Перші літери.",
                explanation: ["Ранні версії обходилися без Interfaces — SFDPOT."],
                refs: [R.htsm]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Евристики", lang: "list",
                context: "Чотири базові операції з даними для евристики CRUD.",
                task: "Перелічи англійською через кому.",
                accept: ["create, read, update, delete"],
                hint: "C-R-U-D.",
                explanation: ["Пробуй і нестандартний порядок: видалити, а потім змінити."],
                refs: [R.cheatsheet]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Нотатки", lang: "text",
                context: "У нотатках сесії мітка для того, що треба з'ясувати в команди: «чи має промокод пережити перезавантаження?».",
                task: "Яку мітку поставити?",
                accept: ["q", "question", "питання"],
                mistakes: [{ match: "^bug$", example: "BUG", say: "Невідомо, чи це баг: поведінка не визначена — це питання." }],
                hint: "Не баг, а…",
                explanation: ["Питання часто важливіші за баги: вони виявляють прогалини у вимогах."],
                refs: [R.sbtm]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Евристики", lang: "text",
                context: "Евристика значень «замало, забагато, саме так», як у казці про трьох ведмедів.",
                task: "Назва евристики?",
                accept: ["goldilocks", "златовласка"],
                hint: "Дівчинка з казки.",
                explanation: ["Порожнє, один символ, максимум, понад максимум."],
                refs: [R.cheatsheet]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Від дослідження до автоматизації", lang: "bash",
                context: "Запиши дії в браузері як чернетку тесту.",
                task: "Допиши команду.",
                code: "npx playwright {{blank}} https://shop.example.com",
                accept: ["codegen"],
                hint: "Генератор коду.",
                explanation: ["Відкриває браузер і Inspector, що генерує код."],
                refs: [R.codegen]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Charter", lang: "text",
                context: "Короткий опис місії exploratory-сесії: ціль, ресурси, що шукаємо.",
                task: "Як він називається (англійською)?",
                accept: ["charter", "test charter"],
                hint: "Статут, хартія.",
                explanation: ["Charter — одне-два речення, а не сценарій."],
                refs: [R.hendrickson]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Інструменти", lang: "text",
                context: "Файл з усіма мережевими запитами сесії, який можна прикласти до баг-репорту.",
                task: "Формат файлу?",
                accept: ["har", ".har", "http archive"],
                hint: "HTTP Archive.",
                explanation: ["Зберігається з панелі Network у DevTools."],
                refs: [R.devtools]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Евристики", lang: "text",
                context: "Тур, що проходить ключові для бізнесу сценарії: оплату, підписку, повернення коштів.",
                task: "Як він називається (англійською, одне слово)?",
                accept: ["money", "money tour"],
                hint: "Те, що рахують.",
                explanation: ["Тури — метафори, що підказують фокус сесії."],
                refs: [R.cheatsheet]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Charter", lang: "text",
                context: "Список charters на спринт. Один з них — не charter.",
                code: [
                    "Charters на спринт 14:",
                    "- Explore пошук with фільтрами й спецсимволами to discover некоректні результати;",
                    "- Explore оплату with відмовами банку to discover втрачені замовлення;",
                    "- Натиснути «Профіль», ввести ім'я «Іван», натиснути «Зберегти», перевірити текст «Збережено»;",
                    "- Explore імпорт CSV with великими файлами to discover проблеми продуктивності."
                ].join("\n"),
                bug: 4,
                fix: "- Explore профіль with довгими й нелатинськими іменами to discover проблеми збереження й відображення;",
                notes: { 2: "Ціль, ресурси, мета.", 3: "Фокус на ризику.", 5: "Нефункціональний ризик." },
                hint: "Чим charter відрізняється від тест-кейсу?",
                explanation: ["Покрокові дії з очікуваним результатом — це скриптовий тест-кейс."],
                refs: [R.hendrickson]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Сесії", lang: "text",
                context: "Правила exploratory-сесій у команді. Один пункт руйнує метод.",
                code: [
                    "Правила exploratory-сесій:",
                    "- у кожної сесії є charter;",
                    "- таймбокс 90 хвилин, без зустрічей і чатів;",
                    "- нотатки не ведемо, щоб не витрачати час;",
                    "- після сесії — debrief на 15 хвилин."
                ].join("\n"),
                bug: 4,
                fix: "- нотатки ведемо з мітками BUG, Q, RISK, IDEA;",
                notes: { 2: "Фокус.", 3: "Таймбокс.", 5: "Обмін знаннями." },
                hint: "На чому базуватиметься debrief?",
                explanation: ["Без нотаток не буде ні звіту, ні відтворюваних баг-репортів."],
                refs: [R.sbtm]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Нотатки", lang: "text",
                context: "Нотатки сесії. Один запис неможливо відтворити.",
                code: [
                    "Charter: Explore кошик with промокодами to discover помилки суми",
                    "10:05 NOTE user qa+1@example.com, 2 товари, сума 1500",
                    "10:12 BUG SALE10 застосовано двічі після «Назад» і «Застосувати»",
                    "10:20 BUG щось дивне із сумою",
                    "10:31 RISK поле кількості приймає 99999"
                ].join("\n"),
                bug: 4,
                fix: "10:20 BUG сума 1350 → 1215 після зміни кількості з 2 на 3 при активному SALE10",
                notes: { 1: "Мета сесії.", 2: "Дані зафіксовано.", 3: "Кроки зрозумілі.", 5: "Ризик з конкретним значенням." },
                hint: "Що з цього запису зрозуміє розробник?",
                explanation: ["Запис має містити дані, дію й фактичний результат."],
                refs: [R.sbtm]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Метрики", lang: "text",
                context: "Звіт про exploratory-тестування для менеджера. Одна метрика нічого не каже про якість.",
                code: [
                    "Exploratory-тестування, реліз 3.2:",
                    "- покрито 8 з 10 запланованих charters;",
                    "- знайдено 6 багів, 2 з них Critical;",
                    "- зроблено 4312 кліків за тиждень;",
                    "- відкрито 3 питання до PO щодо промокодів."
                ].join("\n"),
                bug: 4,
                fix: "- виявлено 2 ризики, що потребують окремих сесій (оплата частинами, імпорт CSV);",
                notes: { 2: "Покриття charters.", 3: "Результат з пріоритетом.", 5: "Прогалини у вимогах." },
                hint: "Чи кажуть кліки щось про якість продукту?",
                explanation: ["Цінність дослідження — знайдена інформація: баги, ризики, питання, покриття."],
                refs: [R.sbtm]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Від дослідження до автоматизації", lang: "ts",
                prompt: "Перетвори знахідку сесії «SALE10 застосовується двічі після Назад» на регресійний тест.",
                code: [
                    "test('promo', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  await page.getByLabel('Промокод').fill('SALE10');",
                    "  await page.getByRole('button', { name: 'Застосувати' }).click();",
                    "  await page.waitForTimeout(2000);",
                    "  await expect(page.getByTestId('total')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Немає кроку «Назад» і повторного застосування — баг не відтворено", real: true, why: "Тест має повторити кроки знахідки." },
                    { text: "Перевіряється лише видимість суми, а не її значення", real: true, why: "`toHaveText` з очікуваною сумою." },
                    { text: "`waitForTimeout` замість очікування стану", real: true, why: "Web-first assertions самі чекають." },
                    { text: "Тести на баги з exploratory не можна автоматизувати", real: false, why: "Саме їх і варто автоматизувати." }
                ],
                explanation: ["Хороший регресійний тест падає на версії з багом."],
                refs: [R.fowler]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Від дослідження до автоматизації", lang: "ts",
                prompt: "Згенеровано codegen'ом із exploratory-сесії. Зроби з цього тест.",
                code: [
                    "test('test', async ({ page }) => {",
                    "  await page.goto('https://staging.shop.example.com/');",
                    "  await page.locator('div:nth-child(3) > .card > button').click();",
                    "  await page.locator('#root > div > header > a:nth-child(4)').click();",
                    "  await page.getByRole('button', { name: 'Оформити' }).click();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Немає жодної перевірки — тест нічого не стверджує", real: true, why: "Додати `expect` на очікуваний результат." },
                    { text: "Крихкі CSS-локатори зі структурою DOM", real: true, why: "Ролі, тексти, test id." },
                    { text: "Хардкод staging-URL замість `baseURL`", real: true, why: "`page.goto('/')` з `baseURL` у config." },
                    { text: "Назва `test` нічого не каже", real: true, why: "Назва має описувати сценарій." },
                    { text: "Код, згенерований codegen, не можна редагувати", real: false, why: "Це чернетка — її саме треба чистити." }
                ],
                explanation: ["Codegen прискорює старт, але не замінює дизайн тесту."],
                refs: [R.codegen]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Евристики", lang: "ts",
                prompt: "Напиши тести на граничні значення поля «Кількість» (1–99).",
                code: [
                    "for (const qty of ['1', '50', '99']) {",
                    "  test(`quantity ${qty}`, async ({ page }) => {",
                    "    await page.goto('/product/1');",
                    "    await page.getByLabel('Кількість').fill(qty);",
                    "    await expect(page.getByText('Некоректна кількість')).toBeHidden();",
                    "  });",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Немає значень за межами: 0, 100, -1, порожнє", real: true, why: "Межі — це обидві сторони кордону." },
                    { text: "Немає нецифрових значень: `abc`, `1.5`, пробіли", real: true, why: "Goldilocks і спецсимволи." },
                    { text: "`toBeHidden` не можна використовувати для перевірки тексту помилки", real: false, why: "Можна: перевіряє, що помилки немає." },
                    { text: "Параметризація через цикл заборонена", real: false, why: "Дозволена." }
                ],
                explanation: ["AI часто тестує лише «щасливі» значення."],
                refs: [R.cheatsheet]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Евристики", lang: "ts",
                prompt: "Перевір, що повторний клік на «Оплатити» не створює двох замовлень.",
                code: [
                    "test('double pay click', async ({ page }) => {",
                    "  await page.goto('/checkout');",
                    "  const pay = page.getByRole('button', { name: 'Оплатити' });",
                    "  await pay.click();",
                    "  await expect(page.getByText('Дякуємо')).toBeVisible();",
                    "  await pay.click();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Другий клік після переходу на «Дякуємо» — кнопки вже немає, подвійний клік не відтворено", real: true, why: "`dblclick()` або два кліки без очікування між ними." },
                    { text: "Не перевіряється кількість створених замовлень", real: true, why: "Перевірити через API чи сторінку замовлень, що замовлення одне." },
                    { text: "`getByRole` не працює з кнопками", real: false, why: "Працює." },
                    { text: "Тест не може мати два кліки", real: false, why: "Може." }
                ],
                explanation: ["Евристика переривань і подвійних дій: перевіряй наслідки, а не лише UI."],
                refs: [R.cheatsheet]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Інструменти", lang: "ts",
                prompt: "Під час сесії «Зберегти» мовчки не працювало. Додай у тест перевірку помилок у консолі.",
                code: [
                    "test('profile save has no console errors', async ({ page }) => {",
                    "  await page.goto('/profile');",
                    "  await page.getByRole('button', { name: 'Зберегти' }).click();",
                    "  const errors = [];",
                    "  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });",
                    "  expect(errors).toEqual([]);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Слухач підписано після кліку — помилки під час збереження не потраплять у масив", real: true, why: "`page.on` до дії." },
                    { text: "Немає перевірки відповіді запиту збереження (статус)", real: true, why: "`waitForResponse` і перевірка `ok()`." },
                    { text: "`msg.type()` не існує", real: false, why: "Існує: повертає `log`, `error` тощо." },
                    { text: "Консоль браузера недоступна в Playwright", real: false, why: "Доступна через подію `console`." }
                ],
                explanation: ["Підписка на події — завжди до дії, що їх викликає."],
                refs: [R.devtools]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Сесії",
                task: "Розстав кроки exploratory-сесії.",
                steps: [
                    "обрати charter за ризиками",
                    "підготувати дані, стенд і DevTools",
                    "дослідити в таймбоксі, ведучи нотатки",
                    "оформити баг-репорти й питання",
                    "провести debrief і записати наступні charters"
                ],
                hint: "Мета → підготовка → сесія → оформлення → підсумок.",
                explanation: ["Підготовка — частина сесії, але її час варто рахувати окремо."],
                refs: [R.sbtm]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Від дослідження до автоматизації",
                task: "Розстав кроки від знахідки сесії до регресійного тесту.",
                steps: [
                    "зафіксувати кроки й дані в нотатках",
                    "стабільно відтворити баг",
                    "оформити баг-репорт з доказами",
                    "після фіксу зробити retest",
                    "додати регресійний автотест на сценарій"
                ],
                hint: "Нотатка → відтворення → репорт → retest → автотест.",
                explanation: ["Автотест має падати на версії з багом — це варто перевірити."],
                refs: [R.fowler]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Основи",
                front: "Що таке exploratory testing?",
                back: ["Одночасне навчання, дизайн тестів і виконання. Має мету (charter), таймбокс і нотатки — на відміну від ad hoc."],
                keyPoints: ["навчання + дизайн + виконання", "charter", "таймбокс", "не ad hoc"],
                refs: [R.bach]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Charter",
                front: "Шаблон charter.",
                back: ["Explore <ціль> with <ресурси> to discover <інформація>. Не занадто широкий і не покроковий тест-кейс."],
                keyPoints: ["explore", "with", "to discover", "не тест-кейс"],
                refs: [R.hendrickson]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Сесії",
                front: "Що таке SBTM?",
                back: ["Session-Based Test Management: сесії з charter і таймбоксом 60–120 хв, звіт сесії, розбивка часу, debrief."],
                keyPoints: ["charter", "таймбокс", "звіт", "debrief"],
                refs: [R.sbtm]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Сесії",
                front: "Що в звіті сесії?",
                back: ["Charter, час, що покрито, баги, питання, ризики, ідеї наступних charters, розбивка часу (тестування / баги / налаштування)."],
                keyPoints: ["баги", "питання", "ризики", "розбивка часу"],
                refs: [R.sbtm]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Евристики",
                front: "SFDIPOT.",
                back: ["Structure, Function, Data, Interfaces, Platform, Operations, Time — аспекти продукту для дослідження."],
                keyPoints: ["structure", "function", "data", "interfaces", "platform", "operations", "time"],
                refs: [R.htsm]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Евристики",
                front: "Корисні евристики для сесії.",
                back: ["CRUD, межі й Goldilocks, переривання (оновлення, назад, мережа), подвійні дії, конкурентність (дві вкладки), тури."],
                keyPoints: ["CRUD", "межі", "переривання", "конкурентність"],
                refs: [R.cheatsheet]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Нотатки",
                front: "Як вести нотатки сесії?",
                back: ["Час, кроки, дані, мітки BUG / Q / RISK / IDEA / NOTE; докази: скриншоти, відео, HAR; оформити одразу після сесії."],
                keyPoints: ["мітки", "дані", "докази", "одразу"],
                refs: [R.sbtm]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Коли застосовувати",
                front: "Коли exploratory найкорисніше?",
                back: ["Нові фічі з неповними вимогами, складні взаємодії, ризикові зони, після великих змін. Повторюване — автоматизувати."],
                keyPoints: ["нові фічі", "ризики", "повторюване — автоматизувати"],
                refs: [R.fowler]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Від дослідження до автоматизації",
                front: "Як exploratory живить автоматизацію?",
                back: ["Знайдені баги → регресійні автотести; повторювані перевірки → автоматизація; codegen — чернетка кроків. Автотести звільняють час на нове дослідження."],
                keyPoints: ["баг → автотест", "codegen", "звільнити час"],
                refs: [R.codegen]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Метрики",
                front: "Як вимірювати exploratory?",
                back: ["Покриті charters, знайдені баги з пріоритетом, ризики й питання, розбивка часу. Не кліки й не години."],
                keyPoints: ["charters", "баги", "ризики й питання", "не кліки"],
                refs: [R.sbtm]
            }
        ]
    });
})();
