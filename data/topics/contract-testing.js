/**
 * Topic: contract testing for QA — why contracts (between unit and E2E), consumer-driven contracts
 * with Pact (consumer test, pact file, broker, provider verification, provider states,
 * can-i-deploy), matchers instead of exact values, OpenAPI as a contract (schema validation,
 * mock servers, generated tests, breaking-change detection), breaking vs non-breaking changes and
 * where contract tests stop.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PACT = "https://docs.pact.io";
    const R = {
        pactIntro: { title: "Pact Docs: Introduction", url: `${PACT}/` },
        pactHow: { title: "Pact Docs: How Pact works", url: `${PACT}/getting_started/how_pact_works` },
        providerStates: { title: "Pact Docs: Provider states", url: `${PACT}/getting_started/provider_states` },
        matching: { title: "Pact Docs: Matching", url: `${PACT}/getting_started/matching` },
        canIDeploy: { title: "Pact Docs: can-i-deploy", url: `${PACT}/pact_broker/can_i_deploy` },
        broker: { title: "Pact Docs: Pact Broker", url: `${PACT}/pact_broker` },
        pactJs: { title: "Pact JS (GitHub)", url: "https://github.com/pact-foundation/pact-js" },
        openapi: { title: "OpenAPI Specification", url: "https://spec.openapis.org/oas/latest.html" },
        fowlerCdc: { title: "Martin Fowler: Consumer-Driven Contracts", url: "https://martinfowler.com/articles/consumerDrivenContracts.html" },
        fowlerContract: { title: "Martin Fowler: Contract Test", url: "https://martinfowler.com/bliki/ContractTest.html" },
        schemathesis: { title: "Schemathesis documentation", url: "https://schemathesis.readthedocs.io/" },
        prism: { title: "Stoplight Prism (GitHub)", url: "https://github.com/stoplightio/prism" },
        oasdiff: { title: "oasdiff: OpenAPI diff and breaking changes (GitHub)", url: "https://github.com/oasdiff/oasdiff" }
    };

    QS.registerTopic({
        id: "contract-testing",
        sources: [R.pactIntro, R.fowlerCdc, R.openapi, R.canIDeploy],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Contract testing — як договір оренди: орендар і власник перевіряють себе за договором, а не чекають, поки зустрінуться й посваряться. Фронтенд і бекенд так само звіряються з контрактом окремо, без спільного стенду.",
            qa: "контракти ловлять «бекенд перейменував поле» ще в CI сервісу, а не в E2E-тестах тижнем пізніше."
        },
        intro: [
            {
                title: "Навіщо контракти",
                blocks: [
                    { list: [
                        "**контракт** — домовленість між споживачем (consumer: фронтенд, мобільний застосунок, інший сервіс) і постачальником (provider: API) про запити й відповіді;",
                        "проблема: сервіси деплояться окремо; провайдер перейменував поле — споживач ламається в продакшені, хоча тести обох сторін зелені;",
                        "E2E для кожної пари сервісів — повільно, крихко й вимагає підняти все середовище;",
                        "**contract test** перевіряє лише сумісність інтерфейсу: швидко, ізольовано, на кожен PR;",
                        "контракт не перевіряє бізнес-логіку провайдера — це його власні тести."
                    ] }
                ]
            },
            {
                title: "Consumer-driven contracts і Pact",
                blocks: [
                    { simple: "Consumer-driven — як список покупок, який дає кухар: постачальник привозить те, що в списку, а не все, що є на складі. Споживач фіксує, що йому справді потрібно." },
                    { list: [
                        "**consumer-driven**: споживач описує, що саме він використовує; провайдер може змінювати все інше;",
                        "**consumer test**: код споживача викликає **mock-сервер Pact**, який відповідає за описаними взаємодіями; результат — **pact-файл** (JSON);",
                        "pact-файл публікують у **Pact Broker** (або PactFlow) з версією споживача (git SHA) і гілкою;",
                        "**provider verification**: Pact відтворює запити з контракту проти справжнього провайдера й порівнює відповіді;",
                        "**provider states** (`given('order 42 exists')`) — провайдер готує потрібні дані перед кожною взаємодією."
                    ] },
                    { code: "const provider = new PactV3({ consumer: 'web-shop', provider: 'orders-api' });\n\nprovider\n  .given('order 42 exists')\n  .uponReceiving('a request for order 42')\n  .withRequest({ method: 'GET', path: '/orders/42' })\n  .willRespondWith({ status: 200, body: like({ id: 42, status: 'paid' }) });\n\nawait provider.executeTest(async (mockServer) => {\n  const order = await getOrder(mockServer.url, 42);\n  expect(order.status).toBe('paid');\n});" }
                ]
            },
            {
                title: "Matchers і що класти в контракт",
                blocks: [
                    { list: [
                        "точні значення роблять контракт крихким: `like({...})` перевіряє **тип і структуру**, а не конкретне значення;",
                        "`eachLike(...)` — масив з елементами такої форми; `regex` — формат (дата, UUID);",
                        "у контракт кладуть **лише те, що споживач справді використовує**: зайві поля обмежують провайдера без потреби;",
                        "**tolerant reader**: споживач ігнорує невідомі поля — тоді додавання поля провайдером нічого не ламає;",
                        "контракт — не функціональний тест провайдера: «сума замовлення правильна» перевіряють тести провайдера, а не Pact."
                    ] }
                ]
            },
            {
                title: "Broker і can-i-deploy",
                blocks: [
                    { list: [
                        "Broker зберігає контракти й результати верифікації — **матрицю** «версія споживача × версія провайдера»;",
                        "провайдер у CI верифікує контракти й публікує результат зі своєю версією;",
                        "**can-i-deploy** перед деплоєм відповідає: чи сумісна ця версія з тим, що вже стоїть у цільовому середовищі;",
                        "після деплою `record-deployment` фіксує, яка версія де працює;",
                        "webhook: новий контракт від споживача запускає верифікацію в CI провайдера."
                    ] },
                    { diagram: "contract-flow" },
                    { code: "pact-broker can-i-deploy \\\n  --pacticipant web-shop \\\n  --version \"$GIT_SHA\" \\\n  --to-environment production" }
                ]
            },
            {
                title: "OpenAPI як контракт",
                blocks: [
                    { list: [
                        "**OpenAPI** описує ендпоінти, параметри, тіла запитів і відповідей, статус-коди — провайдер-центричний контракт;",
                        "перевірка відповідей на **відповідність схемі** в API-тестах (наприклад, валідатором JSON Schema);",
                        "**mock-сервер** зі специфікації (наприклад, Prism) — фронтенд працює до готовності бекенду;",
                        "**генерація тестів** зі специфікації (наприклад, Schemathesis) — граничні й невалідні значення, 500-ті помилки;",
                        "**diff специфікацій** у CI (наприклад, oasdiff) ловить breaking changes ще в PR;",
                        "ризик: специфікація розходиться з реальним API — тому відповідність перевіряють автоматично."
                    ] }
                ]
            },
            {
                title: "Breaking і non-breaking зміни",
                blocks: [
                    { simple: "Додати нову страву в меню — non-breaking: старі замовлення працюють. Прибрати страву чи змінити її склад — breaking: хтось, хто її замовляв, залишиться голодним." },
                    { list: [
                        "**breaking**: видалити чи перейменувати поле відповіді, змінити його тип, зробити необов'язкове поле запиту обов'язковим, змінити статус-код чи URL, звузити допустимі значення;",
                        "**non-breaking** (за умови tolerant reader): додати необов'язкове поле у відповідь, новий ендпоінт, новий необов'язковий параметр;",
                        "додати нове значення в enum відповіді — **ризиковано**: старий клієнт може не знати, що з ним робити;",
                        "breaking change — через версію API або період сумісності (старе й нове поле одночасно, deprecation);",
                        "місце в піраміді: unit → **contract** → кілька E2E на ключові сценарії; контракти не замінюють E2E повністю."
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
                question: "Яку проблему розв'язують контрактні тести?",
                options: [
                    { text: "Перевіряють швидкодію API", why: "Це performance." },
                    { text: "Замінюють усі unit-тести", why: "Ні." },
                    { text: "Ловлять несумісність між сервісами, що деплояться окремо, без повного E2E-середовища", why: "Так." },
                    { text: "Перевіряють дизайн UI", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Швидко й ізольовано, на кожен PR."],
                refs: [R.fowlerContract]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Pact",
                question: "Що означає consumer-driven contract?",
                options: [
                    { text: "Споживач описує, що саме він використовує з API, а провайдер перевіряє, що це виконує", why: "Так." },
                    { text: "Провайдер пише контракт, споживач мовчить", why: "Це провайдер-центричний підхід." },
                    { text: "Контракт пише QA вручну в Confluence", why: "Ні." },
                    { text: "Контракт генерує браузер", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Провайдер вільно змінює те, чого ніхто не використовує."],
                refs: [R.fowlerCdc]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Pact",
                question: "Що є результатом consumer-тесту в Pact?",
                options: [
                    { text: "HTML-звіт", why: "Ні." },
                    { text: "Скриншоти", why: "Ні." },
                    { text: "Docker-образ", why: "Ні." },
                    { text: "Pact-файл (JSON) з описом взаємодій", why: "Так." }
                ],
                answer: 3,
                explanation: ["Його публікують у Broker."],
                refs: [R.pactHow]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Pact",
                question: "Навіщо provider states (`given('order 42 exists')`)?",
                options: [
                    { text: "Щоб пропустити взаємодію", why: "Ні." },
                    { text: "Щоб провайдер перед верифікацією підготував потрібні дані", why: "Так." },
                    { text: "Щоб змінити URL провайдера", why: "Ні." },
                    { text: "Для авторизації в Broker", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Інакше запит до замовлення 42 поверне 404."],
                refs: [R.providerStates]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Matchers",
                question: "Чому в контракті краще `like({ id: 42 })`, ніж точне `{ id: 42 }`?",
                options: [
                    { text: "`like` швидший", why: "Не в цьому справа." },
                    { text: "Точні значення заборонені", why: "Ні." },
                    { text: "`like` перевіряє тип і структуру — контракт не ламається через інші конкретні дані", why: "Так." },
                    { text: "`like` перевіряє бізнес-логіку", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Точні значення — лише там, де вони важливі (наприклад, enum статусу)."],
                refs: [R.matching]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Broker",
                question: "Що робить `can-i-deploy`?",
                options: [
                    { text: "Перевіряє за матрицею Broker, чи сумісна версія з тим, що вже стоїть у цільовому середовищі", why: "Так." },
                    { text: "Деплоїть сервіс", why: "Ні." },
                    { text: "Генерує контракт", why: "Ні." },
                    { text: "Запускає E2E", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Крок перед деплоєм у CI."],
                refs: [R.canIDeploy]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Зміни",
                question: "Яка зміна API breaking для існуючих клієнтів?",
                options: [
                    { text: "Додати необов'язкове поле у відповідь", why: "Non-breaking для tolerant reader." },
                    { text: "Додати новий ендпоінт", why: "Non-breaking." },
                    { text: "Додати необов'язковий параметр запиту", why: "Non-breaking." },
                    { text: "Перейменувати поле відповіді `total` на `amount`", why: "Так — старі клієнти не знайдуть `total`." }
                ],
                answer: 3,
                explanation: ["Безпечніше: додати `amount`, якийсь час віддавати обидва, потім прибрати `total`."],
                refs: [R.oasdiff]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Основи",
                question: "Що контрактний тест НЕ перевіряє?",
                options: [
                    { text: "Що поле `status` є і має тип string", why: "Це якраз контракт." },
                    { text: "Що сума замовлення порахована правильно за правилами знижок", why: "Так: це бізнес-логіка провайдера." },
                    { text: "Що ендпоінт відповідає 200", why: "Перевіряє." },
                    { text: "Що відповідь має потрібну структуру", why: "Перевіряє." }
                ],
                answer: 1,
                explanation: ["Логіку перевіряють тести провайдера."],
                refs: [R.matching]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "OpenAPI",
                question: "Як використати OpenAPI-специфікацію в API-тестах?",
                options: [
                    { text: "Перевіряти відповіді на відповідність схемі зі специфікації", why: "Так." },
                    { text: "Ніяк, це лише документація", why: "Це й контракт." },
                    { text: "Лише показувати в Swagger UI", why: "Замало." },
                    { text: "Копіювати приклади в баг-репорти", why: "Не головне." }
                ],
                answer: 0,
                explanation: ["А ще mock-сервери, генерація тестів і diff специфікацій."],
                refs: [R.openapi]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "OpenAPI",
                question: "Як ловити breaking changes в OpenAPI ще на етапі PR?",
                options: [
                    { text: "Читати специфікацію вручну перед релізом", why: "Пізно й ненадійно." },
                    { text: "Чекати скарг клієнтів", why: "Ні." },
                    { text: "Diff специфікацій main ↔ PR у CI з падінням на breaking changes (наприклад, oasdiff)", why: "Так." },
                    { text: "Видаляти стару специфікацію", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Та сама ідея, що й у can-i-deploy: перевірка до деплою."],
                refs: [R.oasdiff]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Pact",
                scenario: "Consumer-тест фронтенду описує всі 40 полів відповіді `/orders/42`, хоча на екрані використовуються 5.",
                question: "Яка проблема?",
                options: [
                    { text: "Немає проблеми — що більше, то краще", why: "Провайдер не зможе змінювати зайві поля." },
                    { text: "Pact не підтримує 40 полів", why: "Підтримує." },
                    { text: "Контракт має містити лише заголовки", why: "Ні." },
                    { text: "Контракт обмежує провайдера полями, які нікому не потрібні — описувати лише використані", why: "Так." }
                ],
                answer: 3,
                explanation: ["Суть consumer-driven — реальні потреби споживача."],
                refs: [R.matching, R.fowlerCdc]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Основи",
                question: "Де контрактні тести в піраміді тестування?",
                options: [
                    { text: "Замість усіх E2E", why: "Кілька E2E на ключові сценарії лишаються." },
                    { text: "Між unit і E2E: швидше за E2E, перевіряють інтеграцію інтерфейсів", why: "Так." },
                    { text: "Нижче unit", why: "Ні." },
                    { text: "Лише в ручному тестуванні", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Зменшують потребу в E2E для кожної пари сервісів."],
                refs: [R.fowlerContract]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Зміни",
                question: "Чому додавання нового значення в enum відповіді (`status: 'refunded'`) ризиковане?",
                options: [
                    { text: "Старий клієнт може не знати, що робити з невідомим значенням, і зламатися", why: "Так." },
                    { text: "Enum не можна змінювати ніколи", why: "Можна, обережно." },
                    { text: "Це завжди безпечно", why: "Не завжди." },
                    { text: "Змінює URL ендпоінта", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Клієнти мають обробляти невідомі значення; провайдер — попереджати."],
                refs: [R.oasdiff]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Broker",
                scenario: "Провайдер верифікує контракти лише з локального pact-файлу, скопійованого місяць тому.",
                question: "Що не так?",
                options: [
                    { text: "Нічого", why: "Контракт застарів." },
                    { text: "Pact-файли не можна копіювати", why: "Справа не в копіюванні." },
                    { text: "Треба верифікувати двічі", why: "Ні." },
                    { text: "Нові вимоги споживача не перевіряються; брати контракти з Broker і публікувати результати верифікації", why: "Так." }
                ],
                answer: 3,
                explanation: ["Broker — джерело правди про актуальні контракти."],
                refs: [R.broker]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Основи", lang: "text",
                context: "Підхід, коли контракт описує споживач, а провайдер його перевіряє.",
                task: "Як він називається англійською?",
                accept: ["consumer-driven contracts", "consumer-driven contract", "consumer driven contracts", "cdc"],
                hint: "Consumer-…",
                explanation: ["Pact — найвідоміший інструмент."],
                refs: [R.fowlerCdc]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Broker", lang: "text",
                context: "Сервіс, що зберігає pact-файли й результати верифікації.",
                task: "Як він називається?",
                accept: ["pact broker", "broker", "pactflow"],
                hint: "Pact …",
                explanation: ["Будує матрицю сумісності версій."],
                refs: [R.broker]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Pact", lang: "ts",
                context: "Опиши стан провайдера перед взаємодією.",
                task: "Допиши метод.",
                code: "provider\n  .{{blank}}('order 42 exists')\n  .uponReceiving('a request for order 42');",
                accept: ["given"],
                hint: "Given / When / Then.",
                explanation: ["Провайдер реалізує state handler з такою ж назвою."],
                refs: [R.providerStates]
            },
            {
                id: "w-004", type: "write", level: "advanced", category: "Matchers", lang: "ts",
                context: "Відповідь — масив замовлень однакової форми. Опиши його matcher-ом.",
                task: "Допиши matcher.",
                code: "const body = {{blank}}({ id: 42, status: 'paid' });",
                accept: ["eachLike"],
                mistakes: [{ match: "^like$", example: "like", say: "like описує один об'єкт; масив елементів такої форми — eachLike." }],
                hint: "each…",
                explanation: ["`like` — для одного об'єкта."],
                refs: [R.matching]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Broker", lang: "bash",
                context: "Перед деплоєм перевір сумісність версії з продакшеном.",
                task: "Допиши команду.",
                code: "pact-broker {{blank}} --pacticipant web-shop --version \"$GIT_SHA\" --to-environment production",
                accept: ["can-i-deploy"],
                hint: "Чи можна задеплоїти?",
                explanation: ["Після деплою — `record-deployment`."],
                refs: [R.canIDeploy]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "OpenAPI", lang: "text",
                context: "Специфікація для опису REST API (раніше відома як Swagger).",
                task: "Назва?",
                accept: ["openapi", "openapi specification", "oas"],
                hint: "Open…",
                explanation: ["Провайдер-центричний контракт."],
                refs: [R.openapi]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Зміни", lang: "text",
                context: "Зміна API, після якої існуючі клієнти перестають працювати.",
                task: "Як вона називається англійською? Два слова.",
                accept: ["breaking change", "breaking changes"],
                hint: "… change",
                explanation: ["Наприклад, перейменування поля."],
                refs: [R.oasdiff]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Matchers", lang: "text",
                context: "Принцип: споживач ігнорує невідомі поля у відповіді, тож їх додавання нічого не ламає.",
                task: "Як він називається англійською? Два слова.",
                accept: ["tolerant reader", "robustness principle", "postel's law"],
                hint: "Tolerant …",
                explanation: ["Відомий також як закон Постела."],
                refs: [R.fowlerCdc]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Pact", lang: "ts",
                context: "Відповідь провайдера має форму `{ id, status }` — перевір структуру, а не конкретні значення.",
                task: "Допиши matcher.",
                code: "willRespondWith({ status: 200, body: {{blank}}({ id: 42, status: 'paid' }) });",
                accept: ["like"],
                hint: "Схожий на…",
                explanation: ["Тип і структура замість точних значень."],
                refs: [R.matching]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Broker", lang: "bash",
                context: "Після деплою зафіксуй у Broker, яка версія працює в продакшені.",
                task: "Допиши команду.",
                code: "pact-broker {{blank}} --pacticipant web-shop --version \"$GIT_SHA\" --environment production",
                accept: ["record-deployment"],
                hint: "record-…",
                explanation: ["Тоді can-i-deploy знає, з чим перевіряти сумісність."],
                refs: [R.canIDeploy]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Pact", lang: "list",
                context: "Дві ролі в контрактному тестуванні.",
                task: "Перелічи англійською через кому: хто викликає, хто відповідає.",
                accept: ["consumer, provider"],
                hint: "Споживач, постачальник.",
                explanation: ["Сервіс може бути consumer одного API і provider іншого."],
                refs: [R.pactHow]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "OpenAPI", lang: "http",
                context: "Специфікація каже, що успішне створення замовлення повертає 201. Контракт-перевірка отримала:",
                task: "Допиши статус, який відповідає специфікації.",
                code: "HTTP/1.1 {{blank}}\nLocation: /orders/42\nContent-Type: application/json",
                accept: ["201 Created", "201"],
                mistakes: [{ match: "^200", example: "200 OK", say: "200 — загальний успіх; специфікація вимагає 201 Created для створення." }],
                hint: "Created.",
                explanation: ["Зміна 201 → 200 — теж breaking для клієнта, що перевіряє статус."],
                refs: [R.openapi]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Matchers", lang: "ts",
                context: "Consumer-тест. Верифікація провайдера падає щоразу, коли в тестовій БД інша дата створення замовлення.",
                code: [
                    "provider",
                    "  .given('order 42 exists')",
                    "  .uponReceiving('a request for order 42')",
                    "  .withRequest({ method: 'GET', path: '/orders/42' })",
                    "  .willRespondWith({ status: 200, body: { id: 42, status: 'paid', createdAt: '2026-01-15T10:00:00Z' } });"
                ].join("\n"),
                bug: 5,
                fix: "  .willRespondWith({ status: 200, body: like({ id: 42, status: 'paid', createdAt: '2026-01-15T10:00:00Z' }) });",
                notes: { 2: "Стан провайдера.", 3: "Опис взаємодії.", 4: "Запит." },
                hint: "Точні значення чи структура?",
                explanation: ["Точна дата робить контракт крихким. `like` (або regex для формату) перевіряє тип і форму."],
                refs: [R.matching]
            },
            {
                id: "b-002", type: "bug", level: "advanced", category: "Broker", lang: "yaml",
                context: "CI-деплой споживача. Несумісна версія потрапила в продакшен, хоча Broker знав, що верифікація провалилася.",
                code: [
                    "steps:",
                    "  - run: npm test",
                    "  - run: npx pact-broker publish ./pacts --consumer-app-version $GIT_SHA",
                    "  - run: ./deploy.sh production",
                    "  - run: npx pact-broker record-deployment --pacticipant web-shop --version $GIT_SHA --environment production"
                ].join("\n"),
                bug: 4,
                fix: "  - run: npx pact-broker can-i-deploy --pacticipant web-shop --version $GIT_SHA --to-environment production && ./deploy.sh production",
                notes: { 2: "Тести й генерація контракту.", 3: "Публікація.", 5: "Фіксація деплою." },
                hint: "Що мало б перевірити сумісність перед деплоєм?",
                explanation: ["Без can-i-deploy результати верифікації ніхто не перевіряє перед деплоєм."],
                refs: [R.canIDeploy]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "Зміни", lang: "text",
                context: "Changelog API помічає зміни як безпечні. Одна з них насправді breaking.",
                code: [
                    "Orders API v1.8 — non-breaking changes:",
                    "- added optional field `deliveryWindow` to GET /orders/{id};",
                    "- added endpoint GET /orders/{id}/history;",
                    "- field `total` in GET /orders/{id} renamed to `amount`;",
                    "- added optional query param `?expand=items`."
                ].join("\n"),
                bug: 4,
                fix: "- added field `amount` to GET /orders/{id}; `total` is deprecated and still returned;",
                notes: { 2: "Нове необов'язкове поле.", 3: "Новий ендпоінт.", 5: "Новий необов'язковий параметр." },
                hint: "Що станеться з клієнтом, який читає `total`?",
                explanation: ["Перейменування — breaking. Безпечно: додати нове поле, тимчасово віддавати обидва."],
                refs: [R.oasdiff]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "OpenAPI", lang: "yaml",
                context: "Фрагмент OpenAPI для POST /orders. Після зміни старі клієнти отримують 400, хоча зміна позначена як незначна.",
                code: [
                    "requestBody:",
                    "  content:",
                    "    application/json:",
                    "      schema:",
                    "        type: object",
                    "        required: [productId, quantity, deliveryWindow]",
                    "        properties:",
                    "          productId: { type: string }",
                    "          quantity: { type: integer, minimum: 1 }",
                    "          deliveryWindow: { type: string }"
                ].join("\n"),
                bug: 6,
                fix: "        required: [productId, quantity]",
                notes: { 1: "Тіло запиту.", 5: "Об'єкт.", 8: "Товар.", 9: "Кількість.", 10: "Нове поле." },
                hint: "Чи надсилають старі клієнти нове поле?",
                explanation: ["Нове обов'язкове поле запиту — breaking. Нове поле має бути необов'язковим (зі значенням за замовчуванням)."],
                refs: [R.openapi, R.oasdiff]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Pact", lang: "ts",
                prompt: "Напиши consumer-тест Pact для отримання замовлення.",
                code: [
                    "provider",
                    "  .uponReceiving('get order')",
                    "  .withRequest({ method: 'GET', path: '/orders/42' })",
                    "  .willRespondWith({ status: 200, body: { id: 42, status: 'paid', total: 900, items: [], customer: { name: 'Ann', phone: '+380501112233' } } });",
                    "",
                    "await provider.executeTest(async () => {",
                    "  const res = await fetch('https://orders.staging.example.com/orders/42');",
                    "  expect(res.status).toBe(200);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Запит іде на справжній staging, а не на mock-сервер Pact", real: true, why: "Використати `mockServer.url` з `executeTest`." },
                    { text: "Немає provider state (`given`) — провайдер не знає, які дані підготувати", real: true, why: "`given('order 42 exists')`." },
                    { text: "Точні значення замість matchers", real: true, why: "`like(...)`, `eachLike(...)`." },
                    { text: "У контракті поля, які споживач, ймовірно, не використовує (телефон клієнта)", real: true, why: "Лише потрібні поля." },
                    { text: "Pact не підтримує GET-запити", real: false, why: "Підтримує будь-які HTTP-методи." }
                ],
                explanation: ["Consumer-тест перевіряє код споживача проти mock-сервера."],
                refs: [R.pactHow, R.matching]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Pact", lang: "ts",
                prompt: "Налаштуй верифікацію контрактів на стороні провайдера.",
                code: [
                    "await new Verifier({",
                    "  provider: 'orders-api',",
                    "  providerBaseUrl: 'https://orders.prod.example.com',",
                    "  pactUrls: ['./pacts/web-shop-orders-api.json'],",
                    "  publishVerificationResult: false,",
                    "}).verifyProvider();"
                ].join("\n"),
                issues: [
                    { text: "Верифікація проти продакшену", real: true, why: "Локальний чи тестовий інстанс провайдера." },
                    { text: "Локальний файл замість контрактів з Broker", real: true, why: "`pactBrokerUrl` і селектори версій." },
                    { text: "Результат не публікується — can-i-deploy не знатиме про верифікацію", real: true, why: "`publishVerificationResult: true` і `providerVersion`." },
                    { text: "Немає `stateHandlers` для provider states", real: true, why: "Підготовка даних для кожного `given`." },
                    { text: "Verifier не можна запускати з Node.js", real: false, why: "Можна — це частина pact-js." }
                ],
                explanation: ["Верифікація — тест провайдера в CI з результатом у Broker."],
                refs: [R.pactJs, R.providerStates]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "OpenAPI", lang: "ts",
                prompt: "Перевір, що відповідь GET /orders/42 відповідає OpenAPI-схемі.",
                code: [
                    "test('order matches schema', async ({ request }) => {",
                    "  const res = await request.get('/orders/42');",
                    "  const body = await res.json();",
                    "  expect(Object.keys(body).length).toBeGreaterThan(0);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Перевіряється лише, що об'єкт не порожній, а не схема", real: true, why: "Валідувати тіло за схемою зі специфікації (валідатор JSON Schema)." },
                    { text: "Не перевіряється статус-код зі специфікації", real: true, why: "`expect(res.status()).toBe(200)`." },
                    { text: "Тест залежить від того, що замовлення 42 існує", real: true, why: "Створити замовлення в тесті чи через fixture." },
                    { text: "OpenAPI не можна використовувати в Playwright-тестах", real: false, why: "Можна: схему читає валідатор у тесті." }
                ],
                explanation: ["Схема — це і типи, і обов'язкові поля, і формати."],
                refs: [R.openapi]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Зміни", lang: "yaml",
                prompt: "Додай у CI перевірку, що зміни OpenAPI не ламають клієнтів.",
                code: [
                    "on:",
                    "  push:",
                    "    branches: [main]",
                    "jobs:",
                    "  api-diff:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: oasdiff breaking openapi.yaml openapi.yaml || true"
                ].join("\n"),
                issues: [
                    { text: "Специфікація порівнюється сама з собою", real: true, why: "Порівнювати версію з main і з PR." },
                    { text: "`|| true` — крок ніколи не падає", real: true, why: "Падати на breaking changes." },
                    { text: "Запуск лише після push у main — пізно", real: true, why: "На `pull_request`." },
                    { text: "OpenAPI-специфікацію не можна зберігати в репозиторії", real: false, why: "Можна й варто." }
                ],
                explanation: ["Перевірка контракту має блокувати PR, а не повідомляти постфактум."],
                refs: [R.oasdiff]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Основи", lang: "ts",
                prompt: "Заміни всі E2E-тести контрактними, щоб CI був швидшим.",
                code: [
                    "// plan.ts",
                    "export const testPlan = {",
                    "  e2e: [],",
                    "  contract: ['web-shop -> orders-api', 'web-shop -> payments-api'],",
                    "  providerUnit: [],",
                    "};"
                ].join("\n"),
                issues: [
                    { text: "Жодного E2E на ключові сценарії (оплата від початку до кінця)", real: true, why: "Кілька E2E лишаються." },
                    { text: "Немає тестів бізнес-логіки провайдерів — контракти її не перевіряють", real: true, why: "Unit і API-тести провайдерів." },
                    { text: "Контракти лише для частини взаємодій (немає orders-api → payments-api)", real: true, why: "Покрити всі пари, що спілкуються." },
                    { text: "Контрактні тести повільніші за E2E", real: false, why: "Зазвичай набагато швидші." }
                ],
                explanation: ["Контракти зменшують кількість E2E, але не замінюють їх і тести логіки."],
                refs: [R.fowlerContract]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Pact",
                task: "Розстав кроки consumer-driven contract testing з Pact.",
                steps: [
                    "consumer-тест проти mock-сервера Pact",
                    "згенерувати pact-файл",
                    "опублікувати контракт у Broker",
                    "провайдер верифікує контракт і публікує результат",
                    "can-i-deploy перед деплоєм"
                ],
                hint: "Тест → файл → Broker → верифікація → перевірка перед деплоєм.",
                explanation: ["Після деплою — record-deployment."],
                refs: [R.pactHow, R.canIDeploy]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Зміни",
                task: "Розстав кроки безпечного перейменування поля `total` → `amount`.",
                steps: [
                    "додати поле `amount`, залишивши `total`",
                    "позначити `total` як deprecated у специфікації",
                    "оновити споживачів на `amount`",
                    "переконатися через контракти, що `total` більше ніхто не використовує",
                    "прибрати `total`"
                ],
                hint: "Додати → позначити → мігрувати → перевірити → прибрати.",
                explanation: ["Expand and contract — шаблон змін без breaking."],
                refs: [R.fowlerCdc]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Основи",
                front: "Навіщо contract testing?",
                back: ["Ловити несумісність між сервісами, що деплояться окремо, швидко й ізольовано, без повного E2E-середовища. Бізнес-логіку не перевіряє."],
                keyPoints: ["сумісність", "без E2E-середовища", "не логіка"],
                refs: [R.fowlerContract]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Pact",
                front: "Як працює Pact.",
                back: ["Consumer-тест проти mock-сервера → pact-файл → Broker → верифікація провайдера з provider states → can-i-deploy."],
                keyPoints: ["mock-сервер", "pact-файл", "верифікація", "can-i-deploy"],
                refs: [R.pactHow]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Pact",
                front: "Provider states.",
                back: ["`given('order 42 exists')` у контракті; провайдер має state handler, що готує ці дані перед відтворенням взаємодії."],
                keyPoints: ["given", "state handler", "тестові дані"],
                refs: [R.providerStates]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Matchers",
                front: "Matchers у Pact.",
                back: ["like — тип і структура; eachLike — масив такої форми; regex — формат. Описувати лише поля, які споживач використовує."],
                keyPoints: ["like", "eachLike", "regex", "лише потрібні поля"],
                refs: [R.matching]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Broker",
                front: "Pact Broker і can-i-deploy.",
                back: ["Broker зберігає контракти й верифікації (матриця версій). can-i-deploy перевіряє сумісність перед деплоєм; record-deployment фіксує, що де працює."],
                keyPoints: ["матриця", "can-i-deploy", "record-deployment"],
                refs: [R.canIDeploy]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "OpenAPI",
                front: "OpenAPI як контракт.",
                back: ["Валідація відповідей за схемою, mock-сервер зі специфікації, генерація тестів, diff специфікацій у CI для breaking changes."],
                keyPoints: ["схема", "mock", "генерація", "diff"],
                refs: [R.openapi]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Зміни",
                front: "Breaking changes.",
                back: ["Видалити/перейменувати поле, змінити тип, нове обов'язкове поле запиту, змінити статус-код чи URL, звузити значення."],
                keyPoints: ["перейменування", "тип", "обов'язкове поле запиту"],
                refs: [R.oasdiff]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Зміни",
                front: "Non-breaking changes.",
                back: ["Нове необов'язкове поле відповіді, новий ендпоінт, новий необов'язковий параметр — за умови, що клієнти — tolerant reader. Новий enum — ризиковано."],
                keyPoints: ["необов'язкове поле", "новий ендпоінт", "tolerant reader"],
                refs: [R.fowlerCdc]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Зміни",
                front: "Expand and contract.",
                back: ["Додати нове поле поряд зі старим → deprecated → мігрувати споживачів → перевірити контрактами → прибрати старе."],
                keyPoints: ["додати", "deprecated", "мігрувати", "прибрати"],
                refs: [R.fowlerCdc]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Основи",
                front: "Contract testing у піраміді.",
                back: ["Між unit і E2E. Зменшує кількість E2E на кожну пару сервісів, але кілька E2E на ключові сценарії й тести логіки провайдерів лишаються."],
                keyPoints: ["між unit і E2E", "кілька E2E", "тести логіки"],
                refs: [R.fowlerContract]
            }
        ]
    });
})();
