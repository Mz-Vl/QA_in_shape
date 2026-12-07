/**
 * Topic: levels and types of testing — unit/integration/system/acceptance, functional vs
 * non-functional, smoke/sanity/regression/retest, static vs dynamic, black/white/grey box,
 * verification vs validation, the seven testing principles, SDLC and STLC.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const R = {
        istqb: { title: "ISTQB: Certified Tester Foundation Level syllabus", url: "https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/" },
        glossary: { title: "ISTQB Glossary", url: "https://glossary.istqb.org/" },
        pyramid: { title: "Martin Fowler: The Practical Test Pyramid", url: "https://martinfowler.com/articles/practical-test-pyramid.html" },
        unitTest: { title: "Martin Fowler: Unit Test", url: "https://martinfowler.com/bliki/UnitTest.html" },
        integration: { title: "Martin Fowler: Integration Test", url: "https://martinfowler.com/bliki/IntegrationTest.html" },
        iso25010: { title: "ISO/IEC 25010: product quality model", url: "https://iso25000.com/index.php/en/iso-25000-standards/iso-25010" },
        shiftLeft: { title: "Atlassian: Shift-left testing", url: "https://www.atlassian.com/continuous-delivery/software-testing/shift-left-testing" },
        pwApi: { title: "Playwright: API testing", url: "https://playwright.dev/docs/api-testing" },
        pwAnnotations: { title: "Playwright: Annotations (tags)", url: "https://playwright.dev/docs/test-annotations" }
    };

    QS.registerTopic({
        id: "testing-basics",
        sources: [R.istqb, R.glossary, R.pyramid, R.iso25010],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Будівництво будинку: спершу перевіряють кожну цеглину (unit), потім — чи тримається стіна (integration), далі — чи можна жити в усьому будинку (system), і нарешті господар каже «так, це те, що я хотів» (acceptance).",
            qa: "знаючи рівні й види тестування, ти розумієш, де шукати баг і яку перевірку запропонувати, а з командою говориш однією мовою."
        },
        intro: [
            {
                title: "Рівні тестування",
                blocks: [
                    { list: [
                        "**unit (component)** — одна функція чи клас ізольовано; мілісекунди; пише здебільшого розробник;",
                        "**integration** — взаємодія частин: сервіс + база, два сервіси, модуль + зовнішній API;",
                        "**system** — уся система цілком у середовищі, близькому до продакшену; сюди належать E2E;",
                        "**acceptance** — чи відповідає система потребам бізнесу й користувача: UAT, alpha/beta, приймання за критеріями;",
                        "що нижче рівень — то тест швидший, дешевший і точніше вказує на причину; що вищий — то ближчий до реального користувача."
                    ] }
                ]
            },
            {
                title: "Функціональне й нефункціональне",
                blocks: [
                    { list: [
                        "**функціональне** — *що* система робить: вимоги, бізнес-правила, сценарії;",
                        "**нефункціональне** — *як добре*: продуктивність, навантаження, безпека, зручність, доступність, сумісність, надійність;",
                        "модель якості ISO 25010 — зручний чекліст нефункціональних характеристик;",
                        "нефункціональні вимоги теж мають бути вимірними: не «швидко», а «p95 відповіді < 300 мс при 200 RPS»."
                    ] }
                ]
            },
            {
                title: "Smoke, sanity, regression, retest",
                blocks: [
                    { simple: "Smoke — увімкнути новий прилад і переконатися, що не пішов дим. Sanity — перевірити, що саме відремонтована кнопка працює. Regression — що інші кнопки теж не зламались." },
                    { list: [
                        "**smoke** — швидка широка перевірка, що збірка взагалі придатна до тестування: відкривається, логін, ключовий сценарій;",
                        "**sanity** — вузька перевірка конкретної зміни чи фіксу, «чи має сенс тестувати далі»;",
                        "**retest (confirmation)** — повторити саме той тест, що знайшов баг, після фіксу;",
                        "**regression** — переконатися, що зміна не зламала того, що вже працювало;",
                        "у Playwright такі набори часто розмічають тегами: `test('...', { tag: '@smoke' }, ...)` і запускають `--grep @smoke`."
                    ] }
                ]
            },
            {
                title: "Статичне й динамічне; black, white, grey box",
                blocks: [
                    { simple: "Black box — тестуєш автомобіль як водій: педалі, кермо, результат. White box — як механік з відкритим капотом. Grey box — водій, який знає, де двигун, і зазирає туди, коли щось стукає." },
                    { list: [
                        "**статичне** — без запуску коду: рев'ю вимог і коду, лінтери, типізація; знаходить дефекти найдешевше;",
                        "**динамічне** — з виконанням: усі тести, що щось запускають;",
                        "**black box** — за специфікацією, без знання коду: класи еквівалентності, граничні значення, таблиці рішень;",
                        "**white box** — на основі коду: покриття гілок і операторів;",
                        "**grey box** — частково знаємо нутрощі: схему БД, API, логи — і використовуємо це в тестах."
                    ] }
                ]
            },
            {
                title: "Verification, validation і принципи",
                blocks: [
                    { simple: "Verification — «чи збудували правильно?» (за кресленням). Validation — «чи збудували те, що треба?» (чи зручно в цьому жити). Будинок може точно відповідати кресленню і все одно мати спальню без вікон." },
                    { list: [
                        "**verification** — «чи правильно ми будуємо продукт?» — відповідність специфікації;",
                        "**validation** — «чи той продукт ми будуємо?» — відповідність реальним потребам;",
                        "сім принципів ISTQB: тестування показує наявність дефектів, а не їх відсутність; вичерпне тестування неможливе; раннє тестування економить; дефекти скупчуються; пестицидний парадокс; тестування залежить від контексту; хибна ідея «немає багів — значить корисно»."
                    ] }
                ]
            },
            {
                title: "SDLC і STLC",
                blocks: [
                    { list: [
                        "**SDLC** — життєвий цикл розробки: вимоги → дизайн → розробка → тестування → реліз → підтримка (у waterfall послідовно, в Agile — короткими ітераціями);",
                        "**STLC** — цикл тестування: аналіз вимог → планування → дизайн тестів → підготовка середовища → виконання → завершення (звіт, ретро);",
                        "**entry criteria** — коли можна починати (збірка на стенді, smoke пройшов); **exit criteria** — коли можна завершувати (критичних багів немає, ключові сценарії пройдено);",
                        "**shift-left** — тестувати раніше: рев'ю вимог, тести разом з кодом у PR; **shift-right** — спостерігати в продакшені: моніторинг, feature flags, canary."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Рівні",
                question: "Перевіряємо, що сервіс замовлень правильно записує замовлення в реальну базу даних. Який це рівень?",
                options: [
                    { text: "Unit", why: "Unit ізольований від бази." },
                    { text: "Integration", why: "Так: взаємодія сервісу з базою." },
                    { text: "Acceptance", why: "Acceptance — про потреби бізнесу, а не про стик сервісу з БД." },
                    { text: "Static", why: "Статичне тестування нічого не запускає." }
                ],
                answer: 1,
                explanation: ["Integration-тести ловлять помилки на стиках: маппінг полів, транзакції, формати."],
                refs: [R.integration]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Види",
                question: "Що з переліченого — нефункціональна вимога?",
                options: [
                    { text: "Користувач може скасувати замовлення до відправки", why: "Це функція системи." },
                    { text: "Знижка 10% на замовлення від 1000 грн", why: "Бізнес-правило — функціональне." },
                    { text: "Сторінка каталогу відкривається за 2 секунди при 500 одночасних користувачах", why: "Так: продуктивність — як добре, а не що." },
                    { text: "Після оплати надсилається лист", why: "Функціональне." }
                ],
                answer: 2,
                explanation: ["Хороша нефункціональна вимога має число й умови вимірювання."],
                refs: [R.iso25010]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Smoke і sanity",
                question: "На стенд викотили нову збірку. Що запускаємо першим?",
                options: [
                    { text: "Повний регрес на 6 годин", why: "Якщо збірка не відкривається, 6 годин витрачено даремно." },
                    { text: "Навантажувальне тестування", why: "Спершу треба знати, що система взагалі працює." },
                    { text: "Exploratory-сесію по новій фічі", why: "Це після перевірки придатності збірки." },
                    { text: "Smoke: відкривається, логін, ключовий сценарій", why: "Так: швидко відсіяти непридатну збірку." }
                ],
                answer: 3,
                explanation: ["Smoke — entry criteria для подальшого тестування."],
                refs: [R.glossary]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Retest і regression",
                question: "Розробник полагодив баг з промокодом. Чим retest відрізняється від regression?",
                options: [
                    { text: "Retest — повторити тест, що знайшов баг; regression — перевірити, що фікс не зламав інше", why: "Так." },
                    { text: "Це синоніми", why: "Мета різна." },
                    { text: "Retest автоматичний, regression ручний", why: "Обидва можуть бути будь-якими." },
                    { text: "Regression роблять лише перед релізом", why: "Регресійні перевірки йдуть і на кожен PR." }
                ],
                answer: 0,
                explanation: ["Після фіксу — спершу retest, потім регрес навколо зміненого місця."],
                refs: [R.glossary]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Verification і validation",
                scenario: "Фічу зроблено точно за специфікацією, але користувачі нею не користуються: вона не розв'язує їхньої проблеми.",
                question: "Що тут провалилося?",
                options: [
                    { text: "Verification", why: "Специфікацію виконано — verification пройдено." },
                    { text: "Validation", why: "Так: побудували не той продукт." },
                    { text: "Unit-тести", why: "Вони перевіряють код, а не потреби." },
                    { text: "Smoke", why: "Smoke про придатність збірки." }
                ],
                answer: 1,
                explanation: ["Validation починається ще з рев'ю вимог: питання «а навіщо це користувачу?»."],
                refs: [R.glossary]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Статичне тестування",
                question: "Що з переліченого — статичне тестування?",
                options: [
                    { text: "Запуск E2E-тестів", why: "Динамічне: код виконується." },
                    { text: "Навантажувальний тест", why: "Динамічне." },
                    { text: "Рев'ю вимог і `tsc --noEmit`", why: "Так: без запуску продукту." },
                    { text: "Exploratory-сесія", why: "Динамічне: працюємо з запущеною системою." }
                ],
                answer: 2,
                explanation: ["Дефект у вимогах, знайдений на рев'ю, — найдешевший дефект."],
                refs: [R.istqb]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Принципи",
                question: "Команда роками ганяє ті самі 300 тестів, вони зелені, а користувачі знаходять баги. Який це принцип?",
                options: [
                    { text: "Скупчення дефектів", why: "Про те, що баги концентруються в кількох модулях." },
                    { text: "Раннє тестування", why: "Про економію від тестування на ранніх етапах." },
                    { text: "Тестування залежить від контексту", why: "Про різні підходи для різних продуктів." },
                    { text: "Пестицидний парадокс", why: "Так: ті самі тести перестають знаходити нові баги." }
                ],
                answer: 3,
                explanation: ["Ліки — оновлювати тести, додавати нові дані й exploratory-сесії."],
                refs: [R.istqb]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Box",
                question: "Тестувальник дивиться в схему БД і логи сервісу, щоб підібрати дані для UI-тесту. Як називається підхід?",
                options: [
                    { text: "Grey box", why: "Так: часткове знання нутрощів." },
                    { text: "Black box", why: "Black box — лише специфікація." },
                    { text: "White box", why: "White box — тести від коду, покриття гілок." },
                    { text: "Static", why: "Тест запускається — це динамічне." }
                ],
                answer: 0,
                explanation: ["Більшість автоматизаторів працюють саме так."],
                refs: [R.glossary]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Рівні",
                question: "Перевірку правила «знижка 10% від 1000 грн» на 20 комбінаціях сум найкраще робити…",
                options: [
                    { text: "E2E-тестами через UI, по тесту на суму", why: "Повільно й крихко; UI тут не потрібен." },
                    { text: "Лише вручну перед релізом", why: "Дорого й нерегулярно." },
                    { text: "На unit або API рівні, а в E2E лишити один наскрізний сценарій", why: "Так: логіка — нижче, сценарій — нагорі." },
                    { text: "Acceptance-тестами з бізнесом", why: "Бізнес погоджує правило, а не 20 комбінацій." }
                ],
                answer: 2,
                explanation: ["Тестова піраміда: багато дешевих тестів знизу, мало дорогих згори."],
                refs: [R.pyramid]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "STLC",
                question: "Що таке exit criteria?",
                options: [
                    { text: "Умови, за яких можна почати тестування", why: "Це entry criteria." },
                    { text: "Умови, за яких тестування можна завершити: критичних багів немає, ключові сценарії пройдено", why: "Так." },
                    { text: "Список тестів, які видаляють", why: "Ні." },
                    { text: "Кнопка виходу з застосунку", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Exit criteria домовляються заздалегідь, а не в день релізу."],
                refs: [R.istqb]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Shift-left",
                question: "Що з переліченого — приклад shift-left?",
                options: [
                    { text: "Canary-реліз на 5% користувачів", why: "Це shift-right." },
                    { text: "Моніторинг помилок у продакшені", why: "Shift-right." },
                    { text: "Більший регрес перед релізом", why: "Це пізній етап." },
                    { text: "QA рев'юїть вимоги й acceptance criteria до початку розробки", why: "Так: тестування зсувається раніше." }
                ],
                answer: 3,
                explanation: ["Shift-left і shift-right не конкурують: одне запобігає, інше швидко виявляє."],
                refs: [R.shiftLeft]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Рівні",
                question: "UAT (User Acceptance Testing) — це…",
                options: [
                    { text: "Перевірка бізнесом чи користувачами, що система розв'язує їхні задачі", why: "Так: acceptance-рівень." },
                    { text: "Unit-тести від розробника", why: "Інший рівень." },
                    { text: "Автоматичні E2E у CI", why: "Можуть підтримувати UAT, але UAT — про приймання людьми." },
                    { text: "Тести безпеки", why: "Нефункціональний вид, не рівень." }
                ],
                answer: 0,
                explanation: ["UAT часто йде на окремому стенді з даними, схожими на реальні."],
                refs: [R.glossary]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Принципи",
                question: "Менеджер: «Протестуйте всі комбінації полів форми реєстрації». Який принцип нагадати?",
                options: [
                    { text: "Скупчення дефектів", why: "Не про це." },
                    { text: "Вичерпне тестування неможливе — потрібні техніки тест-дизайну й пріоритети", why: "Так: класи еквівалентності, граничні значення, pairwise." },
                    { text: "Пестицидний парадокс", why: "Не про це." },
                    { text: "Хибна ідея відсутності помилок", why: "Не про обсяг тестування." }
                ],
                answer: 1,
                explanation: ["10 полів по 10 значень — 10 мільярдів комбінацій."],
                refs: [R.istqb]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Smoke і sanity",
                question: "Після хотфіксу оплати тестувальник за 10 хвилин перевіряє саме оплату й сусідні кроки. Як це назвати?",
                options: [
                    { text: "Повний регрес", why: "Регрес ширший." },
                    { text: "Smoke", why: "Smoke — широкий і поверхневий по всій збірці." },
                    { text: "Acceptance", why: "Не про приймання бізнесом." },
                    { text: "Sanity", why: "Так: вузька перевірка конкретної зміни." }
                ],
                answer: 3,
                explanation: ["Межа між smoke і sanity в командах розмита — важливо домовитися про терміни."],
                refs: [R.glossary]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Рівні", lang: "text",
                context: "Тест однієї функції `calcDiscount` без бази й мережі.",
                task: "Який це рівень?",
                accept: ["unit", "unit test", "component", "компонентний", "модульний"],
                hint: "Найнижчий рівень.",
                explanation: ["Мілісекунди й точна вказівка на причину."],
                refs: [R.unitTest]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Рівні", lang: "list",
                context: "Чотири рівні тестування ISTQB, знизу вгору.",
                task: "Перелічи через кому.",
                accept: ["unit, integration, system, acceptance", "component, integration, system, acceptance"],
                hint: "Від однієї функції до приймання бізнесом.",
                explanation: ["E2E зазвичай відносять до system-рівня."],
                refs: [R.istqb]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Smoke і sanity", lang: "ts",
                context: "Познач тест тегом швидкої перевірки придатності збірки.",
                task: "Допиши тег.",
                code: "test('user can log in', { tag: '@{{blank}}' }, async ({ page }) => {\n  await page.goto('/login');\n});",
                accept: ["smoke"],
                mistakes: [{ match: "^regression$", example: "regression", say: "Регрес — ширший набір; швидка перевірка збірки — smoke." }],
                hint: "Дим.",
                explanation: ["Запуск: `npx playwright test --grep @smoke`."],
                refs: [R.pwAnnotations]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Smoke і sanity", lang: "bash",
                context: "Запусти лише тести з тегом `@smoke`.",
                task: "Допиши прапорець.",
                code: "npx playwright test --{{blank}} @smoke",
                accept: ["grep"],
                hint: "Як утиліта пошуку.",
                explanation: ["Виключити тег — `--grep-invert`."],
                refs: [R.pwAnnotations]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Retest і regression", lang: "text",
                context: "Після фіксу повторюємо саме той тест, що знайшов баг.",
                task: "Як це називається (англійською)?",
                accept: ["retest", "retesting", "confirmation testing", "re-test"],
                mistakes: [{ match: "^regression", example: "regression", say: "Регрес — перевірка, що не зламалося інше; тут ідеться про сам баг." }],
                hint: "re…",
                explanation: ["Далі — регрес навколо зміни."],
                refs: [R.glossary]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Verification і validation", lang: "text",
                context: "«Чи той продукт ми будуємо?» — відповідність реальним потребам користувача.",
                task: "Як це називається (англійською)?",
                accept: ["validation"],
                mistakes: [{ match: "^verification$", example: "verification", say: "Verification — «чи правильно будуємо» (за специфікацією)." }],
                hint: "Не verification.",
                explanation: ["Verification — за специфікацією, validation — за потребами."],
                refs: [R.glossary]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Box", lang: "text",
                context: "Тести за специфікацією, без знання коду.",
                task: "Як називається підхід?",
                accept: ["black box", "black-box", "blackbox", "чорна скринька"],
                hint: "Колір скриньки.",
                explanation: ["Техніки: класи еквівалентності, граничні значення, таблиці рішень."],
                refs: [R.glossary]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Принципи", lang: "text",
                context: "Ті самі тести з часом перестають знаходити нові баги.",
                task: "Назва принципу?",
                accept: ["пестицидний парадокс", "pesticide paradox", "парадокс пестициду"],
                hint: "Шкідники звикають до отрути.",
                explanation: ["Тести треба переглядати й доповнювати."],
                refs: [R.istqb]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "STLC", lang: "text",
                context: "Умови, за яких можна починати тестування: збірка на стенді, smoke пройшов.",
                task: "Як вони називаються (англійською)?",
                accept: ["entry criteria", "entry criterion"],
                mistakes: [{ match: "^exit", example: "exit criteria", say: "Exit criteria — коли завершувати; тут — коли починати." }],
                hint: "Вхід.",
                explanation: ["Пара до exit criteria."],
                refs: [R.istqb]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Shift-left", lang: "text",
                context: "Моніторинг, feature flags і canary-релізи — тестування й спостереження в продакшені.",
                task: "Як називається цей зсув?",
                accept: ["shift-right", "shift right"],
                mistakes: [{ match: "^shift.?left$", example: "shift-left", say: "Shift-left — раніше в циклі; продакшен — праворуч." }],
                hint: "Протилежність shift-left.",
                explanation: ["Обидва підходи доповнюють одне одного."],
                refs: [R.shiftLeft]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Види", lang: "text",
                context: "Перевірка, як система поводиться під очікуваним і піковим навантаженням.",
                task: "Як називається вид тестування (англійською)?",
                accept: ["load testing", "load", "performance testing", "performance", "load test"],
                hint: "Навантаження.",
                explanation: ["Нефункціональне тестування з вимірними цілями (RPS, p95)."],
                refs: [R.iso25010]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Рівні", lang: "ts",
                context: "Перевір бізнес-правило знижки через API, без браузера.",
                task: "Допиши fixture для HTTP-запитів.",
                code: "test('10% discount from 1000', async ({ {{blank}} }) => {\n  const res = await request.post('/api/cart/price', { data: { total: 1000 } });\n  expect((await res.json()).toPay).toBe(900);\n});",
                accept: ["request"],
                mistakes: [{ match: "^page$", example: "page", say: "`page` відкриває браузер; для API — fixture `request`." }],
                hint: "Те, що викликається в тілі тесту.",
                explanation: ["Логіку — на API чи unit, у E2E — один наскрізний сценарій."],
                refs: [R.pwApi]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Smoke і sanity", lang: "text",
                context: "Опис smoke-набору в тест-плані. Один пункт суперечить суті smoke.",
                code: [
                    "Smoke-набір (запускається на кожну збірку):",
                    "- головна сторінка відкривається без помилок;",
                    "- логін існуючого користувача;",
                    "- усі 1200 регресійних сценаріїв по всіх модулях;",
                    "- додавання товару в кошик і перехід до оплати."
                ].join("\n"),
                bug: 4,
                fix: "- пошук товару повертає результати;",
                notes: { 2: "Базова доступність.", 3: "Ключовий сценарій.", 5: "Ключовий бізнес-сценарій." },
                hint: "Скільки має тривати smoke?",
                explanation: ["Smoke — хвилини, а не години. Повний регрес — окремий набір."],
                refs: [R.glossary]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Рівні", lang: "text",
                context: "Опис рівнів тестування в стратегії команди. Один рівень описано неправильно.",
                code: [
                    "Рівні тестування у нашому проєкті:",
                    "- unit: функції й класи ізольовано, моки для залежностей;",
                    "- integration: сервіс разом з реальною БД і чергою;",
                    "- acceptance: перевірка кожної функції окремо, без бази й мережі;",
                    "- system: E2E на стенді, близькому до продакшену."
                ].join("\n"),
                bug: 4,
                fix: "- acceptance: бізнес і PO перевіряють, що система розв'язує задачі користувачів (UAT);",
                notes: { 2: "Так і є.", 3: "Взаємодія частин.", 5: "Уся система." },
                hint: "Ізольовані функції — це який рівень?",
                explanation: ["Описано unit, а не acceptance. Acceptance — про приймання бізнесом."],
                refs: [R.istqb]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Види", lang: "text",
                context: "Нефункціональні вимоги до сервісу. Одна з них не перевірювана.",
                code: [
                    "Нефункціональні вимоги до API каталогу:",
                    "- p95 часу відповіді < 300 мс при 200 RPS;",
                    "- доступність 99.9% на місяць;",
                    "- API має працювати швидко й надійно;",
                    "- усі ендпоінти вимагають авторизації, крім /health."
                ].join("\n"),
                bug: 4,
                fix: "- помилок 5xx < 0.1% запитів під піковим навантаженням;",
                notes: { 2: "Вимірно: метрика й умови.", 3: "Вимірно.", 5: "Безпека — теж перевірювано." },
                hint: "Як написати тест на «швидко»?",
                explanation: ["Нефункціональні вимоги потребують чисел і умов, інакше їх не перевірити."],
                refs: [R.iso25010]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "STLC", lang: "text",
                context: "Exit criteria для релізу. Один пункт робить тестування нескінченним.",
                code: [
                    "Exit criteria релізу 2.4:",
                    "- усі тест-кейси пріоритету High виконано;",
                    "- відкритих багів Blocker і Critical немає;",
                    "- у продукті не лишилося жодного дефекту;",
                    "- звіт про тестування погоджено з PO."
                ].join("\n"),
                bug: 4,
                fix: "- відомі баги Major задокументовано й погоджено з PO;",
                notes: { 2: "Вимірно.", 3: "Типовий критерій.", 5: "Формальне завершення." },
                hint: "Згадай перший принцип тестування.",
                explanation: ["Тестування показує наявність дефектів, а не їх відсутність. «Жодного дефекту» не довести."],
                refs: [R.istqb]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Рівні", lang: "ts",
                prompt: "Напиши тести на валідацію email у формі реєстрації.",
                code: [
                    "for (const email of ['a@b.co', 'no-at.com', 'a@', '@b.co', 'a b@c.co', 'A@B.CO']) {",
                    "  test(`email ${email}`, async ({ page }) => {",
                    "    await page.goto('/register');",
                    "    await page.getByLabel('Email').fill(email);",
                    "    await page.getByRole('button', { name: 'Далі' }).click();",
                    "    await expect(page.getByText('Некоректний email')).toBeVisible();",
                    "  });",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Валідні адреси (`a@b.co`, `A@B.CO`) теж очікують помилку — тест хибний", real: true, why: "Потрібне очікуване значення для кожного випадку." },
                    { text: "Шість комбінацій через UI — повільно; правило валідації краще на unit/API, а в UI один-два випадки", real: true, why: "Тестова піраміда." },
                    { text: "Цикл навколо `test()` не дозволений", real: false, why: "Дозволений — стандартна параметризація." },
                    { text: "`getByLabel` не працює з полями форм", real: false, why: "Саме для полів він і є." }
                ],
                explanation: ["Питай: на якому рівні ця перевірка дешевша, і чи для кожного випадку є правильне очікування?"],
                refs: [R.pyramid]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Smoke і sanity", lang: "yaml",
                prompt: "Налаштуй CI: smoke на кожен PR, повний регрес щоночі.",
                code: [
                    "name: tests",
                    "on:",
                    "  pull_request:",
                    "  schedule:",
                    "    - cron: '0 2 * * *'",
                    "jobs:",
                    "  e2e:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx playwright install --with-deps",
                    "      - run: npx playwright test"
                ].join("\n"),
                issues: [
                    { text: "На PR запускається повний набір, а не `--grep @smoke` — розподілу немає", real: true, why: "Окремий крок чи job з умовою на `github.event_name`." },
                    { text: "Звіт не зберігається як артефакт — нічний регрес не розібрати", real: true, why: "`actions/upload-artifact` з `if: always()`." },
                    { text: "`schedule` і `pull_request` не можна поєднувати в одному workflow", real: false, why: "Можна: кілька тригерів — звична практика." },
                    { text: "Cron `0 2 * * *` — невалідний", real: false, why: "Щодня о 02:00 UTC." }
                ],
                explanation: ["Різні набори — різні цілі: smoke дає швидкий сигнал, регрес — широке покриття."],
                refs: [R.pwAnnotations]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Retest і regression", lang: "ts",
                prompt: "Баг: промокод `SALE10` застосовувався двічі. Напиши тест після фіксу.",
                code: [
                    "test('promo code works', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  await page.getByLabel('Промокод').fill('SALE10');",
                    "  await page.getByRole('button', { name: 'Застосувати' }).click();",
                    "  await expect(page.getByText('Знижка')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Тест не відтворює баг: промокод застосовано один раз, повторного застосування немає", real: true, why: "Retest має повторити кроки з баг-репорту." },
                    { text: "Перевіряється лише наявність тексту «Знижка», а не сума — подвійна знижка теж пройде", real: true, why: "Перевіряти конкретну суму до сплати." },
                    { text: "Назва тесту не вказує на баг", real: true, why: "Наприклад, `promo code cannot be applied twice`." },
                    { text: "`getByLabel` не можна використовувати для промокоду", real: false, why: "Можна." }
                ],
                explanation: ["Тест на баг має падати на старій версії й проходити на новій."],
                refs: [R.glossary]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Рівні", lang: "ts",
                prompt: "Напиши unit-тест для функції calcDiscount(total).",
                code: [
                    "test('calcDiscount', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  const result = await page.evaluate(() => window.calcDiscount(1000));",
                    "  expect(result).toBe(100);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Це не unit: тест відкриває браузер і сторінку, щоб викликати функцію", real: true, why: "Unit імпортує функцію напряму, без браузера." },
                    { text: "Перевірено лише одне значення — немає меж 999, 1000.01 і нуля", real: true, why: "Граничні значення." },
                    { text: "`page.evaluate` не може повертати числа", real: false, why: "Може: серіалізовані значення повертаються." },
                    { text: "`toBe` не можна використовувати для чисел", real: false, why: "Можна; для дробових — `toBeCloseTo`." }
                ],
                explanation: ["Рівень визначає не назва, а що саме тест запускає."],
                refs: [R.unitTest]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Види", lang: "ts",
                prompt: "Перевір, що сторінка каталогу швидка.",
                code: [
                    "test('catalog is fast', async ({ page }) => {",
                    "  const start = Date.now();",
                    "  await page.goto('/catalog');",
                    "  expect(Date.now() - start).toBeLessThan(5000);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Один запуск одного користувача — це не перевірка продуктивності під навантаженням", real: true, why: "Для навантаження — k6, JMeter тощо з вимірними цілями." },
                    { text: "Поріг 5 с узято «зі стелі», без вимоги", real: true, why: "Нефункціональні вимоги мають бути погоджені й вимірні." },
                    { text: "Результат залежить від CI-машини й мережі — нестабільний", real: true, why: "Один вимір — шум; дивляться на перцентилі." },
                    { text: "`Date.now()` не працює в тестах Playwright", real: false, why: "Працює — це звичайний JS." }
                ],
                explanation: ["E2E-тест може ловити грубі регресії швидкості, але не замінює performance-тестування."],
                refs: [R.iso25010]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "STLC",
                task: "Розстав етапи STLC.",
                steps: [
                    "аналіз вимог",
                    "планування тестування",
                    "дизайн тест-кейсів",
                    "підготовка середовища й даних",
                    "виконання тестів і репорт багів",
                    "завершення: звіт і ретроспектива"
                ],
                hint: "Що тестуємо → як → чим → де → тестуємо → підсумок.",
                explanation: ["В Agile ці етапи проходять у кожній ітерації, коротко."],
                refs: [R.istqb]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Рівні",
                task: "Розстав рівні тестування знизу вгору.",
                steps: [
                    "unit",
                    "integration",
                    "system",
                    "acceptance"
                ],
                hint: "Від функції до приймання бізнесом.",
                explanation: ["Що вище — то повільніше й ближче до користувача."],
                refs: [R.istqb, R.pyramid]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Рівні",
                front: "Чотири рівні тестування.",
                back: ["Unit (ізольовано) → integration (стики) → system (уся система, E2E) → acceptance (потреби бізнесу, UAT)."],
                keyPoints: ["unit", "integration", "system", "acceptance"],
                refs: [R.istqb]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Види",
                front: "Функціональне vs нефункціональне.",
                back: ["Що система робить vs як добре: продуктивність, безпека, зручність, доступність, сумісність, надійність. Нефункціональні вимоги — з числами."],
                keyPoints: ["що vs як добре", "вимірні вимоги"],
                refs: [R.iso25010]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Smoke і sanity",
                front: "Smoke vs sanity.",
                back: ["Smoke — широко й поверхнево: чи придатна збірка. Sanity — вузько: чи працює конкретна зміна чи фікс."],
                keyPoints: ["широко", "вузько", "придатність збірки"],
                refs: [R.glossary]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Retest і regression",
                front: "Retest vs regression.",
                back: ["Retest — повторити тест, що знайшов баг, після фіксу. Regression — перевірити, що зміна не зламала іншого."],
                keyPoints: ["той самий баг", "не зламали інше"],
                refs: [R.glossary]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Box",
                front: "Black, white, grey box.",
                back: ["Black — за специфікацією; white — на основі коду (покриття гілок); grey — частково знаємо нутрощі (БД, API, логи)."],
                keyPoints: ["специфікація", "код", "частково"],
                refs: [R.glossary]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Verification і validation",
                front: "Verification vs validation.",
                back: ["Verification — «правильно будуємо?» (за специфікацією). Validation — «те будуємо?» (за потребами користувача)."],
                keyPoints: ["специфікація", "потреби"],
                refs: [R.glossary]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Принципи",
                front: "Сім принципів тестування.",
                back: ["Показує наявність дефектів; вичерпне неможливе; раннє економить; дефекти скупчуються; пестицидний парадокс; залежить від контексту; «немає багів» ≠ корисно."],
                keyPoints: ["не доводить відсутність", "вичерпне неможливе", "рано", "скупчення", "пестициди", "контекст"],
                refs: [R.istqb]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Статичне тестування",
                front: "Статичне vs динамічне.",
                back: ["Статичне — без запуску: рев'ю вимог і коду, лінтери, типи. Динамічне — з виконанням. Статичне знаходить дефекти найдешевше."],
                keyPoints: ["без запуску", "з виконанням", "найдешевше"],
                refs: [R.istqb]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "STLC",
                front: "Етапи STLC і entry/exit criteria.",
                back: ["Аналіз → планування → дизайн → середовище → виконання → завершення. Entry — коли починати, exit — коли завершувати."],
                keyPoints: ["6 етапів", "entry", "exit"],
                refs: [R.istqb]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Shift-left",
                front: "Shift-left vs shift-right.",
                back: ["Shift-left — раніше: рев'ю вимог, тести в PR, статичний аналіз. Shift-right — у продакшені: моніторинг, feature flags, canary."],
                keyPoints: ["раніше", "у продакшені", "доповнюють"],
                refs: [R.shiftLeft]
            }
        ]
    });
})();
