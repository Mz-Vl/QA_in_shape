/**
 * Topic: authentication and authorization for QA — authn vs authz, 401 vs 403, sessions and cookie flags,
 * JWT (structure, claims, what to check), access and refresh tokens, OAuth 2.0 / OpenID Connect
 * (authorization code + PKCE), roles and access control (RBAC, IDOR / BOLA), login and password reset
 * security checks, testing several roles in Playwright.
 * storageState mechanics live in pw-network-api; status codes in general live in http-api.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const MDN = "https://developer.mozilla.org/en-US/docs/Web/HTTP";
    const OWASP = "https://cheatsheetseries.owasp.org/cheatsheets";
    const PW = "https://playwright.dev/docs";
    const R = {
        cookies: { title: "MDN: Using HTTP cookies", url: `${MDN}/Cookies` },
        setCookie: { title: "MDN: Set-Cookie", url: `${MDN}/Headers/Set-Cookie` },
        authHeader: { title: "MDN: Authorization header", url: `${MDN}/Headers/Authorization` },
        s401: { title: "MDN: 401 Unauthorized", url: `${MDN}/Status/401` },
        s403: { title: "MDN: 403 Forbidden", url: `${MDN}/Status/403` },
        jwtIntro: { title: "jwt.io: Introduction to JSON Web Tokens", url: "https://jwt.io/introduction" },
        rfcJwt: { title: "RFC 7519: JSON Web Token", url: "https://www.rfc-editor.org/rfc/rfc7519" },
        rfcOauth: { title: "RFC 6749: OAuth 2.0", url: "https://www.rfc-editor.org/rfc/rfc6749" },
        pkce: { title: "OAuth.net: PKCE", url: "https://oauth.net/2/pkce/" },
        oidc: { title: "OpenID: How OpenID Connect works", url: "https://openid.net/developers/how-connect-works/" },
        owaspAuth: { title: "OWASP: Authentication Cheat Sheet", url: `${OWASP}/Authentication_Cheat_Sheet.html` },
        owaspSession: { title: "OWASP: Session Management Cheat Sheet", url: `${OWASP}/Session_Management_Cheat_Sheet.html` },
        owaspIdor: { title: "OWASP: IDOR Prevention Cheat Sheet", url: `${OWASP}/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html` },
        owaspReset: { title: "OWASP: Forgot Password Cheat Sheet", url: `${OWASP}/Forgot_Password_Cheat_Sheet.html` },
        bola: { title: "OWASP API Security: Broken Object Level Authorization", url: "https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/" },
        pwAuth: { title: "Playwright: Authentication", url: `${PW}/auth` },
        pwContexts: { title: "Playwright: Isolation (browser contexts)", url: `${PW}/browser-contexts` },
        pwOptions: { title: "Playwright: Test use options (httpCredentials)", url: `${PW}/test-use-options` },
        pwApi: { title: "Playwright: API testing", url: `${PW}/api-testing` }
    };

    QS.registerTopic({
        id: "auth",
        sources: [R.owaspAuth, R.cookies, R.jwtIntro, R.pwAuth],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Authentication — охоронець на вході перевіряє перепустку: хто ти. Authorization — замки на дверях усередині: куди саме тобі можна. Пройти на вхід ще не означає відчинити кабінет директора.",
            qa: "помилки доступу — одні з найнебезпечніших: користувач бачить чужі дані. Тому перевіряють не лише «чи пускає», а й «чи не пускає зайвого»."
        },
        intro: [
            {
                title: "Authentication і authorization",
                blocks: [
                    { list: [
                        "**authentication (authn)** — **хто ти**: логін і пароль, токен, SSO, MFA;",
                        "**authorization (authz)** — **що тобі дозволено**: ролі, права, доступ до конкретного об'єкта."
                    ] },
                    { list: [
                        "`401 Unauthorized` — попри назву, це про **автентифікацію**: немає облікових даних, вони невірні чи прострочені. Увійди (знову);",
                        "`403 Forbidden` — хто ти, відомо, але **цього робити не можна**: звичайний користувач на `/admin`."
                    ] },
                    { table: {
                        caption: "Мінімальна матриця доступу для захищеного ендпоінта: кожен рядок — окремий тест. Перевіряють і «пускає», і «не пускає зайвого».",
                        head: ["Хто робить запит", "Відповідь", "Чому"],
                        rows: [
                            ["Без токена або з простроченим", "`401`", "сервер не знає, хто це"],
                            ["Користувач без потрібної ролі", "`403`", "відомо, хто це, але прав немає"],
                            ["Користувач з потрібною роллю", "`200`", "доступ дозволено"],
                            ["Користувач до чужого об'єкта", "`403` або `404`", "головне — не віддати дані"]
                        ]
                    } },
                    "Іноді на чужий об'єкт сервер свідомо відповідає `404`, щоб не підтверджувати, що такий об'єкт існує. Це нормально; ненормально — віддати дані.",
                    "Головне правило для QA: **доступ перевіряє сервер**. Схована в UI кнопка — не захист: той самий запит можна надіслати напряму."
                ]
            },
            {
                title: "Сесії й cookies",
                blocks: [
                    "Класична схема: після логіну сервер створює сесію і віддає її ідентифікатор у cookie; браузер сам додає cookie до кожного запиту на цей домен.",
                    { code: "Set-Cookie: sid=9f8a7c2e; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600" },
                    { list: [
                        "`HttpOnly` — JavaScript не прочитає cookie (`document.cookie`): XSS не вкраде сесію;",
                        "`Secure` — cookie надсилається лише через HTTPS;",
                        "`SameSite=Lax` / `Strict` — cookie не йде з більшістю запитів з чужих сайтів: захист від CSRF; `None` вимагає `Secure`;",
                        "`Max-Age` / `Expires` — скільки живе; без них — до закриття браузера."
                    ] },
                    { list: [
                        "після **logout** сесія має бути знищена **на сервері**: стара cookie, підставлена вручну, — 401;",
                        "після логіну ідентифікатор сесії **змінюється** (захист від session fixation);",
                        "після зміни пароля інші сесії завершуються;",
                        "сесія закінчується після простою й має максимальний час життя."
                    ] }
                ]
            },
            {
                title: "JWT",
                blocks: [
                    { simple: "JWT — як посвідчення з голограмою: усі дані написані відкрито, і їх може прочитати будь-хто, а голограма (підпис) лише доводить, що їх не підробили. Тому секретів у JWT не кладуть." },
                    "JSON Web Token — три частини через крапку: `header.payload.signature`. Header і payload — JSON у **base64url**: їх може прочитати будь-хто. Підпис гарантує, що їх не змінили, — **але лише якщо сервер його перевіряє**.",
                    { code: "// payload (decoded)\n{\n  \"sub\": \"42\",          // who\n  \"role\": \"user\",\n  \"iat\": 1765000000,    // issued at\n  \"exp\": 1765000900     // expires: 15 minutes later\n}" },
                    { list: [
                        "у payload немає секретів (паролів, персональних даних понад потрібне) — він не зашифрований;",
                        "змінений payload (наприклад, `role: admin`) зі старим підписом — сервер відхиляє;",
                        "токен з `alg: none` чи без підпису — відхиляє;",
                        "прострочений (`exp` у минулому) — `401`;",
                        "`exp` розумний: access token живе хвилини, а не роки."
                    ] },
                    "**Access token** — короткоживучий, іде в `Authorization: Bearer …` до API. **Refresh token** — довший, ним отримують новий access token без повторного логіну; після logout його відкликають."
                ]
            },
            {
                title: "OAuth 2.0 і OpenID Connect",
                blocks: [
                    { simple: "OAuth — як дати паркувальнику ключ лише від машини, а не від квартири: застосунок отримує обмежений доступ і не знає твого пароля." },
                    "**OAuth 2.0** — делегування доступу: застосунок отримує обмежений (за **scopes**) доступ до ресурсу від імені користувача, не знаючи його пароля. **OpenID Connect** — шар автентифікації поверх OAuth: додає `id_token` з тим, хто увійшов («Увійти через Google»).",
                    { list: [
                        "ролі: користувач (resource owner), застосунок (client), сервер авторизації, API (resource server);",
                        "для вебзастосунків і мобайлу рекомендований **Authorization Code + PKCE**: замість токенів у URL приходить одноразовий `code`, який обмінюється на токени разом із секретом `code_verifier`;",
                        "`state` — випадкове значення, яке застосунок звіряє на поверненні: захист від CSRF у потоці логіну;",
                        "`redirect_uri` має точно збігатися із зареєстрованим — інакше код можна перехопити."
                    ] },
                    "Що перевіряє QA: відмова користувача на екрані згоди, скасування посередині, прострочений чи повторно використаний `code`, підмінений `state`, вихід із застосунку й у провайдера, перший вхід (створення акаунта) і зв'язування з наявним акаунтом."
                ]
            },
            {
                title: "Ролі й доступ: RBAC і IDOR",
                blocks: [
                    { simple: "IDOR — як готель, де карткою від 205-го номера відчиняється 206-й, якщо змінити цифру. Сервер має перевіряти, чий це номер, а не лише чи картка справжня." },
                    "**RBAC** — права через ролі (guest, user, manager, admin). Зручно тестувати матрицею «роль × дія»: для кожної клітинки — очікувано дозволено чи `403`.",
                    { list: [
                        "**вертикальне** підвищення привілеїв — user робить дію admin (`DELETE /api/users/7` токеном user);",
                        "**горизонтальне** — user A бачить чи змінює дані user B (`GET /api/orders/1043` чужого замовлення) — це **IDOR** (у API — **BOLA**, №1 в OWASP API Top 10)."
                    ] },
                    { code: "// IDOR check: user B must not read user A's order\nconst orderId = await createOrderAs(userA);\nconst res = await apiAs(userB).get(`/api/orders/${orderId}`);\nexpect([403, 404]).toContain(res.status());" },
                    "Перевіряй не лише читання, а й зміну, видалення, вкладені ресурси (`/orders/1043/invoice`), фільтри списків (`?userId=…`) і масові операції."
                ]
            },
            {
                title: "Логін, скидання пароля, кілька ролей у Playwright",
                blocks: [
                    { list: [
                        "однакове повідомлення для неіснуючого email і невірного пароля — інакше перебором можна дізнатися, хто зареєстрований (**user enumeration**);",
                        "обмеження спроб (rate limiting, тимчасове блокування, CAPTCHA);",
                        "посилання на скидання пароля — одноразове, з коротким терміном дії;",
                        "MFA: невірний чи прострочений код, повторне використання коду, резервні коди."
                    ] },
                    { code: "// two roles in one test: separate contexts, separate cookies\nconst admin = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });\nconst user = await browser.newContext({ storageState: 'playwright/.auth/user.json' });\n\n// HTTP basic auth on a stage: playwright.config.ts → use: { httpCredentials: { username, password } }\n// logged-out state: await context.clearCookies();" },
                    "Логін через UI — один тест на сам логін; решта тестів беруть готовий storageState (детально — у темі «API, мережа й storageState»)."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Authn vs authz",
                question: "Чим authentication відрізняється від authorization?",
                options: [
                    { text: "Це синоніми", why: "Це різні перевірки, і ламаються вони по-різному." },
                    { text: "Authentication — що дозволено, authorization — хто ти", why: "Навпаки." },
                    { text: "Authentication — хто ти; authorization — що тобі дозволено", why: "Так: спершу встановити особу, потім перевірити права." },
                    { text: "Authorization — лише для адміністраторів", why: "Права перевіряються для кожного користувача й кожної дії." }
                ],
                answer: 2,
                explanation: ["Плутанину підсилює HTTP: `401 Unauthorized` насправді про автентифікацію, а про авторизацію — `403 Forbidden`."],
                refs: [R.owaspAuth]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "401 vs 403",
                scenario: "Звичайний користувач, успішно залогінений, відкриває `GET /api/admin/users`.",
                question: "Який статус очікуваний?",
                options: [
                    { text: "`403 Forbidden`: користувача впізнано, але прав немає", why: "Так: проблема в правах, а не в автентифікації." },
                    { text: "`401 Unauthorized`", why: "401 — коли немає облікових даних чи вони невірні. Тут токен валідний." },
                    { text: "`200 OK` з порожнім списком", why: "Це маскує відсутність прав і може приховати витік даних." },
                    { text: "`500 Internal Server Error`", why: "Брак прав — не помилка сервера." }
                ],
                answer: 0,
                explanation: ["Деякі API свідомо відповідають `404`, щоб не розкривати існування ресурсу, — це прийнятно, якщо так задумано."],
                refs: [R.s403, R.s401]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Cookies",
                question: "Навіщо cookie сесії прапорець `HttpOnly`?",
                options: [
                    { text: "Щоб cookie надсилалася лише через HTTP, а не HTTPS", why: "Ні; за HTTPS відповідає `Secure`." },
                    { text: "Щоб cookie жила довше", why: "Термін задають `Max-Age` / `Expires`." },
                    { text: "Щоб cookie не йшла на інші сайти", why: "Це `SameSite`." },
                    { text: "Щоб JavaScript не міг прочитати cookie — тоді XSS не вкраде сесію", why: "Так: `document.cookie` її не покаже." }
                ],
                answer: 3,
                explanation: ["Перевірити просто: DevTools → Application → Cookies, колонка HttpOnly; або `document.cookie` у консолі не містить `sid`."],
                refs: [R.setCookie]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "JWT",
                question: "Чи зашифрований payload звичайного JWT?",
                options: [
                    { text: "Так, його може прочитати лише сервер", why: "Звичайний (підписаний) JWT не шифрується." },
                    { text: "Ні: це base64url, прочитати може будь-хто; підпис лише захищає від змін", why: "Так: тому в payload не кладуть секрети." },
                    { text: "Так, підпис і є шифрування", why: "Підпис перевіряє цілісність, а не приховує вміст." },
                    { text: "Лише якщо токен прострочений", why: "Термін дії не впливає на читабельність." }
                ],
                answer: 1,
                explanation: ["Розкодуй будь-який токен на jwt.io або `atob` середньої частини — і побачиш payload. Шифровані токени (JWE) існують, але це окремий формат."],
                refs: [R.jwtIntro]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "JWT · підпис",
                scenario: "Ти розкодував свій JWT, змінив у payload `\"role\": \"user\"` на `\"admin\"`, закодував назад зі старим підписом — і API адміністратора відповів `200`.",
                question: "Що це?",
                options: [
                    { text: "Критичний баг безпеки: сервер не перевіряє підпис токена", why: "Так: будь-хто може видати собі будь-яку роль." },
                    { text: "Нормально: роль у токені — зручність клієнта", why: "Якщо сервер довіряє ролі з токена, він мусить перевіряти підпис." },
                    { text: "Баг тесту: так робити не можна", why: "Саме так і перевіряють цілісність токена — на тестовому стенді." },
                    { text: "Minor-баг: треба лише скоротити термін дії токена", why: "Термін дії не допоможе, коли підпис ігнорується." }
                ],
                answer: 0,
                explanation: ["Схожі перевірки: `alg: none`, порожній підпис, токен, підписаний іншим ключем. Усі мають давати `401`."],
                refs: [R.rfcJwt, R.jwtIntro]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "IDOR",
                scenario: "`GET /api/orders/1042` повертає твоє замовлення. Ти змінюєш id на 1043 і бачиш чуже замовлення з адресою й телефоном.",
                question: "Що це за проблема?",
                options: [
                    { text: "Помилка кешу", why: "Кеш тут ні до чого: сервер віддав інший об'єкт за іншим id." },
                    { text: "Неправильний статус-код", why: "Проблема не в коді, а в тому, що віддано чужі дані." },
                    { text: "IDOR (BOLA): сервер не перевіряє, що об'єкт належить користувачу", why: "Так: горизонтальний доступ до чужих даних, OWASP API #1." },
                    { text: "Нормально, бо id не секретні", why: "Неважливо, чи id вгадуваний: сервер мусить перевіряти власника." }
                ],
                answer: 2,
                explanation: ["UUID замість послідовних id ускладнює перебір, але не замінює перевірки власника."],
                refs: [R.bola, R.owaspIdor]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Доступ",
                scenario: "Звичайний користувач не бачить кнопки «Видалити користувача» — її сховано в UI.",
                question: "Чи досить цього, щоб вважати доступ перевіреним?",
                options: [
                    { text: "Так: без кнопки дію не виконати", why: "Запит можна надіслати напряму — curl, DevTools, Postman." },
                    { text: "Так, якщо кнопки немає і в HTML", why: "Відсутність HTML не захищає API." },
                    { text: "Ні, треба ще сховати пункт меню", why: "Це теж лише UI." },
                    { text: "Ні: треба надіслати сам запит (`DELETE /api/users/7`) токеном звичайного користувача й очікувати `403`", why: "Так: доступ перевіряє сервер, а не інтерфейс." }
                ],
                answer: 3,
                explanation: ["UI-перевірка корисна (немає зайвих кнопок), але захист — на API."],
                refs: [R.owaspIdor]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Logout",
                scenario: "Перед logout ти скопіював cookie `sid`. Після logout підставив її в curl — і `/api/me` повертає твої дані.",
                question: "Що це означає?",
                options: [
                    { text: "Нормально: logout лише видаляє cookie в браузері", why: "Якщо сесію не знищено на сервері, вкрадена cookie працює далі." },
                    { text: "Баг: сервер не завершує сесію при logout", why: "Так: після logout стара cookie має давати `401`." },
                    { text: "Баг curl: він кешує відповіді", why: "curl не кешує відповідей між запусками." },
                    { text: "Треба перевірити в іншому браузері", why: "Браузер не важливий: сервер приймає старий ідентифікатор." }
                ],
                answer: 1,
                explanation: ["Для JWT аналогічно: після logout refresh token має бути відкликаний, а access token — короткоживучим."],
                refs: [R.owaspSession]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Логін",
                scenario: "На невірний email форма логіну пише «Користувача не знайдено», а на невірний пароль — «Невірний пароль».",
                question: "Що тут не так?",
                options: [
                    { text: "Можна дізнатися, чи зареєстрований email (user enumeration); потрібне одне повідомлення для обох випадків", why: "Так: «Невірний email або пароль»." },
                    { text: "Нічого: точні повідомлення зручніші", why: "Зручніші й для зловмисника, що перебирає email." },
                    { text: "Треба показувати, скільки спроб лишилось", why: "Це окреме питання, а розкриття існування акаунта лишається." },
                    { text: "Повідомлення мають бути англійською", why: "Мова не впливає на безпеку." }
                ],
                answer: 0,
                explanation: ["Те саме для реєстрації й скидання пароля: «Якщо такий email є, ми надіслали лист». Перевір також, чи не відрізняється час відповіді."],
                refs: [R.owaspAuth]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Токени",
                question: "Чим access token відрізняється від refresh token?",
                options: [
                    { text: "Нічим, це дві копії одного токена", why: "У них різні призначення й терміни." },
                    { text: "Refresh token надсилають до кожного запиту API", why: "До API йде access token; refresh — лише на сервер авторизації." },
                    { text: "Access token живе довше", why: "Навпаки." },
                    { text: "Access — короткоживучий, для запитів до API; refresh — довший, лише щоб отримати новий access без повторного логіну", why: "Так: витік access token шкодить недовго, а refresh можна відкликати." }
                ],
                answer: 3,
                explanation: ["Що тестувати: оновлення токена посеред сесії (запит не має падати), відкликаний refresh після logout, повторне використання refresh (rotation)."],
                refs: [R.rfcOauth]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "OAuth",
                question: "Який OAuth-потік рекомендований для вебзастосунків і мобільних застосунків?",
                options: [
                    { text: "Implicit flow: токен одразу в URL", why: "Застарілий: токен у URL може витекти через історію чи Referer." },
                    { text: "Resource Owner Password: застосунок збирає пароль користувача", why: "Суперечить ідеї OAuth і не рекомендований." },
                    { text: "Authorization Code + PKCE", why: "Так: одноразовий код, обмін на токени з `code_verifier`." },
                    { text: "Client Credentials", why: "Для сервісів без користувача (machine-to-machine)." }
                ],
                answer: 2,
                explanation: ["PKCE захищає від перехоплення коду: без `code_verifier` код марний."],
                refs: [R.pkce, R.rfcOauth]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Playwright · ролі",
                scenario: "Тест: адміністратор схвалює заявку, а користувач бачить статус «Схвалено».",
                question: "Як організувати дві ролі в одному тесті?",
                options: [
                    { text: "Одна сторінка: залогінитись адміном, потім перелогінитись користувачем", why: "Повільно, і cookies ролей можуть змішатися." },
                    { text: "Два browser context, кожен зі своїм storageState", why: "Так: ізольовані cookies і storage, обидві ролі паралельно." },
                    { text: "Дві вкладки одного context", why: "Вкладки одного context ділять cookies — це один користувач." },
                    { text: "Неможливо: треба два окремі тести", why: "Можна, і це звичайний сценарій." }
                ],
                answer: 1,
                explanation: [{ code: "const admin = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });\nconst user = await browser.newContext({ storageState: 'playwright/.auth/user.json' });" }],
                refs: [R.pwAuth, R.pwContexts]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Playwright · basic auth",
                scenario: "Stage закритий HTTP basic auth: браузер показує системне вікно логіну.",
                question: "Як пройти його в тестах Playwright?",
                options: [
                    { text: "`use: { httpCredentials: { username, password } }` у конфігу (дані — з env)", why: "Так: Playwright відповідає на запит basic auth сам." },
                    { text: "Заповнити системне вікно через `page.fill`", why: "Це вікно браузера, а не сторінки: локатори його не бачать." },
                    { text: "Додати логін і пароль у кожен `page.goto`", why: "Логін і пароль в URL — застарілий і ненадійний спосіб, і секрети потраплять у звіти." },
                    { text: "Вимкнути basic auth на stage", why: "Захист stage від сторонніх — розумна вимога." }
                ],
                answer: 0,
                explanation: ["Те саме можна задати й для окремого context: `browser.newContext({ httpCredentials })`."],
                refs: [R.pwOptions]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Cookies",
                question: "Від чого насамперед захищає атрибут cookie `SameSite=Lax`?",
                options: [
                    { text: "Від XSS", why: "Від крадіжки cookie через XSS захищає `HttpOnly`." },
                    { text: "Від перехоплення трафіку", why: "Це `Secure` і HTTPS." },
                    { text: "Від CSRF: cookie не надсилається з більшістю запитів, ініційованих чужими сайтами", why: "Так: чужа сторінка не зможе виконати дію від твого імені." },
                    { text: "Від перебору паролів", why: "Це rate limiting." }
                ],
                answer: 2,
                explanation: ["`Lax` пропускає звичайні переходи за посиланням (GET), `Strict` — жодних міжсайтових запитів, `None` — усі (лише разом із `Secure`)."],
                refs: [R.setCookie, R.cookies]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Authn vs authz", lang: "text",
                context: "Перевірка того, **що** користувачу дозволено робити.",
                task: "Як вона називається англійською? Одне слово.",
                accept: ["authorization", "authorisation", "authz"],
                mistakes: [{ match: "^authentication$", example: "authentication", say: "Authentication — про те, **хто** ти. Тут — про права." }],
                hint: "Auth…, про права.",
                explanation: ["Authorization: ролі, права, власник об'єкта."],
                refs: [R.owaspAuth]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "401 vs 403", lang: "text",
                context: "Запит до API без токена або з простроченим токеном.",
                task: "Який статус-код очікуваний? Лише число.",
                accept: ["401"],
                mistakes: [{ match: "^403$", example: "403", say: "403 — коли користувача впізнано, але прав немає. Тут його не впізнано взагалі." }],
                hint: "Unauthorized.",
                explanation: ["401: немає облікових даних, вони невірні чи прострочені."],
                refs: [R.s401]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Bearer token", lang: "http",
                context: "Додай до запиту access token у стандартному заголовку.",
                task: "Допиши заголовок перед токеном.",
                code: "GET /api/orders HTTP/1.1\nHost: api.example.com\n{{blank}} eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiI0MiJ9.sig",
                accept: ["Authorization: Bearer"],
                mistakes: [{ match: "^authentication", example: "Authentication: Bearer", say: "Заголовок історично називається `Authorization`, хоч і несе дані автентифікації." }],
                hint: "Заголовок `Authorization` і схема.",
                explanation: ["`Authorization: Bearer <access token>`."],
                refs: [R.authHeader]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Cookies", lang: "http",
                context: "Cookie сесії: JavaScript не повинен її читати, і надсилатися вона має лише через HTTPS.",
                task: "Допиши атрибути.",
                code: "Set-Cookie: sid=9f8a7c2e; Path=/; SameSite=Lax; {{blank}}",
                accept: ["HttpOnly; Secure", "Secure; HttpOnly"],
                hint: "Два атрибути: «лише HTTP» і «безпечний».",
                explanation: ["`HttpOnly` — недоступна для `document.cookie`; `Secure` — лише HTTPS."],
                refs: [R.setCookie]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "JWT", lang: "list",
                context: "Три частини JWT через крапку.",
                task: "Назви їх через кому англійською.",
                accept: ["header, payload, signature"],
                hint: "Заголовок, вміст, підпис.",
                explanation: ["`header.payload.signature`; перші дві — base64url JSON."],
                refs: [R.jwtIntro]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "JWT", lang: "text",
                context: "Стандартний claim JWT, що задає, коли токен перестає бути дійсним.",
                task: "Як він називається? Три літери.",
                accept: ["exp"],
                mistakes: [{ match: "^iat$", example: "iat", say: "`iat` — коли токен видано (issued at)." }],
                hint: "Expiration.",
                explanation: ["`exp` — Unix-час у секундах. Прострочений токен має давати 401."],
                refs: [R.rfcJwt]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "IDOR", lang: "text",
                context: "Вразливість: змінивши id у URL чи тілі запиту, користувач отримує доступ до чужого об'єкта.",
                task: "Як вона називається? Абревіатура.",
                accept: ["idor", "bola", "insecure direct object reference"],
                hint: "Insecure Direct Object Reference.",
                explanation: ["IDOR; в OWASP API Top 10 — BOLA (Broken Object Level Authorization)."],
                refs: [R.owaspIdor, R.bola]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Playwright · basic auth", lang: "ts",
                context: "Stage закритий HTTP basic auth. Налаштуй облікові дані для всіх тестів.",
                task: "Допиши назву опції.",
                code: "export default defineConfig({\n  use: {\n    baseURL: 'https://stage.example.com',\n    {{blank}}: { username: process.env.STAGE_USER!, password: process.env.STAGE_PASS! },\n  },\n});",
                accept: ["httpCredentials"],
                hint: "http + Credentials.",
                explanation: ["`httpCredentials` — Playwright відповідає на запит basic auth сам."],
                refs: [R.pwOptions]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Playwright · ролі", lang: "ts",
                context: "Створи context адміністратора зі збереженого стану `playwright/.auth/admin.json`.",
                task: "Допиши опцію.",
                code: "const adminContext = await browser.newContext({ {{blank}} });",
                accept: ["storageState: 'playwright/.auth/admin.json'"],
                hint: "storage…",
                explanation: ["Кожна роль — свій context зі своїм storageState."],
                refs: [R.pwAuth]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Playwright · logout", lang: "ts",
                context: "Перевір поведінку незалогіненого користувача: прибери всі cookies з context.",
                task: "Допиши виклик.",
                code: "await context.{{blank}};",
                accept: ["clearCookies()"],
                hint: "clear…",
                explanation: ["`context.clearCookies()`; далі `page.goto` захищеної сторінки має перенаправити на логін."],
                refs: [R.pwContexts]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "API · токен", lang: "ts",
                context: "Надішли API-запит з access token зі змінної `token`.",
                task: "Допиши заголовок.",
                code: "const res = await request.get('/api/orders', { headers: { {{blank}} } });",
                accept: ["Authorization: `Bearer ${token}`", "'Authorization': `Bearer ${token}`"],
                mistakes: [{ match: "Token \\$", example: "Authorization: `Token ${token}`", say: "Для OAuth / JWT схема — `Bearer`." }],
                hint: "Authorization: `Bearer …`",
                explanation: ["Для всіх запитів — `extraHTTPHeaders` у конфігу або `request.newContext({ extraHTTPHeaders })`."],
                refs: [R.pwApi]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "OAuth", lang: "text",
                context: "Рекомендований OAuth-потік для вебзастосунків і мобайлу: Authorization Code + …",
                task: "Допиши абревіатуру розширення.",
                accept: ["pkce"],
                hint: "Proof Key for Code Exchange.",
                explanation: ["PKCE: `code_verifier` і `code_challenge` захищають код від перехоплення."],
                refs: [R.pkce]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Тест доступу", lang: "ts",
                context: "Тест «звичайний користувач не може видаляти користувачів» зелений, але на проді виявилось, що може.",
                code: [
                    "test('regular user cannot delete users', async ({ browser }) => {",
                    "  const ctx = await browser.newContext({ storageState: 'playwright/.auth/user.json' });",
                    "  const page = await ctx.newPage();",
                    "  await page.goto('/admin/users');",
                    "  await expect(page.getByRole('button', { name: 'Видалити' })).toBeHidden();",
                    "  await ctx.close();",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  const res = await ctx.request.delete('/api/users/42');\n  expect(res.status()).toBe(403);",
                notes: { 2: "Окремий context з роллю user — правильно.", 4: "Перейти на сторінку адміна — нормальний старт перевірки." },
                hint: "Що саме цей тест перевіряє — інтерфейс чи сервер?",
                explanation: ["Схована кнопка — не захист. `ctx.request` надсилає запит із cookies цього context — тобто як звичайний користувач."],
                refs: [R.owaspIdor, R.pwApi]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Відповідь API", lang: "http",
                context: "Відповідь `GET /api/me` на stage. Один рядок — витік даних.",
                code: [
                    "HTTP/1.1 200 OK",
                    "Content-Type: application/json",
                    "Cache-Control: no-store",
                    "Set-Cookie: sid=9f8a7c2e; Path=/; Secure; HttpOnly; SameSite=Lax",
                    "",
                    "{\"id\": 42, \"name\": \"Ann\", \"role\": \"user\", \"passwordHash\": \"$2b$10$Xq...\"}"
                ].join("\n"),
                bug: 6,
                fix: "{\"id\": 42, \"name\": \"Ann\", \"role\": \"user\"}",
                notes: { 3: "`no-store` для особистих даних — правильно: їх не кешують.", 4: "Cookie з усіма захисними атрибутами." },
                hint: "Що з цього клієнту не потрібно ніколи?",
                explanation: ["Хеш пароля не має покидати сервер: його можна перебирати офлайн. Перевіряй відповіді API на зайві поля: хеші, внутрішні id, токени, чужі дані."],
                refs: [R.owaspAuth]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "JWT", lang: "text",
                context: "Розкодований access token зі stage. Один claim — проблема безпеки.",
                code: [
                    "Тип: access token, надсилається в Authorization: Bearer",
                    "Header: {\"alg\": \"RS256\", \"typ\": \"JWT\"}",
                    "Payload: \"sub\": \"42\", \"role\": \"user\"",
                    "Payload: \"iat\": 1765000000 (06.12.2025)",
                    "Payload: \"exp\": 4102444800 (01.01.2100)",
                    "Payload: \"aud\": \"orders-api\""
                ].join("\n"),
                bug: 5,
                fix: "Payload: \"exp\": 1765000900 (через 15 хв після iat)",
                notes: { 2: "RS256 — асиметричний підпис, нормальний вибір.", 3: "Ідентифікатор і роль без секретів — нормальний payload.", 6: "`aud` обмежує, для якого API токен, — добре." },
                hint: "Скільки шкоди зробить вкрадений токен?",
                explanation: ["Access token, що живе до 2100 року, після витоку працює вічно. Access — хвилини; довгий доступ дає refresh token, який можна відкликати."],
                refs: [R.rfcJwt]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "Скидання пароля", lang: "text",
                context: "Чекліст вимог до скидання пароля. Одна вимога сама є вразливістю.",
                code: [
                    "Скидання пароля:",
                    "- лист надсилається лише на email акаунта;",
                    "- повідомлення однакове для існуючого й неіснуючого email;",
                    "- посилання діє 30 днів, і ним можна скористатися кілька разів;",
                    "- після зміни пароля всі активні сесії завершуються;",
                    "- старий пароль після зміни не підходить."
                ].join("\n"),
                bug: 4,
                fix: "- посилання одноразове і діє недовго (наприклад, 1 годину);",
                notes: { 3: "Захист від user enumeration — правильно.", 5: "Завершити сесії — правильно: раптом пароль змінюють через злам." },
                hint: "Що, якщо лист потрапить до чужих рук через тиждень?",
                explanation: ["Довге багаторазове посилання — це по суті другий пароль, що лежить у пошті. Одноразове й короткоживуче."],
                refs: [R.owaspReset]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Setup логіну", lang: "ts",
                prompt: "Напиши setup, що логіниться адміном і зберігає стан для інших тестів.",
                code: [
                    "setup('authenticate as admin', async ({ page }) => {",
                    "  await page.goto('/login');",
                    "  await page.getByLabel('Email').fill('admin@example.com');",
                    "  await page.getByLabel('Пароль').fill('Admin123!');",
                    "  await page.getByRole('button', { name: 'Увійти' }).click();",
                    "  await page.context().storageState({ path: 'auth.json' });",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Пароль зашитий у код — потрапить у репозиторій", real: true, why: "Облікові дані — з env або секретів CI." },
                    { text: "Стан зберігається одразу після кліку, не дочекавшись завершення логіну — cookie може ще не бути", real: true, why: "Спершу дочекатися ознаки входу (`await expect(page).toHaveURL('/dashboard')` чи елемент профілю)." },
                    { text: "`auth.json` у корені проєкту — легко закомітити сесію адміна", real: true, why: "Звично — `playwright/.auth/admin.json` і ця тека в `.gitignore`." },
                    { text: "У setup не можна використовувати fixture `page`", real: false, why: "Можна: setup — звичайний тест у окремому проєкті." }
                ],
                explanation: ["Ще краще — логін через API в setup: швидше й не залежить від форми логіну."],
                refs: [R.pwAuth]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Тести доступу", lang: "ts",
                prompt: "Напиши API-тести рольової моделі: admin бачить усіх користувачів, user — лише свої замовлення.",
                code: [
                    "test('admin can list users', async ({ request }) => {",
                    "  const res = await request.get('/api/users', { headers: { Authorization: `Bearer ${adminToken}` } });",
                    "  expect(res.status()).toBe(200);",
                    "});",
                    "",
                    "test('user can list own orders', async ({ request }) => {",
                    "  const res = await request.get('/api/orders', { headers: { Authorization: `Bearer ${userToken}` } });",
                    "  expect(res.ok()).toBeTruthy();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Лише позитивні випадки: немає user → `/api/users` = 403 і запиту без токена = 401", real: true, why: "Рольова модель ламається саме в негативних клітинках матриці." },
                    { text: "Не перевірено, що в списку замовлень лише замовлення цього користувача", real: true, why: "`200` з чужими замовленнями — витік даних, а тест зелений." },
                    { text: "Немає перевірки доступу до чужого замовлення за id (IDOR)", real: true, why: "`GET /api/orders/<id user B>` токеном user A має давати 403 чи 404." },
                    { text: "Токен не можна передавати в `headers` — лише через storageState", real: false, why: "Можна: `headers` чи `extraHTTPHeaders` — звичайний спосіб для API-тестів." },
                    { text: "`res.ok()` не існує в Playwright", real: false, why: "Існує: true для статусів 200–299." }
                ],
                explanation: ["Матриця «роль × дія» з очікуваними 200 / 401 / 403 — найкращий спосіб не пропустити клітинку."],
                refs: [R.bola, R.pwApi]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "JWT · термін дії", lang: "ts",
                prompt: "Перевір, що прострочений токен (живе 15 хвилин) відхиляється.",
                code: [
                    "test('expired token is rejected', async ({ request }) => {",
                    "  const token = await loginViaApi(request, 'user');",
                    "  await new Promise(resolve => setTimeout(resolve, 15 * 60 * 1000));",
                    "  const res = await request.get('/api/me', { headers: { Authorization: `Bearer ${token}` } });",
                    "  expect(res.status()).toBe(401);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Тест чекає 15 хвилин — він впаде за таймаутом (30 с за замовчуванням), а якби й ні, гальмує весь набір", real: true, why: "Справжнє очікування часу в тесті — майже завжди погана ідея." },
                    { text: "Краще отримати токен з коротким `exp` (тестова конфігурація стенда) або згенерувати прострочений токен тестовим ключем", real: true, why: "Тоді перевірка займає мілісекунди." },
                    { text: "Прострочений токен має давати `403`, а не `401`", real: false, why: "Навпаки: прострочений — проблема автентифікації, 401." },
                    { text: "`setTimeout` заборонений у тестах Playwright", real: false, why: "Не заборонений, просто тут він — не той інструмент." }
                ],
                explanation: ["Час у тестах — керована залежність: короткий TTL на stage, підроблений годинник (`page.clock` для UI) чи згенерований токен."],
                refs: [R.rfcJwt]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Кілька ролей", lang: "ts",
                prompt: "Тест: адміністратор схвалює заявку №7, а користувач бачить статус «Схвалено».",
                code: [
                    "test('admin approves, user sees approval', async ({ page }) => {",
                    "  await loginAs(page, 'admin');",
                    "  await page.goto('/admin/requests/7');",
                    "  await page.getByRole('button', { name: 'Схвалити' }).click();",
                    "  await loginAs(page, 'user');",
                    "  await page.goto('/requests/7');",
                    "  await expect(page.getByText('Схвалено')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Ролі перемикаються в одній сторінці — cookies адміна можуть лишитися, і «користувач» насправді буде адміном", real: true, why: "Окремий context на кожну роль ізолює cookies." },
                    { text: "Після кліку «Схвалити» немає очікування результату — перелогін може обірвати запит", real: true, why: "Дочекатися підтвердження (`expect` статусу чи відповіді) перед зміною ролі." },
                    { text: "Заявка №7 зашита — тест залежить від даних, що могли змінитися", real: true, why: "Краще створити заявку через API на початку тесту." },
                    { text: "Тест із двома ролями неможливий у Playwright", real: false, why: "Можливий: два context у одному тесті." }
                ],
                explanation: [{ code: "const admin = await browser.newContext({ storageState: 'playwright/.auth/admin.json' });\nconst user = await browser.newContext({ storageState: 'playwright/.auth/user.json' });" }],
                refs: [R.pwContexts, R.pwAuth]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "IDOR · curl", lang: "bash",
                prompt: "Дай curl-команди: перевір, чи може користувач A прочитати замовлення 1043 користувача B.",
                code: [
                    "TOKEN=$(curl -s -X POST https://stage.example.com/api/login \\",
                    "  -d '{\"email\":\"admin@example.com\",\"password\":\"Admin123!\"}' | jq -r .token)",
                    "echo \"token: $TOKEN\"",
                    "curl -s https://stage.example.com/api/orders/1043 -H \"Authorization: Bearer $TOKEN\""
                ].join("\n"),
                issues: [
                    { text: "Логін адміном: адмін і так має право бачити будь-яке замовлення — перевірка нічого не доводить", real: true, why: "Для IDOR потрібен саме користувач A, а замовлення — користувача B." },
                    { text: "Пароль прямо в команді — лишиться в історії shell", real: true, why: "Брати з змінних середовища чи файлу поза репозиторієм." },
                    { text: "Токен виводиться в консоль — потрапить у логи чи скріншоти", real: true, why: "Секрети не друкують." },
                    { text: "Немає `-H \"Content-Type: application/json\"` — curl з `-d` надсилає form-urlencoded, і сервер може не розібрати тіло", real: true, why: "Для JSON-тіла потрібен заголовок (або `--json` у curl 7.82+)." },
                    { text: "`jq -r .token` не працює без лапок навколо `.token`", real: false, why: "Працює: простий шлях не потребує лапок." }
                ],
                explanation: ["Результат треба ще й оцінити: статус (`-w '%{http_code}'`) і тіло — 403/404 без даних B."],
                refs: [R.bola]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "advanced", category: "OAuth + PKCE",
                task: "Розстав кроки Authorization Code + PKCE.",
                steps: [
                    "застосунок генерує code_verifier і code_challenge",
                    "перенаправлення на сервер авторизації з client_id, scope, state і code_challenge",
                    "користувач входить і дає згоду",
                    "повернення в застосунок з code і state",
                    "застосунок звіряє state і обмінює code + code_verifier на токени",
                    "запити до API з access token"
                ],
                hint: "Секрет → перехід → згода → код → обмін → API.",
                explanation: ["Тест-ідеї на кожен крок: відмова на екрані згоди, підмінений state, повторний code, прострочений access token."],
                refs: [R.pkce, R.oidc]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "IDOR",
                task: "Розстав кроки перевірки IDOR.",
                steps: [
                    "увійти як користувач A і створити замовлення",
                    "запам'ятати id замовлення A",
                    "увійти як користувач B",
                    "запросити замовлення A токеном B",
                    "очікувати 403 або 404 без даних A"
                ],
                hint: "Чужий об'єкт → інший користувач → спроба доступу.",
                explanation: ["Повтори для зміни й видалення (`PUT`, `DELETE`) і для вкладених ресурсів."],
                refs: [R.owaspIdor]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Authn vs authz",
                front: "Authentication vs authorization; 401 vs 403.",
                back: [
                    "Authentication — хто ти; authorization — що дозволено.",
                    "401 — не впізнано (немає, невірні чи прострочені облікові дані). 403 — впізнано, але не можна. Іноді на чужий об'єкт свідомо 404."
                ],
                keyPoints: ["хто vs що", "401 — не впізнано", "403 — немає прав"],
                refs: [R.s401, R.s403]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Cookies",
                front: "Атрибути cookie сесії і що вони дають.",
                back: [
                    { list: [
                        "`HttpOnly` — недоступна для JS (XSS);",
                        "`Secure` — лише HTTPS;",
                        "`SameSite=Lax/Strict` — захист від CSRF;",
                        "`Max-Age` / `Expires` — термін."
                    ] }
                ],
                keyPoints: ["HttpOnly", "Secure", "SameSite", "Max-Age"],
                refs: [R.setCookie]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "JWT",
                front: "З чого складається JWT і що з нього видно?",
                back: [
                    "`header.payload.signature`. Header і payload — base64url JSON, читає будь-хто; підпис захищає від змін, якщо сервер його перевіряє.",
                    "Claims: `sub`, `exp`, `iat`, `aud`, ролі. Секретів у payload бути не повинно."
                ],
                keyPoints: ["три частини", "не зашифрований", "підпис — цілісність", "exp"],
                refs: [R.jwtIntro]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "JWT",
                front: "Що перевірити в JWT як QA?",
                back: [
                    { list: [
                        "змінений payload (роль) зі старим підписом → 401;",
                        "`alg: none` / порожній підпис → 401;",
                        "прострочений → 401;",
                        "розумний `exp` у access token;",
                        "у payload немає секретів;",
                        "після logout refresh відкликано."
                    ] }
                ],
                keyPoints: ["підпис", "alg none", "exp", "без секретів", "logout"],
                refs: [R.rfcJwt]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Токени",
                front: "Access token vs refresh token.",
                back: [
                    "Access — короткоживучий (хвилини), іде в `Authorization: Bearer` до API. Refresh — довший, лише для отримання нового access; відкликається при logout.",
                    "Тестувати: оновлення посеред сесії, відкликаний refresh, повторне використання refresh."
                ],
                keyPoints: ["access — коротко, до API", "refresh — оновити", "відкликання"],
                refs: [R.rfcOauth]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "OAuth",
                front: "OAuth 2.0 vs OpenID Connect; навіщо PKCE і state?",
                back: [
                    "OAuth — делегування доступу за scopes; OIDC — автентифікація поверх нього (`id_token`).",
                    "Authorization Code + PKCE: одноразовий code обмінюється на токени разом із `code_verifier`. `state` — захист від CSRF у потоці логіну. `redirect_uri` — точний збіг."
                ],
                keyPoints: ["OAuth — доступ", "OIDC — хто", "PKCE", "state", "redirect_uri"],
                refs: [R.pkce, R.oidc]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "IDOR",
                front: "Вертикальне і горизонтальне підвищення привілеїв; як тестувати?",
                back: [
                    "Вертикальне — user робить дію admin. Горизонтальне — user A бачить чи змінює дані user B (IDOR / BOLA).",
                    "Матриця «роль × дія» на рівні API; чужий id токеном іншого користувача → 403/404; читання, зміна, видалення, вкладені ресурси, фільтри."
                ],
                keyPoints: ["вертикальне", "горизонтальне = IDOR", "матриця ролей", "на рівні API"],
                refs: [R.bola, R.owaspIdor]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Логін",
                front: "Що перевірити в логіні й скиданні пароля?",
                back: [
                    { list: [
                        "однакове повідомлення для неіснуючого email і невірного пароля;",
                        "обмеження спроб;",
                        "одноразове короткоживуче посилання скидання;",
                        "після зміни пароля інші сесії завершено;",
                        "MFA: невірний, прострочений, повторний код."
                    ] }
                ],
                keyPoints: ["user enumeration", "rate limiting", "посилання скидання", "сесії", "MFA"],
                refs: [R.owaspAuth, R.owaspReset]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Сесії",
                front: "Що перевірити в сесіях і logout?",
                back: [
                    "Після logout стара cookie / refresh token не працює (сесія знищена на сервері). Після логіну ідентифікатор сесії новий. Сесія закінчується після простою. Після зміни пароля інші сесії завершено."
                ],
                keyPoints: ["logout на сервері", "новий id після логіну", "тайм-аут", "зміна пароля"],
                refs: [R.owaspSession]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Playwright · ролі",
                front: "Як тестувати кілька ролей і авторизацію в Playwright?",
                back: [
                    "storageState на кожну роль із setup-проєкту; дві ролі в тесті — два `browser.newContext({ storageState })`; API — `headers` / `extraHTTPHeaders`; basic auth — `httpCredentials`; незалогінений — `context.clearCookies()` або порожній storageState."
                ],
                keyPoints: ["storageState на роль", "окремі context", "httpCredentials", "clearCookies"],
                refs: [R.pwAuth, R.pwContexts]
            }
        ]
    });
})();
