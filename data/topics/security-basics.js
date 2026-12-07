/**
 * Topic: security basics for QA — the OWASP Top 10 as "what to check", broken access control and
 * IDOR, XSS (reflected, stored, DOM) and output escaping, SQL injection, authentication and
 * sessions (cookie flags, logout, rate limiting), sensitive data exposure, security headers and
 * CORS, dependency scanning, tools (OWASP ZAP, Burp) and testing only where you are allowed to.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const OWASP = "https://owasp.org";
    const CS = "https://cheatsheetseries.owasp.org/cheatsheets";
    const MDN = "https://developer.mozilla.org/en-US/docs/Web";
    const R = {
        top10: { title: "OWASP Top 10", url: `${OWASP}/www-project-top-ten/` },
        wstg: { title: "OWASP Web Security Testing Guide", url: `${OWASP}/www-project-web-security-testing-guide/` },
        idor: { title: "OWASP Cheat Sheet: Insecure Direct Object Reference Prevention", url: `${CS}/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html` },
        xss: { title: "OWASP Cheat Sheet: Cross Site Scripting Prevention", url: `${CS}/Cross_Site_Scripting_Prevention_Cheat_Sheet.html` },
        sqli: { title: "OWASP Cheat Sheet: SQL Injection Prevention", url: `${CS}/SQL_Injection_Prevention_Cheat_Sheet.html` },
        session: { title: "OWASP Cheat Sheet: Session Management", url: `${CS}/Session_Management_Cheat_Sheet.html` },
        auth: { title: "OWASP Cheat Sheet: Authentication", url: `${CS}/Authentication_Cheat_Sheet.html` },
        cookies: { title: "MDN: Set-Cookie (HttpOnly, Secure, SameSite)", url: `${MDN}/HTTP/Headers/Set-Cookie` },
        csp: { title: "MDN: Content Security Policy", url: `${MDN}/HTTP/CSP` },
        hsts: { title: "MDN: Strict-Transport-Security", url: `${MDN}/HTTP/Headers/Strict-Transport-Security` },
        cors: { title: "MDN: CORS", url: `${MDN}/HTTP/CORS` },
        zap: { title: "ZAP by Checkmarx: Getting started", url: "https://www.zaproxy.org/getting-started/" },
        npmAudit: { title: "npm Docs: npm audit", url: "https://docs.npmjs.com/cli/commands/npm-audit" },
        pwApi: { title: "Playwright: API testing", url: "https://playwright.dev/docs/api-testing" }
    };

    QS.registerTopic({
        id: "security-basics",
        sources: [R.top10, R.wstg, R.xss, R.idor],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Безпека для QA — як перевірити новий будинок не лише на «двері відчиняються ключем», а й на «двері не відчиняються шпилькою, а вікно першого поверху не відкривається ззовні».",
            qa: "QA не замінює пентестера, але найчастіші діри — доступ до чужих даних, ін'єкції, витоки в логах — знаходяться звичайними перевірками, якщо знати, куди дивитися."
        },
        intro: [
            {
                title: "Роль QA в безпеці",
                blocks: [
                    { list: [
                        "QA не замінює пентестера, але ловить **типові** вразливості дешево й рано: доступи, валідацію, сесії, витоки даних;",
                        "**OWASP Top 10** — список найпоширеніших категорій ризиків вебзастосунків; **Broken Access Control** на першому місці;",
                        "OWASP Web Security Testing Guide — детальний посібник «що й як перевіряти»;",
                        "**тестувати лише там, де дозволено**: свої тестові стенди, з погодженням команди; не на продакшені й не на чужих системах;",
                        "знайдену вразливість не публікують у відкритому трекері — окремий приватний канал."
                    ] }
                ]
            },
            {
                title: "Контроль доступу та IDOR",
                blocks: [
                    { list: [
                        "**IDOR** (Insecure Direct Object Reference): змінив `/api/orders/42` на `/api/orders/43` — і бачиш чуже замовлення;",
                        "перевіряти **на сервері**, а не в UI: схована кнопка «Видалити» не захищає, якщо API приймає запит;",
                        "матриця ролей: що може гість, користувач, менеджер, адмін — і перевірка API кожної дії кожною роллю;",
                        "горизонтальна ескалація — доступ до даних іншого користувача тієї ж ролі; вертикальна — до функцій вищої ролі;",
                        "очікувана відповідь на чужий ресурс — `403` або `404`, а не `200`."
                    ] },
                    { code: "test('user cannot read another user order', async ({ request }) => {\n  // token of user B, order belongs to user A\n  const res = await request.get('/api/orders/42', {\n    headers: { Authorization: `Bearer ${process.env.USER_B_TOKEN}` },\n  });\n  expect([403, 404]).toContain(res.status());\n});" }
                ]
            },
            {
                title: "XSS та ін'єкції",
                blocks: [
                    { simple: "Ін'єкція — як записка в замовленні «і ще віддайте касу»: якщо кухар без розбору виконує все написане, проблема не в записці, а в кухарі. Сервер має сприймати введення як дані, а не як команди." },
                    { list: [
                        "**XSS** — браузер виконує скрипт, вставлений користувачем: **reflected** (з URL), **stored** (збережено в базі, бачать усі), **DOM-based** (у JS на клієнті);",
                        "перевірка QA: ввести у поля безпечний маркер на кшталт `<b>qa</b>` або `<img src=x onerror=alert(1)>` на тестовому стенді й переконатися, що він показується як **текст**, а не виконується;",
                        "захист — екранування виводу, CSP, не використовувати `innerHTML` з даними користувача;",
                        "**SQL injection** — дані користувача потрапляють у SQL як код; ознака — помилка БД чи дивна поведінка на `'`;",
                        "захист — параметризовані запити, а не склеювання рядків."
                    ] },
                    { code: "-- vulnerable: string concatenation\nSELECT * FROM users WHERE email = '' OR '1'='1';\n-- safe: parameterized query\nSELECT * FROM users WHERE email = $1;" }
                ]
            },
            {
                title: "Аутентифікація й сесії",
                blocks: [
                    { list: [
                        "cookie сесії з прапорцями **HttpOnly** (недоступна з JS), **Secure** (лише HTTPS), **SameSite** (захист від CSRF);",
                        "після **logout** токен чи сесія мають стати недійсними на сервері — повторний запит зі старим токеном → `401`;",
                        "**rate limiting** / блокування після багатьох невдалих спроб входу;",
                        "однакове повідомлення для «немає такого email» і «неправильний пароль» — щоб не розкривати, які акаунти існують;",
                        "відновлення пароля: одноразове посилання з коротким терміном дії;",
                        "зміна пароля завершує інші сесії (або пропонує це)."
                    ] }
                ]
            },
            {
                title: "Витоки даних, заголовки, CORS",
                blocks: [
                    { simple: "CORS — як правило в офісі «відвідувачів з інших компаній пускаємо лише за списком». Його виконує браузер, а не сервер, тому curl і Postman цим правилом не обмежені." },
                    { list: [
                        "**зайві дані у відповідях API**: хеш пароля, внутрішні id, чужі email — UI їх не показує, але Network бачить;",
                        "секрети в URL (`?token=...`) потрапляють у логи, історію й Referer;",
                        "детальні stack trace і помилки БД у відповідях продакшену;",
                        "заголовки: `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options` / `frame-ancestors`;",
                        "**CORS**: `Access-Control-Allow-Origin: *` разом з credentials — не дозволено браузером; віддзеркалення будь-якого Origin з credentials — небезпечно;",
                        "завантаження файлів: тип, розмір, ім'я файлу, чи не виконується завантажене."
                    ] }
                ]
            },
            {
                title: "Інструменти й автоматизація",
                blocks: [
                    { list: [
                        "**OWASP ZAP** і **Burp Suite** — проксі для аналізу й зміни запитів, автоматичне сканування (лише на дозволених стендах);",
                        "`npm audit` / Dependabot — відомі вразливості в залежностях;",
                        "автотести на доступи через API (`request`) з різними ролями — дешевий і стабільний захист від IDOR-регресій;",
                        "перевірка заголовків і прапорців cookies у тестах;",
                        "секрети — у secret storage CI, ніколи в коді й не в логах тестів."
                    ] },
                    { code: "test('session cookie is protected', async ({ page, context }) => {\n  await page.goto('/login');\n  // ... log in ...\n  const session = (await context.cookies()).find((c) => c.name === 'session');\n  expect(session).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' });\n});" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Контроль доступу",
                scenario: "Користувач змінює в адресі `/orders/42` на `/orders/43` і бачить чуже замовлення.",
                question: "Як називається вразливість?",
                options: [
                    { text: "XSS", why: "XSS — виконання скрипта." },
                    { text: "SQL injection", why: "Нічого не вставляється в запит." },
                    { text: "IDOR — порушення контролю доступу", why: "Так." },
                    { text: "CSRF", why: "CSRF — запит від імені жертви з іншого сайту." }
                ],
                answer: 2,
                explanation: ["Сервер має перевіряти, що ресурс належить поточному користувачу."],
                refs: [R.idor]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Контроль доступу",
                question: "Кнопку «Видалити користувача» сховано для звичайних користувачів. Чи цього достатньо?",
                options: [
                    { text: "Ні: треба перевірити, що API відмовляє (403) звичайному користувачу", why: "Так: UI — не захист." },
                    { text: "Так, без кнопки дію не виконати", why: "Запит можна надіслати напряму." },
                    { text: "Так, якщо кнопка сірого кольору", why: "Ні." },
                    { text: "Лише якщо є CAPTCHA", why: "Не про це." }
                ],
                answer: 0,
                explanation: ["Перевірка прав — на сервері для кожного запиту."],
                refs: [R.top10]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Етика",
                question: "Де QA може перевіряти вразливості?",
                options: [
                    { text: "На будь-якому сайті в інтернеті", why: "Без дозволу це незаконно." },
                    { text: "На продакшені без попередження", why: "Ризик для користувачів і даних." },
                    { text: "На сайті конкурента", why: "Ні." },
                    { text: "На тестових стендах свого продукту, з погодженням команди", why: "Так." }
                ],
                answer: 3,
                explanation: ["Сканери й навантаження на продакшені — лише за окремою домовленістю."],
                refs: [R.wstg]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "XSS",
                question: "Коментар `<img src=x onerror=alert(1)>` після збереження показує alert кожному, хто відкриває сторінку. Який це тип XSS?",
                options: [
                    { text: "Reflected", why: "Reflected — з параметра запиту, не зберігається." },
                    { text: "Stored", why: "Так: збережено й показується всім." },
                    { text: "DOM-based", why: "DOM-based виникає в клієнтському JS без участі сервера." },
                    { text: "Self-XSS", why: "Тут уражені інші користувачі." }
                ],
                answer: 1,
                explanation: ["Stored XSS — найнебезпечніший: уражає всіх відвідувачів."],
                refs: [R.xss]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "XSS",
                question: "Як має відображатися введений у профіль текст `<b>qa</b>`?",
                options: [
                    { text: "Жирним словом «qa»", why: "Тоді HTML не екранується — ознака XSS-ризику." },
                    { text: "Порожнім місцем", why: "Дані втрачено." },
                    { text: "Як текст `<b>qa</b>`", why: "Так: дані екрановано." },
                    { text: "Помилкою 500", why: "Сервер має обробляти будь-який текст." }
                ],
                answer: 2,
                explanation: ["Безпечний маркер без скриптів — хороший перший крок перевірки."],
                refs: [R.xss]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Сесії",
                question: "Що означає прапорець `HttpOnly` у cookie сесії?",
                options: [
                    { text: "JavaScript на сторінці не може прочитати cookie — XSS не вкраде сесію", why: "Так." },
                    { text: "Cookie передається лише по HTTP, не HTTPS", why: "Це не так; про HTTPS — `Secure`." },
                    { text: "Cookie видаляється при закритті вкладки", why: "Це session cookie без терміну." },
                    { text: "Cookie не надсилається з інших сайтів", why: "Це `SameSite`." }
                ],
                answer: 0,
                explanation: ["Три прапорці сесії: HttpOnly, Secure, SameSite."],
                refs: [R.cookies]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Сесії",
                question: "Що перевірити після logout?",
                options: [
                    { text: "Що кнопка «Вийти» зелена", why: "Не про безпеку." },
                    { text: "Що сторінка логіну відкрилася — цього досить", why: "Старий токен може лишатися дійсним." },
                    { text: "Що cookie видалилася лише в браузері", why: "Важливо, що сесія недійсна на сервері." },
                    { text: "Що запит зі старим токеном чи cookie повертає 401", why: "Так: сесію анульовано на сервері." }
                ],
                answer: 3,
                explanation: ["Скопіюй токен до logout і повтори запит після — через cURL чи `request`."],
                refs: [R.session]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Аутентифікація",
                question: "Форма логіну пише «Користувача не знайдено» або «Неправильний пароль». У чому ризик?",
                options: [
                    { text: "Жодного: повідомлення корисні", why: "Корисні й зловмиснику." },
                    { text: "Можна дізнатися, які email зареєстровані (user enumeration)", why: "Так: одне повідомлення для обох випадків." },
                    { text: "Пароль передається відкритим текстом", why: "З повідомлень цього не видно." },
                    { text: "Сторінка працює повільніше", why: "Ні." }
                ],
                answer: 1,
                explanation: ["«Неправильний email або пароль» — безпечніше формулювання."],
                refs: [R.auth]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Витоки даних",
                question: "UI профілю показує лише ім'я, а відповідь `/api/me` містить `passwordHash` і `internalNotes`. Це…",
                options: [
                    { text: "Витік зайвих даних — баг безпеки, навіть якщо UI їх не показує", why: "Так: будь-хто бачить це в Network." },
                    { text: "Нормально, бо UI їх не показує", why: "API доступне напряму." },
                    { text: "Проблема продуктивності", why: "Насамперед безпеки." },
                    { text: "Баг верстки", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Дивись у відповіді API, а не лише в UI."],
                refs: [R.top10]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Ін'єкції",
                question: "Введення `'` в поле пошуку повертає 500 з текстом `syntax error at or near \"'\"`. Що це означає?",
                options: [
                    { text: "Нормальна валідація", why: "Валідація не дає помилок БД." },
                    { text: "Проблема з шрифтами", why: "Ні." },
                    { text: "Ймовірна SQL injection: дані потрапляють у SQL як код, і ще й розкривається помилка БД", why: "Так." },
                    { text: "Баг кешу", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Баг-репорт без експлуатації: крок, відповідь, ризик. Рішення — параметризовані запити."],
                refs: [R.sqli]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Заголовки",
                question: "Який заголовок змушує браузер завжди використовувати HTTPS для домену?",
                options: [
                    { text: "`Content-Security-Policy`", why: "CSP — звідки можна завантажувати ресурси." },
                    { text: "`X-Content-Type-Options`", why: "Забороняє вгадувати тип вмісту." },
                    { text: "`Access-Control-Allow-Origin`", why: "Це CORS." },
                    { text: "`Strict-Transport-Security` (HSTS)", why: "Так." }
                ],
                answer: 3,
                explanation: [{ code: "Strict-Transport-Security: max-age=31536000; includeSubDomains" }],
                refs: [R.hsts]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Аутентифікація",
                question: "Скільки разів можна ввести неправильний пароль поспіль, щоб це було безпечно?",
                options: [
                    { text: "Скільки завгодно", why: "Відкриває підбір паролів." },
                    { text: "Обмежено: після кількох спроб — затримка, CAPTCHA чи тимчасове блокування", why: "Так: rate limiting." },
                    { text: "Рівно 1", why: "Користувачі помиляються." },
                    { text: "Неважливо, якщо пароль довгий", why: "Підбір за словником усе одно можливий." }
                ],
                answer: 1,
                explanation: ["Перевір і API логіну напряму — обмеження в UI можна обійти."],
                refs: [R.auth]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Інструменти",
                question: "Як перевірити відомі вразливості в npm-залежностях проєкту?",
                options: [
                    { text: "`npm audit` або Dependabot", why: "Так." },
                    { text: "`npm start`", why: "Запускає застосунок." },
                    { text: "`npx playwright test`", why: "Запускає тести." },
                    { text: "Видалити `node_modules`", why: "Не перевірить нічого." }
                ],
                answer: 0,
                explanation: ["Корисно запускати в CI і реагувати на high/critical."],
                refs: [R.npmAudit]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "CORS",
                question: "API відповідає `Access-Control-Allow-Origin` зі значенням будь-якого Origin із запиту і `Access-Control-Allow-Credentials: true`. Чим це погано?",
                options: [
                    { text: "Нічим, це стандартне налаштування", why: "Це небезпечна конфігурація." },
                    { text: "Сторінки стануть повільніші", why: "Ні." },
                    { text: "Браузер заблокує всі запити", why: "Не заблокує — саме в цьому проблема." },
                    { text: "Будь-який сайт може робити запити з cookies користувача й читати відповіді", why: "Так: дозволені Origin мають бути зі списку." }
                ],
                answer: 3,
                explanation: ["`*` з credentials браузер не дозволяє, тому сервери іноді «віддзеркалюють» Origin — це ще гірше."],
                refs: [R.cors]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Контроль доступу", lang: "text",
                context: "Доступ до чужого об'єкта зміною id у запиті: `/api/orders/43` замість `/42`.",
                task: "Абревіатура вразливості?",
                accept: ["idor", "insecure direct object reference"],
                hint: "Insecure Direct Object …",
                explanation: ["Різновид Broken Access Control."],
                refs: [R.idor]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Контроль доступу", lang: "text",
                context: "Користувач запитує чужий ресурс, на який не має прав.",
                task: "Який статус-код найдоречніший (крім 404)?",
                accept: ["403", "403 forbidden"],
                mistakes: [{ match: "^401", example: "401", say: "401 — не автентифікований; тут користувач відомий, але не має прав — 403." }],
                hint: "Forbidden.",
                explanation: ["404 іноді використовують, щоб не розкривати існування ресурсу."],
                refs: [R.idor]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Сесії", lang: "text",
                context: "Прапорець cookie, що забороняє доступ до неї з JavaScript.",
                task: "Назва прапорця?",
                accept: ["httponly", "http-only"],
                mistakes: [{ match: "^secure$", example: "Secure", say: "Secure — лише HTTPS; заборона доступу з JS — HttpOnly." }],
                hint: "Http…",
                explanation: ["Захищає сесію від крадіжки через XSS."],
                refs: [R.cookies]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Сесії", lang: "text",
                context: "Прапорець cookie, що обмежує надсилання з запитами з інших сайтів (захист від CSRF).",
                task: "Назва прапорця?",
                accept: ["samesite", "same-site"],
                hint: "Same…",
                explanation: ["Значення: `Strict`, `Lax`, `None`."],
                refs: [R.cookies]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Автоматизація", lang: "ts",
                context: "Перевір, що користувач B не бачить замовлення користувача A.",
                task: "Допиши fixture для API-запиту.",
                code: "test('no access to foreign order', async ({ {{blank}} }) => {\n  const res = await request.get('/api/orders/42', { headers: { Authorization: `Bearer ${tokenB}` } });\n  expect([403, 404]).toContain(res.status());\n});",
                accept: ["request"],
                mistakes: [{ match: "^page$", example: "page", say: "Доступи перевіряють на рівні API — fixture `request`." }],
                hint: "HTTP без браузера.",
                explanation: ["Дешевий регресійний захист від IDOR."],
                refs: [R.pwApi]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "XSS", lang: "text",
                context: "Вразливість, коли браузер виконує скрипт, вставлений користувачем.",
                task: "Абревіатура?",
                accept: ["xss", "cross-site scripting", "cross site scripting"],
                hint: "Cross-Site …",
                explanation: ["Типи: reflected, stored, DOM-based."],
                refs: [R.xss]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "Ін'єкції", lang: "text",
                context: "Головний захист від SQL injection — запити, де дані передаються окремо від SQL.",
                task: "Як такі запити називаються (англійською)?",
                accept: ["parameterized queries", "parameterized query", "prepared statements", "prepared statement", "parametrized queries"],
                hint: "Parameter…",
                explanation: ["Ніякого склеювання рядків з даними користувача."],
                refs: [R.sqli]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Заголовки", lang: "http",
                context: "Заголовок, що обмежує, звідки сторінка може завантажувати скрипти й інші ресурси.",
                task: "Допиши назву заголовка.",
                code: "{{blank}}: default-src 'self'",
                accept: ["Content-Security-Policy"],
                hint: "CSP.",
                explanation: ["Сильний другий рубіж захисту від XSS."],
                refs: [R.csp]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Інструменти", lang: "bash",
                context: "Перевір залежності проєкту на відомі вразливості.",
                task: "Допиши команду.",
                code: "npm {{blank}}",
                accept: ["audit"],
                hint: "Аудит.",
                explanation: ["`npm audit --audit-level=high` — падати лише на серйозних."],
                refs: [R.npmAudit]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Етика", lang: "text",
                context: "Список найпоширеніших категорій ризиків вебзастосунків від некомерційної спільноти.",
                task: "Як він називається?",
                accept: ["owasp top 10", "owasp top ten", "owasp"],
                hint: "OWASP …",
                explanation: ["Перше місце — Broken Access Control."],
                refs: [R.top10]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Аутентифікація", lang: "text",
                context: "Обмеження кількості запитів (наприклад, спроб логіну) за проміжок часу.",
                task: "Як воно називається (англійською)?",
                accept: ["rate limiting", "rate limit", "rate-limiting", "throttling"],
                hint: "Rate …",
                explanation: ["Перевіряй статус 429 Too Many Requests."],
                refs: [R.auth]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Автоматизація", lang: "ts",
                context: "Перевір прапорці cookie сесії в тесті.",
                task: "Допиши метод контексту.",
                code: "const session = (await context.{{blank}}()).find((c) => c.name === 'session');\nexpect(session).toMatchObject({ httpOnly: true, secure: true });",
                accept: ["cookies"],
                hint: "Печиво.",
                explanation: ["Повертає масив cookies з усіма прапорцями."],
                refs: [R.cookies]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Сесії", lang: "http",
                context: "Відповідь на логін. Одна з cookie налаштована небезпечно.",
                code: [
                    "HTTP/1.1 200 OK",
                    "Content-Type: application/json",
                    "Set-Cookie: session=7f3a9c2e; Path=/",
                    "Strict-Transport-Security: max-age=31536000",
                    "",
                    "{\"user\":{\"id\":42,\"name\":\"Olena\"}}"
                ].join("\n"),
                bug: 3,
                fix: "Set-Cookie: session=7f3a9c2e; Path=/; HttpOnly; Secure; SameSite=Lax",
                notes: { 1: "Успіх.", 2: "JSON.", 4: "HSTS — добре.", 6: "Мінімум даних про користувача — добре." },
                hint: "Які прапорці мають бути в cookie сесії?",
                explanation: ["Без HttpOnly сесію можна вкрасти через XSS, без Secure — перехопити по HTTP, без SameSite — ризик CSRF."],
                refs: [R.cookies, R.session]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Витоки даних", lang: "http",
                context: "Відповідь API профілю. Одне поле не має сюди потрапляти.",
                code: [
                    "HTTP/1.1 200 OK",
                    "Content-Type: application/json",
                    "",
                    "{",
                    "  \"id\": 42,",
                    "  \"name\": \"Olena\",",
                    "  \"passwordHash\": \"$2b$10$Q9x8bE2...\",",
                    "  \"avatarUrl\": \"/avatars/42.png\"",
                    "}"
                ].join("\n"),
                bug: 7,
                fix: "  \"email\": \"olena@example.com\",",
                notes: { 1: "Успіх.", 2: "JSON.", 5: "Власний id — нормально.", 6: "Ім'я.", 8: "Аватар." },
                hint: "Що з цього потрібне клієнту?",
                explanation: ["Хеш пароля ніколи не має покидати сервер — це полегшує офлайн-підбір паролів."],
                refs: [R.top10]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Ін'єкції", lang: "ts",
                context: "Хелпер тестових даних шукає користувача за email. Тестувальник помітив, що email з апострофом ламає запит.",
                code: [
                    "export async function findUser(db, email) {",
                    "  const sql = `SELECT id, email FROM users WHERE email = '${email}'`;",
                    "  const { rows } = await db.query(sql);",
                    "  return rows[0];",
                    "}"
                ].join("\n"),
                bug: 2,
                fix: "  const sql = { text: 'SELECT id, email FROM users WHERE email = $1', values: [email] };",
                notes: { 1: "Хелпер приймає з'єднання й email.", 3: "Виконання запиту.", 4: "Перший рядок." },
                hint: "Що буде з email `o'neil@example.com`?",
                explanation: ["Склеювання рядків — SQL injection навіть у тестовому коді. Параметри передаються окремо."],
                refs: [R.sqli]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Етика", lang: "text",
                context: "План перевірок безпеки на спринт. Один пункт порушує правила.",
                code: [
                    "Перевірки безпеки, спринт 18:",
                    "- API-тести доступів для ролей guest, user, admin на staging;",
                    "- перевірка прапорців cookie сесії й logout;",
                    "- запустити активне сканування ZAP на продакшені в п'ятницю ввечері без попередження;",
                    "- npm audit у CI з порогом high."
                ].join("\n"),
                bug: 4,
                fix: "- запустити активне сканування ZAP на staging, погодивши час з командою;",
                notes: { 2: "Дешевий захист від IDOR.", 3: "Сесії.", 5: "Залежності." },
                hint: "Де і як можна запускати активні сканери?",
                explanation: ["Активне сканування створює дані й навантаження — лише на дозволених стендах і за домовленістю."],
                refs: [R.zap, R.wstg]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Контроль доступу", lang: "ts",
                prompt: "Напиши тест, що звичайний користувач не може видалити іншого користувача.",
                code: [
                    "test('user cannot delete users', async ({ page }) => {",
                    "  await page.goto('/admin/users');",
                    "  await expect(page.getByRole('button', { name: 'Видалити' })).toBeHidden();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Перевіряється лише прихованість кнопки в UI, а не відмова API", real: true, why: "`request.delete('/api/users/7')` з токеном користувача → 403." },
                    { text: "Не видно, під яким користувачем виконано тест — може, взагалі без логіну", real: true, why: "Явний storageState чи токен ролі." },
                    { text: "Немає перевірки, що користувач не видалився", real: true, why: "Після спроби — перевірити, що ресурс існує." },
                    { text: "`toBeHidden` не працює з кнопками", real: false, why: "Працює." }
                ],
                explanation: ["Безпека — на сервері; UI-перевірка лише доповнює."],
                refs: [R.top10, R.pwApi]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "XSS", lang: "ts",
                prompt: "Покажи коментар користувача на сторінці.",
                code: [
                    "function renderComment(container, comment) {",
                    "  const el = document.createElement('div');",
                    "  el.innerHTML = `<b>${comment.author}</b>: ${comment.text}`;",
                    "  container.appendChild(el);",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`innerHTML` з даними користувача — stored XSS", real: true, why: "`textContent` для тексту або екранування." },
                    { text: "Ім'я автора теж вставляється без екранування", real: true, why: "Будь-яке поле користувача — ризик." },
                    { text: "`createElement` небезпечний", real: false, why: "Безпечний; проблема — `innerHTML`." },
                    { text: "`appendChild` виконує скрипти з тексту", real: false, why: "Проблема в розборі HTML через innerHTML." }
                ],
                explanation: ["QA-перевірка: коментар `<img src=x onerror=alert(1)>` має показатися текстом."],
                refs: [R.xss]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Інструменти", lang: "yaml",
                prompt: "Додай у CI перевірку залежностей і тести безпеки.",
                code: [
                    "name: security",
                    "on: [pull_request]",
                    "jobs:",
                    "  audit:",
                    "    runs-on: ubuntu-latest",
                    "    env:",
                    "      ADMIN_PASSWORD: Sup3rS3cret!",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npm audit || true",
                    "      - run: npx playwright test tests/security"
                ].join("\n"),
                issues: [
                    { text: "Пароль адміна у відкритому вигляді у workflow", real: true, why: "`${{ secrets.ADMIN_PASSWORD }}`." },
                    { text: "`npm audit || true` ніколи не валить збірку", real: true, why: "`npm audit --audit-level=high` без `|| true`." },
                    { text: "Браузери Playwright не встановлено", real: true, why: "`npx playwright install --with-deps`." },
                    { text: "`npm audit` не можна запускати в CI", real: false, why: "Можна й варто." }
                ],
                explanation: ["CI теж частина безпеки: секрети — лише в secret storage."],
                refs: [R.npmAudit]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Сесії", lang: "ts",
                prompt: "Перевір, що після logout сесія недійсна.",
                code: [
                    "test('logout', async ({ page }) => {",
                    "  await page.goto('/profile');",
                    "  await page.getByRole('button', { name: 'Вийти' }).click();",
                    "  await expect(page).toHaveURL(/login/);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Перевіряється лише редирект, а не те, що сесія анульована на сервері", real: true, why: "Зберегти cookie/токен до виходу й повторити запит після: очікувати 401." },
                    { text: "Не видно логіну перед тестом — неясно, чи була сесія", real: true, why: "storageState авторизованого користувача." },
                    { text: "`toHaveURL` не приймає регулярні вирази", real: false, why: "Приймає." },
                    { text: "Кнопку виходу не можна знайти через `getByRole`", real: false, why: "Можна." }
                ],
                explanation: ["Видалена в браузері cookie — не те саме, що анульована сесія."],
                refs: [R.session]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Ін'єкції", lang: "sql",
                prompt: "Напиши запит пошуку товарів за назвою для бекенду (пошуковий рядок від користувача).",
                code: [
                    "SELECT id, name, price",
                    "FROM products",
                    "WHERE name LIKE '%' || :search || '%'",
                    "ORDER BY name;"
                ].join("\n"),
                issues: [
                    { text: "Спецсимволи LIKE (`%`, `_`) у пошуковому рядку не екрановано — пошук `_` знайде все", real: true, why: "Екранувати `%` і `_` або використовувати `ESCAPE`." },
                    { text: "Немає `LIMIT` — пошук `a` поверне весь каталог", real: true, why: "Пагінація." },
                    { text: "Параметр `:search` — це SQL injection", real: false, why: "Навпаки: параметр передається окремо від SQL — безпечно." },
                    { text: "`||` не можна використовувати для склеювання в SQL", real: false, why: "Стандартний оператор конкатенації (PostgreSQL, SQLite)." }
                ],
                explanation: ["Параметризований запит захищає від ін'єкції, але логіку пошуку все одно треба тестувати."],
                refs: [R.sqli]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Контроль доступу",
                task: "Розстав кроки перевірки на IDOR.",
                steps: [
                    "створити два тестові акаунти A і B на staging",
                    "під A створити ресурс і запам'ятати його id",
                    "під B запитати цей ресурс через API",
                    "очікувати 403 або 404 і відсутність даних A",
                    "повторити для змін і видалення",
                    "додати API-автотест на цей сценарій"
                ],
                hint: "Двоє користувачів → ресурс → чужий запит → очікування → інші дії → автотест.",
                explanation: ["Перевіряй GET, PUT/PATCH і DELETE — часто захищено лише читання."],
                refs: [R.idor]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Етика",
                task: "Розстав кроки, коли знайшов вразливість.",
                steps: [
                    "зупинитися й не експлуатувати далі",
                    "зафіксувати мінімальні кроки відтворення",
                    "повідомити в приватному каналі (security-тікет)",
                    "оцінити вплив разом з командою",
                    "після фіксу перевірити й додати регресійний тест"
                ],
                hint: "Стоп → факти → приватно → оцінка → перевірка.",
                explanation: ["Відкритий баг-трекер — не місце для деталей вразливості до фіксу."],
                refs: [R.wstg]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Етика",
                front: "Роль QA в безпеці.",
                back: ["Ловити типові проблеми рано: доступи, валідацію, сесії, витоки даних. Лише на дозволених стендах. Вразливості — у приватний канал."],
                keyPoints: ["типові проблеми", "дозволені стенди", "приватно"],
                refs: [R.wstg]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Контроль доступу",
                front: "IDOR і як перевіряти.",
                back: ["Доступ до чужого об'єкта зміною id. Два користувачі, ресурс A, запит від B через API → 403/404. GET, PUT, DELETE."],
                keyPoints: ["чужий id", "API", "403/404", "усі методи"],
                refs: [R.idor]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "XSS",
                front: "Типи XSS і перевірка QA.",
                back: ["Reflected (з URL), stored (збережено), DOM-based (клієнтський JS). Ввести маркер HTML — має показатися текстом, не виконатися."],
                keyPoints: ["reflected", "stored", "DOM", "показати як текст"],
                refs: [R.xss]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Ін'єкції",
                front: "SQL injection: ознаки й захист.",
                back: ["Ознака: `'` ламає запит, помилка БД у відповіді. Захист — параметризовані запити, без склеювання рядків; не показувати помилки БД."],
                keyPoints: ["апостроф", "помилка БД", "параметри"],
                refs: [R.sqli]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Сесії",
                front: "Прапорці cookie сесії.",
                back: ["HttpOnly — недоступна з JS. Secure — лише HTTPS. SameSite — обмеження запитів з інших сайтів (CSRF)."],
                keyPoints: ["HttpOnly", "Secure", "SameSite"],
                refs: [R.cookies]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Аутентифікація",
                front: "Чекліст логіну й сесії.",
                back: ["Однакове повідомлення про помилку, rate limiting, logout анулює сесію на сервері, одноразове посилання відновлення, зміна пароля завершує інші сесії."],
                keyPoints: ["без enumeration", "rate limit", "logout на сервері", "reset link"],
                refs: [R.auth, R.session]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Витоки даних",
                front: "Де шукати витоки даних?",
                back: ["Зайві поля у відповідях API, секрети в URL, stack trace і помилки БД, логи, HAR і скриншоти в баг-репортах."],
                keyPoints: ["відповіді API", "URL", "stack trace", "логи"],
                refs: [R.top10]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Заголовки",
                front: "Безпекові заголовки.",
                back: ["HSTS — лише HTTPS; CSP — звідки ресурси; X-Content-Type-Options: nosniff; frame-ancestors / X-Frame-Options — заборона iframe."],
                keyPoints: ["HSTS", "CSP", "nosniff", "frame-ancestors"],
                refs: [R.hsts, R.csp]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "CORS",
                front: "Небезпечний CORS.",
                back: ["Віддзеркалення будь-якого Origin разом з `Allow-Credentials: true` — будь-який сайт читає відповіді з cookies користувача. Потрібен список дозволених Origin."],
                keyPoints: ["віддзеркалення Origin", "credentials", "allowlist"],
                refs: [R.cors]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Інструменти",
                front: "Інструменти й автоматизація безпеки для QA.",
                back: ["OWASP ZAP і Burp (на дозволених стендах), npm audit / Dependabot, API-тести доступів за ролями, перевірка cookies і заголовків у тестах, секрети в CI secrets."],
                keyPoints: ["ZAP / Burp", "npm audit", "API-тести ролей", "секрети"],
                refs: [R.zap, R.npmAudit]
            }
        ]
    });
})();
