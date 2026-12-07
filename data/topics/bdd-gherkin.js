/**
 * Topic: BDD and Gherkin for QA — BDD as a collaboration practice (three amigos, example mapping)
 * rather than a tool, Gherkin syntax (Feature, Rule, Background, Scenario, Scenario Outline with
 * Examples, Given/When/Then/And/But, tags, data tables, doc strings), declarative vs imperative
 * scenarios, common smells, step definitions and Cucumber expressions, and running Gherkin with
 * Playwright (playwright-bdd) or Cucumber.js.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const CU = "https://cucumber.io/docs";
    const R = {
        gherkin: { title: "Cucumber: Gherkin reference", url: `${CU}/gherkin/reference/` },
        bdd: { title: "Cucumber: Behaviour-Driven Development", url: `${CU}/bdd/` },
        exampleMapping: { title: "Cucumber: Example Mapping", url: "https://cucumber.io/blog/bdd/example-mapping-introduction/" },
        threeAmigos: { title: "Agile Alliance: Three Amigos", url: "https://www.agilealliance.org/glossary/three-amigos/" },
        betterGherkin: { title: "Cucumber: Writing better Gherkin", url: `${CU}/bdd/better-gherkin/` },
        stepDefs: { title: "Cucumber: Step definitions", url: `${CU}/cucumber/step-definitions/` },
        expressions: { title: "Cucumber Expressions", url: "https://github.com/cucumber/cucumber-expressions" },
        cucumberJs: { title: "Cucumber.js (GitHub)", url: "https://github.com/cucumber/cucumber-js" },
        playwrightBdd: { title: "playwright-bdd documentation", url: "https://vitalets.github.io/playwright-bdd/" },
        fowlerGwt: { title: "Martin Fowler: Given When Then", url: "https://martinfowler.com/bliki/GivenWhenThen.html" }
    };

    QS.registerTopic({
        id: "bdd-gherkin",
        sources: [R.gherkin, R.bdd, R.betterGherkin, R.playwrightBdd],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "BDD — як обговорити весільне меню з усіма до того, як кухар почне готувати: замовник, кухар і офіціант на прикладах погоджують, що буде на столі. Gherkin — лише зручний бланк, у який записують ці домовленості.",
            qa: "приклади поведінки, погоджені заздалегідь, ловлять непорозуміння ще до коду — у найдешевший момент знайти баг."
        },
        intro: [
            {
                title: "BDD — це про розмову, а не про інструмент",
                blocks: [
                    { list: [
                        "**BDD** (Behaviour-Driven Development) — практика, де команда домовляється про поведінку системи через **конкретні приклади** ще до розробки;",
                        "**three amigos**: бізнес (PO), розробка й тестування разом розбирають історію — кожен бачить свої ризики;",
                        "**example mapping**: історія → **правила** → **приклади** до кожного правила → **питання**, на які ще немає відповіді;",
                        "приклади записують мовою **Gherkin** — вони стають acceptance criteria, тестами й «живою документацією»;",
                        "Cucumber без розмови — просто зайвий шар над тестами: BDD-інструмент не робить процес BDD."
                    ] }
                ]
            },
            {
                title: "Синтаксис Gherkin",
                blocks: [
                    { simple: "Given-When-Then — історія з трьох кадрів: «було» (Given), «зробили» (When), «стало» (Then). Якщо кадрів «зробили» кілька, найчастіше це дві різні історії." },
                    { list: [
                        "`Feature` — фіча й короткий опис; `Rule` — бізнес-правило, що групує сценарії;",
                        "`Scenario` (синонім `Example`) — один конкретний приклад поведінки;",
                        "`Given` — початковий стан; `When` — дія; `Then` — очікуваний результат; `And` / `But` — продовження попереднього кроку;",
                        "`Background` — спільні `Given` для всіх сценаріїв файлу; тримати коротким;",
                        "`#` — коментар; `@smoke`, `@wip` — теги для фільтрації запусків."
                    ] },
                    { code: "Feature: Promo codes\n\n  Rule: A promo code applies only once per order\n\n    Scenario: Applying the same code twice\n      Given my cart total is 1000 UAH\n      And I have applied the promo code \"SALE10\"\n      When I apply \"SALE10\" again\n      Then the total is still 900 UAH\n      And I see the message \"Promo code is already applied\"" }
                ]
            },
            {
                title: "Scenario Outline, таблиці й doc strings",
                blocks: [
                    { list: [
                        "`Scenario Outline` (синонім `Scenario Template`) + `Examples` — той самий сценарій з різними даними; `<name>` — плейсхолдер;",
                        "зручно для граничних значень і класів еквівалентності; кожен рядок `Examples` — окремий тест;",
                        "**data table** (`| a | b |` під кроком) — список даних для одного кроку;",
                        "**doc string** (`\"\"\"` … `\"\"\"`) — багаторядковий текст, наприклад JSON-тіло;",
                        "не перетворюй `Examples` на таблицю з 50 рядків: це вже тест-дані, а не приклади поведінки."
                    ] },
                    { code: "Scenario Outline: Age validation\n  When I enter age <age>\n  Then I see <result>\n\n  Examples:\n    | age | result               |\n    | 17  | \"Must be 18 or older\" |\n    | 18  | no error             |\n    | 60  | no error             |\n    | 61  | \"Must be 60 or less\"  |" }
                ]
            },
            {
                title: "Хороші сценарії",
                blocks: [
                    { list: [
                        "**декларативно**, а не імперативно: «When I log in as a VIP customer», а не «When I click #email, type…, click Submit»;",
                        "мова бізнесу, без CSS-селекторів, URL і назв таблиць;",
                        "**одна поведінка** на сценарій: один `When`, після якого — `Then`;",
                        "`Then` перевіряє **спостережуваний результат** для користувача, а не внутрішній стан;",
                        "незалежні сценарії: кожен сам готує свій стан у `Given`;",
                        "назва сценарію описує правило чи випадок, а не «Test 1»."
                    ] }
                ]
            },
            {
                title: "Step definitions",
                blocks: [
                    { simple: "Step definition — як перекладач: фраза людською мовою «користувач входить у систему» перекладається в конкретні дії Playwright. Одна фраза — один переклад, інакше ті самі слова почнуть означати різне." },
                    { list: [
                        "кожен крок Gherkin зв'язується з кодом — **step definition**;",
                        "**Cucumber Expressions**: `{int}`, `{float}`, `{string}`, `{word}` — параметри з тексту кроку; також можна regex;",
                        "кроки мають бути **перевикористовуваними**, але не надто загальними («I click {string}» — ознака імперативного стилю);",
                        "стан між кроками сценарію — через `World` (Cucumber.js) або fixtures (playwright-bdd);",
                        "дублікати й неоднозначні кроки (дві definition на один текст) — помилка запуску."
                    ] },
                    { code: "import { Given, When, Then } from '@cucumber/cucumber';\n\nGiven('my cart total is {int} UAH', async function (total: number) {\n  await this.api.createCart({ total });\n});\n\nThen('the total is still {int} UAH', async function (total: number) {\n  await expect(this.page.getByTestId('total')).toHaveText(`${total} ₴`);\n});" }
                ]
            },
            {
                title: "Gherkin з Playwright і коли BDD не потрібен",
                blocks: [
                    { list: [
                        "**playwright-bdd** генерує Playwright-тести з `.feature`-файлів: працюють fixtures, паралельність, trace і звіти Playwright;",
                        "**Cucumber.js** — окремий раннер; Playwright підключають як бібліотеку;",
                        "теги → `--grep @smoke` (playwright-bdd) чи `--tags @smoke` (Cucumber.js);",
                        "BDD виправданий, коли бізнес справді читає й обговорює сценарії;",
                        "якщо сценарії пишуть і читають лише автоматизатори — простіше звичайні Playwright-тести з `test.step` і хорошими назвами."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "BDD",
                question: "Що головне в BDD?",
                options: [
                    { text: "Використовувати Cucumber", why: "Інструмент не робить процес BDD." },
                    { text: "Писати тести після релізу", why: "Ні." },
                    { text: "Спільна розмова бізнесу, розробки й тестування про поведінку через конкретні приклади до розробки", why: "Так." },
                    { text: "Заборонити unit-тести", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Gherkin — спосіб записати домовленості."],
                refs: [R.bdd]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Синтаксис",
                question: "Яке ключове слово описує дію користувача в сценарії?",
                options: [
                    { text: "`When`", why: "Так." },
                    { text: "`Given`", why: "Це початковий стан." },
                    { text: "`Then`", why: "Це очікуваний результат." },
                    { text: "`Background`", why: "Це спільні передумови." }
                ],
                answer: 0,
                explanation: ["Given — стан, When — дія, Then — результат."],
                refs: [R.gherkin]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Синтаксис",
                question: "Як запустити той самий сценарій з різними даними?",
                options: [
                    { text: "Скопіювати сценарій кілька разів", why: "Дублювання." },
                    { text: "`Background` з даними", why: "Background — спільні Given." },
                    { text: "Тег `@data`", why: "Теги — для фільтрації." },
                    { text: "`Scenario Outline` з таблицею `Examples`", why: "Так." }
                ],
                answer: 3,
                explanation: ["Кожен рядок Examples — окремий запуск."],
                refs: [R.gherkin]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Стиль",
                question: "Який крок написано декларативно?",
                options: [
                    { text: "When I click the element \"#login-btn\"", why: "Імперативно й з селектором." },
                    { text: "When I log in as a VIP customer", why: "Так: мова бізнесу." },
                    { text: "When I type \"vip@shop.com\" into \"#email\"", why: "Імперативно." },
                    { text: "When I wait 3 seconds", why: "Технічна деталь." }
                ],
                answer: 1,
                explanation: ["Деталі реалізації — у step definitions."],
                refs: [R.betterGherkin]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "BDD",
                question: "Хто такі three amigos?",
                options: [
                    { text: "Три QA в команді", why: "Ні." },
                    { text: "Три тест-раннери", why: "Ні." },
                    { text: "Представники бізнесу, розробки й тестування, які разом розбирають історію", why: "Так." },
                    { text: "Три рівні піраміди тестів", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Кожен бачить свої ризики й питання."],
                refs: [R.threeAmigos]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "BDD",
                question: "Що є результатом example mapping?",
                options: [
                    { text: "Правила історії, приклади до кожного правила й відкриті питання", why: "Так." },
                    { text: "Готові step definitions", why: "Ні." },
                    { text: "Звіт про покриття", why: "Ні." },
                    { text: "Діаграма бази даних", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Багато питань — історія ще не готова до розробки."],
                refs: [R.exampleMapping]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Стиль",
                scenario: "Сценарій: Given…, When I add an item, Then the cart has 1 item, When I remove it, Then the cart is empty, When I add a promo code, Then…",
                question: "Яка проблема?",
                options: [
                    { text: "Немає проблеми — більше перевірок в одному місці", why: "Важко зрозуміти, що зламалося." },
                    { text: "Gherkin забороняє `When` більше одного разу синтаксично", why: "Синтаксично дозволено." },
                    { text: "Треба замінити `Then` на `And`", why: "Не про це." },
                    { text: "Кілька поведінок в одному сценарії — розділити на окремі сценарії", why: "Так." }
                ],
                answer: 3,
                explanation: ["Один When — одна поведінка."],
                refs: [R.betterGherkin]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Синтаксис",
                question: "Навіщо `Background`?",
                options: [
                    { text: "Для фону сторінки", why: "Ні." },
                    { text: "Спільні `Given` для всіх сценаріїв файлу", why: "Так; тримати коротким." },
                    { text: "Для очікуваних результатів", why: "Це Then." },
                    { text: "Для запуску у фоні", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Довгий Background ховає важливий контекст."],
                refs: [R.gherkin]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Step definitions",
                question: "Як отримати число з кроку `Given my cart total is 1000 UAH`?",
                options: [
                    { text: "Cucumber expression `my cart total is {int} UAH`", why: "Так." },
                    { text: "Скопіювати текст кроку повністю з числом", why: "Не перевикористати." },
                    { text: "Через `process.argv`", why: "Ні." },
                    { text: "Неможливо", why: "Можна." }
                ],
                answer: 0,
                explanation: ["Також `{string}`, `{float}`, `{word}`."],
                refs: [R.expressions]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Стиль",
                question: "Що перевіряти в кроці `Then`?",
                options: [
                    { text: "Що в БД з'явився рядок у таблиці `orders`", why: "Внутрішній стан, не те, що бачить користувач." },
                    { text: "Що функція `applyPromo` викликалася", why: "Деталь реалізації." },
                    { text: "Спостережуваний результат для користувача: сума, повідомлення, статус", why: "Так." },
                    { text: "Що сторінка завантажилась", why: "Замало." }
                ],
                answer: 2,
                explanation: ["Then описує поведінку, а не реалізацію."],
                refs: [R.fowlerGwt]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Playwright",
                question: "Що дає playwright-bdd у порівнянні з окремим Cucumber.js?",
                options: [
                    { text: "Нічого", why: "Дає інтеграцію." },
                    { text: "Gherkin без step definitions", why: "Кроки все одно потрібні." },
                    { text: "Запуск у Selenium", why: "Ні." },
                    { text: "Тести з .feature запускаються раннером Playwright: fixtures, паралельність, trace, звіти", why: "Так." }
                ],
                answer: 3,
                explanation: ["Cucumber.js — окремий раннер, Playwright — як бібліотека."],
                refs: [R.playwrightBdd]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "BDD",
                question: "Коли BDD з Gherkin, ймовірно, зайвий?",
                options: [
                    { text: "Коли бізнес читає й обговорює сценарії", why: "Тоді якраз корисний." },
                    { text: "Коли сценарії пишуть і читають лише автоматизатори", why: "Так: зайвий шар над тестами." },
                    { text: "Коли є acceptance criteria", why: "BDD їх і формує." },
                    { text: "Коли команда більше трьох людей", why: "Не про це." }
                ],
                answer: 1,
                explanation: ["Тоді простіше Playwright-тести з test.step."],
                refs: [R.bdd]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Синтаксис",
                question: "Навіщо теги на кшталт `@smoke`?",
                options: [
                    { text: "Фільтрувати, які сценарії запускати", why: "Так." },
                    { text: "Для коментарів", why: "Коментарі — `#`." },
                    { text: "Щоб змінити порядок кроків", why: "Ні." },
                    { text: "Щоб пропустити step definitions", why: "Ні." }
                ],
                answer: 0,
                explanation: ["`--tags @smoke` чи `--grep @smoke`."],
                refs: [R.gherkin]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Step definitions",
                scenario: "Запуск падає з помилкою «Multiple step definitions match».",
                question: "Що сталося?",
                options: [
                    { text: "Feature-файл порожній", why: "Ні." },
                    { text: "Немає жодного кроку", why: "Навпаки." },
                    { text: "Помилка браузера", why: "Ні." },
                    { text: "Дві step definitions відповідають одному тексту кроку — зробити вирази однозначними", why: "Так." }
                ],
                answer: 3,
                explanation: ["Наприклад, `I add {int} items` і `I add {string} items`."],
                refs: [R.stepDefs]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Синтаксис", lang: "list",
                context: "Три основні ключові слова кроків Gherkin.",
                task: "Перелічи в порядку використання через кому.",
                accept: ["given, when, then"],
                hint: "Стан → дія → результат.",
                explanation: ["And/But продовжують попередній крок."],
                refs: [R.gherkin]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Синтаксис", lang: "text",
                context: "Ключове слово для таблиці даних під Scenario Outline.",
                task: "Яке?",
                accept: ["examples", "examples:", "scenarios"],
                hint: "Приклади.",
                explanation: ["Кожен рядок — окремий запуск."],
                refs: [R.gherkin]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Синтаксис", lang: "text",
                context: "Плейсхолдер у Scenario Outline для колонки `age`.",
                task: "Як записати?",
                accept: ["<age>"],
                mistakes: [{ match: "\\{age\\}", example: "{age}", say: "Фігурні дужки — Cucumber expressions у коді; у Gherkin плейсхолдер — <age>." }],
                hint: "Кутові дужки.",
                explanation: ["Значення підставляється з Examples."],
                refs: [R.gherkin]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "BDD", lang: "text",
                context: "Зустріч бізнесу, розробки й тестування для розбору історії.",
                task: "Як вона називається англійською? Два слова.",
                accept: ["three amigos", "3 amigos"],
                hint: "Три друзі.",
                explanation: ["Часто разом з example mapping."],
                refs: [R.threeAmigos]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "BDD", lang: "list",
                context: "Що виписують на example mapping (крім самої історії).",
                task: "Перелічи англійською через кому: правила, приклади, питання.",
                accept: ["rules, examples, questions"],
                hint: "Rules, …",
                explanation: ["Історія — жовта картка, правила — сині, приклади — зелені, питання — червоні."],
                refs: [R.exampleMapping]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Step definitions", lang: "ts",
                context: "Step definition для кроку «Given my cart total is 1000 UAH».",
                task: "Допиши тип параметра Cucumber expression.",
                code: "Given('my cart total is {{blank}} UAH', async function (total: number) {\n  await this.api.createCart({ total });\n});",
                accept: ["{int}"],
                mistakes: [{ match: "string", example: "{string}", say: "{string} — для тексту в лапках; ціле число — {int}." }],
                hint: "Ціле число.",
                explanation: ["`{float}` — для дробових."],
                refs: [R.expressions]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Step definitions", lang: "ts",
                context: "Step definition для кроку `When I apply \"SALE10\"`.",
                task: "Допиши тип параметра.",
                code: "When('I apply {{blank}}', async function (code: string) {\n  await this.cart.applyPromo(code);\n});",
                accept: ["{string}"],
                hint: "Текст у лапках.",
                explanation: ["Лапки з тексту кроку не потрапляють у значення."],
                refs: [R.expressions]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Синтаксис", lang: "text",
                context: "Ключове слово, що групує сценарії під одним бізнес-правилом усередині Feature.",
                task: "Яке?",
                accept: ["rule", "rule:"],
                hint: "Правило.",
                explanation: ["З'явилося в Gherkin 6."],
                refs: [R.gherkin]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Синтаксис", lang: "text",
                context: "Синонім ключового слова Scenario.",
                task: "Яке слово?",
                accept: ["example", "example:"],
                hint: "Приклад.",
                explanation: ["Scenario Outline має синонім Scenario Template."],
                refs: [R.gherkin]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Синтаксис", lang: "text",
                context: "Багаторядковий текст під кроком (наприклад, JSON-тіло) обрамлюється…",
                task: "Якими символами?",
                accept: ["\"\"\""],
                hint: "Три лапки.",
                explanation: ["Це doc string."],
                refs: [R.gherkin]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Playwright", lang: "bash",
                context: "Запусти лише сценарії з тегом @smoke у Cucumber.js.",
                task: "Допиши опцію.",
                code: "npx cucumber-js {{blank}} '@smoke'",
                accept: ["--tags", "-t"],
                hint: "Теги.",
                explanation: ["Вирази: `'@smoke and not @wip'`."],
                refs: [R.cucumberJs]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Стиль", lang: "text",
                context: "Стиль сценаріїв мовою бізнесу без деталей UI («When I log in as a VIP customer»).",
                task: "Як він називається англійською?",
                accept: ["declarative", "declarative style"],
                mistakes: [{ match: "imperative", example: "imperative", say: "Імперативний — «клікни, введи»; мова бізнесу — declarative." }],
                hint: "Не imperative.",
                explanation: ["Деталі — у step definitions."],
                refs: [R.betterGherkin]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Стиль", lang: "text",
                context: "Сценарій для бізнес-читачів. Один крок написано мовою реалізації.",
                code: [
                    "Scenario: VIP customer gets free delivery",
                    "  Given I am logged in as a VIP customer",
                    "  And my cart total is 500 UAH",
                    "  When I click the element \"div.checkout > button.btn-primary\"",
                    "  Then the delivery cost is 0 UAH"
                ].join("\n"),
                bug: 4,
                fix: "  When I proceed to checkout",
                notes: { 1: "Назва правила.", 2: "Стан користувача.", 3: "Стан кошика.", 5: "Результат." },
                hint: "Чи зрозуміє PO цей крок?",
                explanation: ["CSS-селектор у сценарії — імперативний стиль. Деталі UI — у step definition."],
                refs: [R.betterGherkin]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Синтаксис", lang: "text",
                context: "Scenario Outline для перевірки віку. Тест для 17 не перевіряє те, що задумано.",
                code: [
                    "Scenario Outline: Age validation",
                    "  When I enter age <age>",
                    "  Then I see \"Must be 18 or older\"",
                    "",
                    "  Examples:",
                    "    | age | result               |",
                    "    | 17  | \"Must be 18 or older\" |",
                    "    | 18  | no error             |"
                ].join("\n"),
                bug: 3,
                fix: "  Then I see <result>",
                notes: { 1: "Назва.", 2: "Дія з плейсхолдером.", 5: "Таблиця даних.", 6: "Колонки.", 7: "Невалідне значення.", 8: "Межа." },
                hint: "Чи використовується колонка `result`?",
                explanation: ["Then захардкоджено — для 18 тест очікує помилку. Потрібен плейсхолдер <result>."],
                refs: [R.gherkin]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Стиль", lang: "text",
                context: "Сценарій промокоду. Один крок перевіряє не те, що бачить користувач.",
                code: [
                    "Scenario: Promo code applies once",
                    "  Given my cart total is 1000 UAH",
                    "  And I have applied the promo code \"SALE10\"",
                    "  When I apply \"SALE10\" again",
                    "  Then the table promo_usages has 1 row for my order",
                    "  And I see the message \"Promo code is already applied\""
                ].join("\n"),
                bug: 5,
                fix: "  Then the total is still 900 UAH",
                notes: { 1: "Правило.", 2: "Стан.", 3: "Вже застосовано.", 4: "Дія.", 6: "Повідомлення." },
                hint: "Що бачить користувач?",
                explanation: ["Назва таблиці БД — деталь реалізації. Then перевіряє спостережуваний результат."],
                refs: [R.fowlerGwt]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Step definitions", lang: "ts",
                context: "Step definition для «Then the total is still {int} UAH». Тест зелений навіть тоді, коли знижка застосовується двічі.",
                code: [
                    "Then('the total is still {int} UAH', async function (total: number) {",
                    "  const totalText = this.page.getByTestId('total');",
                    "  await expect(totalText).toBeVisible();",
                    "  this.log(`expected total: ${total}`);",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  await expect(totalText).toHaveText(`${total} ₴`);",
                notes: { 1: "Крок з параметром.", 2: "Локатор суми.", 4: "Лог." },
                hint: "Чи використовується параметр `total` у перевірці?",
                explanation: ["Видимість не перевіряє суму. Параметр кроку має потрапити в assertion."],
                refs: [R.stepDefs]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Step definitions", lang: "ts",
                prompt: "Напиши step definitions для логіну.",
                code: [
                    "When('I click {string}', async function (selector: string) {",
                    "  await this.page.click(selector);",
                    "});",
                    "",
                    "When('I wait {int} seconds', async function (s: number) {",
                    "  await this.page.waitForTimeout(s * 1000);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Загальний крок «I click {string}» з селектором — імперативний стиль, сценарії стануть нечитабельними", real: true, why: "Декларативні кроки: «When I log in as …»." },
                    { text: "Крок з паузою — джерело flaky-тестів", real: true, why: "Чекати стан через web-first assertions." },
                    { text: "CSS-селектор у тексті сценарію — крихко", real: true, why: "Локатори — у коді кроку чи Page Object." },
                    { text: "Step definitions не можуть бути async", real: false, why: "Можуть і зазвичай є." }
                ],
                explanation: ["Gherkin, що дублює код, — зайвий шар."],
                refs: [R.betterGherkin]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Step definitions", lang: "ts",
                prompt: "Зроби, щоб кроки ділилися даними між собою.",
                code: [
                    "let createdOrderId: string;",
                    "",
                    "When('I place an order', async function () {",
                    "  createdOrderId = await this.api.placeOrder();",
                    "});",
                    "",
                    "Then('the order is visible in my account', async function () {",
                    "  await this.page.goto(`/account/orders/${createdOrderId}`);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Глобальна змінна модуля спільна для всіх сценаріїв — гонки при паралельному запуску", real: true, why: "Зберігати в World (`this.orderId`) чи fixture." },
                    { text: "У Then немає перевірки — лише перехід на сторінку", real: true, why: "`expect` на номер і статус замовлення." },
                    { text: "Стан може «протекти» з попереднього сценарію, якщо When не виконався", real: true, why: "Свіжий World на кожен сценарій." },
                    { text: "Кроки не можуть ділитися даними взагалі", real: false, why: "Можуть — через World або fixtures." }
                ],
                explanation: ["World створюється заново для кожного сценарію."],
                refs: [R.cucumberJs]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "BDD", lang: "ts",
                prompt: "Переведи всі наші Playwright-тести на Gherkin, щоб було «як у BDD».",
                code: [
                    "// plan.ts",
                    "export const bddMigration = {",
                    "  scenariosWrittenBy: 'automation team only',",
                    "  readBy: 'automation team only',",
                    "  businessInvolved: false,",
                    "  featureFiles: 420,",
                    "};"
                ].join("\n"),
                issues: [
                    { text: "Бізнес не бере участі — BDD перетворюється на зайвий шар над тестами", real: true, why: "BDD — про спільні приклади з PO." },
                    { text: "Масова міграція 420 файлів без вигоди для читачів", real: true, why: "Gherkin — там, де сценарії обговорюють з бізнесом." },
                    { text: "Альтернатива: читабельні Playwright-тести з test.step і хорошими назвами", real: true, why: "Простіше, без шару step definitions." },
                    { text: "Gherkin не можна використовувати з Playwright", real: false, why: "Можна: playwright-bdd або Cucumber.js." }
                ],
                explanation: ["Інструмент без практики не дає переваг BDD."],
                refs: [R.bdd, R.playwrightBdd]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Step definitions", lang: "ts",
                prompt: "Step definition для кроку «Then I see the message {string}».",
                code: [
                    "Then('I see the message {string}', async function (message: string) {",
                    "  const text = await this.page.locator('.toast').textContent();",
                    "  if (text?.includes(message)) {",
                    "    return;",
                    "  }",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Якщо повідомлення немає, крок мовчки проходить — немає assertion", real: true, why: "`await expect(toast).toContainText(message)`." },
                    { text: "`textContent()` читає один раз — без очікування появи тосту", real: true, why: "Web-first assertion чекає." },
                    { text: "CSS-клас замість ролі (`role=\"status\"` чи `alert`)", real: true, why: "`getByRole('status')`." },
                    { text: "Параметр `{string}` не можна використати в коді кроку", real: false, why: "Він приходить аргументом `message`." }
                ],
                explanation: ["Then без expect — тест, що не може впасти."],
                refs: [R.stepDefs]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Playwright", lang: "yaml",
                prompt: "Додай у CI запуск BDD-сценаріїв з тегом @smoke.",
                code: [
                    "steps:",
                    "  - uses: actions/checkout@v4",
                    "  - run: npm ci",
                    "  - run: npx bddgen && npx playwright test --grep @wip",
                    "  - run: npx playwright test --grep @smoke || true"
                ].join("\n"),
                issues: [
                    { text: "Запускаються сценарії `@wip` — незавершені, вони мають бути виключені", real: true, why: "`--grep @smoke --grep-invert @wip`." },
                    { text: "`|| true` — падіння smoke не блокує CI", real: true, why: "Прибрати." },
                    { text: "Немає `npx playwright install --with-deps`", real: true, why: "Браузери на CI-раннері." },
                    { text: "`bddgen` не потрібен для playwright-bdd", real: false, why: "Потрібен: він генерує тести з .feature перед запуском." }
                ],
                explanation: ["Теги — інструмент вибору, а не способу сховати падіння."],
                refs: [R.playwrightBdd]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "BDD",
                task: "Розстав кроки BDD-процесу для нової історії.",
                steps: [
                    "three amigos розбирають історію",
                    "example mapping: правила, приклади, питання",
                    "записати приклади як сценарії Gherkin",
                    "реалізувати фічу й step definitions",
                    "сценарії стають регресією й живою документацією"
                ],
                hint: "Розмова → приклади → Gherkin → код → документація.",
                explanation: ["Сценарії з'являються до коду."],
                refs: [R.bdd]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Синтаксис",
                task: "Розстав елементи feature-файлу в правильному порядку.",
                steps: [
                    "Feature: назва й опис",
                    "Background: спільні Given",
                    "Scenario: назва прикладу",
                    "Given / When / Then",
                    "Scenario Outline з Examples"
                ],
                hint: "Фіча → передумови → сценарії → outline.",
                explanation: ["Rule може групувати сценарії всередині Feature."],
                refs: [R.gherkin]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "BDD",
                front: "Що таке BDD?",
                back: ["Практика: бізнес, розробка й тестування домовляються про поведінку через конкретні приклади до розробки. Gherkin — спосіб їх записати."],
                keyPoints: ["розмова", "приклади", "до розробки"],
                refs: [R.bdd]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Синтаксис",
                front: "Ключові слова Gherkin.",
                back: ["Feature, Rule, Background, Scenario/Example, Scenario Outline/Template + Examples, Given/When/Then/And/But, теги @, коментарі #, таблиці |, doc strings \"\"\"."],
                keyPoints: ["Feature", "Scenario Outline", "Given/When/Then"],
                refs: [R.gherkin]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "BDD",
                front: "Three amigos і example mapping.",
                back: ["Бізнес + розробка + тестування. На картках: історія, правила, приклади до правил, відкриті питання."],
                keyPoints: ["three amigos", "правила", "приклади", "питання"],
                refs: [R.exampleMapping]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Стиль",
                front: "Декларативні сценарії.",
                back: ["Мова бізнесу, без селекторів і URL; одна поведінка (один When) на сценарій; Then — спостережуваний результат; незалежні сценарії."],
                keyPoints: ["мова бізнесу", "один When", "спостережуваний результат"],
                refs: [R.betterGherkin]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Синтаксис",
                front: "Scenario Outline.",
                back: ["Той самий сценарій з різними даними: <плейсхолдери> + таблиця Examples. Підходить для меж і класів еквівалентності."],
                keyPoints: ["<плейсхолдер>", "Examples", "межі"],
                refs: [R.gherkin]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Step definitions",
                front: "Step definitions і Cucumber Expressions.",
                back: ["Код для кожного кроку. Параметри {int}, {float}, {string}, {word}. Неоднозначні чи дублікати кроків — помилка."],
                keyPoints: ["{int}", "{string}", "однозначність"],
                refs: [R.expressions]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Step definitions",
                front: "Стан між кроками.",
                back: ["World (this) у Cucumber.js або fixtures у playwright-bdd — свіжі для кожного сценарію. Не глобальні змінні модуля."],
                keyPoints: ["World", "fixtures", "не глобальні змінні"],
                refs: [R.cucumberJs]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Playwright",
                front: "Gherkin з Playwright.",
                back: ["playwright-bdd: bddgen генерує тести з .feature, далі раннер Playwright (fixtures, trace, паралельність). Cucumber.js — окремий раннер."],
                keyPoints: ["playwright-bdd", "bddgen", "Cucumber.js"],
                refs: [R.playwrightBdd]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Стиль",
                front: "Типові «запахи» сценаріїв.",
                back: ["Селектори й кліки в кроках, кілька When, Then про БД, довгий Background, залежні сценарії, назви «Test 1», величезні Examples."],
                keyPoints: ["селектори", "кілька When", "Then про БД"],
                refs: [R.betterGherkin]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "BDD",
                front: "Коли BDD не потрібен?",
                back: ["Коли бізнес не читає сценарії: Gherkin стає зайвим шаром. Тоді — Playwright-тести з test.step і хорошими назвами."],
                keyPoints: ["бізнес не читає", "зайвий шар", "test.step"],
                refs: [R.bdd]
            }
        ]
    });
})();
