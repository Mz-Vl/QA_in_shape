/**
 * Topic: HTTP & REST API.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    // Official references used across the topic.
    const MDN = 'https://developer.mozilla.org/en-US/docs/Web/HTTP';
    const R = {
        rfc: { title: 'RFC 9110: HTTP Semantics', url: 'https://www.rfc-editor.org/rfc/rfc9110' },
        methods: { title: 'MDN: HTTP methods', url: `${MDN}/Reference/Methods` },
        idempotent: { title: 'MDN: Idempotent', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Idempotent' },
        status: { title: 'MDN: HTTP status codes', url: `${MDN}/Reference/Status` },
        s201: { title: 'MDN: 201 Created', url: `${MDN}/Reference/Status/201` },
        s401: { title: 'MDN: 401 Unauthorized', url: `${MDN}/Reference/Status/401` },
        s403: { title: 'MDN: 403 Forbidden', url: `${MDN}/Reference/Status/403` },
        s304: { title: 'MDN: 304 Not Modified', url: `${MDN}/Reference/Status/304` },
        s415: { title: 'MDN: 415 Unsupported Media Type', url: `${MDN}/Reference/Status/415` },
        s422: { title: 'MDN: 422 Unprocessable Content', url: `${MDN}/Reference/Status/422` },
        s429: { title: 'MDN: 429 Too Many Requests', url: `${MDN}/Reference/Status/429` },
        s504: { title: 'MDN: 504 Gateway Timeout', url: `${MDN}/Reference/Status/504` },
        s308: { title: 'MDN: 308 Permanent Redirect', url: `${MDN}/Reference/Status/308` },
        headers: { title: 'MDN: HTTP headers', url: `${MDN}/Reference/Headers` },
        accept: { title: 'MDN: Accept', url: `${MDN}/Reference/Headers/Accept` },
        contentType: { title: 'MDN: Content-Type', url: `${MDN}/Reference/Headers/Content-Type` },
        auth: { title: 'MDN: Authorization', url: `${MDN}/Reference/Headers/Authorization` },
        cacheControl: { title: 'MDN: Cache-Control', url: `${MDN}/Reference/Headers/Cache-Control` },
        etag: { title: 'MDN: ETag', url: `${MDN}/Reference/Headers/ETag` },
        cookies: { title: 'MDN: Using HTTP cookies', url: `${MDN}/Guides/Cookies` },
        sameSite: { title: 'MDN: Set-Cookie SameSite', url: `${MDN}/Reference/Headers/Set-Cookie#samesitesamesite-value` },
        cors: { title: 'MDN: CORS', url: `${MDN}/Guides/CORS` },
        json: { title: 'MDN: JSON', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON' },
        curl: { title: 'curl man page', url: 'https://curl.se/docs/manpage.html' },
        pwApi: { title: 'Playwright: API testing', url: 'https://playwright.dev/docs/api-testing' },
        pwResponse: { title: 'Playwright: APIResponse', url: 'https://playwright.dev/docs/api/class-apiresponse' },
        pwAssert: { title: 'Playwright: APIResponseAssertions', url: 'https://playwright.dev/docs/api/class-apiresponseassertions' },
        pwRequest: { title: 'Playwright: APIRequestContext', url: 'https://playwright.dev/docs/api/class-apirequestcontext' }
    };

    QS.registerTopic({
        id: 'http-api',
        sources: [R.rfc, R.methods, R.status, R.headers, R.cookies, R.cors, R.pwApi],

        // -------------------------------------------------------------
        // Theory: short sections, each one idea
        // -------------------------------------------------------------
        simple: {
            analogy: "HTTP — як замовлення в ресторані: ти (клієнт) кажеш офіціанту, що хочеш (метод і URL), додаєш побажання (заголовки) і за потреби деталі (тіло). Кухня (сервер) повертає страву й короткий статус: «готово», «такого немає в меню», «на кухні аварія».",
            qa: "майже кожен баг у вебі проходить через HTTP. Вміючи читати запит і відповідь, ти бачиш, де саме проблема: у фронтенді чи на бекенді."
        },
        intro: [
            {
                title: 'Запит і відповідь',
                blocks: [
                    '**Запит**: метод, URL, заголовки й (не завжди) тіло. **Відповідь**: статус-код, заголовки й тіло.',
                    { code: 'POST /users HTTP/1.1\nHost: api.example.com\nContent-Type: application/json\nAuthorization: Bearer eyJhbGciOi...\n\n{"name": "Ann", "email": "ann@example.com"}' },
                    { code: 'HTTP/1.1 201 Created\nLocation: /users/42\nContent-Type: application/json\n\n{"id": 42, "name": "Ann", "email": "ann@example.com"}' },
                    'HTTP/2 і HTTP/3 передають це в бінарному вигляді, але **семантика та сама**: методи, коди й заголовки однакові.'
                ]
            },
            {
                title: 'Методи: safe та idempotent',
                blocks: [
                    { simple: "Idempotent — як кнопка виклику ліфта: натиснеш один раз чи п'ять — приїде один ліфт. PUT і DELETE такі. POST — як кнопка в торговому автоматі: кожне натискання — ще одна покупка." },
                    '**Safe** — метод нічого не змінює на сервері (лише читає): `GET`, `HEAD`, `OPTIONS`.',
                    '**Idempotent** — повтор того самого запиту залишає сервер у тому самому стані, що й один запит: усі safe-методи + `PUT` і `DELETE`.',
                    { list: [
                        '`GET` — отримати ресурс. `HEAD` — те саме без тіла.',
                        '`POST` — створити або запустити дію. **Не** idempotent: два POST можуть створити два замовлення.',
                        '`PUT` — **замінити** ресурс цілком тим, що в тілі.',
                        '`PATCH` — змінити **частину** ресурсу. Idempotent не гарантовано: залежить від реалізації.',
                        '`DELETE` — видалити. Повторний DELETE не змінює стан, навіть якщо відповідь інша (404 замість 204).',
                        '`OPTIONS` — які методи дозволені; браузер шле його як CORS preflight.'
                    ] },
                    { table: {
                        caption: "Safe — нічого не змінює. Idempotent — повтор дає той самий стан сервера. Повторювати після таймауту безпечно лише idempotent-запити.",
                        head: ["Метод", "Safe", "Idempotent", "Для чого"],
                        rows: [
                            ["`GET`", "✅", "✅", "прочитати"],
                            ["`POST`", "❌", "❌", "створити, запустити дію"],
                            ["`PUT`", "❌", "✅", "замінити цілком"],
                            ["`PATCH`", "❌", "⚠️ не гарантовано", "змінити частину"],
                            ["`DELETE`", "❌", "✅", "видалити"]
                        ]
                    } },
                    'Навіщо QA це знати: повторні запити (retry після таймауту, подвійний клік) безпечні лише для idempotent-методів. Для `POST` перевіряй дублікати.'
                ]
            },
            {
                title: 'Статус-коди',
                blocks: [
                    { simple: "Перша цифра статус-коду — настрій відповіді: 2xx — «зроблено», 3xx — «шукай в іншому місці», 4xx — «ти щось не так попросив», 5xx — «у нас тут проблеми»." },
                    'Перша цифра — клас: **2xx** успіх, **3xx** переадресація, **4xx** помилка клієнта (запит неправильний), **5xx** помилка сервера.',
                    { list: [
                        '`200 OK`, `201 Created` (+ `Location` нового ресурсу), `204 No Content` (успіх без тіла).',
                        '`301`/`308` — назавжди переїхало, `302`/`307` — тимчасово; `307`/`308` гарантовано зберігають метод і тіло. `304 Not Modified` — бери з кешу.',
                        '`400` — запит некоректний; `401` — не автентифікований (немає або прострочений токен); `403` — автентифікований, але немає прав; `404` — не знайдено; `405` — метод не дозволений.',
                        '`409 Conflict` — конфлікт стану (дублікат, версія); `415` — непідтримуваний `Content-Type`; `422` — синтаксис правильний, а дані — ні; `429` — забагато запитів (див. `Retry-After`).',
                        '`500` — сервер упав; `502` — шлюз отримав погану відповідь від сервісу за ним; `503` — сервіс тимчасово недоступний; `504` — шлюз не дочекався сервісу.'
                    ] },
                    'Для баг-репорту: 4xx на правильний запит або 5xx на будь-який — це сигнал. А `200` з `{"error": ...}` у тілі — окремий баг контракту.'
                ]
            },
            {
                title: 'Заголовки, які варто знати напам\'ять',
                blocks: [
                    { list: [
                        '`Content-Type` — у якому форматі **тіло цього** повідомлення: `application/json`.',
                        '`Accept` — у якому форматі клієнт **хоче отримати** відповідь.',
                        '`Authorization: Bearer <token>` — облікові дані.',
                        '`Location` — адреса створеного ресурсу (201) або переадресації (3xx).',
                        '`Cache-Control`, `ETag`, `If-None-Match` — кешування.',
                        '`Set-Cookie` (відповідь) і `Cookie` (запит) — cookies.',
                        '`Retry-After` — коли повторити (429, 503).'
                    ] },
                    'Назви заголовків **не чутливі до регістру**: `content-type` = `Content-Type`. Playwright у `response.headers()` повертає їх у нижньому регістрі.'
                ]
            },
            {
                title: 'Кешування й cookies',
                blocks: [
                    { simple: "Cookie — як номерок у гардеробі: сервер видає його один раз, а браузер показує з кожним запитом, щоб тебе впізнали." },
                    '`Cache-Control: no-store` — не зберігати взагалі. `no-cache` — зберігати можна, але **перед кожним використанням перепитати** сервер. `max-age=60` — 60 секунд вважати свіжим.',
                    'Перепитування: сервер дав `ETag: "v7"` → клієнт шле `If-None-Match: "v7"` → якщо нічого не змінилося, сервер відповідає `304` без тіла.',
                    'Атрибути cookie:',
                    { list: [
                        '`HttpOnly` — JavaScript не бачить cookie (`document.cookie`), тож XSS не вкраде сесію.',
                        '`Secure` — лише через HTTPS.',
                        '`SameSite=Strict | Lax | None` — чи слати cookie на запити з інших сайтів. `None` вимагає `Secure`.',
                        '`Expires` / `Max-Age` — без них cookie сесійна (зникає із закриттям браузера).'
                    ] }
                ]
            },
            {
                title: 'REST, JSON і що перевіряти в API-тесті',
                blocks: [
                    'REST: ресурси — це іменники в URL (`/users`, `/users/42/orders`), дія — це метод. Фільтри, сортування й пагінація йдуть у query: `/orders?status=paid&page=2`.',
                    'JSON суворіший за об\'єкт JavaScript: ключі й рядки лише в **подвійних** лапках, без коментарів, без trailing comma, без `undefined`.',
                    { h: 'Чек-лист API-перевірки' },
                    { list: [
                        'статус-код і ключові заголовки (`Content-Type`, `Location`);',
                        'тіло: схема (поля, типи, обов\'язковість) і значення;',
                        'побічний ефект: після `POST` ресурс справді є (`GET /orders/{id}`), після `DELETE` його немає;',
                        'негативні сценарії: без токена, чужий ресурс, невалідні дані, дублікат, неіснуючий id;',
                        'межі: порожні рядки, дуже довгі значення, пагінація за межами.'
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer (multiple choice)
            // =========================================================
            {
                id: 'mc-001', type: 'mc', level: 'basic', category: 'Статус-коди · 2xx',
                scenario: 'Тестуєш `POST /users`. Користувач створюється, відповідь — `200 OK` з тілом нового користувача.',
                question: 'Який статус-код за REST-конвенціями був би найточнішим?',
                options: [
                    { text: '`200 OK` — і так усе правильно', why: '200 не помилка, але він нічого не каже про створення. Для нового ресурсу точніший 201: клієнт і тести відрізняють «створено» від «прочитано».' },
                    { text: '`201 Created` з заголовком `Location`', why: 'Саме для цього 201: новий ресурс створено, а `Location` вказує, де він тепер живе (`/users/42`).' },
                    { text: '`202 Accepted`', why: '202 означає «прийняли в обробку, але ще не виконали» (черга, асинхронна задача). Тут користувач уже створений.' },
                    { text: '`204 No Content`', why: '204 — успіх без тіла. А тут тіло з новим користувачем є, і головне — це створення.' }
                ],
                answer: 1,
                explanation: [
                    'Створення ресурсу → `201 Created` + `Location`. Це не завжди баг рівня «критичний», але розбіжність варто звірити з контрактом (OpenAPI): якщо там 201, а приходить 200, це баг.'
                ],
                refs: [R.s201, R.status]
            },
            {
                id: 'mc-002', type: 'mc', level: 'basic', category: 'Статус-коди · 401 vs 403',
                scenario: 'Звичайний користувач (не адмін) з валідним токеном викликає `DELETE /admin/users/5`.',
                question: 'Яку відповідь найлогічніше очікувати?',
                options: [
                    { text: '`400 Bad Request`', why: 'Запит синтаксично правильний. Проблема не в його формі, а в правах.' },
                    { text: '`401 Unauthorized`', why: 'Попри назву, 401 означає «не автентифікований»: немає токена, він прострочений чи невалідний. Тут користувач відомий.' },
                    { text: '`403 Forbidden`', why: 'Так: сервер знає, хто ти, але цієї дії тобі не можна.' },
                    { text: '`405 Method Not Allowed`', why: '405 — метод не підтримується цим ресурсом взагалі (для всіх). Тут метод є, просто не для цієї ролі.' }
                ],
                answer: 2,
                explanation: [
                    '**401** — «хто ти?» (автентифікація). **403** — «знаю, хто ти, але не можна» (авторизація).',
                    'Деякі API свідомо повертають `404` замість `403`, щоб не видавати, що ресурс існує. Це нормально, якщо так описано в контракті.'
                ],
                refs: [R.s401, R.s403]
            },
            {
                id: 'mc-003', type: 'mc', level: 'basic', category: 'Методи · idempotency',
                scenario: 'Клієнт автоматично повторює запит, якщо не отримав відповідь за 5 секунд.',
                question: 'Повтор якого методу за специфікацією може змінити стан сервера ще раз?',
                options: [
                    { text: '`GET`', why: 'GET safe: він узагалі не змінює стан, повтор нешкідливий.' },
                    { text: '`PUT`', why: 'PUT idempotent: замінити ресурс тим самим тілом двічі — той самий результат, що й один раз.' },
                    { text: '`DELETE`', why: 'DELETE idempotent: після першого виклику ресурсу немає, другий нічого не змінює (навіть якщо поверне 404).' },
                    { text: '`POST`', why: 'Так: POST не idempotent. Повтор може створити друге замовлення чи списати гроші двічі.' }
                ],
                answer: 3,
                explanation: [
                    'Тому для POST-операцій з грошима чи замовленнями перевіряй захист від дублікатів: подвійний клік, retry, повторна відправка форми. Часто його роблять через `Idempotency-Key`.'
                ],
                refs: [R.idempotent, R.methods]
            },
            {
                id: 'mc-004', type: 'mc', level: 'basic', category: 'Методи · PUT vs PATCH',
                scenario: 'Користувач `/users/42` має поля `name`, `email`, `phone`. Тест шле `PUT /users/42` з тілом `{"name": "Ann"}`.',
                question: 'Що означає такий запит за семантикою HTTP?',
                options: [
                    { text: 'Замінити ресурс цілком: `email` і `phone` можуть зникнути або скинутися', why: 'Так: PUT означає «ось новий повний стан ресурсу». Для зміни одного поля є PATCH.' },
                    { text: 'Змінити лише `name`, решта лишиться', why: 'Так поводиться PATCH. Деякі API реалізують PUT як часткове оновлення, але це відхід від семантики, і його треба звірити з контрактом.' },
                    { text: 'Завжди помилка `400`, бо полів бракує', why: 'Може бути 400 або 422, якщо API вимагає повний об\'єкт, але «завжди» неправда: залежить від валідації.' },
                    { text: 'Створити нового користувача з новим id', why: 'PUT може створити ресурс, але саме за вказаною адресою (`/users/42`), а не з новим id.' }
                ],
                answer: 0,
                explanation: [
                    'Хороший тест на PUT: відправити неповне тіло й перевірити, що сталося з рештою полів. Розбіжність з документацією — частий реальний баг.'
                ],
                refs: [R.methods, R.rfc]
            },
            {
                id: 'mc-005', type: 'mc', level: 'basic', category: 'Статус-коди · 4xx',
                scenario: 'API приймає лише JSON. Ти навмисно відправляєш тіло в XML з `Content-Type: application/xml`.',
                question: 'Який код найточніше описує цю ситуацію?',
                options: [
                    { text: '`406 Not Acceptable`', why: '406 — сервер не може віддати відповідь у форматі з `Accept` клієнта. Тут проблема з форматом того, що ти надіслав.' },
                    { text: '`415 Unsupported Media Type`', why: 'Так: формат тіла запиту (`Content-Type`) сервер не підтримує.' },
                    { text: '`422 Unprocessable Content`', why: '422 — формат зрозумілий, а дані всередині невалідні. Тут формат узагалі не той.' },
                    { text: '`500 Internal Server Error`', why: '500 на неправильний ввід — це вже баг: сервер має відхилити запит 4xx, а не впасти.' }
                ],
                answer: 1,
                explanation: [
                    '`415` — про `Content-Type` запиту, `406` — про `Accept`. Якщо у відповідь на такий негативний тест приходить 500, заводь баг: помилка клієнта не повинна валити сервер.'
                ],
                refs: [R.s415, R.status]
            },
            {
                id: 'mc-006', type: 'mc', level: 'basic', category: 'Заголовки · Accept',
                scenario: 'API вміє віддавати і XML, і JSON. Тобі потрібна відповідь у JSON.',
                question: 'Який заголовок запиту про це каже?',
                options: [
                    { text: '`Content-Type: application/json`', why: 'Content-Type описує формат тіла, яке ти **відправляєш**, а не яке хочеш отримати.' },
                    { text: '`Accept-Encoding: json`', why: 'Accept-Encoding — про стиснення (`gzip`, `br`), а не про формат даних.' },
                    { text: '`Content-Accept: application/json`', why: 'Такого стандартного заголовка немає.' },
                    { text: '`Accept: application/json`', why: 'Так: Accept — які формати відповіді клієнт приймає.' }
                ],
                answer: 3,
                explanation: [
                    'Пара, яку плутають найчастіше: `Content-Type` — «що в моєму тілі», `Accept` — «що я хочу у відповідь». У відповіді сервер знову ставить `Content-Type`, і його варто перевірити в тесті.'
                ],
                refs: [R.accept, R.contentType]
            },
            {
                id: 'mc-007', type: 'mc', level: 'basic', category: 'Статус-коди · 429',
                scenario: 'Навантажувальний скрипт почав отримувати `429 Too Many Requests`.',
                question: 'Який заголовок відповіді підкаже, коли можна повторити?',
                options: [
                    { text: '`Retry-After`', why: 'Так: секунди або дата, після яких варто повторити. Стандартний для 429 і 503.' },
                    { text: '`Expires`', why: 'Expires — про кешування відповіді, а не про ліміти.' },
                    { text: '`Location`', why: 'Location — адреса нового ресурсу чи переадресації.' },
                    { text: '`X-Retry-Time`', why: 'Це вигаданий заголовок. Деякі API додають свої `X-RateLimit-*`, але стандарт — `Retry-After`.' }
                ],
                answer: 0,
                explanation: [
                    'Що перевірити для rate limiting: ліміт спрацьовує на заявленому порозі, у відповіді є `Retry-After`, після паузи доступ відновлюється, а ліміт рахується на користувача чи ключ, а не на всіх разом.'
                ],
                refs: [R.s429]
            },
            {
                id: 'mc-008', type: 'mc', level: 'advanced', category: 'Статус-коди · 5xx',
                scenario: 'Запит іде через nginx на сервіс замовлень. Сервіс зависає, nginx чекає 60 секунд і здається.',
                question: 'Який код поверне nginx?',
                options: [
                    { text: '`500 Internal Server Error`', why: '500 — загальна помилка самого сервера. Тут проблема між шлюзом і сервісом за ним.' },
                    { text: '`502 Bad Gateway`', why: '502 — шлюз **отримав** погану відповідь (сервіс упав, розірвав з\'єднання). Тут відповіді взагалі не було.' },
                    { text: '`503 Service Unavailable`', why: '503 — сервіс тимчасово недоступний (перевантаження, обслуговування), зазвичай відповідає одразу.' },
                    { text: '`504 Gateway Timeout`', why: 'Так: шлюз не дочекався відповіді вчасно.' }
                ],
                answer: 3,
                explanation: [
                    '502 і 504 підказують, **де** шукати: не у фронтенді й не в nginx, а в сервісі за ним. У баг-репорт додай час запиту й логи сервісу за цей час.'
                ],
                refs: [R.s504, R.status]
            },
            {
                id: 'mc-009', type: 'mc', level: 'advanced', category: 'Кешування · Cache-Control',
                scenario: 'У відповіді на `GET /profile` стоїть `Cache-Control: no-cache`.',
                question: 'Що це означає?',
                options: [
                    { text: 'Зберігати можна, але перед використанням треба перепитати сервер', why: 'Так: no-cache = «обов\'язкова ревалідація», наприклад через ETag і 304.' },
                    { text: 'Не зберігати відповідь узагалі', why: 'Це `no-store`. Назва no-cache вводить в оману — класична пастка.' },
                    { text: 'Кешувати 0 секунд, потім видалити', why: 'Ближче до `max-age=0`, але й це не «видалити»: застарілу відповідь можна ревалідувати.' },
                    { text: 'Вимкнути cookies для цього запиту', why: 'Cache-Control не стосується cookies.' }
                ],
                answer: 0,
                explanation: [
                    'Для чутливих даних (профіль, банківська виписка) правильний вибір — `no-store`: відповідь не повинна лишатися в кеші браузера чи проксі. Це хороша перевірка на security.'
                ],
                refs: [R.cacheControl]
            },
            {
                id: 'mc-010', type: 'mc', level: 'advanced', category: 'Кешування · ETag',
                scenario: 'У DevTools бачиш, що повторний `GET /catalog` повертає `304 Not Modified` без тіла.',
                question: 'Коли сервер так відповідає?',
                options: [
                    { text: 'Коли ресурс видалено', why: 'Для видаленого ресурсу буде 404 або 410.' },
                    { text: 'Коли сервер перевантажений і не віддає тіло', why: 'Перевантаження — це 503 чи 429, а не 304.' },
                    { text: 'Коли клієнт надіслав `If-None-Match` і ETag збігся', why: 'Так: ресурс не змінився, клієнт бере свою кешовану копію.' },
                    { text: 'Коли відповідь завелика для передачі', why: 'Для цього є інші механізми (стиснення, Range-запити); 304 тут ні до чого.' }
                ],
                answer: 2,
                explanation: [
                    '304 — це нормальна оптимізація, а не помилка. Але якщо після зміни даних клієнт усе ще отримує 304 і бачить старе, це баг кешування (ETag не оновився).'
                ],
                refs: [R.s304, R.etag]
            },
            {
                id: 'mc-011', type: 'mc', level: 'basic', category: 'Cookies · HttpOnly',
                scenario: 'Security-чекліст: «session cookie має бути HttpOnly».',
                question: 'Від чого захищає `HttpOnly`?',
                options: [
                    { text: 'Від передачі cookie по HTTP без шифрування', why: 'Це робить `Secure`. Назва HttpOnly означає «лише для HTTP-запитів», а не «лише HTTP без S».' },
                    { text: 'Від читання cookie через JavaScript (`document.cookie`), тож XSS не вкраде сесію', why: 'Так: браузер шле cookie із запитами, але скрипти на сторінці її не бачать.' },
                    { text: 'Від відправки cookie на запити з інших сайтів', why: 'Це робить `SameSite`.' },
                    { text: 'Від зберігання cookie після закриття браузера', why: 'Термін життя задають `Expires` / `Max-Age`.' }
                ],
                answer: 1,
                explanation: [
                    'Як перевірити: DevTools → Application → Cookies, колонки HttpOnly і Secure. Або в консолі `document.cookie`: сесійної cookie там бути не повинно.'
                ],
                refs: [R.cookies]
            },
            {
                id: 'mc-012', type: 'mc', level: 'advanced', category: 'Cookies · SameSite',
                scenario: 'Cookie сесії має `SameSite=Lax`. Інший сайт містить форму, яка робить `POST` на твій сайт.',
                question: 'Чи піде cookie з цим POST?',
                options: [
                    { text: 'Так, cookie завжди йдуть на свій домен', why: 'Так було раніше (і так поводиться `SameSite=None`). Lax саме це обмежує.' },
                    { text: 'Так, але лише через HTTPS', why: 'HTTPS — це про `Secure`, а не про SameSite.' },
                    { text: 'Ні: з Lax cookie йде на міжсайтові переходи лише для «безпечних» top-level навігацій (як GET за посиланням)', why: 'Так: міжсайтовий POST і фонові запити (fetch, iframe, картинки) cookie з Lax не отримують. Це захист від CSRF.' },
                    { text: 'Ні, з Lax cookie не йде навіть на свій сайт', why: 'На запити того самого сайту cookie йде завжди, незалежно від SameSite.' }
                ],
                answer: 2,
                explanation: [
                    '`Strict` — жодних міжсайтових запитів (навіть перехід за посиланням прийде без cookie). `Lax` — лише top-level навігації безпечними методами. `None` — завжди, але лише разом із `Secure`.'
                ],
                refs: [R.sameSite, R.cookies]
            },
            {
                id: 'mc-013', type: 'mc', level: 'advanced', category: 'Методи · idempotency',
                scenario: 'Перший `DELETE /orders/7` повертає `204`, другий такий самий — `404`. Колега каже: «DELETE не idempotent, заводимо баг».',
                question: 'Хто правий?',
                options: [
                    { text: 'Колега: idempotent означає однакову відповідь', why: 'Ні: idempotency — про **стан сервера**, а не про ідентичність відповіді.' },
                    { text: 'Баг, бо другий DELETE має повертати 204', why: 'Деякі API так і роблять, але 404 на вже видалений ресурс теж коректний. Звір з контрактом.' },
                    { text: 'Баг, бо DELETE має повертати 200', why: 'І 200 (з тілом), і 204 (без тіла) — коректні відповіді на успішний DELETE.' },
                    { text: 'Не баг: стан після двох DELETE той самий, що після одного', why: 'Так: замовлення 7 немає в обох випадках — це і є idempotency.' }
                ],
                answer: 3,
                explanation: [
                    'Корисна навичка — відрізняти «не так, як я очікував» від «порушує специфікацію чи контракт». Друге — баг, перше — питання до документації.'
                ],
                refs: [R.idempotent, R.rfc]
            },
            {
                id: 'mc-014', type: 'mc', level: 'basic', category: 'REST · дизайн URL',
                scenario: 'Потрібен ендпоінт: оплачені замовлення, друга сторінка.',
                question: 'Який варіант найближчий до REST-конвенцій?',
                options: [
                    { text: '`GET /orders?status=paid&page=2`', why: 'Так: ресурс — `/orders`, фільтр і пагінація — у query-параметрах.' },
                    { text: '`POST /getOrders` з тілом `{"status": "paid", "page": 2}`', why: 'Дієслово в URL і POST для читання: такий запит не кешується, а повтор не вважається безпечним.' },
                    { text: '`GET /orders/paid/2`', why: 'Шлях має ідентифікувати ресурс. «paid» і «2» — не ресурси, а параметри вибірки.' },
                    { text: '`GET /orders` з JSON-тілом фільтра', why: 'Тіло в GET не має визначеної семантики: проксі й клієнти можуть його відкинути.' }
                ],
                answer: 0,
                explanation: [
                    'Path — **що** (`/orders/42`), query — **як вибрати** (`?status=paid&sort=-date&page=2`), тіло — **дані** для створення чи зміни.'
                ],
                refs: [R.methods]
            },
            {
                id: 'mc-015', type: 'mc', level: 'basic', category: 'Баги API · статус',
                scenario: '`GET /users/999` (такого немає) повертає `200 OK` з тілом `{"error": "User not found"}`.',
                question: 'Що тут не так?',
                options: [
                    { text: 'Усе гаразд: помилка ж описана в тілі', why: 'Клієнти, моніторинг і ретраї дивляться на статус-код. Для них це успіх.' },
                    { text: 'Статус не відповідає результату: має бути `404`, інакше клієнти й моніторинг вважають це успіхом', why: 'Так: статус-код — частина контракту, і для «не знайдено» є 404.' },
                    { text: 'Має бути `500`, бо сталася помилка', why: '500 — помилка сервера. Запит неіснуючого id — ситуація клієнта (4xx).' },
                    { text: 'Має бути `204`, бо користувача немає', why: '204 — **успіх** без тіла. Відсутність ресурсу — не успіх.' }
                ],
                answer: 1,
                explanation: [
                    'Такий баг часто ховається, якщо тест перевіряє лише статус. Перевіряй і статус, і тіло: тоді `200 + error` не проскочить.'
                ],
                refs: [R.status]
            },
            {
                id: 'mc-016', type: 'mc', level: 'advanced', category: 'Статус-коди · 400 vs 422',
                scenario: 'Валідний JSON, але поле `email` = `"not-an-email"`. API повертає `400`. У тест-кейсі написано `422`.',
                question: 'Як вирішити, чи це баг?',
                options: [
                    { text: 'Баг: для валідації завжди 422', why: '«Завжди» — неправда. Обидва коди поширені, і RFC не забороняє 400 для невалідних даних.' },
                    { text: 'Не баг: для валідації завжди 400', why: 'Теж ні: 422 саме для цього й придуманий, багато API ним користуються.' },
                    { text: 'Звірити з контрактом API (OpenAPI, документація): баг — розбіжність з ним', why: 'Так: обидва коди допустимі, тож правильну відповідь визначає контракт, а не смак.' },
                    { text: 'Не важливо: головне, що 4xx', why: 'Важливо: клієнти обробляють 400 і 422 по-різному, а розбіжність з контрактом ламає інтеграції.' }
                ],
                answer: 2,
                explanation: [
                    'Якщо контракту немає — це вже знахідка: запропонуй зафіксувати правило (і формат тіла помилки) для всіх ендпоінтів.'
                ],
                refs: [R.s422, R.rfc]
            },
            {
                id: 'mc-017', type: 'mc', level: 'advanced', category: 'Браузер · CORS',
                scenario: 'Фронтенд на `app.example.com` викликає `api.example.com`. У браузері — CORS error, а в Postman той самий запит працює.',
                question: 'Чому так?',
                options: [
                    { text: 'CORS перевіряє браузер; сервер має повернути `Access-Control-Allow-Origin` для цього origin. Postman — не браузер', why: 'Так: CORS — захисний механізм браузера. Postman, curl і тести через `request` його не застосовують.' },
                    { text: 'Postman автоматично додає токен', why: 'Токен — про автентифікацію (401/403), а не про CORS.' },
                    { text: 'API блокує всі запити з браузерів', why: 'Сервер не «блокує браузери». Браузер сам не віддає відповідь скрипту без дозволу в заголовках.' },
                    { text: 'Треба вимкнути HTTPS', why: 'HTTPS ні до чого. Інший протокол, домен чи порт — це якраз інший origin.' }
                ],
                answer: 0,
                explanation: [
                    'Висновок для тестування: API-тести (Playwright `request`, Postman) CORS не перевіряють. Якщо CORS важливий, потрібна перевірка з браузера або окрема перевірка заголовків відповіді на preflight.'
                ],
                refs: [R.cors]
            },
            {
                id: 'mc-018', type: 'mc', level: 'advanced', category: 'Браузер · CORS preflight',
                scenario: 'У DevTools перед `PUT /api/profile` з `Content-Type: application/json` бачиш ще один запит до тієї самої адреси.',
                question: 'Що це за запит?',
                options: [
                    { text: 'Дублікат через подвійний клік', why: 'Дублікат мав би той самий метод. Тут інший запит, і він іде першим.' },
                    { text: '`HEAD`, щоб перевірити, чи існує ресурс', why: 'Браузер не шле HEAD автоматично перед запитами.' },
                    { text: 'Retry після помилки', why: 'Retry був би після, а не перед, і з тим самим методом.' },
                    { text: '`OPTIONS` — CORS preflight: браузер питає, чи дозволені цей метод і заголовки', why: 'Так: PUT і `Content-Type: application/json` роблять запит «не простим», тож браузер спершу питає дозволу.' }
                ],
                answer: 3,
                explanation: [
                    'Якщо preflight падає (немає `Access-Control-Allow-Methods` чи `-Headers`), основний запит узагалі не піде. У баг-репорті вказуй саме OPTIONS-запит і його відповідь.'
                ],
                refs: [R.cors]
            },
            {
                id: 'mc-019', type: 'mc', level: 'basic', category: 'Playwright · API assertions',
                scenario: 'Playwright API-тест: `const response = await request.get(\'/health\');`',
                question: 'Яка перевірка коректно перевіряє, що статус у діапазоні 2xx?',
                codeOptions: true, codeLang: 'ts',
                options: [
                    { text: 'expect(response.ok).toBe(true);', why: '`ok` — метод, а не властивість. Тут порівнюється функція з `true`, і тест упаде.' },
                    { text: 'await expect(response).toHaveStatus(200);', why: 'Такого матчера в Playwright немає. Це типова «галюцинація» AI. До того ж це перевірка лише 200, а не 2xx.' },
                    { text: 'await expect(response).toBeOK();', why: 'Так: вбудований матчер для APIResponse, перевіряє статус 200–299, а при падінні показує деталі відповіді.' },
                    { text: 'expect(response.status).toBe(200);', why: '`status` — теж метод: треба `response.status()`. Та й це лише 200, а не будь-який 2xx.' }
                ],
                answer: 2,
                explanation: [
                    'У APIResponse методи: `ok()`, `status()`, `headers()`, `json()`, `text()`. Для конкретного коду — `expect(response.status()).toBe(201)`, для «будь-який успіх» — `await expect(response).toBeOK()`.'
                ],
                refs: [R.pwAssert, R.pwResponse]
            },
            {
                id: 'mc-020', type: 'mc', level: 'basic', category: 'API-тест · що перевіряти',
                scenario: 'Тест на `POST /orders` перевіряє лише `expect(response.status()).toBe(201)`.',
                question: 'Чого найбільше бракує такому тесту?',
                options: [
                    { text: 'Перевірки часу відповіді < 100 мс', why: 'Час корисний, але це про performance. Тут бракує базової функціональної перевірки.' },
                    { text: 'Перевірки тіла (поля, значення) і побічного ефекту: замовлення справді є через `GET /orders/{id}`', why: 'Так: 201 може прийти, навіть якщо дані збереглися неправильно або не збереглися зовсім.' },
                    { text: 'Перевірки, що тіло не порожнє', why: 'Краще, ніж нічого, але «не порожнє» пропустить неправильні значення.' },
                    { text: 'Нічого: статус-код достатній', why: 'Статус — лише перша лінія. Тест, який перевіряє тільки його, пропускає більшість реальних багів.' }
                ],
                answer: 1,
                explanation: [
                    'Схема хорошого API-тесту: статус → заголовки → тіло (схема й значення) → побічний ефект → прибирання тестових даних.'
                ],
                refs: [R.pwApi]
            },
            {
                id: 'mc-021', type: 'mc', level: 'advanced', category: 'Методи · PATCH',
                scenario: 'API приймає `PATCH /cart/5` з тілом `{"op": "increment", "field": "qty"}`.',
                question: 'Чи idempotent такий PATCH?',
                options: [
                    { text: 'Так, PATCH завжди idempotent', why: 'Специфікація не вимагає idempotency від PATCH.' },
                    { text: 'Так, бо це той самий URL', why: 'Idempotency не про URL, а про те, чи змінює повтор стан ще раз.' },
                    { text: 'Не можна сказати без коду сервера', why: 'Можна: тут кожен повтор змінює стан. Це видно з самої операції.' },
                    { text: 'Ні: кожен повтор збільшує `qty` ще раз', why: 'Так: increment не idempotent. А PATCH `{"qty": 3}` був би idempotent.' }
                ],
                answer: 3,
                explanation: [
                    'Для таких операцій перевіряй ретраї й подвійні кліки: одна дія користувача не повинна додавати два товари.'
                ],
                refs: [R.methods, R.idempotent]
            },
            {
                id: 'mc-022', type: 'mc', level: 'advanced', category: 'Статус-коди · 3xx',
                scenario: 'API переїхало назавжди з `/v1/payments` на `/v2/payments`. Клієнти шлють туди `POST`.',
                question: 'Яка переадресація гарантує, що клієнт повторить саме POST з тим самим тілом?',
                options: [
                    { text: '`301 Moved Permanently`', why: 'Історично клієнти після 301 часто змінюють POST на GET і гублять тіло.' },
                    { text: '`308 Permanent Redirect`', why: 'Так: постійна переадресація, яка зобов\'язує зберегти метод і тіло.' },
                    { text: '`302 Found`', why: 'Тимчасова, і з тією самою проблемою зміни POST на GET.' },
                    { text: '`304 Not Modified`', why: '304 — про кеш, це не переадресація.' }
                ],
                answer: 1,
                explanation: [
                    'Пари: `301`/`308` — назавжди, `302`/`307` — тимчасово. `307` і `308` гарантовано зберігають метод і тіло.'
                ],
                refs: [R.s308, R.status]
            },
            {
                id: 'mc-023', type: 'mc', level: 'basic', category: 'JSON · синтаксис',
                scenario: 'Готуєш тестові дані для `POST /settings`.',
                question: 'Який фрагмент — валідний JSON?',
                codeOptions: true, codeLang: 'json',
                options: [
                    { text: "{'active': true}", why: 'В JSON рядки й ключі лише в подвійних лапках.' },
                    { text: '{"active": true, "count": 3}', why: 'Так: подвійні лапки, boolean і число без лапок, без зайвих ком.' },
                    { text: '{"active": true, "count": 3,}', why: 'Trailing comma в JSON заборонена (у JavaScript-об\'єкті дозволена, звідси плутанина).' },
                    { text: '{"active": undefined}', why: '`undefined` в JSON немає. Є `null`.' }
                ],
                answer: 1,
                explanation: [
                    'Типи JSON: string, number, boolean, null, object, array. Немає `undefined`, дат, коментарів. Дата зазвичай іде рядком ISO 8601: `"2026-12-06T10:00:00Z"`.'
                ],
                refs: [R.json]
            },
            {
                id: 'mc-024', type: 'mc', level: 'basic', category: 'Заголовки · Authorization',
                scenario: 'API приймає JWT-токен за схемою Bearer.',
                question: 'Як правильно передати токен `abc123`?',
                codeOptions: true,
                options: [
                    { text: 'Authentication: Bearer abc123', why: 'Заголовок називається `Authorization`, хоч і переносить автентифікаційні дані.' },
                    { text: 'Token: abc123', why: 'Це не стандартний заголовок. Деякі API так роблять, але схема Bearer — у `Authorization`.' },
                    { text: 'Authorization: abc123 Bearer', why: 'Схема йде першою: спершу `Bearer`, потім токен.' },
                    { text: 'Authorization: Bearer abc123', why: 'Так: `Authorization: <схема> <облікові дані>`.' }
                ],
                answer: 3,
                explanation: [
                    'Негативні перевірки авторизації: без заголовка, з порожнім токеном, з простроченим, з токеном іншого користувача, з токеном іншого середовища. Усі мають давати 401 (або 403 для чужих прав).'
                ],
                refs: [R.auth, R.s401]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: 'w-001', type: 'write', level: 'basic', category: 'Статус-коди · 2xx', lang: 'text',
                context: '`POST /users` успішно створив користувача.',
                task: 'Який статус-код має повернути сервер? Надрукуй число.',
                accept: ['201', '201 Created'],
                mistakes: [{ match: '^200', example: '200', say: '200 — загальний успіх. Для створеного ресурсу є точніший код.' }],
                hint: 'Код з класу 2xx, що означає «створено».',
                explanation: ['`201 Created`, бажано із заголовком `Location: /users/<id>`.'],
                refs: [R.s201]
            },
            {
                id: 'w-002', type: 'write', level: 'basic', category: 'Статус-коди · 401', lang: 'text',
                context: 'Запит прийшов без заголовка `Authorization` до захищеного ендпоінта.',
                task: 'Який статус-код очікуєш? Надрукуй число.',
                accept: ['401', '401 Unauthorized'],
                mistakes: [{ match: '^403', example: '403', say: '403 — коли сервер знає, хто ти, але не пускає. Тут він навіть не знає, хто ти.' }],
                hint: 'Не автентифікований, а не «немає прав».',
                explanation: ['`401` — немає або невалідні облікові дані. `403` — облікові дані є, прав немає.'],
                refs: [R.s401, R.s403]
            },
            {
                id: 'w-003', type: 'write', level: 'basic', category: 'Статус-коди · 429', lang: 'text',
                context: 'Клієнт перевищив ліміт: 100 запитів на хвилину.',
                task: 'Який статус-код має повернути API?',
                accept: ['429', '429 Too Many Requests'],
                mistakes: [{ match: '^503', example: '503', say: '503 — сервіс недоступний для всіх. Тут обмежили одного клієнта.' }],
                hint: '4xx: «забагато запитів».',
                explanation: ['`429 Too Many Requests` разом із `Retry-After`.'],
                refs: [R.s429]
            },
            {
                id: 'w-004', type: 'write', level: 'basic', category: 'Заголовки · Content-Type', lang: 'http',
                context: 'Відправляєш JSON у тілі запиту.',
                task: 'Допиши заголовок, який каже серверу формат тіла.',
                code: 'POST /users HTTP/1.1\nHost: api.example.com\n{{blank}}\n\n{"name": "Ann"}',
                accept: ['Content-Type: application/json', 'Content-Type: application/json; charset=utf-8'],
                mistakes: [{ match: '^\\s*accept', example: 'Accept: application/json', say: '`Accept` — формат, який ти хочеш **отримати**. Формат тіла, яке відправляєш, — інший заголовок.' }],
                hint: 'Заголовок починається з `Content-`.',
                explanation: ['`Content-Type: application/json`. Без нього сервер може відповісти `415` або розібрати тіло неправильно.'],
                refs: [R.contentType]
            },
            {
                id: 'w-005', type: 'write', level: 'basic', category: 'Заголовки · Authorization', lang: 'http',
                context: 'API приймає токен за схемою Bearer. Токен — `abc123`.',
                task: 'Допиши заголовок з токеном.',
                code: 'GET /me HTTP/1.1\nHost: api.example.com\n{{blank}}',
                accept: ['Authorization: Bearer abc123'],
                mistakes: [
                    { match: '^\\s*authentication', example: 'Authentication: Bearer abc123', say: 'Заголовок називається `Authorization`, а не Authentication.' },
                    { match: 'abc123\\s+bearer', example: 'Authorization: abc123 Bearer', say: 'Схема йде перед токеном: `Bearer abc123`.' }
                ],
                hint: '`Authorization: <схема> <токен>`',
                explanation: ['Формат: `Authorization: Bearer <token>`. Назва заголовка не чутлива до регістру, а сам токен — чутливий.'],
                refs: [R.auth]
            },
            {
                id: 'w-006', type: 'write', level: 'basic', category: 'Заголовки · Accept', lang: 'http',
                context: 'Сервер уміє віддавати XML і JSON. Тобі потрібен JSON.',
                task: 'Допиши заголовок запиту.',
                code: 'GET /reports/7 HTTP/1.1\nHost: api.example.com\n{{blank}}',
                accept: ['Accept: application/json'],
                mistakes: [{ match: '^\\s*content-type', example: 'Content-Type: application/json', say: '`Content-Type` описує тіло, яке ти відправляєш. У GET тіла немає, а формат відповіді задає інший заголовок.' }],
                hint: 'Заголовок, яким клієнт каже, що він «приймає».',
                explanation: ['`Accept: application/json`. Якщо сервер не може віддати такий формат, коректна відповідь — `406 Not Acceptable`.'],
                refs: [R.accept]
            },
            {
                id: 'w-007', type: 'write', level: 'advanced', category: 'Кешування · ETag', lang: 'http',
                context: 'Минулого разу сервер повернув `ETag: "v7"`. Хочеш отримати дані, лише якщо вони змінилися.',
                task: 'Допиши умовний заголовок запиту.',
                code: 'GET /catalog HTTP/1.1\nHost: api.example.com\n{{blank}}',
                accept: ['If-None-Match: "v7"'],
                mistakes: [{ match: '^\\s*if-match', example: 'If-Match: "v7"', say: '`If-Match` — для безпечного оновлення («зміни, лише якщо версія ще та»). Для кешу потрібен інший.' }],
                hint: '«Віддай, якщо ETag НЕ збігається».',
                explanation: ['`If-None-Match: "v7"`. Якщо ресурс не змінився, сервер відповість `304 Not Modified` без тіла.'],
                refs: [R.etag, R.s304]
            },
            {
                id: 'w-008', type: 'write', level: 'basic', category: 'curl · заголовки відповіді', lang: 'bash',
                context: 'Хочеш побачити не лише тіло, а й статус і заголовки відповіді.',
                task: 'Допиши прапорець curl.',
                code: 'curl {{blank}} https://api.example.com/health',
                accept: ['-i', '--include'],
                mistakes: [{ match: '^-I$|^--head$', example: '-I', say: '`-I` шле HEAD-запит: тіла не буде взагалі. Потрібен прапорець, що додає заголовки до звичайної відповіді.' }],
                hint: 'Маленька літера, від слова include.',
                explanation: ['`-i` / `--include` — додати заголовки відповіді до виводу. `-v` покаже ще й запит, а `-I` зробить HEAD.'],
                refs: [R.curl]
            },
            {
                id: 'w-009', type: 'write', level: 'basic', category: 'curl · метод', lang: 'bash',
                context: 'Треба видалити користувача 42.',
                task: 'Допиши частину команди, яка задає метод.',
                code: 'curl {{blank}} https://api.example.com/users/42',
                accept: ['-X DELETE', '--request DELETE', '-XDELETE'],
                mistakes: [{ match: '\\bdelete\\b', example: '-X delete', say: 'Метод HTTP пишеться великими літерами: `DELETE`.' }],
                hint: 'Прапорець `-X` і назва методу.',
                explanation: ['`-X DELETE`. Без `-X` curl робить GET, а з `-d` — POST.'],
                refs: [R.curl]
            },
            {
                id: 'w-010', type: 'write', level: 'advanced', category: 'curl · тіло запиту', lang: 'bash',
                context: 'Створюєш користувача з тілом `{"name":"Ann"}`.',
                task: 'Допиши прапорець з тілом запиту.',
                code: "curl -X POST https://api.example.com/users -H 'Content-Type: application/json' {{blank}}",
                accept: [`-d '{"name":"Ann"}'`, `--data '{"name":"Ann"}'`, `--data-raw '{"name":"Ann"}'`, `--json '{"name":"Ann"}'`],
                mistakes: [{ match: "\\{'name'", example: '-d "{\'name\':\'Ann\'}"', say: 'Усередині JSON — лише подвійні лапки. Зовні візьми одинарні, щоб shell не з\'їв подвійні.' }],
                hint: 'Прапорець `-d`, тіло в одинарних лапках.',
                explanation: [
                    '`-d \'{"name":"Ann"}\'`. Одинарні лапки зовні, щоб shell не чіпав подвійні всередині.',
                    'У новіших версіях curl є `--json`: він сам ставить `Content-Type` і `Accept` для JSON.'
                ],
                refs: [R.curl]
            },
            {
                id: 'w-011', type: 'write', level: 'basic', category: 'Playwright · статус', lang: 'ts',
                context: 'API-тест створює користувача і має перевірити, що статус саме 201.',
                task: 'Допиши перевірку статусу.',
                code: "const response = await request.post('/users', { data: { name: 'Ann' } });\n{{blank}};",
                accept: ['expect(response.status()).toBe(201)', 'expect(response.status()).toEqual(201)'],
                mistakes: [
                    { match: 'status(?!\\s*\\()', example: 'expect(response.status).toBe(201)', say: '`status` — метод APIResponse: потрібні дужки `status()`.' },
                    { match: 'toBeOK', example: 'await expect(response).toBeOK()', say: '`toBeOK()` пропустить і 200, і 204. А тут треба саме 201.' },
                    { match: 'toHaveStatus', example: 'await expect(response).toHaveStatus(201)', say: 'Матчера `toHaveStatus` у Playwright немає.' }
                ],
                hint: '`expect(...).toBe(...)` і метод `status()`.',
                explanation: ['`expect(response.status()).toBe(201)`. Для «будь-який 2xx» є `await expect(response).toBeOK()`.'],
                refs: [R.pwResponse, R.pwApi]
            },
            {
                id: 'w-012', type: 'write', level: 'basic', category: 'Playwright · тіло JSON', lang: 'ts',
                context: 'Треба дістати розібране JSON-тіло відповіді.',
                task: 'Допиши вираз.',
                code: "const response = await request.get('/users/42');\nconst body = {{blank}};\nexpect(body.name).toBe('Ann');",
                accept: ['await response.json()'],
                mistakes: [
                    { match: '\\.body\\s*\\(', example: 'await response.body()', say: '`body()` повертає `Buffer` (сирі байти), а не розібраний об\'єкт.' },
                    { match: 'JSON\\.parse', example: 'JSON.parse(await response.text())', say: 'Працює з `await response.text()`, але для цього є коротший метод.' }
                ],
                hint: 'Метод APIResponse, що повертає Promise з об\'єктом.',
                explanation: ['`await response.json()`. Метод асинхронний: без `await` у `body` буде Promise, а `body.name` — `undefined`.'],
                refs: [R.pwResponse]
            },
            {
                id: 'w-013', type: 'write', level: 'basic', category: 'Playwright · API assertions', lang: 'ts',
                context: 'Health-check має відповідати будь-яким успішним кодом (200–299).',
                task: 'Напиши web-first перевірку для відповіді.',
                code: "const response = await request.get('/health');\n{{blank}};",
                accept: ['await expect(response).toBeOK()'],
                mistakes: [{ match: 'toHaveStatus', example: 'await expect(response).toHaveStatus(200)', say: 'Матчера `toHaveStatus` немає. Для 2xx є окремий матчер.' }],
                hint: 'Матчер APIResponseAssertions, назва нагадує «OK».',
                explanation: ['`await expect(response).toBeOK()`. При падінні Playwright покаже статус і частину тіла — зручніше, ніж `expect(response.ok()).toBe(true)`.'],
                refs: [R.pwAssert]
            },
            {
                id: 'w-014', type: 'write', level: 'advanced', category: 'Playwright · заголовки', lang: 'ts',
                context: 'Треба перевірити, що API повернуло JSON.',
                task: 'Допиши вираз, що дістає `Content-Type` відповіді.',
                code: "expect({{blank}}).toContain('application/json');",
                accept: ["response.headers()['content-type']"],
                mistakes: [
                    { match: "\\[\\s*['\"`]Content-Type", example: 'response.headers()[\'Content-Type\']', say: '`headers()` повертає назви в нижньому регістрі: `content-type`.' },
                    { match: 'headers(?!\\s*\\()', example: 'response.headers[\'content-type\']', say: '`headers` — метод: `headers()`.' },
                    { match: 'headerValue', example: 'await response.headerValue(\'content-type\')', say: '`headerValue()` є в `Response` сторінки, а в `APIResponse` — `headers()`.' }
                ],
                hint: '`response.headers()` повертає об\'єкт; ключ — у нижньому регістрі.',
                explanation: ['`response.headers()[\'content-type\']`. Тут `toContain`, бо значення часто має хвіст: `application/json; charset=utf-8`.'],
                refs: [R.pwResponse]
            },
            {
                id: 'w-015', type: 'write', level: 'advanced', category: 'Playwright · query', lang: 'ts',
                context: 'Треба отримати лише оплачені замовлення: `/orders?status=paid`.',
                task: 'Допиши опцію, яка додає query-параметр.',
                code: "const response = await request.get('/orders', { {{blank}} });",
                accept: ["params: { status: 'paid' }"],
                mistakes: [
                    { match: '^\\s*data', example: 'data: { status: \'paid\' }', say: '`data` — це тіло запиту. Query-параметри задає інша опція.' },
                    { match: '^\\s*query', example: 'query: { status: \'paid\' }', say: 'Опція називається не `query`.' }
                ],
                hint: 'Опція `params`.',
                explanation: ['`params: { status: \'paid\' }`. Playwright сам закодує значення в URL — менше помилок, ніж склеювати рядок вручну.'],
                refs: [R.pwRequest]
            },
            {
                id: 'w-016', type: 'write', level: 'basic', category: 'Методи · PATCH', lang: 'text',
                context: 'Треба змінити лише поле `phone` у користувача, не чіпаючи решту.',
                task: 'Який HTTP-метод для цього за семантикою?',
                accept: ['PATCH'],
                mistakes: [{ match: '^\\s*put', example: 'PUT', say: '`PUT` замінює ресурс цілком. Для часткової зміни є інший метод.' }],
                hint: 'Часткова зміна — «латка».',
                explanation: ['`PATCH` — часткова зміна, `PUT` — повна заміна.'],
                refs: [R.methods]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: 'f-001', type: 'flash', level: 'basic', category: 'Методи',
                front: 'Чим safe-метод відрізняється від idempotent? Назви приклади.',
                back: [
                    '**Safe** — не змінює стан сервера: `GET`, `HEAD`, `OPTIONS`.',
                    '**Idempotent** — повтор дає той самий стан, що й один виклик: усі safe + `PUT`, `DELETE`.',
                    '`POST` — ні те, ні інше. `PATCH` — idempotent не гарантовано.'
                ],
                keyPoints: ['safe ⊂ idempotent', 'PUT і DELETE idempotent, але не safe', 'POST не idempotent → дублікати при retry'],
                refs: [R.idempotent]
            },
            {
                id: 'f-002', type: 'flash', level: 'basic', category: 'Статус-коди',
                front: '401 vs 403: у чому різниця і як це перевірити тестами?',
                back: [
                    '**401** — не автентифікований: немає токена, прострочений, невалідний.',
                    '**403** — автентифікований, але немає прав на дію.',
                    'Тести: без токена → 401; зіпсований токен → 401; валідний токен іншої ролі → 403; чужий ресурс → 403 або 404 (за контрактом).'
                ],
                keyPoints: ['401 = хто ти?', '403 = знаю, але не можна', '404 замість 403 — щоб не видавати існування'],
                refs: [R.s401, R.s403]
            },
            {
                id: 'f-003', type: 'flash', level: 'basic', category: 'Методи',
                front: 'PUT vs PATCH: що станеться з полями, яких немає в тілі?',
                back: [
                    '**PUT** — повна заміна: поля, яких немає в тілі, за семантикою зникають або скидаються.',
                    '**PATCH** — часткова зміна: решта полів лишається.',
                    'Тест: PUT з неповним тілом → перевір, що сталося з рештою полів. Розбіжність з документацією — частий баг.'
                ],
                keyPoints: ['PUT = заміна цілком', 'PATCH = частина', 'перевіряти решту полів після PUT'],
                refs: [R.methods]
            },
            {
                id: 'f-004', type: 'flash', level: 'basic', category: 'API-тест',
                front: 'Що перевіряє хороший API-тест, крім статус-коду?',
                back: [
                    { list: [
                        'Заголовки: `Content-Type`, `Location` для 201.',
                        'Тіло: схема (поля, типи, обов\'язковість) і конкретні значення.',
                        'Побічний ефект: ресурс справді створено чи змінено (`GET` після `POST`).',
                        'Негативи: без токена, чужий ресурс, невалідні дані, дублікат.',
                        'Прибирання тестових даних після тесту.'
                    ] }
                ],
                keyPoints: ['статус + заголовки + тіло', 'побічний ефект', 'негативні сценарії', 'cleanup'],
                refs: [R.pwApi]
            },
            {
                id: 'f-005', type: 'flash', level: 'advanced', category: 'Кешування',
                front: '`Cache-Control: no-cache` vs `no-store` — що з них для банківської виписки?',
                back: [
                    '`no-cache` — зберігати можна, але **перед кожним використанням** перепитати сервер (ревалідація).',
                    '`no-store` — не зберігати взагалі.',
                    'Для чутливих даних — `no-store`, щоб відповідь не лишилася в кеші браузера чи проксі.'
                ],
                keyPoints: ['no-cache ≠ «не кешувати»', 'no-store = не зберігати', 'чутливі дані → no-store'],
                refs: [R.cacheControl]
            },
            {
                id: 'f-006', type: 'flash', level: 'advanced', category: 'Кешування',
                front: 'Опиши шлях ETag → 304 крок за кроком.',
                back: [
                    '1. Сервер віддає ресурс з `ETag: "v7"`.',
                    '2. Клієнт наступного разу шле `If-None-Match: "v7"`.',
                    '3. Якщо ресурс не змінився → `304 Not Modified` без тіла, клієнт бере свою копію. Якщо змінився → `200` з новим тілом і новим ETag.',
                    'Баг, який варто ловити: дані змінилися, а ETag ні → користувач бачить старе.'
                ],
                keyPoints: ['ETag у відповіді', 'If-None-Match у запиті', '304 без тіла', 'ETag має змінюватися разом з даними'],
                refs: [R.etag, R.s304]
            },
            {
                id: 'f-007', type: 'flash', level: 'basic', category: 'Cookies',
                front: 'HttpOnly, Secure, SameSite: від чого захищає кожен?',
                back: [
                    '`HttpOnly` — JavaScript не бачить cookie → XSS не вкраде сесію.',
                    '`Secure` — cookie йде лише через HTTPS.',
                    '`SameSite` — чи йде cookie на запити з інших сайтів (захист від CSRF): `Strict`, `Lax`, `None` (лише з `Secure`).'
                ],
                keyPoints: ['HttpOnly → XSS', 'Secure → HTTPS', 'SameSite → CSRF'],
                refs: [R.cookies, R.sameSite]
            },
            {
                id: 'f-008', type: 'flash', level: 'advanced', category: 'CORS',
                front: 'Чому запит падає з CORS error у браузері, але працює в Postman?',
                back: [
                    'CORS застосовує **браузер**: він не віддасть відповідь скрипту з іншого origin, якщо сервер не дозволив це заголовком `Access-Control-Allow-Origin`.',
                    'Postman, curl і API-тести Playwright — не браузер, CORS не перевіряють.',
                    'Для «складних» запитів (PUT, DELETE, JSON) браузер спершу шле `OPTIONS` preflight.'
                ],
                keyPoints: ['CORS — механізм браузера', 'Access-Control-Allow-Origin', 'preflight OPTIONS', 'API-тести CORS не ловлять'],
                refs: [R.cors]
            },
            {
                id: 'f-009', type: 'flash', level: 'advanced', category: 'Статус-коди',
                front: '502 vs 503 vs 504: де шукати проблему?',
                back: [
                    '**502 Bad Gateway** — шлюз отримав погану відповідь від сервісу (впав, розірвав з\'єднання).',
                    '**503 Service Unavailable** — сервіс тимчасово недоступний (перевантаження, обслуговування), часто з `Retry-After`.',
                    '**504 Gateway Timeout** — шлюз не дочекався сервісу.',
                    'У всіх трьох випадках дивись логи сервісу **за** шлюзом, а не фронтенд.'
                ],
                keyPoints: ['502 — погана відповідь', '503 — недоступний', '504 — таймаут', 'шукати за шлюзом'],
                refs: [R.status]
            },
            {
                id: 'f-010', type: 'flash', level: 'basic', category: 'Статус-коди',
                front: '4xx чи 5xx: як це впливає на баг-репорт?',
                back: [
                    '**4xx** — сервер вважає, що помилився клієнт. Баг, якщо запит насправді правильний або код не той (400 замість 404).',
                    '**5xx** — помилився сервер. На **будь-який** ввід 5xx — баг: невалідні дані мають давати 4xx, а не падіння.',
                    'У репорт: метод, URL, тіло, заголовки (без секретів), статус, тіло відповіді, час, request id з логів.'
                ],
                keyPoints: ['4xx — клієнт', '5xx — завжди баг', 'request id і час для логів'],
                refs: [R.status]
            },
            {
                id: 'f-011', type: 'flash', level: 'basic', category: 'REST',
                front: 'Path, query і body: що куди класти в REST?',
                back: [
                    '**Path** — ідентифікатор ресурсу: `/users/42/orders`.',
                    '**Query** — як вибрати: фільтри, сортування, пагінація `?status=paid&page=2`.',
                    '**Body** — дані для створення чи зміни (POST, PUT, PATCH). У GET тіла не має бути.'
                ],
                keyPoints: ['path = що', 'query = як вибрати', 'body = дані'],
                refs: [R.methods]
            },
            {
                id: 'f-012', type: 'flash', level: 'basic', category: 'API-тест',
                front: 'Назви 6 негативних сценаріїв для `POST /orders`.',
                back: [
                    { list: [
                        'без токена → 401;',
                        'токен іншої ролі → 403;',
                        'обов\'язкове поле відсутнє → 400 або 422;',
                        'неправильний тип (рядок замість числа) → 400 або 422;',
                        'межі: кількість 0, від\'ємна, величезна;',
                        'неіснуючий товар → 404 або 422; повтор того самого запиту → немає дубліката.'
                    ] }
                ],
                keyPoints: ['авторизація', 'валідація', 'межі', 'неіснуючі посилання', 'дублікати'],
                refs: [R.status]
            },
            {
                id: 'f-013', type: 'flash', level: 'basic', category: 'Баги API',
                front: 'Чому `200 OK` з `{"error": "..."}` у тілі — це баг?',
                back: [
                    'Статус-код — частина контракту. Клієнти, ретраї, моніторинг і алерти дивляться на нього, а не в тіло.',
                    'Для них це успіх: помилки не видно в метриках, клієнт може показати «готово».',
                    'Правильно: відповідний 4xx або 5xx + тіло помилки в єдиному форматі.'
                ],
                keyPoints: ['статус — для машин', 'моніторинг не бачить помилку', 'перевіряй і статус, і тіло'],
                refs: [R.status]
            },
            {
                id: 'f-014', type: 'flash', level: 'basic', category: 'Заголовки',
                front: '`Content-Type` vs `Accept` — хто, коли і навіщо їх шле?',
                back: [
                    '`Content-Type` — формат тіла **цього** повідомлення. Шле той, хто має тіло: клієнт у POST/PUT, сервер у відповіді.',
                    '`Accept` — формат, який клієнт **хоче отримати**. Шле клієнт.',
                    'Помилки: неправильний `Content-Type` → `415`; неможливий `Accept` → `406`.'
                ],
                keyPoints: ['Content-Type = що в тілі', 'Accept = що хочу', '415 і 406'],
                refs: [R.contentType, R.accept]
            },
            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Статус-коди · 201", lang: "ts",
                context: "За контрактом `POST /api/users` повертає `201 Created`. Тест падає на справному сервері.",
                code: [
                    "test('creates a user', async ({ request }) => {",
                    "  const response = await request.post('/api/users', {",
                    "    data: { name: 'Ann', email: 'ann@example.com' },",
                    "  });",
                    "  expect(response.status()).toBe(200);",
                    "  const body = await response.json();",
                    "  expect(body).toMatchObject({ name: 'Ann' });",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  expect(response.status()).toBe(201);",
                notes: { 7: "`toMatchObject` перевіряє лише вказані поля — для відповіді з `id` і датами це зручно." },
                hint: "Який статус означає «ресурс створено»?",
                explanation: ["Створення ресурсу — `201 Created` (часто з заголовком `Location`). `200 OK` — загальний успіх без створення."],
                refs: [R.status, R.pwApi]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Методи", lang: "ts",
                context: "Тест має перевірити видалення, але падає: отримано 200 замість 204.",
                code: [
                    "test('deletes a user', async ({ request }) => {",
                    "  const created = await request.post('/api/users', { data: { name: 'Tmp' } });",
                    "  const { id } = await created.json();",
                    "  const response = await request.get(`/api/users/${id}`);",
                    "  expect(response.status()).toBe(204);",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  const response = await request.delete(`/api/users/${id}`);",
                notes: { 5: "`204 No Content` — типова відповідь на успішний DELETE." },
                hint: "Який метод тут викликається насправді?",
                explanation: ["`GET` лише читає ресурс і повертає 200. Для видалення — `request.delete(...)`."],
                refs: [R.methods, R.pwRequest]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "Заголовки · Content-Type", lang: "http",
                context: "Сервер відповідає `415 Unsupported Media Type`.",
                code: [
                    "POST /api/users HTTP/1.1",
                    "Host: api.example.com",
                    "Content-Type: text/plain",
                    "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.e30.sig",
                    "",
                    "{\"name\": \"Ann\"}"
                ].join("\n"),
                bug: 3,
                fix: "Content-Type: application/json",
                notes: { 4: "Формат `Authorization: Bearer <token>` правильний; з поганим токеном була б 401, а не 415." },
                hint: "Що каже серверу, у якому форматі тіло запиту?",
                explanation: ["415 — сервер не приймає тіло в такому форматі. Тіло — JSON, отже `Content-Type: application/json`."],
                refs: [R.contentType, R.status]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "Заголовки · Authorization", lang: "http",
                context: "Сервер відповідає `401 Unauthorized`, хоча токен свіжий.",
                code: [
                    "GET /api/orders HTTP/1.1",
                    "Host: api.example.com",
                    "Accept: application/json",
                    "Authorization: eyJhbGciOiJIUzI1NiJ9.e30.sig"
                ].join("\n"),
                bug: 4,
                fix: "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.e30.sig",
                notes: { 3: "`Accept` лише просить формат відповіді; на автентифікацію він не впливає." },
                hint: "Чого бракує перед токеном?",
                explanation: ["Заголовок має формат `Authorization: <scheme> <credentials>`. Для JWT-токена схема — `Bearer`."],
                refs: [R.auth]
            },
            {
                id: "b-005", type: "bug", level: "basic", category: "Негативні перевірки", lang: "ts",
                context: "Тест на неіснуючого користувача падає на справному API.",
                code: [
                    "test('unknown user returns 404', async ({ request }) => {",
                    "  const response = await request.get('/api/users/999999');",
                    "  expect(response.ok()).toBeTruthy();",
                    "  expect(response.status()).toBe(404);",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  expect(response.ok()).toBeFalsy();",
                notes: { 4: "Перевірка конкретного статусу — правильна й найточніша." },
                hint: "`ok()` повертає true для яких статусів?",
                explanation: ["`ok()` — true лише для 200–299. Для 404 він false. Рядок 3 можна й видалити: `toBe(404)` уже все перевіряє."],
                refs: [R.pwResponse, R.status]
            },
            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Життєвий цикл запиту",
                task: "Користувач відкриває `https://shop.example.com`. Розстав кроки по порядку.",
                steps: [
                    "DNS: отримати IP-адресу shop.example.com",
                    "TCP-з'єднання з сервером",
                    "TLS-рукостискання: перевірка сертифіката, ключі шифрування",
                    "Браузер надсилає HTTP-запит GET /",
                    "Сервер обробляє запит і повертає відповідь 200 з HTML",
                    "Браузер розбирає HTML і завантажує CSS, JS, картинки"
                ],
                hint: "Шифрування налаштовується до того, як піде перший байт HTTP.",
                explanation: ["Кожен крок може бути причиною проблеми: DNS — «сайт не знайдено», TCP — timeout, TLS — помилка сертифіката, HTTP — статус-коди. У DevTools → Network → Timing видно, скільки зайняв кожен."],
                refs: [R.rfc]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "CORS · preflight",
                context: "Фронтенд з `app.example.com` надсилає `PUT` з `Content-Type: application/json` на `api.example.com`.",
                task: "Розстав кроки по порядку.",
                steps: [
                    "Браузер надсилає preflight: OPTIONS з Origin і Access-Control-Request-Method: PUT",
                    "Сервер відповідає заголовками Access-Control-Allow-Origin і Access-Control-Allow-Methods",
                    "Браузер перевіряє, що Origin і метод дозволені",
                    "Браузер надсилає справжній запит PUT",
                    "Сервер відповідає, і браузер віддає відповідь JavaScript-коду"
                ],
                hint: "Справжній запит іде лише після дозволу.",
                explanation: ["`PUT` і JSON — не «простий» запит, тому браузер спершу питає дозволу через `OPTIONS`. Якщо preflight не пройшов, справжній запит не надсилається взагалі, а в консолі — CORS-помилка."],
                refs: [R.cors]
            },
            {
                id: "o-003", type: "order", level: "basic", category: "CRUD-тест API",
                task: "Розстав кроки API-тесту повного життєвого циклу ресурсу.",
                steps: [
                    "POST /users — створити, очікувати 201 і id",
                    "GET /users/{id} — перевірити, що збереглось",
                    "PATCH /users/{id} — змінити телефон, очікувати 200",
                    "GET /users/{id} — перевірити новий телефон",
                    "DELETE /users/{id} — очікувати 204",
                    "GET /users/{id} — очікувати 404"
                ],
                hint: "Після кожної зміни — перевірка читанням.",
                explanation: ["Кожну зміну підтверджуй окремим GET: відповідь на PATCH може повернути «успіх», навіть якщо сервер нічого не зберіг. Останній GET доводить, що видалення справжнє."],
                refs: [R.methods, R.pwApi]
            }
        ]
    });
})();
