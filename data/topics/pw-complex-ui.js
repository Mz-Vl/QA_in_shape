/**
 * Topic: complex UI in Playwright — iframes, new tabs and popups, dialogs, file upload and
 * download, large and virtualized tables, real-time UI (toasts, timers via page.clock, WebSockets),
 * shadow DOM, drag and drop, hover menus, permissions and geolocation.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        frames: { title: "Playwright: Frames", url: `${PW}/frames` },
        pages: { title: "Playwright: Pages (new pages and popups)", url: `${PW}/pages` },
        dialogs: { title: "Playwright: Dialogs", url: `${PW}/dialogs` },
        upload: { title: "Playwright: Upload files", url: `${PW}/input#upload-files` },
        downloads: { title: "Playwright: Downloads", url: `${PW}/downloads` },
        clock: { title: "Playwright: Clock", url: `${PW}/clock` },
        ws: { title: "Playwright: WebSocketRoute", url: `${PW}/api/class-websocketroute` },
        shadow: { title: "Playwright: Locate in Shadow DOM", url: `${PW}/locators#locate-in-shadow-dom` },
        drag: { title: "Playwright: Drag and drop", url: `${PW}/input#drag-and-drop` },
        emulation: { title: "Playwright: Emulation (geolocation, permissions)", url: `${PW}/emulation` },
        filtering: { title: "Playwright: Filtering locators", url: `${PW}/locators#filtering-locators` },
        events: { title: "Playwright: Events", url: `${PW}/events` },
        assertions: { title: "Playwright: Assertions", url: `${PW}/test-assertions` }
    };

    QS.registerTopic({
        id: "pw-complex-ui",
        sources: [R.frames, R.pages, R.downloads, R.clock],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Складний UI — як будинок із потайними кімнатами: iframe — квартира всередині квартири, нова вкладка — сусідній будинок, діалог — дзвінок у двері, на який треба відповісти. Для кожного є свій спосіб «увійти».",
            qa: "саме тут тести найчастіше застрягають. Знаючи підхід, ти не витрачаєш години на «чому не клікається»."
        },
        intro: [
            {
                title: "iframes",
                blocks: [
                    { simple: "Iframe — як телевізор у кімнаті: на екрані інший світ, але рукою туди не дістанешся. Потрібен «пульт» — `frameLocator`, щоб працювати з тим, що всередині." },
                    { list: [
                        "вміст iframe — окремий документ: `page.getByLabel(...)` його не бачить;",
                        "`page.frameLocator('#payment')` або `page.locator('#payment').contentFrame()` — далі звичайні локатори всередині;",
                        "працює й для iframe з іншого домену (платіжні віджети, капча, відеоплеєри);",
                        "вкладені iframe — ланцюжком `frameLocator(...).frameLocator(...)`;",
                        "платіжні форми тестують у **тестовому режимі** провайдера з тестовими картками."
                    ] },
                    { code: "const payment = page.frameLocator('#payment-frame');\nawait payment.getByLabel('Номер картки').fill('4242 4242 4242 4242');\nawait payment.getByRole('button', { name: 'Сплатити' }).click();\nawait expect(page.getByText('Оплачено')).toBeVisible();" }
                ]
            },
            {
                title: "Нові вкладки й діалоги",
                blocks: [
                    { list: [
                        "нова вкладка — подія `popup`: очікування створюють **до** кліку, чекають — після;",
                        "будь-яка нова сторінка в context — `context.waitForEvent('page')`;",
                        "перевіряй нову вкладку (`popup`), а не стару (`page`);",
                        "`alert`/`confirm`/`prompt` Playwright за замовчуванням **закриває** (dismiss); щоб підтвердити — обробник `page.once('dialog', d => d.accept())` **до** дії;",
                        "`beforeunload` — так само через подію `dialog`."
                    ] },
                    { code: "const popupPromise = page.waitForEvent('popup');\nawait page.getByRole('link', { name: 'Довідка' }).click();\nconst popup = await popupPromise;\nawait expect(popup).toHaveURL(/\\/help/);\n\npage.once('dialog', dialog => dialog.accept());\nawait page.getByRole('button', { name: 'Видалити' }).click();" }
                ]
            },
            {
                title: "Файли: завантаження на сервер і скачування",
                blocks: [
                    { list: [
                        "**upload**: `locator.setInputFiles(path)` на `<input type=file>` (навіть прихованому); кілька файлів — масив; очистити — `[]`; файл з пам'яті — `{ name, mimeType, buffer }`;",
                        "кастомна кнопка без input — подія `filechooser`: очікування → клік → `fileChooser.setFiles(...)`;",
                        "**download**: `page.waitForEvent('download')` до кліку → `download.suggestedFilename()`, `download.saveAs(path)` або `download.path()`;",
                        "перевіряй **вміст** файлу (рядки CSV, сторінки PDF), а не лише факт скачування;",
                        "тест-ідеї upload: порожній файл, завеликий, неправильний тип із правильним розширенням, кирилиця в назві."
                    ] },
                    { code: "const downloadPromise = page.waitForEvent('download');\nawait page.getByRole('button', { name: 'Експорт CSV' }).click();\nconst download = await downloadPromise;\nexpect(download.suggestedFilename()).toBe('orders.csv');\nconst csv = fs.readFileSync(await download.path(), 'utf8');\nexpect(csv.split('\\n')[0]).toBe('id,status,total');" }
                ]
            },
            {
                title: "Великі таблиці й віртуалізація",
                blocks: [
                    { simple: "Віртуалізація — як вікно поїзда: у DOM лише кілька «вагонів» поруч, решта підвантажується під час прокручування. Тому рядка 500 може не бути на сторінці, поки до нього не доїдеш." },
                    { list: [
                        "рядок — за вмістом: `getByRole('row').filter({ hasText: 'Ann' })` або `getByRole('row', { name: /Ann/ })`, а не `nth(950)`;",
                        "клітинка за колонкою — вбудованого «за заголовком» немає: знайти індекс заголовка й узяти `getByRole('cell').nth(index)` у рядку, або test id на клітинках;",
                        "**віртуалізований** список рендерить лише видимі рядки: `toHaveCount(1000)` не пройде, а потрібного рядка може не бути в DOM;",
                        "для віртуалізації — пошук чи фільтр у UI, прокрутка до елемента, перевірка даних через API;",
                        "пагінація, сортування, фільтри — окремі тест-кейси з контрольованими даними."
                    ] }
                ]
            },
            {
                title: "Real-time і час",
                blocks: [
                    { list: [
                        "тост, що зникає за 3 секунди, — перевіряти одразу після дії web-first assertion; він повторюється, поки тост видимий;",
                        "**`page.clock`** — керування часом сторінки: `install` (контрольований годинник), `fastForward('10:00')` (перемотати), `setFixedTime` (зупинити на моменті) — для таймерів сесії, зворотних відліків, «вчора/сьогодні»;",
                        "**WebSocket** — `page.routeWebSocket(url, ws => ...)`: підмінити сервер і надсилати повідомлення з тесту;",
                        "два користувачі в реальному часі (чат, спільний документ) — два contexts у одному тесті, кожен зі своїм `storageState`."
                    ] },
                    { code: "await page.clock.install({ time: new Date('2026-12-06T10:00:00') });\nawait page.goto('/dashboard');\nawait page.clock.fastForward('15:00');   // 15 minutes\nawait expect(page.getByText('Сесію завершено')).toBeVisible();" }
                ]
            },
            {
                title: "Інші складні елементи",
                blocks: [
                    { list: [
                        "**Shadow DOM** — локатори Playwright проходять у відкритий shadow DOM автоматично; XPath — ні; закритий shadow DOM не підтримується;",
                        "**drag & drop** — `source.dragTo(target)`; для нестандартних реалізацій — `mouse.down/move/up`;",
                        "**hover-меню** — `locator.hover()`, потім пункт меню;",
                        "**canvas** (графіки, карти) — DOM усередині немає: перевіряти дані через API, доступні підписи чи скриншот;",
                        "**геолокація й дозволи** — опції context: `geolocation`, `permissions: ['geolocation']`, `context.grantPermissions(...)`;",
                        "гарячі клавіші — `page.keyboard.press('Control+K')`."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "iframe",
                question: "Поле «Номер картки» всередині iframe `#payment`. Як його знайти?",
                options: [
                    { text: "`page.getByLabel('Номер картки')`", why: "Локатори сторінки не заходять в iframe." },
                    { text: "`page.frameLocator('#payment').getByLabel('Номер картки')`", why: "Так: спершу фрейм, далі звичайні локатори." },
                    { text: "`page.locator('#payment >> Номер картки')`", why: "Так iframe не відкривається." },
                    { text: "Неможливо, якщо iframe з іншого домену", why: "Playwright працює і з cross-origin iframe." }
                ],
                answer: 1,
                explanation: ["Альтернатива: `page.locator('#payment').contentFrame().getByLabel(...)`."],
                refs: [R.frames]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Нові вкладки",
                question: "Посилання відкривається в новій вкладці. Як правильно отримати її в тесті?",
                options: [
                    { text: "Клікнути, почекати 2 секунди й узяти `context.pages()[1]`", why: "Пауза й індекс — крихко." },
                    { text: "Клікнути, потім `await page.waitForEvent('popup')`", why: "Подія може статися раніше, ніж почнеш чекати." },
                    { text: "Нові вкладки Playwright не підтримує", why: "Підтримує." },
                    { text: "Створити очікування `page.waitForEvent('popup')` до кліку, клікнути, потім дочекатися", why: "Так: очікування не пропустить подію." }
                ],
                answer: 3,
                explanation: [{ code: "const popupPromise = page.waitForEvent('popup');\nawait link.click();\nconst popup = await popupPromise;" }],
                refs: [R.pages]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Діалоги",
                question: "Кнопка «Видалити» показує `confirm`. Що робить Playwright, якщо обробника немає?",
                options: [
                    { text: "Закриває діалог (dismiss) — і видалення не відбувається", why: "Так: щоб підтвердити, обробник `accept` реєструють до кліку." },
                    { text: "Підтверджує діалог", why: "За замовчуванням — dismiss." },
                    { text: "Тест зависає до таймауту", why: "Діалог закривається автоматично." },
                    { text: "Тест падає з помилкою", why: "Не падає — просто дія скасовується." }
                ],
                answer: 0,
                explanation: [{ code: "page.once('dialog', dialog => dialog.accept());\nawait page.getByRole('button', { name: 'Видалити' }).click();" }],
                refs: [R.dialogs]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Upload",
                question: "Як завантажити файл через `<input type=file>`?",
                options: [
                    { text: "`fill('fixtures/avatar.png')`", why: "`fill` — для текстових полів." },
                    { text: "Клікнути й обрати файл у системному діалозі", why: "Системний діалог автоматизація не бачить." },
                    { text: "`locator.setInputFiles('fixtures/avatar.png')`", why: "Так — працює й на прихованому input." },
                    { text: "`page.upload('fixtures/avatar.png')`", why: "Такого методу немає." }
                ],
                answer: 2,
                explanation: ["Масив — кілька файлів, `[]` — очистити, `{ name, mimeType, buffer }` — файл з пам'яті."],
                refs: [R.upload]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Download",
                question: "Як найкраще перевірити експорт CSV?",
                options: [
                    { text: "Перевірити, що кнопка «Експорт» клікабельна", why: "Нічого не каже про файл." },
                    { text: "Дочекатися події `download`, перевірити назву й прочитати вміст: заголовки, кількість рядків, ключові значення", why: "Так: перевіряємо результат, а не лише клік." },
                    { text: "Перевірити, що файл з'явився в папці Downloads", why: "Наявність файлу не гарантує правильного вмісту." },
                    { text: "Перевірити `download.url()`", why: "URL нічого не каже про вміст." }
                ],
                answer: 1,
                explanation: ["Окремі кейси: порожній експорт, спецсимволи й коми в даних, кирилиця (кодування)."],
                refs: [R.downloads]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Таблиці",
                scenario: "Таблиця з 10 000 рядків. `await expect(page.getByRole('row')).toHaveCount(10000)` падає: знайдено 30.",
                question: "Найімовірніша причина?",
                options: [
                    { text: "Віртуалізація: у DOM лише видимі рядки; перевіряти кількість через API чи лічильник в UI, а рядки шукати пошуком чи прокруткою", why: "Так: віртуалізовані списки рендерять лише видиме." },
                    { text: "Баг Playwright з великими числами", why: "Немає такого обмеження." },
                    { text: "Треба збільшити таймаут", why: "Решта рядків не з'явиться в DOM від очікування." },
                    { text: "`getByRole('row')` не працює з таблицями", why: "Працює." }
                ],
                answer: 0,
                explanation: ["Ознака віртуалізації: кількість рядків у DOM не змінюється при прокрутці, змінюється вміст."],
                refs: [R.filtering]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Shadow DOM",
                question: "Кнопка всередині веб-компонента з відкритим shadow DOM. Що робити?",
                options: [
                    { text: "Використати XPath — він проходить shadow DOM", why: "Навпаки: XPath не проходить shadow root." },
                    { text: "Виконати `evaluate` і шукати через `shadowRoot` вручну", why: "Не потрібно." },
                    { text: "Неможливо протестувати", why: "Можливо." },
                    { text: "Нічого особливого: локатори Playwright (`getByRole` тощо) проходять відкритий shadow DOM автоматично", why: "Так; виняток — закритий shadow DOM." }
                ],
                answer: 3,
                explanation: ["Ще одна причина віддавати перевагу ролям, а не XPath."],
                refs: [R.shadow]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Real-time",
                question: "Тост «Збережено» зникає через 3 секунди. Як надійно його перевірити?",
                options: [
                    { text: "`waitForTimeout(1000)`, потім перевірка", why: "Пауза може пропустити тост або чекати марно." },
                    { text: "Не перевіряти тости взагалі", why: "Це зворотний зв'язок для користувача — варто перевіряти." },
                    { text: "Web-first assertion одразу після дії: вона чекає, поки тост з'явиться, і встигне до зникнення", why: "Так; для перевірки зникнення — `toBeHidden`." },
                    { text: "Скриншот через 5 секунд", why: "Тоста вже не буде." }
                ],
                answer: 2,
                explanation: ["Якщо тест повільно доходить до перевірки — `page.clock` дозволяє зупинити таймер зникнення."],
                refs: [R.assertions, R.clock]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Час",
                question: "Сесія завершується через 15 хвилин неактивності. Як протестувати без 15 хвилин очікування?",
                options: [
                    { text: "`page.clock.install()` до переходу, потім `page.clock.fastForward('15:00')`", why: "Так: годинник сторінки під контролем тесту." },
                    { text: "`waitForTimeout(15 * 60 * 1000)`", why: "15 хвилин на тест і перевищення таймауту." },
                    { text: "Змінити системний час комп'ютера", why: "Ламає все довкола й не працює на CI." },
                    { text: "Неможливо — лише вручну", why: "Clock API для цього й створено." }
                ],
                answer: 0,
                explanation: ["Те саме для зворотних відліків, «вчора/сьогодні», щомісячних нагадувань."],
                refs: [R.clock]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "WebSocket",
                question: "Як детерміновано протестувати UI, що отримує повідомлення через WebSocket?",
                options: [
                    { text: "Чекати, поки на staging хтось напише повідомлення", why: "Недетерміновано." },
                    { text: "`page.routeWebSocket(url, ws => ...)` — підмінити сервер і надсилати повідомлення з тесту", why: "Так: тест контролює, що й коли приходить." },
                    { text: "`page.route` для WebSocket", why: "`route` — для HTTP; для WebSocket є окремий API." },
                    { text: "WebSocket не тестується автоматично", why: "Тестується." }
                ],
                answer: 1,
                explanation: ["Тест-ідеї: обрив з'єднання й перепідключення, повідомлення не по порядку, дублікати."],
                refs: [R.ws]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Drag and drop",
                question: "Як перетягнути картку задачі в колонку «Готово»?",
                options: [
                    { text: "`card.click()` двічі", why: "Клік не перетягує." },
                    { text: "`card.fill(column)`", why: "`fill` — для полів." },
                    { text: "Це можна лише вручну", why: "Автоматизується." },
                    { text: "`card.dragTo(page.getByTestId('done-column'))`", why: "Так; для нестандартних реалізацій — `mouse.down/move/up`." }
                ],
                answer: 3,
                explanation: ["Після перетягування перевір результат: картка в новій колонці, а після перезавантаження — теж."],
                refs: [R.drag]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Таблиці",
                question: "Як перевірити значення в колонці «Статус» для рядка користувача Ann?",
                options: [
                    { text: "`page.getByRole('cell').nth(17)`", why: "Ламається від будь-якої зміни даних." },
                    { text: "`page.getByText('Активний')`", why: "Може знайти статус іншого рядка." },
                    { text: "Знайти рядок за вмістом (`filter({ hasText: 'Ann' })`), а в ньому клітинку за індексом колонки «Статус» (або test id клітинки)", why: "Так: рядок — за даними, колонка — за заголовком." },
                    { text: "XPath з номером рядка", why: "Номер рядка змінюється з даними." }
                ],
                answer: 2,
                explanation: [{ code: "const headers = await page.getByRole('columnheader').allTextContents();\nconst statusIndex = headers.indexOf('Статус');\nconst row = page.getByRole('row').filter({ hasText: 'Ann' });\nawait expect(row.getByRole('cell').nth(statusIndex)).toHaveText('Активний');" }],
                refs: [R.filtering]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Upload",
                question: "Кнопка «Завантажити файл» відкриває вибір файлу, але `<input type=file>` у DOM не знайти. Що робити?",
                options: [
                    { text: "Очікування `page.waitForEvent('filechooser')` → клік → `fileChooser.setFiles(...)`", why: "Так: подія filechooser ловить вибір файлу." },
                    { text: "Нічого: такий upload не автоматизується", why: "Автоматизується." },
                    { text: "`button.setInputFiles(...)`", why: "Спрацює лише на input." },
                    { text: "Натиснути Enter у системному діалозі", why: "Системний діалог автоматизація не бачить." }
                ],
                answer: 0,
                explanation: [{ code: "const chooserPromise = page.waitForEvent('filechooser');\nawait page.getByRole('button', { name: 'Завантажити файл' }).click();\nawait (await chooserPromise).setFiles('fixtures/report.pdf');" }],
                refs: [R.upload, R.events]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Дозволи",
                question: "Як протестувати функцію «Знайти найближчий магазин» з геолокацією?",
                options: [
                    { text: "Вручну натиснути «Дозволити» в браузері під час тесту", why: "Тест має бути автоматичним." },
                    { text: "Геолокацію не можна емулювати", why: "Можна." },
                    { text: "Замокати всю сторінку", why: "Надмірно." },
                    { text: "Опції context: `geolocation: { latitude, longitude }` і `permissions: ['geolocation']`", why: "Так: координати й дозвіл задає тест." }
                ],
                answer: 3,
                explanation: ["Окремий кейс: дозвіл не надано — UI має запропонувати ввести адресу вручну."],
                refs: [R.emulation]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "iframe", lang: "ts",
                context: "Знайди поле всередині iframe `#payment`.",
                task: "Допиши метод.",
                code: "await page.{{blank}}('#payment').getByLabel('Номер картки').fill('4242 4242 4242 4242');",
                accept: ["frameLocator"],
                hint: "frame…",
                explanation: ["`frameLocator` — вхід у документ iframe."],
                refs: [R.frames]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Нові вкладки", lang: "ts",
                context: "Чекай на нову вкладку, відкриту зі сторінки.",
                task: "Допиши назву події.",
                code: "const popupPromise = page.waitForEvent('{{blank}}');",
                accept: ["popup"],
                hint: "Спливне вікно.",
                explanation: ["Очікування — до кліку, `await` — після."],
                refs: [R.pages]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Upload", lang: "ts",
                context: "Завантаж аватар через `<input type=file>`.",
                task: "Допиши метод.",
                code: "await page.getByLabel('Аватар').{{blank}}('fixtures/avatar.png');",
                accept: ["setInputFiles"],
                hint: "set…Files",
                explanation: ["Працює й на прихованому input."],
                refs: [R.upload]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Download", lang: "ts",
                context: "Чекай на скачування файлу.",
                task: "Допиши назву події.",
                code: "const downloadPromise = page.waitForEvent('{{blank}}');",
                accept: ["download"],
                hint: "Скачування.",
                explanation: ["Далі клік і `await downloadPromise`."],
                refs: [R.downloads]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Download", lang: "ts",
                context: "Перевір запропоновану назву скачаного файлу.",
                task: "Допиши метод.",
                code: "expect(download.{{blank}}()).toBe('orders.csv');",
                accept: ["suggestedFilename"],
                hint: "suggested…",
                explanation: ["Назва з заголовка `Content-Disposition` чи атрибута `download`."],
                refs: [R.downloads]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Діалоги", lang: "ts",
                context: "Підтверди наступний `confirm`.",
                task: "Допиши метод діалогу.",
                code: "page.once('dialog', dialog => dialog.{{blank}}());",
                accept: ["accept"],
                mistakes: [{ match: "^dismiss$", example: "dismiss", say: "`dismiss` закриє діалог — так Playwright робить і без обробника." }],
                hint: "Прийняти.",
                explanation: ["Обробник реєструють до дії, що відкриває діалог."],
                refs: [R.dialogs]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Drag and drop", lang: "ts",
                context: "Перетягни картку в колонку «Готово».",
                task: "Допиши метод.",
                code: "await page.getByText('Задача 1').{{blank}}(page.getByTestId('done-column'));",
                accept: ["dragTo"],
                hint: "drag…",
                explanation: ["`dragTo` — для стандартного drag & drop."],
                refs: [R.drag]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Час", lang: "ts",
                context: "Візьми годинник сторінки під контроль, стартовий час — 31 грудня 23:59.",
                task: "Допиши метод clock.",
                code: "await page.clock.{{blank}}({ time: new Date('2026-12-31T23:59:00') });",
                accept: ["install"],
                hint: "Встановити.",
                explanation: ["Викликати до `goto`, щоб таймери сторінки одразу були під контролем."],
                refs: [R.clock]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Час", lang: "ts",
                context: "Перемотай час на 10 хвилин уперед.",
                task: "Допиши метод clock.",
                code: "await page.clock.{{blank}}('10:00');",
                accept: ["fastForward"],
                hint: "Швидко вперед.",
                explanation: ["Рядок `'mm:ss'` або кількість мілісекунд."],
                refs: [R.clock]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Upload", lang: "ts",
                context: "Очисти вибрані файли в полі.",
                task: "Допиши аргумент.",
                code: "await page.getByLabel('Документи').setInputFiles({{blank}});",
                accept: ["[]"],
                hint: "Порожній масив.",
                explanation: ["Порожній масив знімає вибір файлів."],
                refs: [R.upload]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Дозволи", lang: "ts",
                context: "Новий context з координатами Києва й дозволом на геолокацію.",
                task: "Допиши опцію.",
                code: "const context = await browser.newContext({ {{blank}}: ['geolocation'], geolocation: { latitude: 50.45, longitude: 30.52 } });",
                accept: ["permissions"],
                hint: "Дозволи.",
                explanation: ["Без дозволу координати сторінці не віддаються."],
                refs: [R.emulation]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Меню", lang: "ts",
                context: "Відкрий меню, що з'являється при наведенні.",
                task: "Допиши метод.",
                code: "await page.getByRole('button', { name: 'Меню' }).{{blank}}();",
                accept: ["hover"],
                hint: "Навести.",
                explanation: ["Далі — клік по пункту меню за роллю `menuitem`."],
                refs: [R.drag]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Нові вкладки", lang: "ts",
                context: "Тест падає: очікується URL довідки, а отримано головну сторінку.",
                code: [
                    "test('help opens in a new tab', async ({ page }) => {",
                    "  const popupPromise = page.waitForEvent('popup');",
                    "  await page.getByRole('link', { name: 'Довідка' }).click();",
                    "  const popup = await popupPromise;",
                    "  await expect(page).toHaveURL(/\\/help/);",
                    "});"
                ].join("\n"),
                bug: 5,
                fix: "  await expect(popup).toHaveURL(/\\/help/);",
                notes: { 2: "Очікування до кліку — правильно.", 3: "Посилання за роллю.", 4: "Отримали нову вкладку." },
                hint: "Яку вкладку перевіряє assertion?",
                explanation: ["Нова вкладка — `popup`; `page` лишився на головній."],
                refs: [R.pages]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Діалоги", lang: "ts",
                context: "Проєкт не видаляється: діалог підтвердження закривається, а тест чекає повідомлення.",
                code: [
                    "test('deletes the project', async ({ page }) => {",
                    "  await page.goto('/projects/42');",
                    "  page.once('dialog', dialog => dialog.dismiss());",
                    "  await page.getByRole('button', { name: 'Видалити проєкт' }).click();",
                    "  await expect(page.getByText('Проєкт видалено')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  page.once('dialog', dialog => dialog.accept());",
                notes: { 2: "Сторінка проєкту.", 4: "Кнопка за роллю.", 5: "Очікуваний результат." },
                hint: "Що робить `dismiss`?",
                explanation: ["`dismiss` — це «Скасувати». Для підтвердження — `accept`."],
                refs: [R.dialogs]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Upload", lang: "ts",
                context: "Тест падає: «Error: Element is not an <input> element».",
                code: [
                    "test('uploads a report', async ({ page }) => {",
                    "  await page.goto('/reports');",
                    "  await page.getByRole('button', { name: 'Завантажити файл' }).setInputFiles('fixtures/report.pdf');",
                    "  await expect(page.getByText('report.pdf')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  const chooserPromise = page.waitForEvent('filechooser');\n  await page.getByRole('button', { name: 'Завантажити файл' }).click();\n  await (await chooserPromise).setFiles('fixtures/report.pdf');",
                notes: { 2: "Сторінка звітів.", 4: "Перевірка, що файл прийнято." },
                hint: "На який елемент можна викликати `setInputFiles`?",
                explanation: ["`setInputFiles` — лише для `<input type=file>`. Кастомна кнопка — через подію `filechooser`."],
                refs: [R.upload]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "iframe", lang: "ts",
                context: "Тест падає на введенні номера картки: елемент не знайдено.",
                code: [
                    "test('pays by card', async ({ page }) => {",
                    "  await page.goto('/checkout');",
                    "  const payment = page.frameLocator('#payment-frame');",
                    "  await page.getByLabel('Номер картки').fill('4242 4242 4242 4242');",
                    "  await payment.getByRole('button', { name: 'Сплатити' }).click();",
                    "  await expect(page.getByText('Оплачено')).toBeVisible();",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await payment.getByLabel('Номер картки').fill('4242 4242 4242 4242');",
                notes: { 3: "Локатор фрейму — правильно.", 5: "Кнопка всередині фрейму — правильно.", 6: "Результат — на основній сторінці." },
                hint: "Де живе поле картки?",
                explanation: ["Поле в iframe: шукати треба від `payment`, а не від `page`."],
                refs: [R.frames]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Нові вкладки", lang: "ts",
                prompt: "Напиши тест: посилання «Умови» відкриває сторінку умов у новій вкладці.",
                code: [
                    "test('opens terms in a new tab', async ({ page, context }) => {",
                    "  await page.getByRole('link', { name: 'Умови' }).click();",
                    "  await page.waitForTimeout(2000);",
                    "  const terms = context.pages()[1];",
                    "  expect(terms.url()).toContain('/terms');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Пауза й `pages()[1]` замість очікування події `popup`", real: true, why: "`waitForEvent('popup')` до кліку." },
                    { text: "`expect(terms.url())` перевіряє один раз — потрібен `await expect(terms).toHaveURL(/terms/)`", real: true, why: "Нова вкладка може ще завантажуватися." },
                    { text: "Немає `page.goto`: тест клікає на порожній сторінці", real: true, why: "Спершу відкрити сторінку з посиланням." },
                    { text: "Fixture `context` не існує", real: false, why: "Існує — це BrowserContext тесту." }
                ],
                explanation: [{ code: "await page.goto('/');\nconst popupPromise = page.waitForEvent('popup');\nawait page.getByRole('link', { name: 'Умови' }).click();\nawait expect(await popupPromise).toHaveURL(/\\/terms/);" }],
                refs: [R.pages]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "Download", lang: "ts",
                prompt: "Перевір експорт звіту.",
                code: [
                    "const [download] = await Promise.all([",
                    "  page.waitForEvent('download'),",
                    "  page.getByRole('button', { name: 'Експорт' }).click(),",
                    "]);",
                    "const path = await download.path();",
                    "expect(path).toBeTruthy();"
                ].join("\n"),
                issues: [
                    { text: "Перевірено лише, що файл існує, а не його вміст", real: true, why: "Прочитати файл і перевірити заголовки й ключові рядки." },
                    { text: "Не перевірено назву файлу", real: true, why: "`expect(download.suggestedFilename()).toBe('report.csv')`." },
                    { text: "`Promise.all` з очікуванням і кліком — неправильний патерн", real: false, why: "Правильний: це альтернатива окремій змінній з Promise." },
                    { text: "`download.path()` не існує", real: false, why: "Існує: шлях до тимчасового файлу." }
                ],
                explanation: ["Файл, що скачався, — ще не правильний файл."],
                refs: [R.downloads]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Таблиці", lang: "ts",
                prompt: "Тест: відредагувати 950-го клієнта у великій таблиці.",
                code: [
                    "const rows = page.getByRole('row');",
                    "await expect(rows).toHaveCount(1000);",
                    "await rows.nth(950).getByRole('button', { name: 'Редагувати' }).click();"
                ].join("\n"),
                issues: [
                    { text: "Якщо таблиця віртуалізована, у DOM лише видимі рядки — `toHaveCount(1000)` не пройде", real: true, why: "Кількість — через лічильник в UI чи API." },
                    { text: "`nth(950)` залежить від порядку й даних — потрібний клієнт шукається за вмістом (пошук, фільтр)", real: true, why: "`getByRole('row').filter({ hasText: 'Ann Smith' })` після пошуку." },
                    { text: "`nth` рахує з одиниці", real: false, why: "З нуля." },
                    { text: "`toHaveCount` не приймає числа більше 100", real: false, why: "Такого обмеження немає." }
                ],
                explanation: ["У великих таблицях тест працює з **конкретними** даними, а не позиціями."],
                refs: [R.filtering]
            },
            {
                id: "ai-004", type: "review", level: "basic", category: "Час", lang: "ts",
                prompt: "Тест: сесія завершується через 15 хвилин неактивності.",
                code: [
                    "test('session expires after 15 minutes', async ({ page }) => {",
                    "  await page.goto('/dashboard');",
                    "  await page.waitForTimeout(15 * 60 * 1000);",
                    "  await expect(page.getByText('Сесію завершено')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "15 хвилин реального очікування в тесті", real: true, why: "`page.clock.install()` до `goto` і `fastForward('15:00')`." },
                    { text: "Таймаут тесту за замовчуванням (30 с) закінчиться набагато раніше", real: true, why: "Тест упаде на таймауті, а не на перевірці." },
                    { text: "`waitForTimeout` приймає секунди", real: false, why: "Мілісекунди — тут розрахунок правильний." },
                    { text: "`toBeVisible` не можна використовувати після паузи", real: false, why: "Можна; проблема — в самій паузі." }
                ],
                explanation: ["Якщо таймер на сервері — потрібен тестовий короткий таймаут сесії на середовищі або API, що «старить» сесію."],
                refs: [R.clock]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "Real-time", lang: "ts",
                prompt: "Тест чату: повідомлення від Аліси з'являється в Боба.",
                code: [
                    "test('shows new messages', async ({ browser }) => {",
                    "  const alice = await browser.newPage();",
                    "  const bob = await browser.newPage();",
                    "  await alice.goto('/chat');",
                    "  await bob.goto('/chat');",
                    "  await alice.getByRole('textbox').fill('Привіт');",
                    "  await alice.keyboard.press('Enter');",
                    "  await expect(bob.getByText('Привіт')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Обидві сторінки без авторизації різних користувачів — це не Аліса й Боб", real: true, why: "Окремі contexts з різними `storageState`." },
                    { text: "Текст «Привіт» може бути в історії чату — перевірка пройде на старому повідомленні", real: true, why: "Унікальний текст на кожен прогін." },
                    { text: "Сторінки (і їхні contexts) не закриваються", real: true, why: "`await context.close()` у кінці або fixture." },
                    { text: "В одному тесті не можна відкрити дві сторінки", real: false, why: "Можна — так і тестують взаємодію користувачів." }
                ],
                explanation: [{ code: "const aliceCtx = await browser.newContext({ storageState: 'playwright/.auth/alice.json' });\nconst bobCtx = await browser.newContext({ storageState: 'playwright/.auth/bob.json' });" }],
                refs: [R.pages]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Нові вкладки",
                task: "Розстав кроки перевірки посилання, що відкриває нову вкладку.",
                steps: [
                    "створити очікування `page.waitForEvent('popup')`",
                    "клікнути посилання",
                    "дочекатися popup",
                    "перевірити URL і вміст нової вкладки",
                    "закрити popup"
                ],
                hint: "Очікування → дія → результат → перевірка → прибрати.",
                explanation: ["Очікування до дії — загальний патерн для подій: popup, download, filechooser, dialog."],
                refs: [R.pages, R.events]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Download",
                task: "Розстав кроки перевірки експорту файлу.",
                steps: [
                    "створити очікування `page.waitForEvent('download')`",
                    "натиснути «Експорт»",
                    "дочекатися download і перевірити назву",
                    "прочитати файл (`download.path()` або `saveAs`)",
                    "перевірити вміст: заголовки, кількість рядків, ключові значення"
                ],
                hint: "Очікування → клік → файл → прочитати → перевірити вміст.",
                explanation: ["Вміст — головне: саме там бувають баги кодування, роздільників і фільтрів."],
                refs: [R.downloads]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "iframe",
                front: "Як працювати з iframe?",
                back: ["`page.frameLocator('#id')` або `locator.contentFrame()`, далі — звичайні локатори. Працює для cross-origin. Вкладені — ланцюжком."],
                keyPoints: ["frameLocator", "contentFrame", "cross-origin ок"],
                refs: [R.frames]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Події",
                front: "Загальний патерн для popup, download, filechooser.",
                back: ["Створити очікування `waitForEvent(...)` **до** дії → виконати дію → `await` очікування. Інакше подію можна пропустити."],
                keyPoints: ["очікування до дії", "потім await"],
                refs: [R.events]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Діалоги",
                front: "Діалоги alert / confirm / prompt.",
                back: ["За замовчуванням Playwright їх закриває (dismiss). Підтвердити — `page.once('dialog', d => d.accept())` до дії; prompt — `d.accept('текст')`."],
                keyPoints: ["dismiss за замовчуванням", "обробник до дії", "accept"],
                refs: [R.dialogs]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Upload",
                front: "Upload файлів.",
                back: ["`setInputFiles(path | [paths] | { name, mimeType, buffer })` на input; `[]` — очистити. Без input — подія `filechooser` і `setFiles`."],
                keyPoints: ["setInputFiles", "[] — очистити", "filechooser"],
                refs: [R.upload]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Download",
                front: "Download файлів.",
                back: ["`waitForEvent('download')` до кліку → `suggestedFilename()`, `path()` / `saveAs()` → перевірити **вміст** файлу."],
                keyPoints: ["waitForEvent('download')", "suggestedFilename", "перевірити вміст"],
                refs: [R.downloads]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Таблиці",
                front: "Великі й віртуалізовані таблиці.",
                back: ["Рядок — за вмістом (`filter({ hasText })`), не `nth`. Колонка — індекс заголовка. Віртуалізація рендерить лише видиме: пошук/фільтр, прокрутка, кількість — через API чи лічильник."],
                keyPoints: ["рядок за вмістом", "індекс колонки", "віртуалізація"],
                refs: [R.filtering]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Час",
                front: "page.clock: основні методи.",
                back: ["`install({ time })` — до goto; `fastForward('15:00')` — перемотати; `setFixedTime(date)` — зупинити час. Для таймерів сесії, відліків, «вчора/сьогодні»."],
                keyPoints: ["install до goto", "fastForward", "setFixedTime"],
                refs: [R.clock]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Real-time",
                front: "Як тестувати real-time?",
                back: ["Тости — web-first assertion одразу після дії. WebSocket — `page.routeWebSocket`. Кілька користувачів — кілька contexts зі своїми `storageState` і унікальні дані."],
                keyPoints: ["тост одразу", "routeWebSocket", "кілька contexts"],
                refs: [R.ws, R.pages]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Shadow DOM",
                front: "Shadow DOM і canvas.",
                back: ["Локатори Playwright проходять відкритий shadow DOM автоматично (XPath — ні, закритий — не підтримується). Canvas не має DOM: дані через API, підписи чи скриншоти."],
                keyPoints: ["відкритий — автоматично", "XPath — ні", "canvas — без DOM"],
                refs: [R.shadow]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Дозволи",
                front: "Геолокація, дозволи, drag & drop, hover.",
                back: ["Context: `geolocation`, `permissions: ['geolocation']`. Перетягування — `dragTo`. Меню при наведенні — `hover()`. Гарячі клавіші — `keyboard.press('Control+K')`."],
                keyPoints: ["geolocation + permissions", "dragTo", "hover", "keyboard.press"],
                refs: [R.emulation, R.drag]
            }
        ]
    });
})();
