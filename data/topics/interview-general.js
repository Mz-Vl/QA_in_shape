/**
 * Topic: common QA interview questions — how to structure an answer (definition → example →
 * nuance, STAR for behavioural questions), core terms (verification vs validation, QA/QC/testing,
 * the seven testing principles), bugs (severity vs priority, life cycle, "it's not a bug"),
 * documentation and process (test plan vs strategy, no requirements, estimates), "test this
 * object" questions, and situational questions (no time, a release with known bugs, conflicts).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const R = {
        istqbGlossary: { title: "ISTQB Glossary", url: "https://glossary.istqb.org/" },
        istqbFoundation: { title: "ISTQB Certified Tester Foundation Level (CTFL) v4.0", url: "https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/" },
        star: { title: "MIT CAPD: The STAR method for behavioral interviews", url: "https://capd.mit.edu/resources/the-star-method-for-behavioral-interviews/" },
        severityPriority: { title: "ISTQB Glossary: severity and priority", url: "https://glossary.istqb.org/en_US/term/severity" },
        bva: { title: "ISTQB Glossary: boundary value analysis", url: "https://glossary.istqb.org/en_US/term/boundary-value-analysis" },
        riskBased: { title: "ISTQB Glossary: risk-based testing", url: "https://glossary.istqb.org/en_US/term/risk-based-testing" },
        ministryOfTesting: { title: "Ministry of Testing: Software testing interview questions", url: "https://www.ministryoftesting.com/articles/software-testing-interview-questions" },
        sqlHaving: { title: "PostgreSQL Docs: GROUP BY and HAVING", url: "https://www.postgresql.org/docs/current/tutorial-agg.html" },
        pwBestPractices: { title: "Playwright: Best Practices", url: "https://playwright.dev/docs/best-practices" }
    };

    QS.registerTopic({
        id: "interview-general",
        sources: [R.istqbFoundation, R.istqbGlossary, R.star, R.ministryOfTesting],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Співбесіда — не іспит з визначень, а розмова двох колег: тебе питають, як ти думаєш. «Протестуй ручку» — не про ручку, а про те, чи ставиш ти питання, перш ніж перевіряти.",
            qa: "структуровані відповіді з прикладами допомагають навіть тоді, коли ти не пам'ятаєш точного терміна."
        },
        intro: [
            {
                title: "Як відповідати",
                blocks: [
                    "На загальних QA-питаннях перевіряють, чи ти **розумієш** терміни й умієш їх застосувати, а не чи завчив визначення. Каркас відповіді:",
                    { list: [
                        "**визначення** — одне-два речення своїми словами;",
                        "**приклад** — бажано з власного досвіду: проєкт, фіча, баг;",
                        "**нюанс** — коли правило не працює, типова помилка, компроміс."
                    ] },
                    { list: [
                        "поведінкові питання («розкажи про складний баг», «про конфлікт») — за **STAR**: Situation, Task, Action, Result; результат — з числами;",
                        "говори «я зробив», а не «ми робили»;",
                        "не знаєш — чесно скажи й поясни, **як би з'ясував**;",
                        "коротко: 1–2 хвилини на відповідь; деталі — якщо попросять."
                    ] }
                ]
            },
            {
                title: "Базові терміни",
                blocks: [
                    { list: [
                        "**verification** — «чи правильно ми робимо продукт» (відповідність специфікації); **validation** — «чи правильний продукт ми робимо» (потреби користувача);",
                        "**QA** — процеси, що запобігають дефектам; **QC** — перевірка продукту; **testing** — частина QC: запуск і оцінка;",
                        "**retest** (confirmation testing) — перевірка виправленого бага; **regression** — перевірка, що зміни не зламали інше;",
                        "**smoke** — швидка перевірка, що збірка придатна для тестування; **sanity** — вузька перевірка конкретної зміни;",
                        "**test case** — кроки, дані й очікуваний результат; **checklist** — список того, що перевірити, без детальних кроків."
                    ] }
                ]
            },
            {
                title: "Сім принципів тестування (ISTQB)",
                blocks: [
                    { simple: "«Парадокс пестициду» — як шкідники, що звикають до тієї самої отрути: ті самі тести рано чи пізно перестають знаходити нові баги, тож їх треба оновлювати." },
                    { list: [
                        "тестування показує **наявність** дефектів, а не їх відсутність;",
                        "**вичерпне тестування неможливе** — обираємо тести за ризиками й технікам тест-дизайну;",
                        "**раннє тестування** економить час і гроші — рев'ю вимог теж тестування;",
                        "**скупчення дефектів** — більшість багів у невеликій кількості модулів;",
                        "**pesticide paradox** (у CTFL 4.0 — «тести зношуються») — ті самі тести перестають знаходити нові баги, їх треба оновлювати;",
                        "тестування **залежить від контексту** — банк і гра тестуються по-різному;",
                        "**хибна думка про відсутність помилок** — продукт без багів, що не потрібен користувачам, усе одно провал."
                    ] }
                ]
            },
            {
                title: "Баги",
                blocks: [
                    { list: [
                        "**severity** — вплив на систему (технічна шкала, ставить QA); **priority** — терміновість виправлення (бізнес, вирішує PO чи команда);",
                        "high severity, low priority — падіння в рідкісному сценарії старого браузера, яким майже ніхто не користується;",
                        "low severity, high priority — помилка в назві компанії на головній сторінці;",
                        "життєвий цикл: New → Assigned → In Progress → Fixed → Retest → Closed (або Reopened);",
                        "«розробник каже, що це не баг» — спертися на вимоги, показати кроки й наслідки для користувача, за потреби залучити PO; не сперечатися емоційно."
                    ] }
                ]
            },
            {
                title: "«Протестуй …» і документація",
                blocks: [
                    { simple: "На «протестуй ліфт» спершу думай як архітектор: для кого він, скільки поверхів, яка вантажопідйомність. Питання до вимог — половина правильної відповіді." },
                    "Питання на кшталт «як протестувати ручку, ліфт чи форму логіну» перевіряють мислення. План відповіді:",
                    { list: [
                        "**уточнити вимоги**: хто користувач, які обмеження, що вже відомо;",
                        "**функціональні** перевірки: позитивні, негативні, граничні значення;",
                        "**нефункціональні**: зручність, продуктивність, безпека, доступність, сумісність;",
                        "**пріоритет**: що перевірити першим, якщо часу мало."
                    ] },
                    { list: [
                        "**test strategy** — загальний підхід (рівні, типи, інструменти) для продукту чи компанії; **test plan** — що, хто, коли й як тестує конкретний реліз чи проєкт;",
                        "**немає вимог** — питати PO й розробників, дивитися на схожі продукти й попередні версії, записати припущення й погодити їх;",
                        "**оцінка задачі** — розбити на частини, врахувати дані, середовища, регресію й ризики; назвати діапазон, а не одне число."
                    ] }
                ]
            },
            {
                title: "Ситуативні питання",
                blocks: [
                    { list: [
                        "**немає часу на все** — risk-based: спершу критичні шляхи й нові зміни, домовитися про обсяг, прозоро повідомити, що не перевірено;",
                        "**реліз з відомим багом** — QA надає інформацію (вплив, обхідний шлях, ризики), а рішення ухвалює команда чи PO;",
                        "**баг у продакшені, який ти пропустив** — без пошуку винних: відтворити, оцінити вплив, додати тест, розібрати, чому пропустили;",
                        "**«чому QA?»** і **«розкажи про себе»** — коротко: досвід, сильні сторони з прикладами, куди хочеш рости (наприклад, автоматизація);",
                        "**питання до інтерв'юера** — процес, співвідношення QA і розробників, автоматизація, як виглядає перший місяць."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Терміни",
                question: "Чим verification відрізняється від validation?",
                options: [
                    { text: "Це синоніми", why: "Ні." },
                    { text: "Verification робить лише автоматизація", why: "Ні." },
                    { text: "Verification — чи відповідає продукт специфікації; validation — чи задовольняє він потреби користувача", why: "Так." },
                    { text: "Validation — лише unit-тести", why: "Ні." }
                ],
                answer: 2,
                explanation: ["«Правильно робимо продукт» vs «робимо правильний продукт»."],
                refs: [R.istqbGlossary]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Баги",
                question: "Приклад low severity, high priority?",
                options: [
                    { text: "Помилка в назві компанії на головній сторінці", why: "Так: на роботу не впливає, але терміново для бізнесу." },
                    { text: "Падіння оплати для всіх", why: "High severity, high priority." },
                    { text: "Падіння в рідкісному сценарії старого браузера", why: "Це high severity, low priority." },
                    { text: "Зсув на 1 px у налаштуваннях адміна", why: "Low severity, low priority." }
                ],
                answer: 0,
                explanation: ["Severity — вплив; priority — терміновість."],
                refs: [R.severityPriority]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Принципи",
                question: "Ті самі регресійні тести роками проходять, а баги знаходять користувачі. Який принцип це описує?",
                options: [
                    { text: "Раннє тестування", why: "Ні." },
                    { text: "Залежність від контексту", why: "Ні." },
                    { text: "Скупчення дефектів", why: "Ні." },
                    { text: "Pesticide paradox — тести «зношуються», їх треба оновлювати", why: "Так." }
                ],
                answer: 3,
                explanation: ["Додавати нові тести й переглядати старі."],
                refs: [R.istqbFoundation]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Терміни",
                question: "Розробник виправив баг. Як називається перевірка саме цього виправлення?",
                options: [
                    { text: "Regression", why: "Регресія — що інше не зламалося." },
                    { text: "Retest (confirmation testing)", why: "Так." },
                    { text: "Smoke", why: "Це перевірка придатності збірки." },
                    { text: "Exploratory", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Після retest — регресія навколо зміни."],
                refs: [R.istqbGlossary]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Поведінкові",
                question: "Як структурувати відповідь на «Розкажіть про найскладніший баг»?",
                options: [
                    { text: "Перелічити всі баги за рік", why: "Довго й без суті." },
                    { text: "Сказати, що складних багів не було", why: "Слабка відповідь." },
                    { text: "STAR: ситуація, задача, твої дії, результат з числами", why: "Так." },
                    { text: "Розповісти, хто був винен", why: "Без пошуку винних." }
                ],
                answer: 2,
                explanation: ["«Я зробив», а не «ми робили»."],
                refs: [R.star]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Ситуації",
                scenario: "До релізу день, а перевірено лише половину. Менеджер питає, що робити.",
                question: "Найкраща відповідь?",
                options: [
                    { text: "Risk-based: спершу критичні шляхи й нові зміни, домовитися про обсяг і прозоро повідомити, що не перевірено", why: "Так." },
                    { text: "Перенести реліз, поки все не буде перевірено", why: "Рішення не за QA; і вичерпне тестування неможливе." },
                    { text: "Тестувати все швидше й поверхово", why: "Без пріоритетів." },
                    { text: "Мовчки пропустити половину", why: "Ризик без прозорості." }
                ],
                answer: 0,
                explanation: ["QA дає інформацію про ризики, команда ухвалює рішення."],
                refs: [R.riskBased]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Документація",
                question: "Чим test plan відрізняється від test strategy?",
                options: [
                    { text: "Нічим", why: "Ні." },
                    { text: "Plan пишуть лише для автоматизації", why: "Ні." },
                    { text: "Strategy — список тест-кейсів", why: "Ні." },
                    { text: "Strategy — загальний підхід для продукту чи компанії; plan — що, хто, коли й як тестує конкретний проєкт чи реліз", why: "Так." }
                ],
                answer: 3,
                explanation: ["Plan конкретизує strategy."],
                refs: [R.istqbGlossary]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Баги",
                scenario: "Розробник закрив твій баг зі статусом «Not a bug».",
                question: "Що зробити?",
                options: [
                    { text: "Відкрити баг знову без коментарів", why: "Конфлікт без аргументів." },
                    { text: "Спертися на вимоги, показати кроки й вплив на користувача, за потреби залучити PO", why: "Так." },
                    { text: "Погодитися й забути", why: "Можна втратити справжній баг." },
                    { text: "Поскаржитися керівнику", why: "Спершу аргументи й діалог." }
                ],
                answer: 1,
                explanation: ["Факти й вплив, а не емоції."],
                refs: [R.ministryOfTesting]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Тест-дизайн",
                question: "Поле «вік» приймає значення від 18 до 60. Які значення перевірити за граничними значеннями?",
                options: [
                    { text: "17, 18, 60, 61", why: "Так (двоточковий варіант)." },
                    { text: "18 і 60", why: "Без значень за межами." },
                    { text: "1, 30, 100", why: "Це не межі." },
                    { text: "Лише 30", why: "Це клас еквівалентності." }
                ],
                answer: 0,
                explanation: ["Межа і найближче значення за нею з кожного боку."],
                refs: [R.bva]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "«Протестуй …»",
                question: "Тебе просять: «Протестуйте ліфт». З чого почати відповідь?",
                options: [
                    { text: "Одразу перелічити 50 тест-кейсів", why: "Без контексту." },
                    { text: "Сказати, що ліфти не тестують QA", why: "Не про це питання." },
                    { text: "З уточнення вимог: який будинок, скільки поверхів, вантажопідйомність, хто користувачі", why: "Так, потім функціональні, нефункціональні й безпека." },
                    { text: "З навантажувального тестування", why: "Не перше." }
                ],
                answer: 2,
                explanation: ["Питання перевіряє мислення, а не кількість ідей."],
                refs: [R.ministryOfTesting]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Ситуації",
                scenario: "Користувачі знайшли в продакшені баг, який ти пропустив.",
                question: "Як відповісти на співбесіді, що ти робиш у такій ситуації?",
                options: [
                    { text: "Пояснити, що винен розробник", why: "Пошук винних — погана відповідь." },
                    { text: "Сказати, що таке ніколи не трапляється", why: "Неправдоподібно." },
                    { text: "Виправити баг самому", why: "Не роль QA." },
                    { text: "Відтворити, оцінити вплив, допомогти з виправленням, додати тест і розібрати, чому пропустили", why: "Так." }
                ],
                answer: 3,
                explanation: ["Blameless-підхід і покращення процесу."],
                refs: [R.ministryOfTesting]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Терміни",
                question: "Чим smoke відрізняється від sanity?",
                options: [
                    { text: "Smoke — лише автоматизовані тести", why: "Ні." },
                    { text: "Smoke — швидка широка перевірка, що збірка придатна; sanity — вузька перевірка конкретної зміни", why: "Так." },
                    { text: "Sanity — повна регресія", why: "Ні." },
                    { text: "Це одне й те саме", why: "У багатьох командах плутають, але різниця є." }
                ],
                answer: 1,
                explanation: ["Терміни в командах вживають по-різному — уточнюй, як заведено у вас."],
                refs: [R.istqbGlossary]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Документація",
                question: "Вимог немає, а фічу треба протестувати. Що робити?",
                options: [
                    { text: "Розпитати PO й розробників, подивитися попередні версії й аналоги, записати припущення й погодити їх", why: "Так." },
                    { text: "Відмовитися тестувати", why: "Ні." },
                    { text: "Тестувати лише те, що здається важливим, нікому не кажучи", why: "Без погодження." },
                    { text: "Чекати, доки напишуть специфікацію", why: "Втрачається час." }
                ],
                answer: 0,
                explanation: ["Погоджені припущення — тимчасові вимоги."],
                refs: [R.ministryOfTesting]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Ситуації",
                question: "PO хоче випустити реліз з відомим багом середньої серйозності. Яка роль QA?",
                options: [
                    { text: "Заборонити реліз", why: "Рішення ухвалює команда чи PO." },
                    { text: "Мовчати", why: "QA має надати інформацію." },
                    { text: "Видалити баг з трекера", why: "Ні." },
                    { text: "Надати інформацію: вплив, обхідний шлях, ризики; рішення ухвалює PO чи команда", why: "Так." }
                ],
                answer: 3,
                explanation: ["QA — джерело інформації про якість, а не «шлагбаум»."],
                refs: [R.riskBased]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Терміни", lang: "text",
                context: "Перевірка: чи задовольняє продукт потреби користувача.",
                task: "Як вона називається англійською?",
                accept: ["validation"],
                mistakes: [{ match: "verif", example: "verification", say: "Verification — відповідність специфікації; потреби користувача — validation." }],
                hint: "Не verification.",
                explanation: ["«Чи правильний продукт ми робимо»."],
                refs: [R.istqbGlossary]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Баги", lang: "text",
                context: "Атрибут бага, що описує вплив на систему.",
                task: "Як він називається англійською?",
                accept: ["severity"],
                mistakes: [{ match: "priority", example: "priority", say: "Priority — терміновість виправлення; вплив — severity." }],
                hint: "Серйозність.",
                explanation: ["Priority вирішує бізнес."],
                refs: [R.severityPriority]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Поведінкові", lang: "text",
                context: "Метод структурування відповіді на поведінкові питання: ситуація, задача, дії, результат.",
                task: "Абревіатура?",
                accept: ["star"],
                hint: "Situation, Task, …",
                explanation: ["Результат — з числами."],
                refs: [R.star]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Тест-дизайн", lang: "list",
                context: "Поле приймає ціле число від 1 до 100. Граничні значення (двоточковий варіант).",
                task: "Перелічи через кому за зростанням.",
                accept: ["0, 1, 100, 101"],
                hint: "Межа і сусід за нею.",
                explanation: ["Трьохточковий варіант додає ще 2 і 99."],
                refs: [R.bva]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Принципи", lang: "text",
                context: "Принцип: ті самі тести з часом перестають знаходити нові баги.",
                task: "Як він називається англійською? Два слова.",
                accept: ["pesticide paradox", "tests wear out"],
                hint: "Pesticide …",
                explanation: ["У CTFL 4.0 — «tests wear out»."],
                refs: [R.istqbFoundation]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Терміни", lang: "text",
                context: "Перевірка, що нові зміни не зламали вже працюючу функціональність.",
                task: "Як вона називається англійською?",
                accept: ["regression", "regression testing"],
                mistakes: [{ match: "^retest", example: "retest", say: "Retest — перевірка самого виправлення; «нічого іншого не зламалось» — regression." }],
                hint: "Regr…",
                explanation: ["Часто автоматизується першою."],
                refs: [R.istqbGlossary]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "Принципи", lang: "text",
                context: "Принцип: більшість дефектів зосереджена в невеликій кількості модулів.",
                task: "Як він називається англійською? Два слова.",
                accept: ["defect clustering", "defects cluster together", "defect clusters"],
                hint: "Defect …",
                explanation: ["Тестувати ризиковані модулі глибше."],
                refs: [R.istqbFoundation]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Баги", lang: "text",
                context: "Статус бага, коли після retest виявилося, що виправлення не працює.",
                task: "Як він називається англійською?",
                accept: ["reopened", "reopen"],
                hint: "Re…",
                explanation: ["Додати коментар: що саме не працює, на якій збірці."],
                refs: [R.istqbGlossary]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Технічні", lang: "sql",
                context: "Типове технічне питання: знайди email-и, що повторюються в таблиці users.",
                task: "Допиши ключове слово.",
                code: "SELECT email, COUNT(*)\nFROM users\nGROUP BY email\n{{blank}} COUNT(*) > 1;",
                accept: ["HAVING"],
                mistakes: [{ match: "^where$", example: "WHERE", say: "WHERE фільтрує рядки до групування; умову на агрегат пишуть у HAVING." }],
                hint: "Фільтр після GROUP BY.",
                explanation: ["WHERE — до групування, HAVING — після."],
                refs: [R.sqlHaving]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Документація", lang: "text",
                context: "Таблиця, що зв'язує вимоги з тест-кейсами й показує покриття.",
                task: "Абревіатура англійською?",
                accept: ["rtm", "requirements traceability matrix", "traceability matrix"],
                hint: "Requirements Traceability …",
                explanation: ["Показує вимоги без тестів."],
                refs: [R.istqbGlossary]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Ситуації", lang: "text",
                context: "Підхід, коли при нестачі часу спершу тестують те, де ймовірність і наслідки збою найбільші.",
                task: "Як він називається англійською?",
                accept: ["risk-based testing", "risk based testing", "risk-based"],
                hint: "Risk-…",
                explanation: ["Ризик = ймовірність × вплив."],
                refs: [R.riskBased]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Терміни", lang: "text",
                context: "Швидка широка перевірка, що нова збірка придатна для подальшого тестування.",
                task: "Як вона називається англійською?",
                accept: ["smoke", "smoke testing", "smoke test", "build verification test", "bvt"],
                mistakes: [{ match: "sanity", example: "sanity", say: "Sanity — вузька перевірка конкретної зміни; широка перевірка збірки — smoke." }],
                hint: "Дим.",
                explanation: ["Якщо smoke впав — далі не тестують."],
                refs: [R.istqbGlossary]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Баги",
                lang: "text",
                context: "Відповідь кандидата на питання про severity і priority. Один приклад неправильний.",
                code: [
                    "Severity — вплив на систему, priority — терміновість виправлення.",
                    "High severity, high priority: не працює оплата для всіх.",
                    "Low severity, low priority: помилка в назві компанії на головній сторінці.",
                    "High severity, low priority: падіння в рідкісному сценарії старого браузера.",
                    "Priority вирішує PO чи команда, severity пропонує QA."
                ].join("\n"),
                bug: 3,
                fix: "Low severity, high priority: помилка в назві компанії на головній сторінці.",
                notes: { 1: "Визначення.", 2: "Критичний баг.", 4: "Рідкісний сценарій.", 5: "Хто вирішує." },
                hint: "Чи терміново виправляти назву компанії на головній?",
                explanation: ["На роботу не впливає, але б'є по репутації — висока терміновість."],
                refs: [R.severityPriority]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Баги", lang: "text",
                context: "Кандидат описує життєвий цикл бага. Один перехід неправильний.",
                code: [
                    "Життєвий цикл бага:",
                    "- New: QA створює баг-репорт;",
                    "- Assigned: баг призначено розробнику;",
                    "- Fixed: розробник виправив — баг одразу Closed;",
                    "- Reopened: якщо виправлення не працює, баг повертається розробнику."
                ].join("\n"),
                bug: 4,
                fix: "- Fixed: розробник виправив — QA робить retest, і лише потім Closed;",
                notes: { 2: "Створення.", 3: "Призначення.", 5: "Повернення." },
                hint: "Хто перевіряє виправлення?",
                explanation: ["Без retest «виправлено» — лише слова."],
                refs: [R.istqbGlossary]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Принципи", lang: "text",
                context: "Кандидат перелічує принципи тестування. Один сформульовано навпаки.",
                code: [
                    "Принципи тестування:",
                    "- якщо достатньо часу, можна протестувати все;",
                    "- тестування показує наявність дефектів, а не їх відсутність;",
                    "- раннє тестування економить час і гроші;",
                    "- тестування залежить від контексту."
                ].join("\n"),
                bug: 2,
                fix: "- вичерпне тестування неможливе: обираємо тести за ризиками;",
                notes: { 3: "Наявність дефектів.", 4: "Раннє тестування.", 5: "Контекст." },
                hint: "Скільки комбінацій вводу в реальній системі?",
                explanation: ["Exhaustive testing неможливе навіть за великого часу — потрібні ризики й тест-дизайн."],
                refs: [R.istqbFoundation]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "«Протестуй …»", lang: "text",
                context: "План відповіді на «Як протестувати форму логіну?». Один пункт шкідливий.",
                code: [
                    "Форма логіну:",
                    "- уточнити вимоги: формат логіну, правила пароля, блокування після спроб;",
                    "- позитивні сценарії: правильні дані, «запам'ятати мене»;",
                    "- граничні значення довжини логіну й пароля;",
                    "- негативні сценарії пропускаємо: користувачі вводять правильні дані;",
                    "- безпека: пароль маскується, помилка не каже, що саме неправильне."
                ].join("\n"),
                bug: 5,
                fix: "- негативні сценарії: неправильний пароль, порожні поля, блокування після N спроб;",
                notes: { 2: "Вимоги.", 3: "Позитивні.", 4: "Межі.", 6: "Безпека." },
                hint: "Що вводять користувачі насправді?",
                explanation: ["Негативні сценарії — основне джерело багів у формах."],
                refs: [R.ministryOfTesting]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Технічні", lang: "ts",
                prompt: "Тестове завдання: автотест логіну. Кандидат попросив AI написати тест і здав без змін.",
                code: [
                    "test('login', async ({ page }) => {",
                    "  await page.goto('https://staging.example.com/login');",
                    "  await page.fill('#email', 'admin@company.com');",
                    "  await page.fill('#password', 'Admin123!');",
                    "  await page.click('button');",
                    "  await page.waitForTimeout(5000);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Немає жодної перевірки результату", real: true, why: "`expect` на кабінет чи URL." },
                    { text: "Справжні облікові дані адміна в коді", real: true, why: "Тестовий користувач з env." },
                    { text: "`waitForTimeout` замість очікування стану", real: true, why: "Web-first assertions." },
                    { text: "CSS-селектори й `button` без назви — крихкі", real: true, why: "`getByLabel`, `getByRole` з `name`." },
                    { text: "Тестові завдання не можна робити з AI", real: false, why: "Можна, але результат треба розуміти й перевіряти." }
                ],
                explanation: ["Інтерв'юер оцінює твоє рев'ю коду, а не лише код."],
                refs: [R.pwBestPractices]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "Технічні", lang: "sql",
                prompt: "Live coding: знайди користувачів без жодного замовлення.",
                code: [
                    "SELECT u.id, u.email",
                    "FROM users u",
                    "JOIN orders o ON o.user_id = u.id",
                    "WHERE o.id IS NULL;"
                ].join("\n"),
                issues: [
                    { text: "INNER JOIN відкидає користувачів без замовлень — результат завжди порожній", real: true, why: "`LEFT JOIN`." },
                    { text: "Ідея перевіряти `o.id IS NULL` правильна для LEFT JOIN", real: false, why: "Це не проблема — проблема в типі JOIN." },
                    { text: "Альтернатива — `NOT EXISTS`", real: false, why: "Не помилка, а інший правильний варіант." },
                    { text: "Аліаси таблиць заборонені", real: false, why: "Дозволені." }
                ],
                explanation: ["Класичне питання про LEFT JOIN."],
                refs: [R.sqlHaving]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Технічні", lang: "bash",
                prompt: "Покажи, як вручну перевірити API створення користувача.",
                code: [
                    "curl -X GET https://api.example.com/users -d '{\"email\":\"a@b.c\"}'",
                    "echo \"done\""
                ].join("\n"),
                issues: [
                    { text: "GET для створення — має бути POST", real: true, why: "`-X POST`." },
                    { text: "Немає `Content-Type: application/json`", real: true, why: "`-H 'Content-Type: application/json'`." },
                    { text: "Не перевіряється статус-код і тіло відповіді", real: true, why: "`-i` або `-w '%{http_code}'`, очікувати 201." },
                    { text: "curl не підтримує JSON", real: false, why: "Тіло — це просто текст." }
                ],
                explanation: ["Метод, заголовки й перевірка відповіді — база API-питань."],
                refs: [R.ministryOfTesting]
            },
            {
                id: "ai-004", type: "review", level: "basic", category: "Тест-дизайн", lang: "ts",
                prompt: "Параметризований тест для поля «вік» (допустимо 18–60).",
                code: [
                    "const cases = [",
                    "  { age: 25, valid: true },",
                    "  { age: 40, valid: true },",
                    "  { age: 30, valid: true },",
                    "];",
                    "for (const c of cases) {",
                    "  test(`age ${c.age}`, async ({ page }) => {",
                    "    await page.getByLabel('Вік').fill(String(c.age));",
                    "  });",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Немає граничних значень 17, 18, 60, 61", real: true, why: "Boundary value analysis." },
                    { text: "Три значення з одного класу еквівалентності — надлишкові", real: true, why: "Одного достатньо." },
                    { text: "Немає невалідних значень (порожнє, текст, від'ємне)", real: true, why: "Негативні класи." },
                    { text: "Немає перевірки результату (`valid` не використовується)", real: true, why: "`expect` на помилку чи її відсутність." },
                    { text: "Тести не можна генерувати в циклі", real: false, why: "Можна — так роблять параметризацію." }
                ],
                explanation: ["Тест-дизайн перевіряють і через код."],
                refs: [R.bva]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "Технічні", lang: "js",
                prompt: "Live coding: перевір, що GET /users/1 повертає користувача.",
                code: [
                    "test('get user', async ({ request }) => {",
                    "  const res = request.get('/users/1');",
                    "  const body = await res.json();",
                    "  expect(body).toBeTruthy();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Пропущено `await` перед `request.get`", real: true, why: "`res` — Promise, а не відповідь." },
                    { text: "Не перевіряється статус відповіді", real: true, why: "`expect(res.status()).toBe(200)` або `toBeOK()`." },
                    { text: "`toBeTruthy` не перевіряє, що це саме користувач 1", real: true, why: "`expect(body).toMatchObject({ id: 1 })`." },
                    { text: "API-тести не можна писати в Playwright", real: false, why: "Можна, через фікстуру `request`." }
                ],
                explanation: ["Думай уголос: що саме тест має довести."],
                refs: [R.pwBestPractices]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Поведінкові",
                task: "Розстав частини відповіді за STAR.",
                steps: [
                    "Situation: контекст — проєкт, команда, проблема",
                    "Task: що саме мав зробити ти",
                    "Action: твої конкретні дії",
                    "Result: результат з числами й висновок"
                ],
                hint: "S → T → A → R.",
                explanation: ["Найбільше часу — на Action і Result."],
                refs: [R.star]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Баги",
                task: "Розстав статуси бага в типовому життєвому циклі.",
                steps: [
                    "New",
                    "Assigned",
                    "In Progress",
                    "Fixed",
                    "Retest",
                    "Closed"
                ],
                hint: "Створено → призначено → у роботі → виправлено → перевірка → закрито.",
                explanation: ["Якщо retest не пройшов — Reopened."],
                refs: [R.istqbGlossary]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Відповідь",
                front: "Каркас відповіді на технічне питання.",
                back: ["Визначення своїми словами → приклад з досвіду → нюанс чи обмеження. 1–2 хвилини."],
                keyPoints: ["визначення", "приклад", "нюанс"],
                refs: [R.ministryOfTesting]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Терміни",
                front: "Verification vs validation.",
                back: ["Verification — відповідність специфікації («правильно робимо продукт»). Validation — потреби користувача («робимо правильний продукт»)."],
                keyPoints: ["специфікація", "потреби користувача"],
                refs: [R.istqbGlossary]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Баги",
                front: "Severity vs priority з прикладами.",
                back: ["Severity — вплив, priority — терміновість. Low/high: помилка в назві компанії на головній. High/low: падіння в рідкісному сценарії старого браузера."],
                keyPoints: ["вплив", "терміновість", "приклади"],
                refs: [R.severityPriority]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Принципи",
                front: "Сім принципів тестування.",
                back: ["Показує наявність дефектів; вичерпне неможливе; раннє тестування; скупчення дефектів; pesticide paradox; залежність від контексту; хибна думка про відсутність помилок."],
                keyPoints: ["вичерпне неможливе", "раннє", "скупчення", "pesticide"],
                refs: [R.istqbFoundation]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Терміни",
                front: "Retest, regression, smoke, sanity.",
                back: ["Retest — перевірка виправлення. Regression — нічого іншого не зламалося. Smoke — збірка придатна. Sanity — вузька перевірка конкретної зміни."],
                keyPoints: ["retest", "regression", "smoke", "sanity"],
                refs: [R.istqbGlossary]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "«Протестуй …»",
                front: "Як відповідати на «Протестуй ручку / ліфт / форму»?",
                back: ["Уточнити вимоги й користувачів → функціональні (позитивні, негативні, межі) → нефункціональні (зручність, продуктивність, безпека, доступність) → пріоритети."],
                keyPoints: ["вимоги", "функціональні", "нефункціональні", "пріоритети"],
                refs: [R.ministryOfTesting]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Ситуації",
                front: "Немає часу на все тестування.",
                back: ["Risk-based: критичні шляхи й нові зміни першими; домовитися про обсяг; прозоро повідомити, що не перевірено й які ризики."],
                keyPoints: ["risk-based", "домовитися", "прозорість"],
                refs: [R.riskBased]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Ситуації",
                front: "Реліз з відомим багом.",
                back: ["QA надає інформацію: вплив, обхідний шлях, ризики, як моніторити. Рішення — за PO чи командою."],
                keyPoints: ["інформація", "вплив", "рішення за командою"],
                refs: [R.riskBased]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Документація",
                front: "Test strategy vs test plan; немає вимог.",
                back: ["Strategy — загальний підхід; plan — конкретний проєкт чи реліз. Без вимог: розпитати, подивитися аналоги й попередні версії, записати й погодити припущення."],
                keyPoints: ["strategy", "plan", "припущення"],
                refs: [R.istqbGlossary]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Поведінкові",
                front: "Поведінкові питання.",
                back: ["STAR: ситуація, задача, дії, результат з числами. «Я зробив», без пошуку винних. Підготуй 3–4 історії: складний баг, конфлікт, покращення процесу, помилка й висновок."],
                keyPoints: ["STAR", "«я»", "3–4 історії"],
                refs: [R.star]
            }
        ]
    });
})();
