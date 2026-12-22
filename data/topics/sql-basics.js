/**
 * Topic: SQL queries for QA — the logical order of a query, SELECT/WHERE/ORDER BY/LIMIT, NULL and
 * three-valued logic, joins (and the LEFT JOIN + WHERE trap, row multiplication), aggregates with
 * GROUP BY/HAVING, subqueries, EXISTS, CTEs and careful data changes.
 * Examples use one small shop schema: users, orders, order_items, products (PostgreSQL dialect).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PG = "https://www.postgresql.org/docs/current";
    const R = {
        select: { title: "PostgreSQL: SELECT", url: `${PG}/sql-select.html` },
        joins: { title: "PostgreSQL: Joins Between Tables", url: `${PG}/tutorial-join.html` },
        aggregates: { title: "PostgreSQL: Aggregate Functions", url: `${PG}/tutorial-agg.html` },
        comparison: { title: "PostgreSQL: Comparison Functions and Operators (IS NULL)", url: `${PG}/functions-comparison.html` },
        subquery: { title: "PostgreSQL: Subquery Expressions (EXISTS, IN)", url: `${PG}/functions-subquery.html` },
        withQueries: { title: "PostgreSQL: WITH Queries (CTE)", url: `${PG}/queries-with.html` },
        matching: { title: "PostgreSQL: Pattern Matching (LIKE)", url: `${PG}/functions-matching.html` },
        conditional: { title: "PostgreSQL: Conditional Expressions (COALESCE)", url: `${PG}/functions-conditional.html` },
        limit: { title: "PostgreSQL: LIMIT and OFFSET", url: `${PG}/queries-limit.html` },
        transactions: { title: "PostgreSQL: Transactions", url: `${PG}/tutorial-transactions.html` },
        window: { title: "PostgreSQL: Window Functions", url: `${PG}/tutorial-window.html` },
        update: { title: "PostgreSQL: UPDATE", url: `${PG}/sql-update.html` }
    };

    QS.registerTopic({
        id: "sql-basics",
        sources: [R.select, R.joins, R.aggregates, R.comparison],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "База даних — як набір великих таблиць Excel, а SQL — спосіб попросити: «покажи мені рядки, де…». Ти описуєш, ЩО хочеш отримати, а база сама вирішує, як це знайти.",
            qa: "з SQL ти перевіряєш, що дані справді збереглися, готуєш тестові дані й знаходиш баги, які UI ховає."
        },
        intro: [
            {
                title: "Навіщо QA SQL і як читати запит",
                blocks: [
                    "SQL потрібен, щоб **перевірити, що збереглося** насправді, знайти тестові дані з потрібним станом і зрозуміти баг глибше за UI. У прикладах — схема магазину:",
                    { code: "users       (id, email, name, role, phone, created_at, deleted_at)\norders      (id, user_id, status, total, created_at)\norder_items (id, order_id, product_id, quantity, price)\nproducts    (id, name, price, stock)" },
                    "Запит пишуть зверху вниз, але **логічно** він виконується в іншому порядку: `FROM`/`JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`. Звідси правила: аліас із `SELECT` не можна використати у `WHERE`, а агрегат — лише в `HAVING`."
                ]
            },
            {
                title: "SELECT, WHERE, ORDER BY, LIMIT",
                blocks: [
                    { list: [
                        "`SELECT id, email` — конкретні колонки; `SELECT *` — для швидкого погляду, не для перевірок у коді;",
                        "`WHERE` — фільтр рядків: `=`, `<>`, `>`, `IN (...)`, `BETWEEN a AND b` (включно з межами), `LIKE '%@example.com'`;",
                        "`DISTINCT` — прибрати повтори;",
                        "`ORDER BY created_at DESC` — сортування; без нього порядок рядків **не гарантований**;",
                        "`LIMIT 10` — перші N рядків (у SQL Server — `TOP`)."
                    ] },
                    { code: "SELECT id, email, created_at\nFROM users\nWHERE role IN ('admin', 'editor')\n  AND email LIKE '%@example.com'\nORDER BY created_at DESC\nLIMIT 10;" }
                ]
            },
            {
                title: "NULL — «невідомо»",
                blocks: [
                    { simple: "NULL — як порожня графа «дата одруження» в анкеті: не «0» і не «ніколи», а «невідомо». Тому `NULL = NULL` — не true: дві невідомі дати не обов'язково однакові." },
                    { list: [
                        "`NULL` — відсутнє значення; будь-яке порівняння з ним дає «невідомо», тому `WHERE phone = NULL` не повертає **нічого**;",
                        "правильно — `IS NULL` / `IS NOT NULL`;",
                        "`COUNT(*)` рахує рядки, `COUNT(phone)` — лише непорожні значення;",
                        "`COALESCE(phone, 'n/a')` — підставити значення замість `NULL`;",
                        "пастка: `NOT IN (subquery)`, де підзапит повертає хоч один `NULL`, — порожній результат; безпечніше `NOT EXISTS`."
                    ] },
                    { code: "SELECT COUNT(*) AS all_users, COUNT(phone) AS with_phone\nFROM users\nWHERE deleted_at IS NULL;" }
                ]
            },
            {
                title: "JOIN",
                blocks: [
                    { simple: "JOIN — як зіставити два списки: гостей і столики. INNER JOIN — лише гості, яким знайшовся столик. LEFT JOIN — усі гості, а в кого столика немає — з порожнім місцем." },
                    { diagram: "join-venn" },
                    { list: [
                        "`INNER JOIN` (або просто `JOIN`) — лише рядки з парою в обох таблицях;",
                        "`LEFT JOIN` — усі рядки лівої таблиці; там, де пари немає, колонки правої — `NULL`;",
                        "«користувачі без замовлень» — `LEFT JOIN ... WHERE o.id IS NULL`;",
                        "пастка: умова на праву таблицю у `WHERE` після `LEFT JOIN` відкидає рядки з `NULL` — і LEFT стає INNER; таку умову пишуть в `ON`;",
                        "зв'язок «один до багатьох» **множить** рядки: після JOIN з `order_items` кожне замовлення повторюється стільки разів, скільки в ньому позицій, — і `SUM(o.total)` роздувається."
                    ] },
                    { code: "-- all users and their paid orders count (users without paid orders get 0)\nSELECT u.email, COUNT(o.id) AS paid_orders\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id AND o.status = 'paid'\nGROUP BY u.email;" }
                ]
            },
            {
                title: "Агрегати, GROUP BY, HAVING",
                blocks: [
                    { simple: "GROUP BY — як розкласти чеки на купки за магазинами й порахувати суму кожної купки. WHERE відкидає окремі чеки до розкладання, HAVING — цілі купки після." },
                    { list: [
                        "`COUNT`, `SUM`, `AVG`, `MIN`, `MAX` — по групі рядків;",
                        "`GROUP BY status` — одна група на кожне значення; у `SELECT` — лише колонки групування й агрегати;",
                        "`WHERE` фільтрує **рядки до** групування, `HAVING` — **групи після**;",
                        "`COUNT(DISTINCT user_id)` — кількість різних значень."
                    ] },
                    { code: "-- duplicate emails\nSELECT LOWER(email) AS email, COUNT(*) AS cnt\nFROM users\nGROUP BY LOWER(email)\nHAVING COUNT(*) > 1\nORDER BY cnt DESC;" }
                ]
            },
            {
                title: "Підзапити, EXISTS, CTE і зміна даних",
                blocks: [
                    { list: [
                        "підзапит — запит усередині іншого: `WHERE total > (SELECT AVG(total) FROM orders)`;",
                        "`EXISTS (SELECT 1 ...)` — «є хоч один» без дублювання рядків, як було б з JOIN;",
                        "**CTE** — `WITH paid AS (...) SELECT ... FROM paid`: читабельні кроки замість вкладених підзапитів;",
                        "`UPDATE`/`DELETE` без `WHERE` змінюють **усю таблицю**; спершу `SELECT` з тією самою умовою, далі — у транзакції (`BEGIN` … `COMMIT`/`ROLLBACK`);",
                        "діалекти відрізняються (`LIMIT`/`TOP`, функції дат) — уточнюй, яка СУБД у проєкті."
                    ] },
                    { code: "WITH paid AS (\n  SELECT user_id, SUM(total) AS revenue\n  FROM orders\n  WHERE status = 'paid'\n  GROUP BY user_id\n)\nSELECT u.email, p.revenue\nFROM paid p\nJOIN users u ON u.id = p.user_id\nORDER BY p.revenue DESC\nLIMIT 5;" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "NULL",
                question: "Чому `SELECT * FROM users WHERE deleted_at = NULL` не повертає жодного рядка?",
                options: [
                    { text: "У таблиці немає видалених користувачів", why: "Навіть якщо є — запит не поверне їх." },
                    { text: "Порівняння з `NULL` через `=` дає «невідомо», а не true; потрібно `IS NULL`", why: "Так: тризначна логіка SQL." },
                    { text: "`NULL` треба писати в лапках: `'NULL'`", why: "Це рядок «NULL», а не відсутність значення." },
                    { text: "Бракує `LIMIT`", why: "LIMIT не впливає на фільтр." }
                ],
                answer: 1,
                explanation: ["Найчастіша помилка в SQL-перевірках: тест «нічого не знайшов» і пройшов."],
                refs: [R.comparison]
            },
            {
                id: "mc-002", type: "mc", level: "advanced", category: "Порядок виконання",
                question: "Чому `SELECT total * 1.2 AS gross FROM orders WHERE gross > 100` падає з помилкою?",
                options: [
                    { text: "Множення не можна використовувати в SELECT", why: "Можна." },
                    { text: "Аліаси можна давати лише таблицям", why: "Колонкам теж." },
                    { text: "Бракує `GROUP BY`", why: "Групування тут не потрібне." },
                    { text: "`WHERE` логічно виконується раніше за `SELECT`, тому аліасу `gross` ще не існує", why: "Так: повтори вираз або винеси в підзапит чи CTE." }
                ],
                answer: 3,
                explanation: ["Порядок: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. У `ORDER BY` аліас уже можна."],
                refs: [R.select]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "JOIN",
                question: "Що станеться з користувачами без замовлень у `users u LEFT JOIN orders o ON o.user_id = u.id`?",
                options: [
                    { text: "Вони будуть у результаті, а колонки `orders` — `NULL`", why: "Так: LEFT JOIN зберігає всі рядки лівої таблиці." },
                    { text: "Вони зникнуть", why: "Так поводиться INNER JOIN." },
                    { text: "Запит впаде з помилкою", why: "Ні, це нормальний сценарій." },
                    { text: "Для них підставиться перше замовлення з таблиці", why: "SQL нічого не підставляє." }
                ],
                answer: 0,
                explanation: [{ code: "-- users without orders\nSELECT u.email FROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nWHERE o.id IS NULL;" }],
                refs: [R.joins]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "HAVING",
                question: "Чим `WHERE` відрізняється від `HAVING`?",
                options: [
                    { text: "Нічим, це синоніми", why: "Працюють на різних етапах." },
                    { text: "`HAVING` швидший", why: "Справа не в швидкості." },
                    { text: "`WHERE` фільтрує рядки до групування, `HAVING` — групи після; агрегати можна лише в `HAVING`", why: "Так." },
                    { text: "`HAVING` працює лише з JOIN", why: "Не пов'язано з JOIN." }
                ],
                answer: 2,
                explanation: [{ code: "SELECT status, COUNT(*) FROM orders\nWHERE created_at >= '2026-11-01'   -- rows\nGROUP BY status\nHAVING COUNT(*) > 10;              -- groups" }],
                refs: [R.aggregates]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Агрегати",
                question: "Чим `COUNT(*)` відрізняється від `COUNT(phone)`?",
                options: [
                    { text: "Нічим", why: "Різниця — у `NULL`." },
                    { text: "`COUNT(*)` рахує всі рядки, `COUNT(phone)` — лише рядки з непорожнім `phone`", why: "Так: агрегати пропускають `NULL`." },
                    { text: "`COUNT(phone)` рахує різні значення", why: "Це `COUNT(DISTINCT phone)`." },
                    { text: "`COUNT(*)` повільніший у будь-якій СУБД", why: "Не про це питання." }
                ],
                answer: 1,
                explanation: ["Так само `AVG(rating)` рахує середнє лише серед непорожніх оцінок."],
                refs: [R.aggregates]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "JOIN",
                scenario: "Звіт: «усі користувачі та кількість їхніх оплачених замовлень». Запит: `users u LEFT JOIN orders o ON o.user_id = u.id WHERE o.status = 'paid'`. Користувачі без оплат зникли.",
                question: "Чому?",
                options: [
                    { text: "Умова у `WHERE` відкидає рядки, де `o.status` — `NULL`, і LEFT JOIN фактично стає INNER; умову треба перенести в `ON`", why: "Так: класична пастка." },
                    { text: "LEFT JOIN не працює з `COUNT`", why: "Працює." },
                    { text: "Треба RIGHT JOIN", why: "Проблема в місці умови, а не в напрямку." },
                    { text: "Бракує `DISTINCT`", why: "Дублікати тут ні до чого." }
                ],
                answer: 0,
                explanation: [{ code: "LEFT JOIN orders o ON o.user_id = u.id AND o.status = 'paid'" }],
                refs: [R.joins]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "JOIN",
                scenario: "`SUM(o.total)` після `JOIN order_items i ON i.order_id = o.id` більший, ніж реальна виручка.",
                question: "Чому?",
                options: [
                    { text: "`SUM` округлює вгору", why: "Не округлює." },
                    { text: "У `order_items` є ціни з ПДВ", why: "Ми підсумовуємо `o.total`, а не ціни позицій." },
                    { text: "Помилка СУБД", why: "Це очікувана поведінка JOIN." },
                    { text: "Зв'язок «один до багатьох»: кожне замовлення повторюється за кількістю позицій, і `o.total` додається кілька разів", why: "Так: JOIN множить рядки." }
                ],
                answer: 3,
                explanation: ["Рішення: не приєднувати зайву таблицю, агрегувати позиції в підзапиті чи CTE до JOIN."],
                refs: [R.joins, R.aggregates]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "NULL",
                question: "Чому `WHERE id NOT IN (SELECT user_id FROM orders)` повертає порожній результат, хоча користувачі без замовлень є?",
                options: [
                    { text: "`NOT IN` не підтримується в PostgreSQL", why: "Підтримується." },
                    { text: "Підзапит треба брати в лапки", why: "Ні." },
                    { text: "Серед `user_id` є `NULL`: тоді `NOT IN` для кожного рядка дає «невідомо»; безпечніше `NOT EXISTS`", why: "Так: одна порожня клітинка ламає весь фільтр." },
                    { text: "Треба `ORDER BY`", why: "Сортування не впливає на фільтр." }
                ],
                answer: 2,
                explanation: [{ code: "SELECT u.id FROM users u\nWHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id);" }],
                refs: [R.subquery]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "WHERE",
                question: "Що знайде `WHERE email LIKE '%@example.com'`?",
                options: [
                    { text: "Email, що закінчуються на `@example.com`", why: "Так: `%` — будь-яка кількість будь-яких символів." },
                    { text: "Email, що починаються з `@example.com`", why: "Для цього `%` був би в кінці." },
                    { text: "Лише рівно `@example.com`", why: "Для цього — `=`." },
                    { text: "Email, що містять символ `%`", why: "`%` — шаблон, а не символ." }
                ],
                answer: 0,
                explanation: ["`_` — рівно один символ. `ILIKE` у PostgreSQL — без урахування регістру."],
                refs: [R.matching]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "SELECT",
                question: "Що робить `SELECT DISTINCT status FROM orders`?",
                options: [
                    { text: "Рахує замовлення за статусами", why: "Для цього — `GROUP BY` з `COUNT`." },
                    { text: "Повертає кожен статус один раз", why: "Так: прибирає повтори." },
                    { text: "Сортує статуси", why: "Порядок не гарантований без `ORDER BY`." },
                    { text: "Повертає лише унікальні замовлення", why: "Унікальність — за вибраними колонками, тут лише status." }
                ],
                answer: 1,
                explanation: ["Корисно для перевірки: чи немає в БД статусів поза дозволеним набором."],
                refs: [R.select]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Зміна даних",
                question: "Що зробить `UPDATE users SET role = 'admin';` на тестовому середовищі?",
                options: [
                    { text: "Помилку: бракує `WHERE`", why: "SQL виконає запит без `WHERE`." },
                    { text: "Змінить роль лише першому користувачу", why: "Змінить усім." },
                    { text: "Нічого без `COMMIT`", why: "В автокомміті зміна застосується одразу." },
                    { text: "Зробить адмінами **всіх** користувачів — середовище зламане для всієї команди", why: "Так: спершу `SELECT` з умовою, далі — транзакція." }
                ],
                answer: 3,
                explanation: [{ code: "BEGIN;\nUPDATE users SET role = 'admin' WHERE email = 'qa+admin@example.com';\n-- expect: UPDATE 1\nCOMMIT;" }],
                refs: [R.update, R.transactions]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "WHERE",
                question: "Чи входять межі в `WHERE total BETWEEN 100 AND 200`?",
                options: [
                    { text: "Ні, лише значення між ними", why: "Межі включені." },
                    { text: "Лише нижня", why: "Обидві." },
                    { text: "Так, обидві: це `total >= 100 AND total <= 200`", why: "Так — і це важливо для граничних значень." },
                    { text: "Залежить від порядку рядків", why: "Не залежить." }
                ],
                answer: 2,
                explanation: ["Пастка з датами: `BETWEEN '2026-11-01' AND '2026-11-30'` для timestamp не включить 30 листопада після 00:00. Надійніше `>= '2026-11-01' AND < '2026-12-01'`."],
                refs: [R.comparison]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "EXISTS",
                question: "Як отримати користувачів, що мають хоча б одне замовлення, — кожного один раз?",
                options: [
                    { text: "`WHERE EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id)`", why: "Так: перевірка наявності без дублювання рядків." },
                    { text: "`JOIN orders` без додаткових умов", why: "Користувач повториться стільки разів, скільки має замовлень." },
                    { text: "`LEFT JOIN orders`", why: "Поверне ще й користувачів без замовлень." },
                    { text: "`WHERE user_id IS NOT NULL`", why: "У `users` немає `user_id`." }
                ],
                answer: 0,
                explanation: ["`JOIN` + `DISTINCT` теж спрацює, але `EXISTS` прямо каже, що ти перевіряєш."],
                refs: [R.subquery]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "ORDER BY",
                question: "Тест бере «останнє замовлення» через `SELECT * FROM orders LIMIT 1`. Що не так?",
                options: [
                    { text: "`LIMIT` не працює без `WHERE`", why: "Працює." },
                    { text: "Треба `LIMIT 0`", why: "Поверне нуль рядків." },
                    { text: "Нічого: перший рядок — найновіший", why: "Порядок без `ORDER BY` не гарантований." },
                    { text: "Без `ORDER BY created_at DESC` порядок не гарантований, і «перший» рядок може бути будь-яким", why: "Так; і краще фільтрувати за конкретним користувачем чи id." }
                ],
                answer: 3,
                explanation: ["При паралельних тестах «останнє замовлення» взагалі може бути чужим — шукай за id чи унікальним маркером."],
                refs: [R.limit]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "NULL", lang: "sql",
                context: "Знайди невидалених користувачів (`deleted_at` порожній).",
                task: "Допиши умову.",
                code: "SELECT id, email FROM users WHERE deleted_at {{blank}};",
                accept: ["IS NULL"],
                mistakes: [{ match: "=\\s*null", example: "= NULL", say: "Порівняння з NULL через `=` ніколи не буде true." }],
                hint: "IS …",
                explanation: ["`IS NULL` / `IS NOT NULL` — єдиний правильний спосіб перевірити NULL."],
                refs: [R.comparison]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "WHERE", lang: "sql",
                context: "Користувачі з роллю admin або editor.",
                task: "Допиши оператор.",
                code: "SELECT id, email FROM users WHERE role {{blank}} ('admin', 'editor');",
                accept: ["IN"],
                hint: "У списку.",
                explanation: ["`IN (...)` — коротший запис кількох `OR`."],
                refs: [R.comparison]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "WHERE", lang: "sql",
                context: "Користувачі з тестовим доменом.",
                task: "Допиши оператор.",
                code: "SELECT id FROM users WHERE email {{blank}} '%@example.com';",
                accept: ["LIKE", "ILIKE"],
                hint: "Шаблон.",
                explanation: ["`%` — будь-які символи. `ILIKE` (PostgreSQL) — без урахування регістру."],
                refs: [R.matching]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "JOIN", lang: "sql",
                context: "Замовлення з email автора; лише ті, в яких автор існує.",
                task: "Допиши з'єднання.",
                code: "SELECT o.id, u.email FROM orders o {{blank}} users u ON u.id = o.user_id;",
                accept: ["JOIN", "INNER JOIN"],
                hint: "Лише пари з обох таблиць.",
                explanation: ["`JOIN` — те саме, що `INNER JOIN`."],
                refs: [R.joins]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "JOIN", lang: "sql",
                context: "Користувачі без жодного замовлення.",
                task: "Допиши з'єднання.",
                code: "SELECT u.email FROM users u {{blank}} orders o ON o.user_id = u.id WHERE o.id IS NULL;",
                accept: ["LEFT JOIN", "LEFT OUTER JOIN"],
                mistakes: [{ match: "^(inner\\s+)?join$", example: "JOIN", say: "INNER JOIN відкине користувачів без замовлень — саме тих, кого шукаємо." }],
                hint: "Усі рядки лівої таблиці.",
                explanation: ["`LEFT JOIN` + `IS NULL` по правій таблиці — «немає пари»."],
                refs: [R.joins]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Агрегати", lang: "sql",
                context: "Кількість замовлень у кожному статусі.",
                task: "Допиши.",
                code: "SELECT status, COUNT(*) FROM orders {{blank}} status;",
                accept: ["GROUP BY"],
                hint: "Групувати за…",
                explanation: ["Одна група — одне значення status."],
                refs: [R.aggregates]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "HAVING", lang: "sql",
                context: "Email, що трапляються більше одного разу.",
                task: "Допиши.",
                code: "SELECT email, COUNT(*) FROM users GROUP BY email {{blank}} COUNT(*) > 1;",
                accept: ["HAVING"],
                mistakes: [{ match: "^where$", example: "WHERE", say: "WHERE фільтрує рядки до групування; агрегат там не можна." }],
                hint: "Фільтр груп.",
                explanation: ["`HAVING` — умова на групи після `GROUP BY`."],
                refs: [R.aggregates]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "ORDER BY", lang: "sql",
                context: "Найновіше замовлення.",
                task: "Допиши напрям сортування.",
                code: "SELECT * FROM orders ORDER BY created_at {{blank}} LIMIT 1;",
                accept: ["DESC"],
                mistakes: [{ match: "^asc$", example: "ASC", say: "ASC — від найстарішого." }],
                hint: "Від більшого до меншого.",
                explanation: ["`DESC` — спадання; за замовчуванням `ASC`."],
                refs: [R.select]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "NULL", lang: "sql",
                context: "Показати 'n/a', якщо телефону немає.",
                task: "Допиши функцію.",
                code: "SELECT name, {{blank}}(phone, 'n/a') AS phone FROM users;",
                accept: ["COALESCE"],
                hint: "Перше непорожнє значення.",
                explanation: ["`COALESCE` повертає перший аргумент, що не `NULL`."],
                refs: [R.conditional]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Агрегати", lang: "sql",
                context: "Скільки різних користувачів робили замовлення.",
                task: "Допиши.",
                code: "SELECT COUNT({{blank}} user_id) FROM orders;",
                accept: ["DISTINCT"],
                hint: "Різних.",
                explanation: ["`COUNT(DISTINCT col)` — кількість унікальних значень."],
                refs: [R.aggregates]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "EXISTS", lang: "sql",
                context: "Користувачі, в яких є хоча б одне замовлення, — без дублювання.",
                task: "Допиши.",
                code: "SELECT email FROM users u WHERE {{blank}} (SELECT 1 FROM orders o WHERE o.user_id = u.id);",
                accept: ["EXISTS"],
                hint: "Існує.",
                explanation: ["`EXISTS` перевіряє наявність і не множить рядки."],
                refs: [R.subquery]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Порядок виконання", lang: "text",
                context: "Логічний порядок виконання запиту.",
                task: "Яка частина виконується першою? Одне ключове слово.",
                accept: ["from"],
                mistakes: [{ match: "^select$", example: "SELECT", say: "SELECT пишеться першим, але виконується майже останнім." }],
                hint: "Звідки беремо дані.",
                explanation: ["FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT."],
                refs: [R.select]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "NULL", lang: "sql",
                context: "Запит має знайти користувачів без телефону, але завжди повертає 0 рядків.",
                code: [
                    "SELECT id, email",
                    "FROM users",
                    "WHERE phone = NULL",
                    "ORDER BY id;"
                ].join("\n"),
                bug: 3,
                fix: "WHERE phone IS NULL",
                notes: { 1: "Конкретні колонки — добре.", 2: "Правильна таблиця.", 4: "Стабільний порядок — добре." },
                hint: "Чим перевіряють NULL?",
                explanation: ["`= NULL` ніколи не true. Потрібно `IS NULL`."],
                refs: [R.comparison]
            },
            {
                id: "b-002", type: "bug", level: "advanced", category: "JOIN", lang: "sql",
                context: "Звіт «усі користувачі та кількість оплачених замовлень» втрачає користувачів без оплат.",
                code: [
                    "SELECT u.email, COUNT(o.id) AS paid_orders",
                    "FROM users u",
                    "LEFT JOIN orders o ON o.user_id = u.id",
                    "WHERE o.status = 'paid'",
                    "GROUP BY u.email;"
                ].join("\n"),
                bug: 4,
                fix: "  AND o.status = 'paid'",
                notes: { 1: "`COUNT(o.id)` дасть 0 для користувачів без замовлень — правильно.", 3: "LEFT JOIN — правильний вибір.", 5: "Групування за користувачем." },
                hint: "Що умова у WHERE робить з рядками, де `o.status` — NULL?",
                explanation: ["Умова у WHERE відкидає рядки без замовлень, і LEFT JOIN стає INNER. Перенеси її в `ON`."],
                refs: [R.joins]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "HAVING", lang: "sql",
                context: "Запит має знайти email-дублікати, а повертає всіх користувачів.",
                code: [
                    "SELECT email, COUNT(*) AS cnt",
                    "FROM users",
                    "GROUP BY email",
                    "HAVING COUNT(*) > 0",
                    "ORDER BY cnt DESC;"
                ].join("\n"),
                bug: 4,
                fix: "HAVING COUNT(*) > 1",
                notes: { 1: "Email і кількість — те, що треба.", 3: "Групування за email — правильно.", 5: "Найчастіші дублікати зверху." },
                hint: "Скільки разів має трапитися email, щоб бути дублікатом?",
                explanation: ["Кожна група має щонайменше один рядок, тож `> 0` проходять усі. Дублікат — `> 1`."],
                refs: [R.aggregates]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "JOIN", lang: "sql",
                context: "Виручка за користувачами у звіті більша, ніж у бухгалтерії.",
                code: [
                    "SELECT u.email, SUM(o.total) AS revenue",
                    "FROM users u",
                    "JOIN orders o ON o.user_id = u.id",
                    "JOIN order_items i ON i.order_id = o.id",
                    "WHERE o.status = 'paid'",
                    "GROUP BY u.email;"
                ].join("\n"),
                bug: 4,
                fix: "-- no JOIN with order_items: it repeats o.total once per item",
                notes: { 1: "Сума `total` замовлень — правильна метрика.", 3: "Зв'язок користувача з замовленнями — правильний.", 5: "Лише оплачені — правильно.", 6: "Групування за користувачем." },
                hint: "Скільки разів кожне замовлення потрапляє в SUM?",
                explanation: ["Зайвий JOIN з `order_items` повторює кожне замовлення за кількістю позицій — і `SUM(o.total)` роздувається."],
                refs: [R.joins]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "JOIN", lang: "sql",
                prompt: "Напиши запит: користувачі, зареєстровані в листопаді 2026, без жодного замовлення.",
                code: [
                    "SELECT *",
                    "FROM users u",
                    "JOIN orders o ON o.user_id = u.id",
                    "WHERE u.created_at BETWEEN '2026-11-01' AND '2026-11-30'",
                    "  AND o.id IS NULL;"
                ].join("\n"),
                issues: [
                    { text: "INNER JOIN не дає рядків без пари — умова `o.id IS NULL` ніколи не спрацює, результат завжди порожній", real: true, why: "Потрібен LEFT JOIN." },
                    { text: "`BETWEEN ... '2026-11-30'` для timestamp не включить 30 листопада після 00:00", real: true, why: "`created_at >= '2026-11-01' AND created_at < '2026-12-01'`." },
                    { text: "`SELECT *` поверне колонки обох таблиць з однаковими іменами (`id`, `created_at`)", real: true, why: "Вибери потрібні колонки користувача." },
                    { text: "`BETWEEN` не підтримується в SQL", real: false, why: "Підтримується; пастка лише з межами для дат." }
                ],
                explanation: [{ code: "SELECT u.id, u.email\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nWHERE u.created_at >= '2026-11-01' AND u.created_at < '2026-12-01'\n  AND o.id IS NULL;" }],
                refs: [R.joins, R.comparison]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Агрегати", lang: "sql",
                prompt: "Топ-5 товарів за кількістю проданих одиниць.",
                code: [
                    "SELECT p.name, SUM(i.quantity) AS sold",
                    "FROM products p",
                    "JOIN order_items i ON i.product_id = p.id",
                    "GROUP BY p.name",
                    "LIMIT 5;"
                ].join("\n"),
                issues: [
                    { text: "Немає `ORDER BY sold DESC` — це 5 випадкових товарів, а не топ", real: true, why: "LIMIT без сортування бере будь-які рядки." },
                    { text: "Групування за назвою зливає різні товари з однаковою назвою", real: true, why: "`GROUP BY p.id, p.name`." },
                    { text: "Враховано скасовані й неоплачені замовлення", real: true, why: "Приєднати `orders` і фільтрувати за статусом." },
                    { text: "`SUM` не можна використовувати разом із `GROUP BY`", real: false, why: "Саме так агрегати й використовують." }
                ],
                explanation: ["Перевіряй AI-запит на маленьких даних, де відповідь знаєш заздалегідь."],
                refs: [R.aggregates, R.limit]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Зміна даних", lang: "sql",
                prompt: "Прибери тестових користувачів і їхні замовлення на staging.",
                code: [
                    "DELETE FROM users WHERE email LIKE '%test%';",
                    "DELETE FROM orders WHERE user_id NOT IN (SELECT id FROM users);"
                ].join("\n"),
                issues: [
                    { text: "`'%test%'` зачепить реальних користувачів (contest@…, tester.anna@…)", real: true, why: "Тестові дані мітять однозначно: `qa+...@example.com` чи окрема колонка." },
                    { text: "Порядок: спершу користувачі — зовнішній ключ заблокує видалення або лишить «осиротілі» замовлення", real: true, why: "Видаляють від дочірніх таблиць до батьківських: order_items → orders → users." },
                    { text: "Без транзакції й попереднього `SELECT COUNT(*)` з тією самою умовою", real: true, why: "Спершу подивитися, що видалиться; потім — у транзакції." },
                    { text: "`DELETE` вимагає вказати колонки", real: false, why: "`DELETE FROM table WHERE ...` видаляє рядки цілком." }
                ],
                explanation: ["Масове видалення на спільному середовищі — дія, що потребує подвійної перевірки."],
                refs: [R.transactions]
            },
            {
                id: "ai-004", type: "review", level: "basic", category: "NULL", lang: "sql",
                prompt: "Кількість активних (не видалених) користувачів за ролями, без адмінів.",
                code: [
                    "SELECT role, COUNT(email) AS users",
                    "FROM users",
                    "WHERE deleted_at = NULL",
                    "GROUP BY role",
                    "HAVING role <> 'admin';"
                ].join("\n"),
                issues: [
                    { text: "`deleted_at = NULL` ніколи не true — результат порожній", real: true, why: "`deleted_at IS NULL`." },
                    { text: "`COUNT(email)` не врахує користувачів з порожнім email", real: true, why: "Рахуєш користувачів — `COUNT(*)`." },
                    { text: "`HAVING` з умовою на колонку групування не спрацює", real: false, why: "Спрацює; але природніше відфільтрувати рядки у `WHERE`." },
                    { text: "Аліас `users` збігається з назвою таблиці — синтаксична помилка", real: false, why: "Допустимо, хоч і не найкраще ім'я." }
                ],
                explanation: [{ code: "SELECT role, COUNT(*) AS users\nFROM users\nWHERE deleted_at IS NULL AND role <> 'admin'\nGROUP BY role;" }],
                refs: [R.comparison, R.aggregates]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "Агрегати", lang: "sql",
                prompt: "Останнє замовлення кожного користувача з його сумою.",
                code: [
                    "SELECT user_id, MAX(created_at) AS last_order, total",
                    "FROM orders",
                    "GROUP BY user_id;"
                ].join("\n"),
                issues: [
                    { text: "`total` не в `GROUP BY` і не в агрегаті: PostgreSQL відмовить, MySQL поверне суму з довільного рядка", real: true, why: "Потрібна window-функція (`ROW_NUMBER()`) або JOIN з максимальною датою." },
                    { text: "`MAX` не працює з датами", real: false, why: "Працює." },
                    { text: "У `GROUP BY` треба перелічити всі колонки таблиці", real: false, why: "Лише колонки, що вибираються без агрегату." },
                    { text: "Якщо два замовлення мають однаковий `created_at`, «останнє» неоднозначне", real: true, why: "Додай другий ключ сортування, наприклад `id DESC`." }
                ],
                explanation: [{ code: "SELECT user_id, created_at, total FROM (\n  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC, id DESC) AS rn\n  FROM orders o\n) t\nWHERE rn = 1;" }],
                refs: [R.window, R.aggregates]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "advanced", category: "Порядок виконання",
                task: "Розстав частини запиту в логічному порядку виконання.",
                steps: ["FROM / JOIN", "WHERE", "GROUP BY", "HAVING", "SELECT", "ORDER BY", "LIMIT"],
                hint: "Звідки → які рядки → групи → які групи → що показати → як сортувати → скільки.",
                explanation: ["Звідси: аліас із SELECT недоступний у WHERE, але доступний в ORDER BY."],
                refs: [R.select]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Зміна даних",
                task: "Розстав кроки безпечного UPDATE на тестовому середовищі.",
                steps: [
                    "`BEGIN` — відкрити транзакцію",
                    "`SELECT` з тією самою умовою й перевірити кількість рядків",
                    "виконати `UPDATE ... WHERE ...`",
                    "звірити кількість змінених рядків (`UPDATE N`)",
                    "`COMMIT`, якщо все збігається, інакше `ROLLBACK`"
                ],
                hint: "Відкрити → подивитися → змінити → звірити → зафіксувати.",
                explanation: ["Транзакція дає шанс відкотити помилку, поки її ніхто не побачив."],
                refs: [R.transactions]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Порядок виконання",
                front: "Логічний порядок виконання запиту.",
                back: ["FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. Тому аліас із SELECT не працює у WHERE, а агрегат — лише в HAVING."],
                keyPoints: ["FROM першим", "SELECT майже останнім", "агрегат — у HAVING"],
                refs: [R.select]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "NULL",
                front: "Як працювати з NULL?",
                back: ["`IS NULL` / `IS NOT NULL`, а не `=`. `COUNT(col)` пропускає NULL. `COALESCE(col, 'n/a')` — підставити значення. `NOT IN` з NULL у підзапиті — порожній результат; краще `NOT EXISTS`."],
                keyPoints: ["IS NULL", "COUNT(col) пропускає", "COALESCE", "NOT EXISTS"],
                refs: [R.comparison]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "JOIN",
                front: "INNER JOIN vs LEFT JOIN.",
                back: ["INNER — лише рядки з парою. LEFT — усі рядки лівої таблиці, без пари — NULL справа. «Немає пари» — `LEFT JOIN ... WHERE right.id IS NULL`."],
                keyPoints: ["INNER — пари", "LEFT — усі зліва", "IS NULL — немає пари"],
                refs: [R.joins]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "JOIN",
                front: "Дві пастки JOIN.",
                back: ["1) Умова на праву таблицю у WHERE після LEFT JOIN робить його INNER — пиши її в ON. 2) Зв'язок «один до багатьох» множить рядки й роздуває SUM/COUNT."],
                keyPoints: ["умова в ON", "множення рядків", "роздутий SUM"],
                refs: [R.joins]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "HAVING",
                front: "WHERE vs HAVING.",
                back: ["WHERE — рядки до групування. HAVING — групи після; лише там можна агрегати (`HAVING COUNT(*) > 1`)."],
                keyPoints: ["WHERE — рядки", "HAVING — групи", "агрегати в HAVING"],
                refs: [R.aggregates]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Агрегати",
                front: "COUNT(*), COUNT(col), COUNT(DISTINCT col).",
                back: ["Усі рядки; непорожні значення; різні непорожні значення."],
                keyPoints: ["усі рядки", "без NULL", "унікальні"],
                refs: [R.aggregates]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "WHERE",
                front: "Оператори WHERE, які варто знати.",
                back: ["`IN (...)`, `BETWEEN a AND b` (включно; обережно з датами), `LIKE` з `%` і `_` (`ILIKE` — без регістру), `IS NULL`, `<>`."],
                keyPoints: ["IN", "BETWEEN включно", "LIKE % _", "IS NULL"],
                refs: [R.comparison, R.matching]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "EXISTS",
                front: "EXISTS, підзапит і CTE.",
                back: ["`EXISTS (SELECT 1 ...)` — «є хоч один» без дублювання. Підзапит — запит усередині запиту. CTE (`WITH x AS (...)`) — іменовані кроки для читабельності."],
                keyPoints: ["EXISTS без дублів", "підзапит", "WITH — кроки"],
                refs: [R.subquery, R.withQueries]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "ORDER BY",
                front: "ORDER BY і LIMIT.",
                back: ["Без ORDER BY порядок не гарантований, тож `LIMIT 1` без сортування — випадковий рядок. «Останнє» — `ORDER BY created_at DESC, id DESC LIMIT 1`, і краще з фільтром за власними даними."],
                keyPoints: ["порядок не гарантований", "DESC", "фільтр за своїми даними"],
                refs: [R.limit]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Зміна даних",
                front: "Як безпечно змінювати дані на тестовому середовищі?",
                back: ["Спершу SELECT з тією самою умовою, потім транзакція: BEGIN → UPDATE/DELETE з WHERE → звірити кількість → COMMIT або ROLLBACK. Видаляти від дочірніх таблиць до батьківських."],
                keyPoints: ["SELECT спершу", "транзакція", "WHERE", "дочірні першими"],
                refs: [R.transactions, R.update]
            }
        ]
    });
})();
