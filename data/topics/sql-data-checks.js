/**
 * Topic: checking data in the database as a QA engineer — what to verify after a UI/API action,
 * integrity checks (duplicates, NULLs, orphans, totals, allowed values, time zones), test data and
 * cleanup, SQL from Playwright tests (pg client fixture, parameterized queries, expect.poll for
 * asynchronous writes), and migrations / performance from a tester's point of view.
 * Same shop schema as sql-basics: users, orders, order_items, products (PostgreSQL dialect).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PG = "https://www.postgresql.org/docs/current";
    const R = {
        constraints: { title: "PostgreSQL: Constraints", url: `${PG}/ddl-constraints.html` },
        transactions: { title: "PostgreSQL: Transactions", url: `${PG}/tutorial-transactions.html` },
        datetime: { title: "PostgreSQL: Date/Time Types (timestamptz)", url: `${PG}/datatype-datetime.html` },
        explain: { title: "PostgreSQL: Using EXPLAIN", url: `${PG}/using-explain.html` },
        alterTable: { title: "PostgreSQL: ALTER TABLE", url: `${PG}/sql-altertable.html` },
        psql: { title: "PostgreSQL: psql", url: `${PG}/app-psql.html` },
        pgpass: { title: "PostgreSQL: The Password File", url: `${PG}/libpq-pgpass.html` },
        nodePg: { title: "node-postgres (pg)", url: "https://node-postgres.com/" },
        pgParams: { title: "node-postgres: Parameterized query", url: "https://node-postgres.com/features/queries#parameterized-query" },
        sqli: { title: "OWASP: SQL Injection Prevention Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html" },
        poll: { title: "Playwright: expect.poll", url: "https://playwright.dev/docs/test-assertions#expectpoll" },
        workerFixtures: { title: "Playwright: Worker-scoped fixtures", url: "https://playwright.dev/docs/test-fixtures#worker-scoped-fixtures" }
    };

    QS.registerTopic({
        id: "sql-data-checks",
        sources: [R.constraints, R.nodePg, R.poll, R.sqli],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "UI — вітрина магазину, база — склад. На вітрині може стояти гарна коробка, а на складі товару немає. Перевірка в БД — зазирнути на склад.",
            qa: "після дії в UI чи API ти перевіряєш не лише повідомлення «Збережено», а що саме записалось: статус, суму, зв'язки."
        },
        intro: [
            {
                title: "Навіщо дивитися в БД",
                blocks: [
                    "UI і відповідь API показують не все: замовлення може відобразитися «оплаченим», а в БД лишитися `new`; сума в UI правильна, а в `orders.total` — без знижки; «видалений» користувач насправді видалений фізично разом з історією.",
                    { list: [
                        "**коли варто**: критичні побічні ефекти (гроші, залишки, статуси, журнал дій), те, чого не видно в UI, відтворення бага;",
                        "**коли ні**: дублювати бізнес-логіку в SQL для кожного UI-тесту — тест стає крихким і залежним від схеми;",
                        "**доступ**: тестове середовище, окремий користувач з мінімальними правами (часто read-only); на prod — не з тестів."
                    ] }
                ]
            },
            {
                title: "Що перевірити після дії",
                blocks: [
                    { list: [
                        "**створено рівно один** рядок (а не нуль чи два — подвійний клік, повтор запиту);",
                        "**поля**: статус, суми, `user_id`, часові мітки, значення за замовчуванням;",
                        "**пов'язані таблиці**: позиції замовлення, платежі, журнал дій;",
                        "**побічні ефекти**: залишок товару зменшився, бонуси нараховано;",
                        "**нічого зайвого** не змінилося: чужі записи, інші товари."
                    ] },
                    { code: "SELECT o.status, o.total, COUNT(i.id) AS items\nFROM orders o\nJOIN order_items i ON i.order_id = o.id\nWHERE o.id = $1\nGROUP BY o.id;\n\nSELECT stock FROM products WHERE id = $2;   -- decreased by the ordered quantity" }
                ]
            },
            {
                title: "Перевірки цілісності",
                blocks: [
                    { simple: "Цілісність — як бухгалтерський баланс: дебет має збігатися з кредитом. Замовлення без оплати чи оплата без замовлення — «гроші, що зникли» в даних." },
                    { list: [
                        "**дублікати** — `GROUP BY LOWER(email) HAVING COUNT(*) > 1`;",
                        "**NULL в обов'язкових** полях — `WHERE email IS NULL OR email = ''`;",
                        "**«сироти»** — дочірні рядки без батька: `LEFT JOIN orders o ... WHERE o.id IS NULL`;",
                        "**узгодженість сум** — `orders.total` = сума позицій;",
                        "**допустимі значення** — `WHERE status NOT IN ('new', 'paid', 'shipped', 'cancelled')`;",
                        "**час** — `timestamptz` зберігає момент часу (у UTC), UI показує в часовому поясі користувача: «вчора» в UI може бути «сьогодні» в БД."
                    ] },
                    "Такі запити зручно зібрати в набір «кожен має повернути 0» — і запускати після міграцій та масових операцій."
                ]
            },
            {
                title: "Тестові дані й прибирання",
                blocks: [
                    { simple: "Тестові дані — як посуд після гостей: хто готував, той і миє. Тест, що створив записи, прибирає їх за собою, інакше наступний тест «їсть з брудної тарілки»." },
                    { list: [
                        "кожен тест створює **свої** дані з унікальним маркером (`qa+<uuid>@example.com`) і не залежить від того, що вже є в БД;",
                        "найшвидше — через API чи SQL, а не через UI;",
                        "прибирання — **від дочірніх до батьківських** таблиць (order_items → orders → users), інакше заважають зовнішні ключі;",
                        "для інтеграційних тестів на власній БД — транзакція з `ROLLBACK` у кінці;",
                        "спільне середовище — без масових `DELETE`/`UPDATE` без точної умови."
                    ] }
                ]
            },
            {
                title: "SQL у тестах Playwright",
                blocks: [
                    { list: [
                        "клієнт **`pg`** (node-postgres) у fixture зі scope `worker`: одне з'єднання на процес, закрити після `use`;",
                        "креди — зі змінних середовища, не в коді;",
                        "**параметризовані запити** (`$1`, `$2`) замість склеювання рядків: без SQL injection і без проблем з лапками в даних (`O'Brien`);",
                        "асинхронні записи (черга, воркер) — `expect.poll`: повторювати запит, поки не з'явиться результат;",
                        "у перевірці — точна кількість (`toHaveLength(1)`), а не «більше нуля»."
                    ] },
                    { code: "export const test = base.extend<{}, { db: Client }>({\n  db: [async ({}, use) => {\n    const db = new Client({ connectionString: process.env.TEST_DB_URL });\n    await db.connect();\n    await use(db);\n    await db.end();\n  }, { scope: 'worker' }],\n});\n\nawait expect.poll(async () =>\n  (await db.query('SELECT status FROM orders WHERE id = $1', [orderId])).rows[0]?.status\n).toBe('paid');" }
                ]
            },
            {
                title: "Міграції й продуктивність",
                blocks: [
                    { list: [
                        "**міграція**: дані не втрачено, нові колонки мають правильні значення для старих рядків, `NOT NULL` без `DEFAULT` на непорожній таблиці падає;",
                        "перевірити до й після: кількість рядків, вибіркові записи, набір «кожен має повернути 0»;",
                        "**відкат** міграції — теж сценарій тестування;",
                        "**повільний запит** — `EXPLAIN ANALYZE` показує план: повний перебір таблиці (`Seq Scan`) на великих даних часто означає відсутній індекс;",
                        "продуктивність перевіряють на обсягах, близьких до реальних: на 10 рядках усе швидко."
                    ] },
                    { code: "EXPLAIN ANALYZE\nSELECT * FROM orders WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Що перевірити",
                question: "Після оформлення замовлення в UI що найважливіше перевірити в БД?",
                options: [
                    { text: "Що в таблиці `orders` більше нуля рядків", why: "Нічого не каже про твоє замовлення." },
                    { text: "Лише що статус — `new`", why: "Мало: суми, позиції й залишки теж критичні." },
                    { text: "Рівно одне нове замовлення з правильними статусом, сумою й власником, його позиції та зменшений залишок товару", why: "Так: сам запис, пов'язані дані й побічний ефект." },
                    { text: "Що таблиця `orders` існує", why: "Це перевірка схеми, а не дії." }
                ],
                answer: 2,
                explanation: ["«Рівно одне» ловить подвійні замовлення від подвійного кліку чи повтору запиту."],
                refs: [R.constraints]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Дублікати",
                question: "Як знайти дублікати email, якщо `Ann@Example.com` і `ann@example.com` — той самий користувач?",
                options: [
                    { text: "`GROUP BY LOWER(email) HAVING COUNT(*) > 1`", why: "Так: порівнюємо без урахування регістру." },
                    { text: "`SELECT DISTINCT email`", why: "Покаже унікальні значення, але не дублікати — і з урахуванням регістру." },
                    { text: "`GROUP BY email HAVING COUNT(*) > 1`", why: "Пропустить дублікати з різним регістром." },
                    { text: "`WHERE email = email`", why: "Завжди true для непорожніх." }
                ],
                answer: 0,
                explanation: ["Знайдений дублікат — привід перевірити, чи є унікальне обмеження (`UNIQUE` на `LOWER(email)`)."],
                refs: [R.constraints]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Цілісність",
                question: "Як знайти позиції замовлень, чиїх замовлень уже немає («сироти»)?",
                options: [
                    { text: "`SELECT * FROM order_items WHERE order_id IS NULL`", why: "Знайде лише позиції без посилання, а не з посиланням на неіснуюче." },
                    { text: "`JOIN orders` і перевірити кількість", why: "INNER JOIN якраз відкине сиріт." },
                    { text: "`SELECT COUNT(*) FROM orders`", why: "Не про позиції." },
                    { text: "`order_items LEFT JOIN orders o ON o.id = i.order_id WHERE o.id IS NULL`", why: "Так: «немає пари» в батьківській таблиці." }
                ],
                answer: 3,
                explanation: ["Сироти з'являються без зовнішнього ключа чи після «ручного» видалення. Їх наявність — баг цілісності."],
                refs: [R.constraints]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Безпека",
                question: "Чому в тестах краще `db.query('... WHERE email = $1', [email])`, ніж склеювати рядок з email?",
                options: [
                    { text: "Так швидше пишеться", why: "Не головне." },
                    { text: "Значення передаються окремо від SQL: немає SQL injection і поломок на лапках у даних (`O'Brien`)", why: "Так: параметризований запит." },
                    { text: "Склеювання рядків заборонене в JavaScript", why: "Дозволене — але небезпечне для SQL." },
                    { text: "`$1` кешує результат", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Тест з `O'Brien` у даних, що падає на синтаксисі SQL, — класичний самозроблений flaky."],
                refs: [R.pgParams, R.sqli]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Асинхронність",
                scenario: "Запис у журнал дій робить фоновий воркер з черги. Тест перевіряє журнал одразу після логіну й іноді падає.",
                question: "Як правильно?",
                options: [
                    { text: "`waitForTimeout(5000)` перед запитом", why: "Повільно й без гарантії." },
                    { text: "Перевіряти журнал лише вручну", why: "Автоматизується." },
                    { text: "`expect.poll` повторює запит до БД, поки запис не з'явиться або не мине таймаут", why: "Так: очікування результату, а не часу." },
                    { text: "Додати `retries: 3`", why: "Маскує, а не виправляє." }
                ],
                answer: 2,
                explanation: [{ code: "await expect.poll(async () =>\n  (await db.query(sql, ['login', user.id])).rows.length\n).toBe(1);" }],
                refs: [R.poll]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Soft delete",
                scenario: "Вимога: «видалений» користувач зникає з UI, але його замовлення лишаються для звітності (soft delete).",
                question: "Що перевірити в БД?",
                options: [
                    { text: "Рядок користувача є, `deleted_at` заповнено, замовлення на місці; активні запити (логін, пошук) його не повертають", why: "Так: перевіряємо саме soft delete." },
                    { text: "Рядка користувача немає", why: "Це hard delete — суперечить вимозі." },
                    { text: "Замовлення видалено разом з користувачем", why: "Суперечить вимозі." },
                    { text: "Нічого: UI вже показав, що користувача немає", why: "UI не скаже, як саме його «видалили»." }
                ],
                answer: 0,
                explanation: ["Окремий кейс: чи можна знову зареєструватися з тим самим email після soft delete."],
                refs: [R.constraints]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Тестові дані",
                question: "У якому порядку прибирати тестові дані з `users`, `orders`, `order_items`?",
                options: [
                    { text: "users → orders → order_items", why: "Зовнішні ключі не дадуть видалити батьківські рядки першими." },
                    { text: "Будь-який порядок", why: "Зовнішні ключі мають значення." },
                    { text: "orders → users → order_items", why: "`order_items` посилаються на orders." },
                    { text: "order_items → orders → users: від дочірніх до батьківських", why: "Так." }
                ],
                answer: 3,
                explanation: ["`ON DELETE CASCADE` робить це автоматично — але тоді варто перевірити, що каскад видаляє лише очікуване."],
                refs: [R.constraints]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Стратегія",
                question: "Чи варто додавати SQL-перевірку в кожен UI-тест?",
                options: [
                    { text: "Так: інакше тест неповний", why: "Тест стане повільним і залежним від схеми." },
                    { text: "Ні: лише для критичних побічних ефектів і того, чого не видно ззовні", why: "Так: гроші, статуси, залишки, журнал дій." },
                    { text: "Ні, ніколи: QA не має доступу до БД", why: "Часто має — і це корисно." },
                    { text: "Так, але лише `SELECT *`", why: "Форма запиту не головна." }
                ],
                answer: 1,
                explanation: ["Решту часто краще перевірити через API — це контракт, а схема БД — деталь реалізації."],
                refs: [R.constraints]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Цілісність",
                question: "Як перевірити, що `orders.total` узгоджений з позиціями замовлення?",
                options: [
                    { text: "Порівняти `o.total` з `SUM(i.quantity * i.price)` по кожному замовленню й шукати розбіжності", why: "Так: `HAVING o.total <> SUM(...)`." },
                    { text: "Перевірити, що `total > 0`", why: "Не ловить неправильну суму." },
                    { text: "Порівняти `total` з UI", why: "UI може рахувати так само неправильно." },
                    { text: "`COUNT(*)` позицій", why: "Кількість не скаже про суму." }
                ],
                answer: 0,
                explanation: ["Якщо є знижки й доставка — вони мають бути частиною формули, і це теж питання до вимог."],
                refs: [R.constraints]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Час",
                scenario: "Замовлення створено 6 грудня о 01:30 за Києвом. У БД `created_at` — 5 грудня 23:30.",
                question: "Це баг?",
                options: [
                    { text: "Так, дата зберігається неправильно", why: "Не обов'язково: це той самий момент у UTC." },
                    { text: "Так, сервер має бути в часовому поясі Києва", why: "Зберігати в UTC — норма." },
                    { text: "Скоріше ні: `timestamptz` показує момент часу в UTC; баг — якщо UI чи звіт «за день» рахує без урахування часового поясу", why: "Так: перевіряй межі днів у звітах." },
                    { text: "Так, бо дата в UI і БД має збігатися", why: "Відображення залежить від часового поясу користувача." }
                ],
                answer: 2,
                explanation: ["Тест-ідеї: дії біля півночі, перехід на літній час, користувачі в різних часових поясах."],
                refs: [R.datetime]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Доступ",
                question: "Автотестам потрібна перевірка даних на prod. Що доречно?",
                options: [
                    { text: "Дати тестам адмінський доступ до prod-БД", why: "Ризик зламати prod і злити дані." },
                    { text: "Запускати з тестів `DELETE` на prod після прогону", why: "Неприпустимо." },
                    { text: "Скопіювати prod-БД на ноутбук", why: "Персональні дані поза захищеним середовищем." },
                    { text: "Перевіряти на тестовому середовищі; для prod — read-only моніторинг і smoke через API, без прямого доступу тестів до БД", why: "Так: мінімальні права й без ризику для даних." }
                ],
                answer: 3,
                explanation: ["Будь-який доступ до БД з тестів — окремий користувач з мінімальними правами."],
                refs: [R.constraints]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Міграції",
                question: "Міграція додає колонку `phone_verified BOOLEAN NOT NULL`. Що перевірити насамперед?",
                options: [
                    { text: "Що колонка має назву англійською", why: "Не головне." },
                    { text: "Що міграція проходить на таблиці з даними і старі рядки отримують правильне значення (`DEFAULT false`), а не падіння чи хибне `true`", why: "Так: `NOT NULL` без `DEFAULT` на непорожній таблиці падає." },
                    { text: "Що таблиця порожня", why: "На prod вона не порожня." },
                    { text: "Що колонка видима в UI", why: "Спершу — дані." }
                ],
                answer: 1,
                explanation: ["Міграцію тестують на копії з реалістичними даними, а не на порожній БД."],
                refs: [R.alterTable]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Playwright",
                question: "Яке scope краще для fixture з'єднання до БД?",
                options: [
                    { text: "`worker`: одне з'єднання на процес, закривається після всіх його тестів", why: "Так: не відкривати з'єднання на кожен тест." },
                    { text: "`test`: нове з'єднання на кожен тест — завжди краще", why: "Працює, але повільніше й навантажує БД." },
                    { text: "Глобальна змінна в модулі без закриття", why: "З'єднання «висітиме», а процес може не завершитися." },
                    { text: "З'єднання не потрібне: `page` уміє робити SQL", why: "Не вміє." }
                ],
                answer: 0,
                explanation: ["Worker-fixture описують другим generic-параметром: `base.extend<{}, { db: Client }>`."],
                refs: [R.workerFixtures]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Що перевірити",
                question: "Як перевірити, що дія «нічого зайвого не змінила»?",
                options: [
                    { text: "Неможливо", why: "Можна, для важливих таблиць." },
                    { text: "Перевірити лише змінений рядок", why: "Не покаже зміни в інших рядках." },
                    { text: "Перезапустити застосунок", why: "Не перевірка." },
                    { text: "Зняти «знімок» важливих даних до дії (кількість, залишки інших товарів, чужі записи) і порівняти після", why: "Так: до/після для того, що могло зачепитися." }
                ],
                answer: 3,
                explanation: ["Класичний баг: `UPDATE` без потрібної умови змінює всі рядки — тест на «свій» рядок його не помітить."],
                refs: [R.transactions]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Дублікати", lang: "sql",
                context: "Дублікати email без урахування регістру.",
                task: "Допиши функцію.",
                code: "SELECT {{blank}}(email), COUNT(*) FROM users GROUP BY LOWER(email) HAVING COUNT(*) > 1;",
                accept: ["LOWER"],
                hint: "Нижній регістр.",
                explanation: ["Групування за `LOWER(email)` зводить різний регістр до одного."],
                refs: [R.constraints]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Цілісність", lang: "sql",
                context: "Позиції, чиїх замовлень немає.",
                task: "Допиши умову.",
                code: "SELECT i.id FROM order_items i LEFT JOIN orders o ON o.id = i.order_id WHERE o.id {{blank}};",
                accept: ["IS NULL"],
                mistakes: [{ match: "=\\s*null", example: "= NULL", say: "З NULL порівнюють через IS." }],
                hint: "Немає пари.",
                explanation: ["`LEFT JOIN` + `IS NULL` — пошук «сиріт»."],
                refs: [R.constraints]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Цілісність", lang: "sql",
                context: "Порожній email: або NULL, або порожній рядок.",
                task: "Допиши логічний оператор.",
                code: "SELECT COUNT(*) FROM users WHERE email IS NULL {{blank}} email = '';",
                accept: ["OR"],
                mistakes: [{ match: "^and$", example: "AND", say: "Значення не може бути одночасно NULL і порожнім рядком." }],
                hint: "Або.",
                explanation: ["Порожній рядок і NULL — різні значення; перевіряють обидва."],
                refs: [R.constraints]
            },
            {
                id: "w-004", type: "write", level: "advanced", category: "Цілісність", lang: "sql",
                context: "Замовлення, де `total` не дорівнює сумі позицій.",
                task: "Допиши агрегат.",
                code: "SELECT o.id FROM orders o JOIN order_items i ON i.order_id = o.id GROUP BY o.id, o.total HAVING o.total <> {{blank}}(i.quantity * i.price);",
                accept: ["SUM"],
                hint: "Сума.",
                explanation: ["Будь-який рядок результату — розбіжність, яку треба пояснити."],
                refs: [R.constraints]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Playwright", lang: "ts",
                context: "Параметризований запит у node-postgres.",
                task: "Допиши плейсхолдер першого параметра.",
                code: "const { rows } = await db.query('SELECT status FROM orders WHERE id = {{blank}}', [orderId]);",
                accept: ["$1"],
                mistakes: [{ match: "^\\?$", example: "?", say: "`?` — плейсхолдер MySQL. У PostgreSQL — `$1`, `$2`…" }],
                hint: "Долар і номер.",
                explanation: ["Значення передаються окремо від SQL — без injection і проблем з лапками."],
                refs: [R.pgParams]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "Асинхронність", lang: "ts",
                context: "Повторюй запит до БД, поки запис не з'явиться.",
                task: "Допиши метод expect.",
                code: "await expect.{{blank}}(async () => (await db.query(sql, [id])).rows.length).toBe(1);",
                accept: ["poll"],
                hint: "Опитування.",
                explanation: ["`expect.poll` — для асинхронних записів (черги, воркери)."],
                refs: [R.poll]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Цілісність", lang: "sql",
                context: "Замовлення зі статусом поза дозволеним набором.",
                task: "Допиши оператор.",
                code: "SELECT id, status FROM orders WHERE status {{blank}} ('new', 'paid', 'shipped', 'cancelled');",
                accept: ["NOT IN"],
                mistakes: [{ match: "^in$", example: "IN", say: "IN поверне якраз допустимі статуси." }],
                hint: "Не в списку.",
                explanation: ["Будь-який рядок — недопустимий статус. (Рядки зі `status IS NULL` перевір окремо.)"],
                refs: [R.constraints]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Тестові дані", lang: "sql",
                context: "Інтеграційний тест на власній БД: усі зміни відкотити в кінці.",
                task: "Допиши команду.",
                code: "BEGIN;\nINSERT INTO users (email) VALUES ('qa@example.com');\n-- checks\n{{blank}};",
                accept: ["ROLLBACK"],
                mistakes: [{ match: "^commit$", example: "COMMIT", say: "COMMIT збереже тестові дані." }],
                hint: "Відкат.",
                explanation: ["Транзакція з ROLLBACK — найчистіше прибирання, якщо застосунок працює в тому самому з'єднанні."],
                refs: [R.transactions]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Тестові дані", lang: "sql",
                context: "Прибирання замовлення: спершу дочірня таблиця.",
                task: "Допиши таблицю.",
                code: "DELETE FROM {{blank}} WHERE order_id = $1;",
                accept: ["order_items"],
                hint: "Позиції замовлення.",
                explanation: ["Далі — `orders`, потім — `users`."],
                refs: [R.constraints]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Час", lang: "sql",
                context: "Замовлення за останні 5 хвилин.",
                task: "Допиши функцію поточного часу.",
                code: "SELECT id FROM orders WHERE created_at >= {{blank}}() - INTERVAL '5 minutes';",
                accept: ["NOW"],
                hint: "Зараз.",
                explanation: ["`NOW()` — поточний момент; але для власних даних надійніше фільтрувати за id чи маркером."],
                refs: [R.datetime]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Продуктивність", lang: "text",
                context: "Команда PostgreSQL, що показує план виконання запиту.",
                task: "Назви її.",
                accept: ["explain", "explain analyze"],
                hint: "Поясни.",
                explanation: ["`EXPLAIN ANALYZE` ще й виконує запит і показує реальний час."],
                refs: [R.explain]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Playwright", lang: "text",
                context: "npm-пакет клієнта PostgreSQL для Node.js.",
                task: "Назви його.",
                accept: ["pg", "node-postgres"],
                hint: "Дві літери.",
                explanation: ["`pg` (node-postgres) — найпоширеніший клієнт."],
                refs: [R.nodePg]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Безпека", lang: "ts",
                context: "Тест падає з синтаксичною помилкою SQL на деяких тестових даних.",
                code: [
                    "test('order is saved as paid', async ({ page, db }) => {",
                    "  const orderId = await placeOrder(page);",
                    "  const { rows } = await db.query(`SELECT status FROM orders WHERE id = '${orderId}'`);",
                    "  expect(rows).toHaveLength(1);",
                    "  expect(rows[0].status).toBe('paid');",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  const { rows } = await db.query('SELECT status FROM orders WHERE id = $1', [orderId]);",
                notes: { 2: "Хелпер, що повертає id свого замовлення, — добре.", 4: "Рівно один рядок — правильно.", 5: "Перевірка статусу." },
                hint: "Як значення потрапляє в SQL?",
                explanation: ["Склеювання рядка — шлях до SQL injection і поломок на лапках. Параметр `$1` передає значення окремо."],
                refs: [R.pgParams, R.sqli]
            },
            {
                id: "b-002", type: "bug", level: "advanced", category: "Асинхронність", lang: "ts",
                context: "Журнал дій пишеться фоновим воркером. Тест падає, хоча запис з'являється через секунду.",
                code: [
                    "test('audit log records the login', async ({ page, db, user }) => {",
                    "  const sql = 'SELECT id FROM audit_log WHERE action = $1 AND user_id = $2';",
                    "  await login(page, user);",
                    "  expect((await db.query(sql, ['login', user.id])).rows).toHaveLength(1);",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await expect.poll(async () => (await db.query(sql, ['login', user.id])).rows.length).toBe(1);",
                notes: { 2: "Параметризований запит — правильно.", 3: "Свій користувач з fixture — без конфліктів з іншими тестами." },
                hint: "Скільки разів виконується запит?",
                explanation: ["Запит виконується один раз, одразу після логіну. `expect.poll` повторює його до таймауту."],
                refs: [R.poll]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "Цілісність", lang: "sql",
                context: "Скрипт перевірок після міграції: кожен запит має повертати 0. Один перевіряє не те.",
                code: [
                    "-- every query must return 0",
                    "SELECT COUNT(*) FROM users WHERE email IS NULL;",
                    "SELECT COUNT(*) FROM order_items i LEFT JOIN orders o ON o.id = i.order_id WHERE o.id IS NULL;",
                    "SELECT COUNT(*) FROM orders WHERE status IN ('new', 'paid', 'shipped', 'cancelled');",
                    "SELECT COUNT(*) FROM (SELECT email FROM users GROUP BY email HAVING COUNT(*) > 1) d;"
                ].join("\n"),
                bug: 4,
                fix: "SELECT COUNT(*) FROM orders WHERE status NOT IN ('new', 'paid', 'shipped', 'cancelled');",
                notes: { 1: "Домовленість для всього набору.", 2: "Обов'язковий email — правильно.", 3: "Пошук «сиріт» — правильно.", 5: "Дублікати — правильно." },
                hint: "Що має рахувати запит, щоб «0» означав «усе добре»?",
                explanation: ["Запит рахує допустимі статуси — він ніколи не поверне 0 на живих даних. Потрібно `NOT IN`."],
                refs: [R.constraints]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "Тестові дані", lang: "text",
                context: "Домовленості команди про тестові дані. Один пункт не спрацює.",
                code: [
                    "Тестові дані для перевірок у БД:",
                    "- кожен тест створює свого користувача з унікальним email;",
                    "- прибирання: спершу DELETE FROM users, потім orders і order_items;",
                    "- доступ до БД — окремий користувач лише з потрібними правами;",
                    "- креди до БД — зі змінних середовища."
                ].join("\n"),
                bug: 3,
                fix: "- прибирання від дочірніх до батьківських: order_items → orders → users;",
                notes: { 2: "Ізоляція даних між тестами.", 4: "Мінімальні права.", 5: "Без секретів у коді." },
                hint: "Що скаже зовнішній ключ?",
                explanation: ["Зовнішні ключі не дадуть видалити користувача, на якого посилаються замовлення."],
                refs: [R.constraints]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Playwright", lang: "ts",
                prompt: "Зроби Playwright fixture з підключенням до БД.",
                code: [
                    "export const test = base.extend<{ db: Client }>({",
                    "  db: async ({}, use) => {",
                    "    const db = new Client({ connectionString: 'postgres://admin:admin123@prod-db.example.com/shop' });",
                    "    await db.connect();",
                    "    await use(db);",
                    "  },",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Логін і пароль прямо в коді", real: true, why: "`process.env.TEST_DB_URL`; засвічений пароль — змінити." },
                    { text: "Підключення до prod-БД з тестів, ще й адміном", real: true, why: "Тестова БД і користувач з мінімальними правами." },
                    { text: "З'єднання не закривається після `use`", real: true, why: "`await db.end()` — інакше процес може «висіти»." },
                    { text: "Нове з'єднання на кожен тест", real: true, why: "Scope `worker` — одне з'єднання на процес." },
                    { text: "`{}` як перший аргумент fixture — синтаксична помилка", real: false, why: "Це звична форма, коли fixture не залежить від інших." }
                ],
                explanation: ["Правильний варіант — у теорії, розділ «SQL у тестах Playwright»."],
                refs: [R.workerFixtures, R.nodePg]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "Що перевірити", lang: "sql",
                prompt: "Перевір у БД замовлення, щойно оформлене тестом.",
                code: [
                    "SELECT *",
                    "FROM orders",
                    "ORDER BY id DESC",
                    "LIMIT 1;"
                ].join("\n"),
                issues: [
                    { text: "«Останнє замовлення» при паралельних тестах чи інших користувачах може бути чужим", real: true, why: "Фільтр за id, отриманим з відповіді, чи за власним користувачем." },
                    { text: "Не перевірено позиції замовлення й залишки", real: true, why: "Побічні ефекти — головна причина дивитися в БД." },
                    { text: "`LIMIT` не підтримується в PostgreSQL", real: false, why: "Підтримується." },
                    { text: "`ORDER BY` не можна поєднувати з `LIMIT`", real: false, why: "Можна — так і роблять." }
                ],
                explanation: [{ code: "SELECT status, total FROM orders WHERE id = $1;\nSELECT product_id, quantity FROM order_items WHERE order_id = $1;" }],
                refs: [R.constraints]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Тестові дані", lang: "ts",
                prompt: "Тест: API створює користувача, перевір запис у БД.",
                code: [
                    "test('creates a user', async ({ request, db }) => {",
                    "  const res = await request.post('/api/users', { data: { email: 'qa@example.com' } });",
                    "  await expect(res).toBeOK();",
                    "  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', ['qa@example.com']);",
                    "  expect(rows.length).toBeGreaterThan(0);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Фіксований email: на другому прогоні — конфлікт або перевірка «проходить» на старому записі", real: true, why: "Унікальний email на кожен прогін." },
                    { text: "`toBeGreaterThan(0)` пропустить дублікати", real: true, why: "`toHaveLength(1)`." },
                    { text: "Не перевірено поля: роль за замовчуванням, `created_at`, хеш пароля замість пароля", real: true, why: "Саме це не видно з відповіді API." },
                    { text: "Немає прибирання створеного користувача", real: true, why: "Видалити після тесту (fixture з `use`)." },
                    { text: "node-postgres не підтримує `$1`", real: false, why: "Підтримує: це його синтаксис параметрів." }
                ],
                explanation: ["Тест, що проходить на даних з попереднього прогону, нічого не перевіряє."],
                refs: [R.pgParams]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Міграції", lang: "sql",
                prompt: "Напиши міграцію: додати користувачам ознаку «телефон підтверджено».",
                code: [
                    "ALTER TABLE users ADD COLUMN phone_verified BOOLEAN NOT NULL;",
                    "UPDATE users SET phone_verified = true;"
                ].join("\n"),
                issues: [
                    { text: "`NOT NULL` без `DEFAULT` на таблиці з даними — міграція впаде", real: true, why: "`ADD COLUMN phone_verified BOOLEAN NOT NULL DEFAULT false`." },
                    { text: "Усім існуючим користувачам виставлено «підтверджено» — хибні дані", real: true, why: "Значення для старих рядків — `false` (або з реальних даних про підтвердження)." },
                    { text: "Типу `BOOLEAN` у PostgreSQL немає", real: false, why: "Є." },
                    { text: "`ALTER TABLE` не вміє додавати колонки", real: false, why: "Вміє: `ADD COLUMN`." }
                ],
                explanation: ["Міграцію перевіряють на копії з реалістичними даними: порожня тестова БД цих проблем не покаже."],
                refs: [R.alterTable]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Доступ", lang: "bash",
                prompt: "Дай команди psql, щоб перевірити й почистити замовлення на staging.",
                code: [
                    "psql postgres://qa:secret@staging-db.example.com/shop -c \"SELECT COUNT(*) FROM orders\"",
                    "psql \"$DATABASE_URL\" -c \"DELETE FROM orders\""
                ].join("\n"),
                issues: [
                    { text: "Пароль у командному рядку — потрапить в історію shell і логи", real: true, why: "Змінна середовища, `.pgpass` чи `PGPASSWORD` з секретів." },
                    { text: "`DELETE FROM orders` без `WHERE` видалить усі замовлення спільного staging", real: true, why: "Видаляти лише свої дані за точною умовою." },
                    { text: "psql не приймає рядок підключення URL", real: false, why: "Приймає." },
                    { text: "`-c` не може виконувати SELECT", real: false, why: "Може: виконує будь-яку команду." }
                ],
                explanation: ["Масові зміни на спільному середовищі ламають роботу всій команді."],
                refs: [R.psql, R.pgpass]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Що перевірити",
                task: "Розстав кроки перевірки БД після дії в UI.",
                steps: [
                    "запам'ятати стан до дії (залишок товару, кількість записів)",
                    "виконати дію в UI",
                    "дочекатися запису в БД (`expect.poll`)",
                    "перевірити створений рядок і його поля",
                    "перевірити пов'язані таблиці й побічні ефекти",
                    "прибрати тестові дані"
                ],
                hint: "До → дія → дочекатися → сам запис → наслідки → прибрати.",
                explanation: ["Без стану «до» не перевіриш, що залишок зменшився саме на замовлену кількість."],
                refs: [R.poll]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Тестові дані",
                task: "Розстав кроки прибирання тестового замовлення з користувачем.",
                steps: [
                    "видалити позиції (`order_items`)",
                    "видалити замовлення (`orders`)",
                    "видалити користувача (`users`)",
                    "перевірити, що «сиріт» не лишилося"
                ],
                hint: "Від дочірніх до батьківських, потім — контроль.",
                explanation: ["Зовнішні ключі не дадуть порушити порядок, якщо вони є. Якщо їх немає — тим важливіша перевірка в кінці."],
                refs: [R.constraints]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Що перевірити",
                front: "Що перевірити в БД після дії?",
                back: ["Рівно один новий запис; його поля (статус, суми, власник, час); пов'язані таблиці; побічні ефекти (залишки, журнал); що нічого зайвого не змінилося."],
                keyPoints: ["рівно один", "поля", "пов'язані таблиці", "побічні ефекти"],
                refs: [R.constraints]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Цілісність",
                front: "Набір перевірок цілісності.",
                back: ["Дублікати (`GROUP BY LOWER(email) HAVING COUNT(*) > 1`), NULL в обов'язкових, «сироти» (`LEFT JOIN ... IS NULL`), узгодженість сум, недопустимі статуси (`NOT IN`). Кожен запит має повертати 0."],
                keyPoints: ["дублікати", "NULL", "сироти", "суми", "статуси"],
                refs: [R.constraints]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Безпека",
                front: "Чому параметризовані запити?",
                back: ["Значення передаються окремо від SQL (`$1` у PostgreSQL, `?` у MySQL): без SQL injection і без поломок на лапках у даних."],
                keyPoints: ["$1", "без injection", "лапки в даних"],
                refs: [R.pgParams, R.sqli]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Асинхронність",
                front: "Запис у БД з'являється асинхронно. Як перевірити?",
                back: ["`expect.poll(async () => ...query...).toBe(...)` — повторює запит до таймауту. Не `waitForTimeout` і не retries."],
                keyPoints: ["expect.poll", "не пауза", "не retries"],
                refs: [R.poll]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Тестові дані",
                front: "Правила тестових даних у БД.",
                back: ["Свої дані з унікальним маркером; створення через API/SQL; прибирання від дочірніх до батьківських; на власній БД — транзакція з ROLLBACK; на спільній — жодних масових змін."],
                keyPoints: ["унікальний маркер", "дочірні першими", "ROLLBACK", "без масових змін"],
                refs: [R.transactions, R.constraints]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Playwright",
                front: "Fixture з'єднання до БД у Playwright.",
                back: ["`pg` Client, scope `worker`, креди з env, `await db.end()` після `use`. Користувач БД з мінімальними правами, тестове середовище."],
                keyPoints: ["scope worker", "env", "db.end()", "мінімальні права"],
                refs: [R.workerFixtures, R.nodePg]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Soft delete",
                front: "Що перевірити при soft delete?",
                back: ["Рядок лишився, `deleted_at` заповнено, пов'язані дані на місці; логін, пошук і списки його не повертають; повторна реєстрація з тим самим email — за вимогами."],
                keyPoints: ["рядок лишився", "deleted_at", "не в активних запитах"],
                refs: [R.constraints]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Час",
                front: "Час у БД vs у UI.",
                back: ["`timestamptz` зберігає момент часу (показується в UTC), UI — у часовому поясі користувача. Баги — у звітах «за день», біля півночі й при переході на літній час."],
                keyPoints: ["UTC", "часовий пояс", "межі днів"],
                refs: [R.datetime]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Міграції",
                front: "Як тестувати міграцію?",
                back: ["На копії з реалістичними даними: дані не втрачено, нові колонки мають правильні значення для старих рядків, `NOT NULL` має `DEFAULT`, перевірки цілісності повертають 0, відкат працює."],
                keyPoints: ["реалістичні дані", "старі рядки", "DEFAULT", "відкат"],
                refs: [R.alterTable]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Продуктивність",
                front: "Запит повільний. З чого почати?",
                back: ["`EXPLAIN ANALYZE`: план і реальний час. `Seq Scan` по великій таблиці з фільтром — часто відсутній індекс. Перевіряти на реалістичних обсягах даних."],
                keyPoints: ["EXPLAIN ANALYZE", "Seq Scan", "індекс", "реальні обсяги"],
                refs: [R.explain]
            }
        ]
    });
})();
