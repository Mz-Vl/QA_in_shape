/**
 * Topic: DevTools, HAR and proxies — the Network panel (filters, statuses, timing, initiator,
 * preserve log, disable cache, throttling), Copy as cURL, Console and Application panels, HAR
 * files (and their secrets), Playwright recordHar / routeFromHAR / route.fulfill / setOffline,
 * debugging proxies (Charles, Proxyman, mitmproxy): Map Local, Rewrite, Breakpoints, SSL proxying.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const CDT = "https://developer.chrome.com/docs/devtools";
    const PW = "https://playwright.dev/docs";
    const R = {
        network: { title: "Chrome DevTools: Network features reference", url: `${CDT}/network/reference` },
        timing: { title: "Chrome DevTools: Timing breakdown", url: `${CDT}/network/reference#timing-explanation` },
        throttling: { title: "Chrome DevTools: Throttling", url: `${CDT}/settings/throttling` },
        console: { title: "Chrome DevTools: Console overview", url: `${CDT}/console` },
        application: { title: "Chrome DevTools: Storage (Application panel)", url: `${CDT}/storage/cookies` },
        overrides: { title: "Chrome DevTools: Local overrides", url: `${CDT}/overrides` },
        harSpec: { title: "W3C: HTTP Archive (HAR) format", url: "https://w3c.github.io/web-performance/specs/HAR/Overview.html" },
        pwHar: { title: "Playwright: Mock APIs with HAR files", url: `${PW}/mock#mocking-with-har-files` },
        pwMock: { title: "Playwright: Mock APIs", url: `${PW}/mock` },
        pwNetwork: { title: "Playwright: Network", url: `${PW}/network` },
        pwContext: { title: "Playwright: BrowserContext.setOffline", url: `${PW}/api/class-browsercontext#browser-context-set-offline` },
        charles: { title: "Charles Proxy: Documentation", url: "https://www.charlesproxy.com/documentation/" },
        proxyman: { title: "Proxyman: Documentation", url: "https://docs.proxyman.io/" },
        mitmproxy: { title: "mitmproxy: Documentation", url: "https://docs.mitmproxy.org/stable/" }
    };

    QS.registerTopic({
        id: "devtools-har",
        sources: [R.network, R.harSpec, R.pwHar, R.charles],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "DevTools — як рентген сторінки: зовні видно лише «не працює», а всередині — який запит пішов, що повернув сервер і скільки це тривало.",
            qa: "з DevTools баг-репорт перетворюється з «кнопка не працює» на «POST /api/order → 500, ось відповідь», і розробник одразу знає, куди дивитися."
        },
        intro: [
            {
                title: "Панель Network",
                blocks: [
                    { list: [
                        "фільтри: `Fetch/XHR`, `Doc`, `JS`, `Img`, текстовий пошук, `status-code:500`, `-domain:analytics.com` (мінус — виключити);",
                        "**Preserve log** — не очищати список при переході на іншу сторінку (редиректи, логін);",
                        "**Disable cache** — завантажувати все заново, як новий користувач (працює, поки DevTools відкриті);",
                        "клік на запит: **Headers** (URL, метод, статус, заголовки), **Payload** (тіло запиту), **Preview/Response** (відповідь), **Initiator** (хто викликав), **Timing**;",
                        "**Copy as cURL / fetch** — відтворити запит у терміналі чи Postman і прикласти до баг-репорту."
                    ] }
                ]
            },
            {
                title: "Timing, throttling і помилки",
                blocks: [
                    { list: [
                        "**Timing**: Queueing/Stalled (чекає в черзі), DNS, Initial connection, SSL, **Waiting for server response (TTFB)** — сервер думає, **Content Download** — передача;",
                        "довгий TTFB — проблема бекенду; довгий Content Download — завеликі відповіді чи повільна мережа;",
                        "**Throttling**: `Slow 4G`, `3G`, `Offline` або власний профіль — як поводиться UI на повільній мережі: спінери, подвійні кліки, таймаути;",
                        "червоні рядки — помилки: 4xx/5xx, `(failed)`, `(blocked)`, `CORS error`;",
                        "**Console** — помилки JS, попередження, необроблені проміси; **Application** — cookies, localStorage, sessionStorage, service workers."
                    ] }
                ]
            },
            {
                title: "HAR-файли",
                blocks: [
                    { simple: "HAR — як запис відеореєстратора: увесь мережевий «маршрут» сторінки, який можна переглянути потім або передати іншому. І так само там можуть потрапити в кадр чужі номери — токени й паролі, тож перед відправкою їх прибирають." },
                    { list: [
                        "**HAR** (HTTP Archive) — JSON з усіма запитами сесії: URL, заголовки, тіла, статуси, таймінги;",
                        "експорт: Network → кнопка завантаження (Export HAR); імпорт — перетягнути файл у Network;",
                        "чудовий доказ для баг-репорту, коли «у мене не відтворюється»;",
                        "**увага**: HAR містить cookies, токени в заголовках, паролі в тілах форм — перед відправкою **очистити** чутливі дані (новіші Chrome за замовчуванням експортують без них — `sanitized`)."
                    ] }
                ]
            },
            {
                title: "HAR і мережа в Playwright",
                blocks: [
                    { list: [
                        "**запис**: `browser.newContext({ recordHar: { path: 'shop.har' } })` — HAR зберігається при `context.close()`;",
                        "**відтворення**: `page.routeFromHAR('shop.har', { url: '**/api/**' })` — відповіді беруться з файлу, бекенд не потрібен;",
                        "`update: true` — перезаписати HAR реальними відповідями;",
                        "`page.route()` + `route.fulfill()` — підмінити окрему відповідь; `route.abort()` — зламати запит;",
                        "`context.setOffline(true)` — імітувати відсутність мережі."
                    ] },
                    { code: "test('catalog from HAR', async ({ page }) => {\n  await page.routeFromHAR('tests/har/catalog.har', { url: '**/api/**', update: false });\n  await page.goto('/catalog');\n  await expect(page.getByTestId('product-card')).toHaveCount(12);\n});" }
                ]
            },
            {
                title: "Проксі: Charles, Proxyman, mitmproxy",
                blocks: [
                    { simple: "Проксі — як поштове відділення, через яке йдуть усі листи застосунку: можна прочитати, затримати або підмінити лист і подивитися, як застосунок відреагує." },
                    { list: [
                        "проксі стоїть між клієнтом і сервером і бачить увесь трафік — **також мобільних застосунків**, де DevTools немає;",
                        "для HTTPS треба встановити й **довірити сертифікат** проксі на пристрої і ввімкнути **SSL proxying** для потрібних доменів;",
                        "**Map Local** — відповідати локальним файлом; **Map Remote** — перенаправити на інший сервер (staging замість prod);",
                        "**Rewrite** — змінити заголовки, статус чи тіло на льоту; **Breakpoints** — зупинити запит і відредагувати вручну;",
                        "**Throttle** — повільна мережа для всього пристрою;",
                        "апки з **certificate pinning** не довіряють проксі — потрібна debug-збірка без pinning."
                    ] }
                ]
            },
            {
                title: "Типові сценарії для QA",
                blocks: [
                    { list: [
                        "кнопка «нічого не робить» — Network: чи пішов запит, який статус і відповідь; Console: чи немає помилки JS;",
                        "визначити, чий баг: неправильні дані у відповіді — бекенд; правильна відповідь, неправильний UI — фронтенд;",
                        "перевірити UI на помилку 500, порожній список, дуже довгі рядки — підмінити відповідь (Map Local, Rewrite, `route.fulfill`);",
                        "повільна мережа: подвійна відправка форм, спінери, таймаути;",
                        "у баг-репорт: URL запиту, статус, фрагмент відповіді, cURL або очищений HAR."
                    ] },
                    { code: "await page.route('**/api/orders', (route) =>\n  route.fulfill({ status: 500, json: { error: 'Internal Server Error' } }),\n);\nawait page.goto('/orders');\nawait expect(page.getByRole('alert')).toHaveText('Не вдалося завантажити замовлення');" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Network",
                scenario: "Після логіну сторінка перенаправляє на дашборд, і запит логіну зникає зі списку Network.",
                question: "Що ввімкнути?",
                options: [
                    { text: "Disable cache", why: "Кеш тут ні до чого." },
                    { text: "Preserve log", why: "Так: список не очищається при переході." },
                    { text: "Throttling", why: "Сповільнює мережу, але не зберігає запити." },
                    { text: "Dark mode", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Те саме для Console: «Preserve log» у налаштуваннях консолі."],
                refs: [R.network]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Network",
                question: "Як швидко відтворити запит з браузера в терміналі чи прикласти до баг-репорту?",
                options: [
                    { text: "Переписати вручну з екрана", why: "Довго й з помилками." },
                    { text: "Зробити скриншот вкладки Headers", why: "З нього не відтворити запит." },
                    { text: "Видалити cookies і повторити", why: "Не про це." },
                    { text: "ПКМ на запиті → Copy → Copy as cURL", why: "Так: готова команда з методом, заголовками й тілом." }
                ],
                answer: 3,
                explanation: ["Перед відправкою прибрати з cURL токени й cookies."],
                refs: [R.network]
            },
            {
                id: "mc-003", type: "mc", level: "advanced", category: "Timing",
                question: "У Timing запиту 4 секунди займає «Waiting for server response». Що це означає?",
                options: [
                    { text: "Сервер довго обробляє запит (TTFB) — дивитися бекенд", why: "Так." },
                    { text: "Повільний інтернет у користувача", why: "Тоді довгим був би Content Download." },
                    { text: "Браузер довго малює сторінку", why: "Рендеринг не входить у Timing запиту." },
                    { text: "Проблема з DNS", why: "DNS — окремий рядок." }
                ],
                answer: 0,
                explanation: ["Це сильний аргумент у баг-репорті про повільність: проблема на сервері."],
                refs: [R.timing]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "HAR",
                question: "Що потрібно зробити з HAR-файлом перед тим, як прикласти його до публічного тікета?",
                options: [
                    { text: "Нічого, це просто список запитів", why: "Там можуть бути секрети." },
                    { text: "Стиснути в zip", why: "Секрети від цього не зникнуть." },
                    { text: "Прибрати cookies, токени й паролі", why: "Так: HAR містить заголовки й тіла запитів." },
                    { text: "Перейменувати", why: "Не допоможе." }
                ],
                answer: 2,
                explanation: ["Новіші версії Chrome за замовчуванням експортують HAR без чутливих даних, але краще перевірити."],
                refs: [R.harSpec]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Сценарії",
                scenario: "Кнопка «Зберегти» нічого не показує: ні успіху, ні помилки.",
                question: "Що перевірити в DevTools першим?",
                options: [
                    { text: "Вкладку Elements, щоб змінити колір кнопки", why: "Не про причину." },
                    { text: "Network (чи пішов запит і який статус) і Console (помилки JS)", why: "Так." },
                    { text: "Вкладку Lighthouse", why: "Це аудит продуктивності." },
                    { text: "Нічого, одразу писати баг", why: "Без деталей баг-репорт слабкий." }
                ],
                answer: 1,
                explanation: ["Запиту немає — проблема у фронтенді; запит з 500 — бекенд; 200, але UI мовчить — обробка відповіді."],
                refs: [R.network, R.console]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Playwright",
                question: "Як у Playwright віддавати відповіді API із записаного HAR-файлу?",
                options: [
                    { text: "`page.routeFromHAR('shop.har', { url: '**/api/**' })`", why: "Так." },
                    { text: "`page.goto('shop.har')`", why: "Відкриє файл як сторінку." },
                    { text: "`page.loadHAR()`", why: "Такого методу немає." },
                    { text: "`test.use({ har: true })`", why: "Такої опції немає." }
                ],
                answer: 0,
                explanation: ["Записати — `recordHar` у контексті або `routeFromHAR` з `update: true`."],
                refs: [R.pwHar]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Проксі",
                question: "Навіщо Charles чи Proxyman, якщо є DevTools?",
                options: [
                    { text: "Вони швидші", why: "Не головне." },
                    { text: "DevTools не показує заголовки", why: "Показує." },
                    { text: "Вони потрібні лише розробникам", why: "QA використовують їх постійно." },
                    { text: "Бачать трафік будь-якого клієнта, зокрема мобільних застосунків, і вміють підміняти відповіді правилами", why: "Так." }
                ],
                answer: 3,
                explanation: ["Для мобільного тестування проксі — основний інструмент аналізу мережі."],
                refs: [R.charles, R.proxyman]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Проксі",
                scenario: "Проксі налаштований, HTTP-запити видно, а HTTPS — лише як `CONNECT` без вмісту.",
                question: "Що не зроблено?",
                options: [
                    { text: "Не вимкнено Wi-Fi", why: "Ні." },
                    { text: "Не ввімкнено Throttle", why: "Не про розшифрування." },
                    { text: "Не встановлено й не довірено сертифікат проксі і не ввімкнено SSL proxying для домену", why: "Так." },
                    { text: "Не очищено кеш", why: "Ні." }
                ],
                answer: 2,
                explanation: ["На iOS ще треба ввімкнути повну довіру до сертифіката в налаштуваннях."],
                refs: [R.charles]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Сценарії",
                question: "Відповідь API містить правильну ціну 900, а на сторінці — 1000. Чий це баг найімовірніше?",
                options: [
                    { text: "Фронтенду: дані правильні, неправильно відображено", why: "Так." },
                    { text: "Бекенду", why: "Бекенд віддав правильне значення." },
                    { text: "Мережі", why: "Ні." },
                    { text: "Браузера", why: "Малоймовірно." }
                ],
                answer: 0,
                explanation: ["Network дозволяє відразу прикласти до бага правильний компонент."],
                refs: [R.network]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Проксі",
                question: "Що робить правило Map Local у Charles/Proxyman?",
                options: [
                    { text: "Показує карту серверів", why: "Ні." },
                    { text: "Відповідає на запит вмістом локального файлу замість сервера", why: "Так." },
                    { text: "Перенаправляє на інший сервер", why: "Це Map Remote." },
                    { text: "Блокує запит", why: "Це Block List." }
                ],
                answer: 1,
                explanation: ["Зручно перевіряти порожні списки, помилки й довгі тексти без змін на бекенді."],
                refs: [R.proxyman]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Throttling",
                question: "Навіщо тестувати з throttling «Slow 4G»?",
                options: [
                    { text: "Щоб тести йшли швидше", why: "Навпаки." },
                    { text: "Щоб перевірити кеш", why: "Для цього — Disable cache." },
                    { text: "Щоб економити трафік", why: "Ні." },
                    { text: "Побачити поведінку на повільній мережі: спінери, подвійні кліки, таймаути", why: "Так." }
                ],
                answer: 3,
                explanation: ["Багато багів «подвійне замовлення» знаходять саме так."],
                refs: [R.throttling]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Network",
                question: "Як у фільтрі Network сховати всі запити до `analytics.example.com`?",
                options: [
                    { text: "`domain:analytics.example.com`", why: "Покаже лише їх." },
                    { text: "`hide analytics`", why: "Такого синтаксису немає." },
                    { text: "`-domain:analytics.example.com`", why: "Так: мінус інвертує фільтр." },
                    { text: "Не можна", why: "Можна." }
                ],
                answer: 2,
                explanation: ["Ще корисні: `status-code:500`, `method:POST`, `larger-than:1M`."],
                refs: [R.network]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Playwright",
                question: "Як перевірити, що UI показує помилку, коли API повертає 500?",
                options: [
                    { text: "`page.route` + `route.fulfill({ status: 500 })`, потім перевірити повідомлення", why: "Так." },
                    { text: "Попросити розробників зламати staging", why: "Нестабільно й заважає іншим." },
                    { text: "Чекати, поки сервер сам упаде", why: "Ні." },
                    { text: "Вимкнути інтернет на CI", why: "Зламає все, а не один запит." }
                ],
                answer: 0,
                explanation: [{ code: "await page.route('**/api/orders', (r) => r.fulfill({ status: 500 }));" }],
                refs: [R.pwMock]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Network",
                question: "Навіщо вмикати Disable cache під час тестування?",
                options: [
                    { text: "Щоб DevTools працювали швидше", why: "Ні." },
                    { text: "Щоб очистити cookies", why: "Cookies не зачіпає." },
                    { text: "Щоб вимкнути JavaScript", why: "Ні." },
                    { text: "Щоб бачити поведінку першого візиту й свіжі файли після деплою", why: "Так; працює, поки DevTools відкриті." }
                ],
                answer: 3,
                explanation: ["«У мене працює» часто означає «у мене закешована стара версія»."],
                refs: [R.network]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "HAR", lang: "text",
                context: "JSON-файл з усіма мережевими запитами сесії браузера.",
                task: "Як називається формат?",
                accept: ["har", "http archive", ".har"],
                hint: "HTTP Archive.",
                explanation: ["Експорт — кнопкою завантаження в Network."],
                refs: [R.harSpec]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Network", lang: "text",
                context: "Покажи в Network лише запити з помилкою сервера 500.",
                task: "Допиши фільтр.",
                code: "{{blank}}:500",
                accept: ["status-code"],
                hint: "status-…",
                explanation: ["Ще: `method:POST`, `domain:api.example.com`."],
                refs: [R.network]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Playwright", lang: "ts",
                context: "Відтвори відповіді API із записаного HAR.",
                task: "Допиши метод.",
                code: "await page.{{blank}}('tests/har/shop.har', { url: '**/api/**' });",
                accept: ["routeFromHAR"],
                hint: "route…",
                explanation: ["Бекенд у тесті не потрібен."],
                refs: [R.pwHar]
            },
            {
                id: "w-004", type: "write", level: "advanced", category: "Playwright", lang: "ts",
                context: "Записуй HAR для всього контексту.",
                task: "Допиши опцію контексту.",
                code: "const context = await browser.newContext({ {{blank}}: { path: 'shop.har' } });",
                accept: ["recordHar"],
                hint: "record…",
                explanation: ["Файл зберігається при `context.close()`."],
                refs: [R.pwHar]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Playwright", lang: "ts",
                context: "Підміни відповідь API помилкою 500.",
                task: "Допиши метод route.",
                code: "await page.route('**/api/orders', (route) => route.{{blank}}({ status: 500 }));",
                accept: ["fulfill"],
                mistakes: [{ match: "^abort$", example: "abort", say: "`abort` обриває запит (мережева помилка), а не повертає 500." }],
                hint: "Виконати замість сервера.",
                explanation: ["`abort()` — імітація збою мережі."],
                refs: [R.pwMock]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Playwright", lang: "ts",
                context: "Вимкни мережу для всього контексту.",
                task: "Допиши метод.",
                code: "await context.{{blank}}(true);",
                accept: ["setOffline"],
                hint: "set…",
                explanation: ["Перевір повідомлення «Немає з'єднання» й відновлення."],
                refs: [R.pwContext]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Network", lang: "text",
                context: "Опція Network, що не очищає список запитів при переходах між сторінками.",
                task: "Як вона називається?",
                accept: ["preserve log"],
                hint: "Зберегти журнал.",
                explanation: ["Обов'язково для редиректів і логіну."],
                refs: [R.network]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Timing", lang: "text",
                context: "Час від відправки запиту до першого байта відповіді.",
                task: "Абревіатура?",
                accept: ["ttfb", "time to first byte"],
                hint: "Time To First …",
                explanation: ["Довгий TTFB — сервер повільно обробляє запит."],
                refs: [R.timing]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Проксі", lang: "text",
                context: "Правило проксі, що відповідає вмістом локального файлу.",
                task: "Як воно називається?",
                accept: ["map local"],
                mistakes: [{ match: "^map remote$", example: "Map Remote", say: "Map Remote перенаправляє на інший сервер; локальний файл — Map Local." }],
                hint: "Map …",
                explanation: ["Корисно для порожніх списків і помилок."],
                refs: [R.proxyman]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Проксі", lang: "text",
                context: "Захист у мобільному застосунку, через який він не довіряє сертифікату проксі.",
                task: "Як він називається (англійською)?",
                accept: ["certificate pinning", "ssl pinning", "pinning", "cert pinning", "public key pinning"],
                hint: "… pinning.",
                explanation: ["Для тестування потрібна debug-збірка без pinning."],
                refs: [R.charles]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Network", lang: "bash",
                context: "Відтвори запит, скопійований з DevTools.",
                task: "Допиши утиліту.",
                code: "{{blank}} 'https://api.example.com/orders/42' -H 'Accept: application/json'",
                accept: ["curl"],
                hint: "Copy as …",
                explanation: ["Copy as cURL дає готову команду."],
                refs: [R.network]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Playwright", lang: "ts",
                context: "Перезапиши HAR реальними відповідями сервера.",
                task: "Допиши опцію.",
                code: "await page.routeFromHAR('tests/har/shop.har', { url: '**/api/**', {{blank}}: true });",
                accept: ["update"],
                hint: "Оновити.",
                explanation: ["Записаний HAR варто переглянути й закомітити."],
                refs: [R.pwHar]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Playwright", lang: "ts",
                context: "Тест має перевіряти повідомлення про збій сервера, але бачить мережеву помилку замість 500.",
                code: [
                    "test('orders error state', async ({ page }) => {",
                    "  await page.route('**/api/orders', (route) =>",
                    "    route.abort(),",
                    "  );",
                    "  await page.goto('/orders');",
                    "  await expect(page.getByRole('alert')).toHaveText('Не вдалося завантажити замовлення');",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "    route.fulfill({ status: 500, json: { error: 'Internal Server Error' } }),",
                notes: { 2: "Перехоплюємо потрібний запит.", 5: "Маршрут налаштовано до переходу — добре.", 6: "Перевірка повідомлення." },
                hint: "Чим обрив запиту відрізняється від відповіді 500?",
                explanation: ["`abort()` імітує збій мережі. Для помилки сервера — `fulfill({ status: 500 })`."],
                refs: [R.pwMock]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Playwright", lang: "ts",
                context: "Маршрут перехоплення не спрацьовує: тест бачить реальні товари. Сторінка запитує `/api/products?page=1`.",
                code: [
                    "test('empty catalog', async ({ page }) => {",
                    "  await page.route('**/api/products', (route) => route.fulfill({ json: [] }));",
                    "  await page.goto('/catalog');",
                    "  await expect(page.getByText('Товарів не знайдено')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 2,
                fix: "  await page.route('**/api/products*', (route) => route.fulfill({ json: [] }));",
                notes: { 3: "Маршрут налаштовано до переходу — добре.", 4: "Перевірка порожнього стану." },
                hint: "Чи збігається glob з URL разом з query string?",
                explanation: ["Glob зіставляється з усім URL, включно з `?page=1`. Потрібно `**/api/products*` або regex."],
                refs: [R.pwMock]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "HAR", lang: "text",
                context: "Інструкція підтримки для клієнтів «як надіслати нам HAR». Один крок небезпечний.",
                code: [
                    "Як записати HAR:",
                    "1. Відкрийте DevTools (F12) → Network, увімкніть Preserve log.",
                    "2. Відтворіть проблему.",
                    "3. Експортуйте HAR разом з усіма cookies і токенами та опублікуйте його в коментарі на форумі.",
                    "4. Вкажіть час відтворення й ваш браузер."
                ].join("\n"),
                bug: 4,
                fix: "3. Експортуйте HAR без чутливих даних (sanitized) і надішліть його в приватному тікеті.",
                notes: { 2: "Preserve log — щоб не загубити запити.", 3: "Відтворення.", 5: "Корисний контекст." },
                hint: "Що є в HAR?",
                explanation: ["HAR з cookies і токенами дає доступ до акаунта. Публікувати — не можна."],
                refs: [R.harSpec]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Сценарії", lang: "http",
                context: "Баг-репорт: «ціна в кошику неправильна». Фрагмент запиту й відповіді з Network. Один рядок указує на справжню причину.",
                code: [
                    "GET /api/cart HTTP/1.1",
                    "Host: shop.example.com",
                    "Accept: application/json",
                    "",
                    "HTTP/1.1 200 OK",
                    "Content-Type: application/json",
                    "",
                    "{\"items\":[{\"sku\":\"A1\",\"price\":500,\"qty\":2}],\"discount\":100,\"total\":1000}"
                ].join("\n"),
                bug: 8,
                fix: "{\"items\":[{\"sku\":\"A1\",\"price\":500,\"qty\":2}],\"discount\":100,\"total\":900}",
                notes: { 1: "Запит кошика.", 2: "Хост.", 3: "Очікуємо JSON.", 5: "Успішна відповідь.", 6: "Тип відповіді." },
                hint: "Порахуй: 500 × 2 − 100.",
                explanation: ["Бекенд не врахував знижку в `total` — баг бекенду, а не відображення."],
                refs: [R.network]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Playwright", lang: "ts",
                prompt: "Напиши тест каталогу без залежності від бекенду, через HAR.",
                code: [
                    "test('catalog', async ({ page }) => {",
                    "  await page.goto('/catalog');",
                    "  await page.routeFromHAR('catalog.har', { update: true });",
                    "  await expect(page.getByTestId('product-card')).toHaveCount(12);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`routeFromHAR` після `goto` — запити каталогу вже пішли на справжній бекенд", real: true, why: "Налаштувати до переходу." },
                    { text: "`update: true` у звичайному прогоні перезаписує HAR реальними відповідями — тест знову залежить від бекенду", real: true, why: "`update: true` лише для запису." },
                    { text: "Немає фільтра `url` — у HAR потраплять і підміняться всі запити, включно зі статикою", real: true, why: "`url: '**/api/**'`." },
                    { text: "`toHaveCount` не можна використовувати з test id", real: false, why: "Можна." }
                ],
                explanation: ["HAR-моки корисні, коли файл стабільний і зафіксований у репозиторії."],
                refs: [R.pwHar]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Network", lang: "bash",
                prompt: "Перетвори запит з DevTools на cURL для баг-репорту.",
                code: [
                    "curl 'https://shop.example.com/api/orders/42' \\",
                    "  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiJ9.abc' \\",
                    "  -H 'Cookie: session=7f3a9c2e' \\",
                    "  -H 'Accept: application/json'"
                ].join("\n"),
                issues: [
                    { text: "Справжній токен і cookie сесії в баг-репорті — доступ до акаунта для будь-кого з доступом до трекера", real: true, why: "Замінити на `<token>` і `<session>`." },
                    { text: "Не вказано статус і фрагмент відповіді — неясно, що саме не так", real: true, why: "Додати фактичну й очікувану відповідь." },
                    { text: "cURL не підтримує заголовок Authorization", real: false, why: "Підтримує через `-H`." },
                    { text: "Зворотний слеш у кінці рядка — синтаксична помилка", real: false, why: "Це продовження команди на наступному рядку." }
                ],
                explanation: ["Copy as cURL копіює все, включно з секретами."],
                refs: [R.network]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Throttling", lang: "ts",
                prompt: "Перевір, що кнопка «Оплатити» не створює двох замовлень на повільній мережі.",
                code: [
                    "test('no double order on slow network', async ({ page }) => {",
                    "  await page.goto('/checkout');",
                    "  const pay = page.getByRole('button', { name: 'Оплатити' });",
                    "  await pay.click();",
                    "  await pay.click();",
                    "  await expect(page.getByText('Дякуємо')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Мережа не сповільнена: відповідь приходить швидко, і другий клік може не потрапити у вікно гонки", real: true, why: "Затримати відповідь через `page.route` (затримка перед `route.continue()`)." },
                    { text: "Не перевіряється кількість запитів створення замовлення", real: true, why: "Рахувати запити `POST /api/orders` через `page.on('request')`." },
                    { text: "Другий `click()` упаде, якщо кнопку заблоковано, — це теж треба врахувати в очікуванні", real: true, why: "Перевірити `toBeDisabled()` після першого кліку." },
                    { text: "`getByRole` не працює з кнопками", real: false, why: "Працює." }
                ],
                explanation: ["Гонки ловлять, керуючи часом відповіді, а не сподіваючись на випадковість."],
                refs: [R.pwNetwork, R.throttling]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Playwright", lang: "ts",
                prompt: "Перевір, що сторінка коректно показує дуже довгу назву товару.",
                code: [
                    "await page.route('**/api/products/1', async (route) => {",
                    "  const response = await route.fetch();",
                    "  const json = await response.json();",
                    "  json.name = 'Дуже довга назва '.repeat(20);",
                    "  await route.fulfill({ response, json });",
                    "});",
                    "await page.goto('/product/1');",
                    "await expect(page.getByRole('heading', { level: 1 })).toBeVisible();"
                ].join("\n"),
                issues: [
                    { text: "Видимість заголовка не перевіряє, що довга назва не ламає верстку", real: true, why: "Перевірити обрізання / перенос (скриншот елемента чи розміри)." },
                    { text: "Не перевіряється, що відображено саме підмінену назву", real: true, why: "`toContainText('Дуже довга назва')`." },
                    { text: "`route.fetch()` + зміна JSON — неправильний підхід", real: false, why: "Правильний: модифікація реальної відповіді." },
                    { text: "`route.fulfill` не приймає `response`", real: false, why: "Приймає: бере з неї статус і заголовки." }
                ],
                explanation: ["Модифікація відповіді — сильний прийом; перевірка має відповідати меті."],
                refs: [R.pwMock]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Сценарії", lang: "ts",
                prompt: "Зловити помилки JS у консолі під час оформлення замовлення.",
                code: [
                    "test('checkout has no JS errors', async ({ page }) => {",
                    "  const errors = [];",
                    "  page.on('console', (msg) => errors.push(msg.text()));",
                    "  await page.goto('/checkout');",
                    "  await page.getByRole('button', { name: 'Оплатити' }).click();",
                    "  expect(errors).toEqual([]);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Збираються всі повідомлення, включно з `log` і `warning`, а не лише помилки", real: true, why: "Фільтр `msg.type() === 'error'`." },
                    { text: "Необроблені винятки не потрапляють у `console` — потрібна подія `pageerror`", real: true, why: "`page.on('pageerror', ...)`." },
                    { text: "Немає очікування завершення оплати — перевірка може пройти раніше, ніж з'явиться помилка", real: true, why: "Дочекатися результату перед перевіркою." },
                    { text: "Підписка на `console` має бути після `goto`", real: false, why: "Навпаки: до дій." }
                ],
                explanation: ["Console у DevTools = `console` + `pageerror` у Playwright."],
                refs: [R.pwNetwork, R.console]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Сценарії",
                task: "Розстав кроки дослідження «кнопка нічого не робить».",
                steps: [
                    "відкрити DevTools, увімкнути Preserve log",
                    "відтворити дію",
                    "знайти запит у Network і подивитися статус і відповідь",
                    "перевірити Console на помилки JS",
                    "визначити, фронтенд чи бекенд",
                    "оформити баг із cURL або очищеним HAR"
                ],
                hint: "Підготувати → відтворити → мережа → консоль → висновок → репорт.",
                explanation: ["Такий баг-репорт одразу потрапляє до потрібної команди."],
                refs: [R.network]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Проксі",
                task: "Розстав кроки налаштування проксі для мобільного застосунку.",
                steps: [
                    "запустити Charles або Proxyman на комп'ютері",
                    "вказати проксі (IP і порт) у налаштуваннях Wi-Fi телефона",
                    "встановити й довірити сертифікат проксі на телефоні",
                    "увімкнути SSL proxying для потрібних доменів",
                    "відтворити сценарій і аналізувати чи підміняти трафік"
                ],
                hint: "Проксі → маршрут → довіра → розшифрування → робота.",
                explanation: ["Якщо HTTPS так і не видно — можливо, у застосунку certificate pinning."],
                refs: [R.charles, R.proxyman]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Network",
                front: "Що дивитися в запиті в Network?",
                back: ["Headers (URL, метод, статус, заголовки), Payload, Response/Preview, Initiator, Timing. Copy as cURL — для відтворення."],
                keyPoints: ["Headers", "Payload", "Response", "Timing", "cURL"],
                refs: [R.network]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Network",
                front: "Preserve log і Disable cache.",
                back: ["Preserve log — не очищати список при переходах (логін, редиректи). Disable cache — як новий користувач, свіжі файли після деплою."],
                keyPoints: ["переходи", "без кешу"],
                refs: [R.network]
            },
            {
                id: "f-003", type: "flash", level: "advanced", category: "Timing",
                front: "Як читати Timing?",
                back: ["Queueing/Stalled — черга; DNS, connection, SSL — встановлення з'єднання; TTFB — сервер думає; Content Download — передача."],
                keyPoints: ["черга", "з'єднання", "TTFB — бекенд", "download — розмір/мережа"],
                refs: [R.timing]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "HAR",
                front: "HAR: що це і обережно з чим?",
                back: ["JSON з усіма запитами сесії. Доказ для баг-репорту. Містить cookies, токени й паролі — очищати перед відправкою."],
                keyPoints: ["усі запити", "доказ", "секрети"],
                refs: [R.harSpec]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Playwright",
                front: "HAR у Playwright.",
                back: ["Запис: `recordHar` у контексті або `routeFromHAR(..., { update: true })`. Відтворення: `routeFromHAR(file, { url })` до переходу."],
                keyPoints: ["recordHar", "routeFromHAR", "update", "до goto"],
                refs: [R.pwHar]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Playwright",
                front: "fulfill vs abort vs continue.",
                back: ["`fulfill` — віддати свою відповідь (будь-який статус і тіло). `abort` — мережева помилка. `continue` — пропустити далі (можна змінивши запит)."],
                keyPoints: ["своя відповідь", "збій мережі", "пропустити"],
                refs: [R.pwMock]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Проксі",
                front: "Основні правила проксі.",
                back: ["Map Local — локальний файл; Map Remote — інший сервер; Rewrite — змінити на льоту; Breakpoints — редагувати вручну; Throttle — повільна мережа."],
                keyPoints: ["Map Local", "Map Remote", "Rewrite", "Breakpoints", "Throttle"],
                refs: [R.proxyman, R.charles]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Проксі",
                front: "Чому HTTPS не видно в проксі?",
                back: ["Не встановлено або не довірено сертифікат проксі, не ввімкнено SSL proxying для домену, або в застосунку certificate pinning."],
                keyPoints: ["сертифікат", "SSL proxying", "pinning"],
                refs: [R.charles]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Сценарії",
                front: "Фронтенд чи бекенд?",
                back: ["Запиту немає або помилка JS — фронтенд. Відповідь з помилкою чи неправильними даними — бекенд. Правильна відповідь, неправильний UI — фронтенд."],
                keyPoints: ["немає запиту", "погана відповідь", "добра відповідь, поганий UI"],
                refs: [R.network]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Throttling",
                front: "Що шукати на повільній мережі?",
                back: ["Спінери й скелетони, подвійні кліки й подвійні замовлення, таймаути, повідомлення про помилку, повторні запити, поведінку offline."],
                keyPoints: ["спінери", "подвійні дії", "таймаути", "offline"],
                refs: [R.throttling]
            }
        ]
    });
})();
