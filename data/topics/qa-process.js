/**
 * Topic: building a QA process from scratch — onboarding into a product, a feature map and a risk
 * matrix, a lightweight test plan, bug triage and severity/priority, environments and test data,
 * meaningful metrics (and vanity ones), what to automate first, a 30-60-90 day plan.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const R = {
        istqb: { title: "ISTQB: Certified Tester Foundation Level syllabus", url: "https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/" },
        riskBased: { title: "ISTQB Glossary: risk-based testing", url: "https://glossary.istqb.org/" },
        pyramid: { title: "Martin Fowler: The Practical Test Pyramid", url: "https://martinfowler.com/articles/practical-test-pyramid.html" },
        dora: { title: "DORA: Four key metrics", url: "https://dora.dev/guides/dora-metrics-four-keys/" },
        googleFlaky: { title: "Google Testing Blog: Flaky Tests at Google", url: "https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html" },
        tags: { title: "Playwright: Annotations and tags", url: "https://playwright.dev/docs/test-annotations" },
        retries: { title: "Playwright: Retries", url: "https://playwright.dev/docs/test-retries" },
        ci: { title: "Playwright: Continuous Integration", url: "https://playwright.dev/docs/ci" },
        goodhart: { title: "Wikipedia: Goodhart's law", url: "https://en.wikipedia.org/wiki/Goodhart%27s_law" }
    };

    QS.registerTopic({
        id: "qa-process",
        sources: [R.istqb, R.riskBased, R.dora, R.pyramid],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Будувати QA-процес з нуля — як прийти новим лікарем у сільську амбулаторію: спершу оглядаєш пацієнтів і з'ясовуєш, що болить найбільше, а не розставляєш одразу нове обладнання.",
            qa: "почавши з ризиків і реальних болей команди, ти швидко принесеш користь і отримаєш довіру, а без довіри будь-який процес лишиться на папері."
        },
        intro: [
            {
                title: "Перші тижні: зрозуміти продукт",
                blocks: [
                    { list: [
                        "поговорити з PO, розробниками, підтримкою й продажами: що болить, де скаржаться клієнти, що ламалося останнім часом;",
                        "пройти продукт як новий користувач і записати всі питання;",
                        "з'ясувати, як код доходить до продакшену: гілки, CI, стенди, релізи, хто і як відкочує;",
                        "подивитися історію інцидентів і баг-трекер — дефекти скупчуються в кількох місцях;",
                        "не починати з автоматизації «всього підряд»: спершу карта продукту й ризиків."
                    ] }
                ]
            },
            {
                title: "Карта функціональності й ризиків",
                blocks: [
                    { simple: "Як карта міста для пожежників: де склади з паливом, де школи. Не все однаково небезпечне, тож сили йдуть туди, де пожежа обійдеться найдорожче." },
                    { list: [
                        "**карта** (feature map): модулі → фічі → ключові сценарії; можна в mind map чи таблиці;",
                        "для кожної фічі оцінити **ймовірність** збою (складність, частота змін, історія багів) і **вплив** (гроші, дані, репутація, кількість користувачів);",
                        "**ризик = ймовірність × вплив**: що вище — то раніше й глибше тестуємо, то раніше автоматизуємо;",
                        "карта живе: переглядати після інцидентів і великих змін."
                    ] },
                    { code: "Фіча            Ймовірність  Вплив  Ризик  Що робимо\nОплата          3            5      15     E2E smoke + API + exploratory кожен реліз\nРеєстрація      2            4       8     API-тести + E2E happy path\nЗміна аватара   2            1       2     ручна перевірка при змінах" }
                ]
            },
            {
                title: "Легкий test plan і процес багів",
                blocks: [
                    { list: [
                        "test plan на 1–2 сторінки: що в скоупі й поза ним, ризики, рівні тестів, середовища, entry/exit criteria, хто що робить;",
                        "єдиний шаблон баг-репорту й поля: severity, priority, середовище, кроки, факт/очікування, докази;",
                        "**severity** — наскільки серйозні наслідки (технічна оцінка); **priority** — як терміново фіксити (бізнес-рішення);",
                        "регулярний **триаж**: QA, розробник і PO разом вирішують пріоритети й власників нових багів;",
                        "домовитися про **Definition of Done**: що означає «готово» для задачі з погляду якості."
                    ] }
                ]
            },
            {
                title: "Середовища й тестові дані",
                blocks: [
                    { list: [
                        "мінімум: локальне середовище, спільний стенд (staging), продакшен; в ідеалі — тимчасові стенди на кожен PR;",
                        "staging має бути схожим на продакшен: версії сервісів, конфігурація, інтеграції (або їхні моки);",
                        "тестові дані: створювати через API чи сіди перед тестом, а не покладатися на «того самого користувача на стенді»;",
                        "жодних реальних персональних даних клієнтів у тестових середовищах — анонімізація;",
                        "окремі тестові акаунти для платіжних систем і зовнішніх сервісів (sandbox)."
                    ] }
                ]
            },
            {
                title: "Метрики: корисні й шкідливі",
                blocks: [
                    { simple: "Метрика — як спідометр: допомагає вести машину. Але якщо водія преміюють за швидкість, він почне гнати. Коли QA оцінюють за кількістю багів, з'являються дрібні дублікати замість важливих знахідок." },
                    { list: [
                        "**корисні**: дефекти, що дійшли до продакшену (escaped defects), час від виявлення до фіксу, частка flaky-тестів, тривалість CI, покриття ризиків автотестами;",
                        "**DORA**: частота деплоїв, lead time змін, частка невдалих змін, час відновлення — якість процесу доставки;",
                        "**шкідливі як цілі**: кількість багів на тестувальника, кількість тест-кейсів, відсоток покриття коду як KPI;",
                        "закон Гудгарта: коли метрика стає ціллю, вона перестає бути хорошою метрикою;",
                        "метрика має вести до рішення: «flaky 8% → виділити спринт на стабілізацію»."
                    ] }
                ]
            },
            {
                title: "Що автоматизувати першим і план 30-60-90",
                blocks: [
                    { list: [
                        "першим — **smoke критичних сценаріїв** з найвищим ризиком (логін, оплата, ключова дія) і запуск на кожен PR;",
                        "далі — **API-тести** бізнес-правил: швидкі й стабільні;",
                        "тести на баги, що вже стріляли в продакшені, — регресійний захист;",
                        "не автоматизувати першим: нестабільні фічі, що щотижня змінюються, і рідкісні сценарії з низьким ризиком;",
                        "**30 днів**: продукт, карта ризиків, процес багів; **60**: smoke у CI, test plan, середовища й дані; **90**: API-тести, метрики, регулярний регрес і exploratory-сесії."
                    ] },
                    { code: "// playwright.config.ts — smoke on every PR, full suite nightly\nexport default defineConfig({\n  retries: process.env.CI ? 1 : 0,\n  reporter: [['html'], ['list']],\n});\n// npx playwright test --grep @smoke   (PR)\n// npx playwright test                 (nightly)" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Старт",
                scenario: "Ти — перший QA у стартапі. Автотестів немає, релізи раз на тиждень, клієнти скаржаться на баги.",
                question: "З чого почати?",
                options: [
                    { text: "Одразу автоматизувати всі сценарії E2E", why: "Без розуміння ризиків автоматизуєш не те." },
                    { text: "Зрозуміти продукт і скарги, скласти карту фіч і ризиків", why: "Так: це визначить пріоритети." },
                    { text: "Написати 500 тест-кейсів у TMS", why: "Документація без пріоритетів — витрата часу." },
                    { text: "Купити інструмент для навантажувального тестування", why: "Проблема поки не в навантаженні." }
                ],
                answer: 1,
                explanation: ["Перші тижні — слухати й вивчати: PO, розробники, підтримка, історія багів."],
                refs: [R.riskBased]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Ризики",
                question: "Як оцінюють ризик фічі?",
                options: [
                    { text: "За кількістю рядків коду", why: "Лише один з можливих факторів ймовірності." },
                    { text: "За тим, наскільки фіча подобається команді", why: "Ні." },
                    { text: "За алфавітом", why: "Ні." },
                    { text: "Ймовірність збою × вплив на бізнес і користувачів", why: "Так." }
                ],
                answer: 3,
                explanation: ["Ймовірність: складність, частота змін, історія багів. Вплив: гроші, дані, репутація."],
                refs: [R.riskBased]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Severity і priority",
                question: "Чим severity відрізняється від priority?",
                options: [
                    { text: "Severity — серйозність наслідків; priority — терміновість фіксу (бізнес-рішення)", why: "Так." },
                    { text: "Це синоніми", why: "Різні виміри." },
                    { text: "Severity ставить PO, priority — тестувальник", why: "Зазвичай навпаки: severity оцінює QA, priority вирішує бізнес." },
                    { text: "Priority завжди дорівнює severity", why: "Ні: опечатка в логотипі — low severity, але може бути high priority." }
                ],
                answer: 0,
                explanation: ["Класичний приклад: падіння в рідкісній адмін-функції — high severity, low priority."],
                refs: [R.istqb]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Метрики",
                question: "Яка метрика найкраще показує, чи працює QA-процес?",
                options: [
                    { text: "Кількість знайдених багів на тестувальника", why: "Стимулює дрібні дублікати й конфлікти з розробниками." },
                    { text: "Кількість тест-кейсів у TMS", why: "Обсяг документації не дорівнює якості." },
                    { text: "Дефекти, що дійшли до продакшену, і їхня серйозність у динаміці", why: "Так: результат, який відчувають користувачі." },
                    { text: "Кількість годин у робочому трекері", why: "Вимірює зайнятість, а не результат." }
                ],
                answer: 2,
                explanation: ["Корисно також: час від виявлення до фіксу, частка flaky, тривалість CI."],
                refs: [R.dora]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Автоматизація",
                question: "Що автоматизувати першим?",
                options: [
                    { text: "Рідкісні сценарії адмін-панелі", why: "Низький ризик." },
                    { text: "Smoke критичних сценаріїв (логін, оплата) із запуском на кожен PR", why: "Так: максимум захисту за мінімум тестів." },
                    { text: "Фічу, яку переробляють щотижня", why: "Тести доведеться постійно переписувати." },
                    { text: "Усе одночасно", why: "Нічого не буде готово довго." }
                ],
                answer: 1,
                explanation: ["Далі — API-тести бізнес-правил і регресійні тести на продакшен-баги."],
                refs: [R.tags, R.pyramid]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Метрики",
                scenario: "Менеджер ставить KPI: 90% покриття коду тестами до кінця кварталу.",
                question: "Який ризик?",
                options: [
                    { text: "Тести писатимуть заради відсотка: без перевірок, на тривіальний код, а ризикові місця лишаться слабкими", why: "Так: закон Гудгарта." },
                    { text: "Жодного: що більше покриття, то краще", why: "Покриття показує виконані рядки, а не перевірену поведінку." },
                    { text: "90% неможливо виміряти", why: "Можна, інструменти є." },
                    { text: "Покриття коду не стосується QA", why: "Стосується, але як сигнал, а не ціль." }
                ],
                answer: 0,
                explanation: ["Покриття корисне, щоб знайти неперевірені місця, а не як ціль."],
                refs: [R.goodhart]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Тестові дані",
                question: "Як краще готувати тестові дані для автотестів?",
                options: [
                    { text: "Використовувати одного користувача `test@test.com` на стенді для всіх тестів", why: "Тести впливатимуть одне на одного." },
                    { text: "Копіювати базу продакшену з реальними клієнтами", why: "Ризик витоку персональних даних." },
                    { text: "Створювати вручну перед кожним прогоном", why: "Повільно й не масштабується." },
                    { text: "Створювати через API чи сіди перед тестом і прибирати після", why: "Так: ізольовано й відтворювано." }
                ],
                answer: 3,
                explanation: ["У Playwright — у fixtures або через `request` у `beforeEach`."],
                refs: [R.istqb]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Процес багів",
                question: "Що таке триаж багів?",
                options: [
                    { text: "Автоматичне закриття старих багів", why: "Ні." },
                    { text: "Тестування трьома тестувальниками", why: "Ні." },
                    { text: "Регулярна зустріч, де QA, розробка й PO вирішують пріоритет і власника нових багів", why: "Так." },
                    { text: "Видалення дублікатів скриптом", why: "Лише частина роботи." }
                ],
                answer: 2,
                explanation: ["Без триажу баги накопичуються, а важливі губляться серед дрібниць."],
                refs: [R.istqb]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Test plan",
                question: "Що має бути в легкому test plan?",
                options: [
                    { text: "Скоуп і що поза ним, ризики, рівні тестів, середовища, entry/exit criteria, ролі", why: "Так." },
                    { text: "Повний перелік усіх кліків", why: "Це вже тест-кейси, і їх надто багато." },
                    { text: "Лише дата релізу", why: "Замало." },
                    { text: "Код автотестів", why: "Код живе в репозиторії." }
                ],
                answer: 0,
                explanation: ["1–2 сторінки, які реально читають, кращі за 40, які ніхто не відкриває."],
                refs: [R.istqb]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Середовища",
                question: "Тести на staging проходять, а в продакшені фіча падає через іншу версію сервісу. Що покращити?",
                options: [
                    { text: "Тестувати лише в продакшені", why: "Ризиковано для користувачів." },
                    { text: "Наблизити staging до продакшену: версії сервісів, конфігурація, інтеграції", why: "Так." },
                    { text: "Більше ручних тестів на staging", why: "Не вирішить різниці середовищ." },
                    { text: "Вимкнути staging", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Різниця середовищ — часте джерело багів, що «не відтворюються»."],
                refs: [R.ci]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Метрики",
                question: "Що з переліченого — одна з чотирьох метрик DORA?",
                options: [
                    { text: "Кількість тест-кейсів", why: "Ні." },
                    { text: "Кількість багів на спринт", why: "Ні." },
                    { text: "Відсоток покриття коду", why: "Ні." },
                    { text: "Частка змін, що спричинили збій у продакшені (change failure rate)", why: "Так; ще: частота деплоїв, lead time, час відновлення." }
                ],
                answer: 3,
                explanation: ["DORA вимірює процес доставки, і якість — його частина."],
                refs: [R.dora]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Ризики",
                question: "Фіча «Оплата»: ймовірність збою 3, вплив 5. Фіча «Аватар»: ймовірність 2, вплив 1. Що це означає?",
                options: [
                    { text: "Обидві тестуємо однаково", why: "Ризики 15 і 2 — дуже різні." },
                    { text: "Аватар тестуємо глибше, бо він простіший", why: "Навпаки." },
                    { text: "Оплату тестуємо раніше й глибше, і її першою автоматизуємо", why: "Так: ризик 15 проти 2." },
                    { text: "Оплату не тестуємо, бо вона складна", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Ризик визначає глибину, рівні й порядок тестування."],
                refs: [R.riskBased]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Автоматизація",
                question: "8% автотестів flaky, і команда перестала дивитися на червоний CI. Що робити?",
                options: [
                    { text: "Виміряти flaky-тести, полагодити найчастіші, решту тимчасово винести з блокуючого набору з власником і дедлайном", why: "Так: повернути довіру до CI." },
                    { text: "Додати `retries: 5`", why: "Сховає проблему, а CI стане повільнішим." },
                    { text: "Видалити всі flaky-тести без розбору", why: "Втратимо покриття ризиків." },
                    { text: "Нічого: червоний CI — це нормально", why: "Червоний, на який не дивляться, не захищає." }
                ],
                answer: 0,
                explanation: ["Довіра до CI — основа: якщо його ігнорують, автотести марні."],
                refs: [R.googleFlaky, R.retries]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Процес",
                question: "Що з цього найкраще описує Definition of Done з погляду якості?",
                options: [
                    { text: "«Розробник сказав, що все працює»", why: "Не перевірювано." },
                    { text: "«Задача у статусі Done»", why: "Тавтологія." },
                    { text: "«Тестувальник має час»", why: "Ні." },
                    { text: "«Код пройшов рев'ю, тести в CI зелені, AC перевірено, нові автотести додано, документацію оновлено»", why: "Так: конкретні перевірювані умови." }
                ],
                answer: 3,
                explanation: ["DoD — спільна домовленість команди, а не лише QA."],
                refs: [R.istqb]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Ризики", lang: "text",
                context: "Ризик = ймовірність × …",
                task: "Що пропущено?",
                accept: ["вплив", "impact", "наслідки"],
                hint: "Наскільки боляче, якщо зламається.",
                explanation: ["Ймовірність × вплив."],
                refs: [R.riskBased]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Severity і priority", lang: "text",
                context: "Поле баг-репорту, що показує терміновість виправлення і яке зазвичай вирішує бізнес.",
                task: "Як воно називається (англійською)?",
                accept: ["priority"],
                mistakes: [{ match: "^severity$", example: "severity", say: "Severity — серйозність наслідків; терміновість — priority." }],
                hint: "Не severity.",
                explanation: ["Severity оцінює QA, priority — PO."],
                refs: [R.istqb]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Процес багів", lang: "text",
                context: "Регулярний розбір нових багів: пріоритет, власник, чи це взагалі баг.",
                task: "Як він називається (англійською)?",
                accept: ["triage", "bug triage", "триаж", "тріаж"],
                hint: "Слово з медицини.",
                explanation: ["Зазвичай 1–2 рази на тиждень, коротко."],
                refs: [R.istqb]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Автоматизація", lang: "bash",
                context: "На кожен PR запускається лише smoke-набір.",
                task: "Допиши команду.",
                code: "npx playwright test --grep @{{blank}}",
                accept: ["smoke"],
                hint: "Швидка перевірка придатності.",
                explanation: ["Повний набір — щоночі або перед релізом."],
                refs: [R.tags]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Метрики", lang: "text",
                context: "Дефекти, які пропустили тестування й знайшли користувачі в продакшені.",
                task: "Як вони називаються (англійською, два слова)?",
                accept: ["escaped defects", "escaped bugs", "defect leakage", "leaked defects"],
                hint: "Escaped …",
                explanation: ["Ключова зовнішня метрика якості процесу."],
                refs: [R.dora]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "Метрики", lang: "text",
                context: "«Коли метрика стає ціллю, вона перестає бути хорошою метрикою».",
                task: "Чий це закон?",
                accept: ["гудгарта", "goodhart", "goodhart's law", "закон гудгарта", "гудхарта"],
                hint: "Британський економіст.",
                explanation: ["Тому не роби з кількості багів чи покриття KPI."],
                refs: [R.goodhart]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Процес", lang: "text",
                context: "Спільний чекліст команди: коли задача вважається завершеною.",
                task: "Абревіатура?",
                accept: ["dod", "definition of done"],
                mistakes: [{ match: "^dor$", example: "DoR", say: "DoR — коли задача готова до роботи; завершеність — DoD." }],
                hint: "Definition of …",
                explanation: ["Наприклад: рев'ю, зелений CI, AC перевірено, автотести додано."],
                refs: [R.istqb]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Середовища", lang: "text",
                context: "Спільне середовище перед продакшеном, максимально схоже на нього.",
                task: "Як воно найчастіше називається?",
                accept: ["staging", "stage", "pre-prod", "preprod", "pre-production"],
                hint: "Сцена перед виходом.",
                explanation: ["В ідеалі ще й тимчасові стенди на кожен PR."],
                refs: [R.ci]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Автоматизація", lang: "ts",
                context: "На CI дозволь один повтор упалого тесту, щоб бачити flaky, а локально — жодного.",
                task: "Допиши кількість повторів для CI.",
                code: "export default defineConfig({\n  retries: process.env.CI ? {{blank}} : 0,\n});",
                accept: ["1"],
                mistakes: [{ match: "^[5-9]$|^\\d{2,}$", example: "5", say: "Багато повторів ховають нестабільність і роблять CI повільним." }],
                hint: "Мінімум, щоб побачити flaky.",
                explanation: ["Тест, що пройшов з повтору, позначається як flaky у звіті."],
                refs: [R.retries]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Ризики", lang: "text",
                context: "Підхід, коли обсяг і глибина тестування визначаються ризиками.",
                task: "Як він називається (англійською)?",
                accept: ["risk-based testing", "risk based testing", "risk-based"],
                hint: "Based on risk.",
                explanation: ["Основа пріоритетів при обмеженому часі."],
                refs: [R.riskBased]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Тестові дані", lang: "ts",
                context: "Створи користувача через API перед тестом, а не через UI.",
                task: "Допиши fixture.",
                code: "test.beforeEach(async ({ {{blank}} }) => {\n  await request.post('/api/users', { data: { email: `qa+${Date.now()}@example.com` } });\n});",
                accept: ["request"],
                mistakes: [{ match: "^page$", example: "page", say: "`page` — браузер; для API — `request`." }],
                hint: "Те, що викликається в тілі.",
                explanation: ["Унікальний email — ізоляція між тестами."],
                refs: [R.pyramid]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Метрики", lang: "list",
                context: "Чотири ключові метрики DORA.",
                task: "Перелічи англійською через кому.",
                accept: [
                    "deployment frequency, lead time for changes, change failure rate, time to restore service",
                    "deployment frequency, lead time, change failure rate, time to restore",
                    "deployment frequency, lead time for changes, change failure rate, mean time to recovery",
                    "deployment frequency, lead time, change failure rate, mttr"
                ],
                hint: "Як часто, як швидко, як часто ламається, як швидко лагодимо.",
                explanation: ["Дві про швидкість, дві про стабільність."],
                refs: [R.dora]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Ризики", lang: "text",
                context: "Матриця ризиків. В одному рядку рішення суперечить оцінці.",
                code: [
                    "Фіча | ймовірність | вплив | ризик | що робимо",
                    "Оплата | 3 | 5 | 15 | E2E smoke + API-тести + exploratory кожен реліз",
                    "Реєстрація | 2 | 4 | 8 | API-тести + E2E happy path",
                    "Повернення коштів | 3 | 5 | 15 | лише ручна перевірка раз на квартал",
                    "Зміна аватара | 2 | 1 | 2 | ручна перевірка при змінах"
                ].join("\n"),
                bug: 4,
                fix: "Повернення коштів | 3 | 5 | 15 | API-тести + E2E smoke + перевірка в кожному релізі",
                notes: { 2: "Високий ризик — глибоке покриття.", 3: "Середній ризик — помірне покриття.", 5: "Низький ризик — мінімум." },
                hint: "Порівняй ризик і обсяг тестування.",
                explanation: ["Ризик 15 потребує такого ж покриття, як оплата, а не перевірки раз на квартал."],
                refs: [R.riskBased]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Метрики", lang: "text",
                context: "Метрики QA-команди на квартал. Одна з них шкідлива як ціль.",
                code: [
                    "Цілі QA на Q1:",
                    "- escaped defects рівня Critical — не більше 1 на місяць;",
                    "- частка flaky-тестів — менше 2%;",
                    "- кожен тестувальник знаходить щонайменше 30 багів на спринт;",
                    "- smoke на PR триває до 5 хвилин."
                ].join("\n"),
                bug: 4,
                fix: "- середній час від виявлення Critical-бага до фіксу — до 2 днів;",
                notes: { 2: "Результат для користувачів.", 3: "Довіра до CI.", 5: "Швидкий сигнал." },
                hint: "Що станеться, коли за баги дають «план»?",
                explanation: ["План на кількість багів стимулює дрібні дублікати й конфлікти, а не якість."],
                refs: [R.goodhart]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Тестові дані", lang: "text",
                context: "Правила тестових даних у test plan. Один пункт порушує безпеку.",
                code: [
                    "Тестові дані:",
                    "- користувачі створюються через API перед тестом;",
                    "- платежі — лише в sandbox платіжного провайдера;",
                    "- щотижня копіюємо базу продакшену на staging як є;",
                    "- після тесту створені дані видаляються."
                ].join("\n"),
                bug: 4,
                fix: "- копія бази продакшену потрапляє на staging лише після анонімізації персональних даних;",
                notes: { 2: "Ізоляція.", 3: "Без реальних грошей.", 5: "Чисте середовище." },
                hint: "Чиї дані опиняться на тестовому стенді?",
                explanation: ["Реальні персональні дані в тестових середовищах — ризик витоку й порушення GDPR."],
                refs: [R.istqb]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Автоматизація", lang: "text",
                context: "План автоматизації на перший місяць нового QA. Один пункт ставить пріоритети з ніг на голову.",
                code: [
                    "План автоматизації, місяць 1:",
                    "- налаштувати Playwright і запуск у CI;",
                    "- smoke: логін, пошук, оплата — на кожен PR;",
                    "- першими автоматизувати всі сторінки адмін-панелі, бо вона найбільша;",
                    "- регресійні тести на 5 останніх продакшен-багів."
                ].join("\n"),
                bug: 4,
                fix: "- API-тести бізнес-правил оплати й знижок;",
                notes: { 2: "Інфраструктура.", 3: "Найвищий ризик.", 5: "Захист від повторень." },
                hint: "Розмір — це ризик?",
                explanation: ["Пріоритет визначає ризик, а не обсяг. Адмінка зазвичай має менший вплив."],
                refs: [R.riskBased, R.pyramid]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Автоматизація", lang: "yaml",
                prompt: "Налаштуй CI: smoke на кожен PR має блокувати мердж.",
                code: [
                    "name: smoke",
                    "on: [pull_request]",
                    "jobs:",
                    "  smoke:",
                    "    runs-on: ubuntu-latest",
                    "    continue-on-error: true",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx playwright install --with-deps",
                    "      - run: npx playwright test --grep @smoke --retries=5"
                ].join("\n"),
                issues: [
                    { text: "`continue-on-error: true` — упалий smoke не блокує мердж", real: true, why: "Прибрати й зробити check обов'язковим у branch protection." },
                    { text: "`--retries=5` ховає нестабільність", real: true, why: "0–1 повтор і окремий облік flaky." },
                    { text: "Немає артефакту зі звітом", real: true, why: "`upload-artifact` з `if: always()`." },
                    { text: "`--grep @smoke` не працює з тегами", real: false, why: "Працює: теги — частина назви для grep." }
                ],
                explanation: ["Smoke, що не блокує, — декорація."],
                refs: [R.ci, R.retries]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Тестові дані", lang: "ts",
                prompt: "Напиши тест на оформлення замовлення для staging.",
                code: [
                    "test('checkout', async ({ page }) => {",
                    "  await page.goto('https://staging.shop.example.com/login');",
                    "  await page.getByLabel('Email').fill('test@test.com');",
                    "  await page.getByLabel('Пароль').fill('Qwerty123!');",
                    "  await page.getByRole('button', { name: 'Увійти' }).click();",
                    "  await page.goto('https://staging.shop.example.com/cart');",
                    "  await page.getByRole('button', { name: 'Оформити' }).click();",
                    "  await expect(page.getByText('Дякуємо')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Спільний користувач `test@test.com` — паралельні тести заважатимуть одне одному", real: true, why: "Унікальний користувач через API." },
                    { text: "Тест покладається на те, що кошик уже не порожній", real: true, why: "Підготувати кошик у тесті." },
                    { text: "Пароль і URL захардкоджено в коді", real: true, why: "`baseURL` і змінні середовища / секрети." },
                    { text: "Логін через UI в кожному тесті повільний", real: true, why: "`storageState` чи логін через API." },
                    { text: "`getByLabel` не працює з полем пароля", real: false, why: "Працює." }
                ],
                explanation: ["Залежність від стану стенда — головна причина «на staging знову все червоне»."],
                refs: [R.pyramid]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Метрики", lang: "ts",
                prompt: "Порахуй частку flaky-тестів зі звіту Playwright (JSON reporter).",
                code: [
                    "const report = JSON.parse(fs.readFileSync('report.json', 'utf8'));",
                    "const tests = report.suites.flatMap((s) => s.specs).flatMap((sp) => sp.tests);",
                    "const flaky = tests.filter((t) => t.status === 'unexpected');",
                    "console.log(`flaky: ${(flaky.length / tests.length) * 100}%`);"
                ].join("\n"),
                issues: [
                    { text: "`unexpected` — це впалі тести; flaky мають статус `flaky`", real: true, why: "`flaky` — пройшов після повтору." },
                    { text: "Вкладені describe-блоки (`suites` всередині `suites`) не враховано", real: true, why: "Потрібен рекурсивний обхід." },
                    { text: "Один прогін — замало, частку flaky рахують за багатьма прогонами", real: true, why: "Тренд за тиждень-два." },
                    { text: "JSON-звіт Playwright неможливо прочитати з Node", real: false, why: "Це звичайний JSON." }
                ],
                explanation: ["Метрика корисна, лише коли рахується правильно і в динаміці."],
                refs: [R.retries, R.googleFlaky]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Ризики", lang: "ts",
                prompt: "Признач пріоритет автоматизації за ризиком.",
                code: [
                    "const features = [",
                    "  { name: 'payment', likelihood: 3, impact: 5 },",
                    "  { name: 'avatar', likelihood: 2, impact: 1 },",
                    "  { name: 'signup', likelihood: 2, impact: 4 },",
                    "];",
                    "const ranked = features.map((f) => ({ ...f, risk: f.likelihood + f.impact }))",
                    "  .sort((a, b) => a.risk - b.risk);"
                ].join("\n"),
                issues: [
                    { text: "Ризик рахується як сума, а не добуток", real: true, why: "`likelihood * impact`." },
                    { text: "Сортування за зростанням — першою буде найменш ризикова фіча", real: true, why: "`b.risk - a.risk`." },
                    { text: "Spread `...f` не можна використовувати в `map`", real: false, why: "Можна." },
                    { text: "`sort` не приймає функцію порівняння", real: false, why: "Приймає." }
                ],
                explanation: ["Дрібні помилки у формулі перевертають усі пріоритети."],
                refs: [R.riskBased]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Процес багів", lang: "ts",
                prompt: "Автоматично признач priority новим багам за severity.",
                code: [
                    "function priorityFor(bug) {",
                    "  if (bug.severity === 'critical') return 'high';",
                    "  if (bug.severity === 'major') return 'high';",
                    "  return 'low';",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Priority — бізнес-рішення: його не можна механічно вивести з severity", real: true, why: "Опечатка на головній — low severity, high priority." },
                    { text: "Немає значення `medium`: усі minor-баги зливаються в `low`", real: true, why: "Шкала має бути погоджена з командою." },
                    { text: "Невідома severity (порожнє поле) мовчки стає `low`", real: true, why: "Краще позначити для триажу." },
                    { text: "Рядки не можна порівнювати через `===`", real: false, why: "Можна." }
                ],
                explanation: ["Автоматизація може підказати пріоритет, але рішення лишається за триажем."],
                refs: [R.istqb]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Старт",
                task: "Розстав кроки побудови QA-процесу з нуля.",
                steps: [
                    "вивчити продукт і поговорити з командою",
                    "скласти карту фіч і ризиків",
                    "домовитися про процес багів і DoD",
                    "налаштувати smoke критичних сценаріїв у CI",
                    "додати API-тести й регулярні exploratory-сесії",
                    "запустити метрики й переглядати процес"
                ],
                hint: "Зрозуміти → пріоритети → домовленості → захист → розширення → вимірювання.",
                explanation: ["Приблизно план 30-60-90 днів."],
                refs: [R.riskBased]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Процес багів",
                task: "Розстав життєвий шлях бага.",
                steps: [
                    "QA знаходить і відтворює баг",
                    "оформлює баг-репорт з severity і доказами",
                    "на триажі визначають priority і власника",
                    "розробник виправляє",
                    "QA робить retest і регрес навколо",
                    "баг закривають і за потреби додають автотест"
                ],
                hint: "Знайти → описати → вирішити → виправити → перевірити → закрити.",
                explanation: ["Автотест на продакшен-баг — захист від повторення."],
                refs: [R.istqb]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Старт",
                front: "Перші кроки першого QA в проєкті.",
                back: ["Вивчити продукт, поговорити з PO, розробкою й підтримкою, подивитися історію багів, зрозуміти шлях до продакшену, скласти карту ризиків."],
                keyPoints: ["слухати", "історія багів", "шлях до прод", "карта ризиків"],
                refs: [R.riskBased]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Ризики",
                front: "Як будувати матрицю ризиків?",
                back: ["Для кожної фічі: ймовірність (складність, зміни, історія) × вплив (гроші, дані, репутація). Високий ризик — раніше, глибше, першим автоматизувати."],
                keyPoints: ["ймовірність × вплив", "пріоритети", "переглядати"],
                refs: [R.riskBased]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Severity і priority",
                front: "Severity vs priority.",
                back: ["Severity — серйозність наслідків (оцінює QA). Priority — терміновість фіксу (вирішує бізнес). Можуть не збігатися."],
                keyPoints: ["наслідки", "терміновість", "не збігаються"],
                refs: [R.istqb]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Test plan",
                front: "Легкий test plan.",
                back: ["1–2 сторінки: скоуп і поза скоупом, ризики, рівні тестів, середовища й дані, entry/exit criteria, ролі."],
                keyPoints: ["скоуп", "ризики", "середовища", "entry/exit"],
                refs: [R.istqb]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Метрики",
                front: "Корисні метрики якості.",
                back: ["Escaped defects і їхня серйозність, час до фіксу, частка flaky, тривалість CI, покриття ризиків; DORA: частота деплоїв, lead time, change failure rate, час відновлення."],
                keyPoints: ["escaped defects", "flaky", "DORA"],
                refs: [R.dora]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Метрики",
                front: "Шкідливі метрики як цілі.",
                back: ["Кількість багів на тестувальника, кількість тест-кейсів, % покриття коду як KPI. Закон Гудгарта: метрика-ціль спотворюється."],
                keyPoints: ["баги на людину", "тест-кейси", "покриття як KPI", "Гудгарт"],
                refs: [R.goodhart]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Автоматизація",
                front: "Що автоматизувати першим?",
                back: ["Smoke критичних сценаріїв на кожен PR → API-тести бізнес-правил → регресійні тести на продакшен-баги. Не першим: нестабільні фічі й рідкісні сценарії."],
                keyPoints: ["smoke на PR", "API", "прод-баги", "не нестабільне"],
                refs: [R.pyramid, R.tags]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Тестові дані",
                front: "Правила тестових даних.",
                back: ["Створювати через API чи сіди перед тестом, прибирати після, унікальні значення, sandbox для платежів, жодних реальних персональних даних."],
                keyPoints: ["через API", "ізоляція", "sandbox", "без реальних даних"],
                refs: [R.istqb]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Середовища",
                front: "Які середовища потрібні?",
                back: ["Локальне, staging (схожий на продакшен), продакшен; в ідеалі — тимчасові стенди на PR. Різниця середовищ — джерело «не відтворюється»."],
                keyPoints: ["локальне", "staging", "прод", "стенди на PR"],
                refs: [R.ci]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Старт",
                front: "План 30-60-90 для нового QA.",
                back: ["30: продукт, ризики, процес багів. 60: smoke у CI, test plan, середовища й дані. 90: API-тести, метрики, регулярний регрес і exploratory."],
                keyPoints: ["30 — розуміння", "60 — захист", "90 — розширення"],
                refs: [R.riskBased]
            }
        ]
    });
})();
