/**
 * Topic: visual comparisons in Playwright — toHaveScreenshot and baselines, why screenshots differ
 * between machines, stabilizing pages (animations, caret, masks, clock, mocked data, element
 * screenshots), diff thresholds, the baseline update process in CI/Docker, and when visual tests
 * (or ARIA snapshots instead) make sense.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        snapshots: { title: "Playwright: Visual comparisons", url: `${PW}/test-snapshots` },
        pageShot: { title: "Playwright: expect(page).toHaveScreenshot()", url: `${PW}/api/class-pageassertions#page-assertions-to-have-screenshot-1` },
        locatorShot: { title: "Playwright: expect(locator).toHaveScreenshot()", url: `${PW}/api/class-locatorassertions#locator-assertions-to-have-screenshot-1` },
        aria: { title: "Playwright: ARIA snapshots", url: `${PW}/aria-snapshots` },
        clock: { title: "Playwright: Clock", url: `${PW}/clock` },
        docker: { title: "Playwright: Docker", url: `${PW}/docker` },
        cli: { title: "Playwright: Command line (--update-snapshots)", url: `${PW}/test-cli` },
        expectConfig: { title: "Playwright: Test configuration (expect options)", url: `${PW}/test-configuration#expect-options` },
        htmlReport: { title: "Playwright: HTML reporter", url: `${PW}/test-reporters#html-reporter` },
        useOptions: { title: "Playwright: Test use options (viewport)", url: `${PW}/test-use-options` },
        mock: { title: "Playwright: Mock APIs", url: `${PW}/mock` },
        ghArtifacts: { title: "GitHub Docs: Storing workflow data as artifacts", url: "https://docs.github.com/en/actions/using-workflows/storing-workflow-data-as-artifacts" }
    };

    QS.registerTopic({
        id: "pw-visual",
        sources: [R.snapshots, R.pageShot, R.docker, R.aria],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Visual comparison — як гра «знайди відмінності», в яку грає машина: бере еталонний скриншот і новий та підсвічує різницю до пікселя.",
            qa: "так ловлять баги верстки, яких функціональні тести не бачать: з'їхала кнопка, зник відступ, змінився шрифт."
        },
        intro: [
            {
                title: "Як працює toHaveScreenshot",
                blocks: [
                    { list: [
                        "`await expect(page).toHaveScreenshot('home.png')` — знімає скриншот і порівнює з **еталоном** (baseline);",
                        "перед порівнянням чекає, поки два скриншоти поспіль збіжуться, — сторінка «заспокоїлася»;",
                        "**перший запуск** падає: еталону ще немає, Playwright записує поточний скриншот як еталон;",
                        "еталони лежать поруч із тестом у теці `*-snapshots` і **комітяться** в репозиторій;",
                        "у назві файлу є браузер і платформа: `home-chromium-linux.png` — еталон з Mac не підійде для Linux;",
                        "оновити еталони — `npx playwright test --update-snapshots` (`-u`)."
                    ] },
                    { code: "test('landing looks right', async ({ page }) => {\n  await page.goto('/');\n  await expect(page).toHaveScreenshot('landing.png');\n  await expect(page.getByTestId('pricing')).toHaveScreenshot('pricing.png');\n});" }
                ]
            },
            {
                title: "Чому скриншоти відрізняються",
                blocks: [
                    { simple: "Той самий текст на різних ОС — як той самий почерк різними ручками: літери ті самі, а товщина ліній трохи інша. Тому еталони прив'язують до ОС і браузера." },
                    { list: [
                        "**шрифти й рендеринг** різні на macOS, Windows і Linux, навіть у тому самому браузері;",
                        "**анімації**, курсор у полі, ховер;",
                        "**динамічні дані**: дати, час, лічильники, аватари, реклама, випадкові рекомендації;",
                        "**завантаження**: ліниві зображення, веб-шрифти, скелетони;",
                        "**розмір вікна** і масштаб пікселів;",
                        "звідси правило: еталони генерують і порівнюють в **одному середовищі** — зазвичай Docker-образ Playwright на CI."
                    ] }
                ]
            },
            {
                title: "Як стабілізувати",
                blocks: [
                    { list: [
                        "`animations: 'disabled'` і `caret: 'hide'` — у `toHaveScreenshot` уже за замовчуванням;",
                        "`mask: [locator]` — закрити динамічні ділянки кольоровим прямокутником;",
                        "`stylePath` — CSS, що ховає чи фіксує нестабільне лише для скриншотів;",
                        "`page.clock.setFixedTime(...)` — фіксована дата на сторінці;",
                        "моки даних (`page.route`) — ті самі дані щоразу;",
                        "скриншот **елемента** замість усієї сторінки — менше шуму;",
                        "фіксований `viewport` у config."
                    ] },
                    { code: "await page.clock.setFixedTime(new Date('2026-12-06T10:00:00'));\nawait page.goto('/orders/42');\nawait expect(page.getByTestId('summary')).toHaveScreenshot('summary.png', {\n  mask: [page.getByTestId('order-date'), page.getByTestId('avatar')],\n});" }
                ]
            },
            {
                title: "Пороги різниці",
                blocks: [
                    { simple: "Поріг — як допуск у кравця: ±2 мм — та сама сорочка. Завеликий допуск пропустить справжній дефект, нульовий — падатиме від кожної пилинки." },
                    { list: [
                        "`maxDiffPixels: 100` — допустима кількість різних пікселів;",
                        "`maxDiffPixelRatio: 0.01` — допустима частка (1%; для скриншота 1280 × 720 = 921 600 пікселів це до 9 216 різних);",
                        "`threshold: 0.2` (за замовчуванням) — наскільки має відрізнятися колір пікселя, щоб вважатися різним (0 — строго, 1 — будь-що);",
                        "спільні значення — у config: `expect: { toHaveScreenshot: { maxDiffPixels: 50 } }`;",
                        "великий поріг «лікує» flaky ціною сліпоти: зникла кнопка чи ціна вміщається в 30% різниці (для 1280 × 720 — понад 276 000 пікселів, тобто цілі блоки сторінки)."
                    ] }
                ]
            },
            {
                title: "Процес оновлення еталонів",
                blocks: [
                    { list: [
                        "тест упав — відкрити HTML-звіт: там **expected**, **actual** і **diff**;",
                        "з'ясувати: баг, очікувана зміна дизайну чи нестабільність;",
                        "очікувана зміна — оновити еталони **в тому самому середовищі**, що й CI (Docker-образ Playwright з тією ж версією);",
                        "переглянути кожен змінений еталон у PR, як код; не оновлювати все сліпо;",
                        "нестабільність — виправити причину (маска, мок, clock), а не піднімати поріг."
                    ] },
                    { code: "docker run --rm -v $(pwd):/work -w /work mcr.microsoft.com/playwright:v1.49.0-noble \\\n  npx playwright test tests/visual --update-snapshots" }
                ]
            },
            {
                title: "Коли варто, а коли ні",
                blocks: [
                    { list: [
                        "**варто**: дизайн-система й компоненти, ключові сторінки, верстка в кількох в'юпортах, графіки й canvas;",
                        "**не варто**: сторінки з даними, що постійно змінюються; заміна функціональних перевірок — скриншот не скаже, що кнопка працює;",
                        "**ARIA snapshot** (`toMatchAriaSnapshot`) — перевірка структури доступності (ролі, назви) без пікселів: стабільніший спосіб ловити «зникла кнопка» чи «змінився заголовок»;",
                        "візуальних тестів небагато, і на кожен є власник, що переглядає diff."
                    ] },
                    { code: "await expect(page.getByRole('navigation')).toMatchAriaSnapshot(`\n  - link \"Головна\"\n  - link \"Каталог\"\n  - link \"Кошик\"\n`);" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Еталони",
                question: "Що станеться при першому запуску тесту з `toHaveScreenshot`, коли еталону ще немає?",
                options: [
                    { text: "Тест пройде без порівняння", why: "Тест падає, щоб нове не проскочило непоміченим." },
                    { text: "Еталон завантажиться з сервера Playwright", why: "Такого сервера немає." },
                    { text: "Тест упаде, а поточний скриншот запишеться як еталон", why: "Так: наступний запуск уже порівнює." },
                    { text: "Тест зависне до таймауту", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Записаний еталон треба переглянути, перш ніж комітити: він стає «правдою»."],
                refs: [R.snapshots]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Середовище",
                scenario: "Візуальний тест проходить на Mac розробника, а на CI (Linux) падає: відрізняються краї тексту.",
                question: "Що робити?",
                options: [
                    { text: "Генерувати й порівнювати еталони в одному середовищі — Docker-образі Playwright, що й на CI", why: "Так: рендеринг шрифтів залежить від ОС." },
                    { text: "Підняти `threshold` до 0.9", why: "Тест осліпне до справжніх змін." },
                    { text: "Видалити тест", why: "Проблема в середовищі, а не в тесті." },
                    { text: "Запускати CI на macOS", why: "Можливо, але дорого; звичайне рішення — Docker." }
                ],
                answer: 0,
                explanation: ["Тому в назві еталона є платформа: `-linux`, `-darwin`, `-win32`."],
                refs: [R.docker, R.snapshots]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Стабілізація",
                question: "На сторінці замовлення показано поточну дату. Як не дати їй ламати скриншот?",
                options: [
                    { text: "Підняти `maxDiffPixelRatio`", why: "Приховає й інші зміни." },
                    { text: "Знімати скриншот лише по неділях", why: "Ні." },
                    { text: "Видалити дату з продукту", why: "Тест підлаштовується під продукт, а не навпаки." },
                    { text: "Замаскувати дату (`mask`) або зафіксувати час `page.clock.setFixedTime`", why: "Так: детермінований вигляд." }
                ],
                answer: 3,
                explanation: ["Маска — коли значення не важливе; clock — коли важливо, як дата відображається."],
                refs: [R.pageShot, R.clock]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Процес",
                question: "Дизайнер змінив кнопки, візуальні тести впали. Як правильно?",
                options: [
                    { text: "`--update-snapshots` для всіх тестів і коміт без перегляду", why: "Разом з очікуваними змінами пройдуть і баги." },
                    { text: "Переглянути diff у звіті, оновити лише очікувані еталони в CI-середовищі й переглянути їх у PR", why: "Так: кожна зміна еталона — свідома." },
                    { text: "Тимчасово вимкнути візуальні тести", why: "Втрачаємо захист у момент найбільших змін." },
                    { text: "Підняти поріг, щоб нові кнопки вміщалися", why: "Тест перестане бачити зміни кнопок." }
                ],
                answer: 1,
                explanation: ["Оновлення еталонів — як зміна коду: у PR, з рев'ю."],
                refs: [R.htmlReport, R.cli]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Стабілізація",
                question: "Що `toHaveScreenshot` за замовчуванням робить з CSS-анімаціями?",
                options: [
                    { text: "Нічого: анімації треба вимикати вручну", why: "Вимикає за замовчуванням." },
                    { text: "Чекає 10 секунд", why: "Не чекає фіксований час." },
                    { text: "Вимикає їх (`animations: 'disabled'`): скінченні — перемотує в кінець, нескінченні — скидає на початок", why: "Так." },
                    { text: "Робить кілька скриншотів і вибирає найкращий", why: "Ні; але він чекає двох однакових скриншотів поспіль." }
                ],
                answer: 2,
                explanation: ["JS-анімації (через requestAnimationFrame) цим не вимикаються — їх стабілізують окремо."],
                refs: [R.pageShot]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Пороги",
                question: "Чим `maxDiffPixels` відрізняється від `threshold`?",
                options: [
                    { text: "`maxDiffPixels` — скільки пікселів можуть відрізнятися; `threshold` — наскільки має відрізнятися колір пікселя, щоб вважатися різним", why: "Так: кількість vs чутливість." },
                    { text: "Це синоніми", why: "Різні параметри." },
                    { text: "`threshold` — у пікселях, `maxDiffPixels` — у відсотках", why: "Частка — `maxDiffPixelRatio`; threshold — від 0 до 1 для кольору." },
                    { text: "`threshold` вимикає порівняння", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Значення за замовчуванням: `threshold: 0.2`, різних пікселів — жодного."],
                refs: [R.pageShot]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Стабілізація",
                question: "Чому часто краще знімати скриншот елемента, а не всієї сторінки?",
                options: [
                    { text: "Елемент знімається швидше в 100 разів", why: "Справа не в швидкості." },
                    { text: "Скриншот сторінки заборонений", why: "Дозволений." },
                    { text: "Скриншоти сторінки не порівнюються", why: "Порівнюються." },
                    { text: "Менше шуму: зміни в шапці, банерах і сусідніх блоках не валять тест компонента", why: "Так: тест падає з причини, яку він перевіряє." }
                ],
                answer: 3,
                explanation: [{ code: "await expect(page.getByTestId('pricing-table')).toHaveScreenshot('pricing.png');" }],
                refs: [R.locatorShot]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Еталони",
                question: "Чому еталон називається `landing-chromium-linux.png`?",
                options: [
                    { text: "Так назвав розробник", why: "Суфікс додає Playwright." },
                    { text: "Еталони окремі для кожного проєкту (браузера) і платформи, бо рендеринг відрізняється", why: "Так." },
                    { text: "Тест запускається лише в Chromium", why: "Для інших проєктів будуть свої файли." },
                    { text: "Це назва Docker-образу", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Запуск на іншій платформі шукатиме інший файл — і впаде з «еталону немає»."],
                refs: [R.snapshots]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Стратегія",
                question: "Де візуальні тести найменш доречні?",
                options: [
                    { text: "Стрічка новин з контентом, що постійно змінюється, — як заміна функціональних перевірок", why: "Так: скриншоти постійно різні, а функціональність вони не перевіряють." },
                    { text: "Компоненти дизайн-системи", why: "Тут вони дуже доречні." },
                    { text: "Графіки на canvas", why: "Часто єдиний спосіб перевірити вигляд." },
                    { text: "Верстка в кількох в'юпортах", why: "Доречно." }
                ],
                answer: 0,
                explanation: ["Візуальні тести доповнюють, а не замінюють функціональні."],
                refs: [R.snapshots]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Основи",
                question: "Чим `await expect(page).toHaveScreenshot()` відрізняється від `await page.screenshot()`?",
                options: [
                    { text: "Нічим", why: "Одне — перевірка, інше — лише знімок." },
                    { text: "`screenshot()` порівнює з еталоном", why: "Він лише зберігає зображення." },
                    { text: "`toHaveScreenshot` — перевірка: чекає стабільного вигляду й порівнює з еталоном; `screenshot()` лише знімає", why: "Так: `screenshot()` ніколи не валить тест." },
                    { text: "`toHaveScreenshot` працює лише для елементів", why: "І для сторінок." }
                ],
                answer: 2,
                explanation: ["`page.screenshot()` корисний для звітів і дебагу, але це не перевірка."],
                refs: [R.pageShot]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Пороги",
                scenario: "Візуальний тест іноді падає. Хтось пропонує `maxDiffPixelRatio: 0.2`.",
                question: "Що не так з цим рішенням?",
                options: [
                    { text: "Нічого: 20% — нормальний поріг", why: "20% сторінки — це цілі блоки." },
                    { text: "Такої опції не існує", why: "Існує." },
                    { text: "Потрібно ще й `threshold: 1`", why: "Тоді тест не впаде ніколи." },
                    { text: "Тест перестане помічати зниклі кнопки й ціни; потрібно знайти причину нестабільності (дані, час, анімації)", why: "Так: поріг лікує симптом." }
                ],
                answer: 3,
                explanation: ["Подивись на diff кількох падінь: він покаже, яка саме ділянка «стрибає»."],
                refs: [R.pageShot]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "ARIA snapshot",
                question: "Що перевіряє `toMatchAriaSnapshot`?",
                options: [
                    { text: "Пікселі елемента з меншою точністю", why: "Пікселів там немає." },
                    { text: "Структуру доступності: ролі, назви й вкладеність елементів у вигляді YAML-подібного тексту", why: "Так: стабільний спосіб ловити структурні зміни." },
                    { text: "Контрастність кольорів", why: "Це завдання інструментів доступності, наприклад axe." },
                    { text: "Швидкість завантаження", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Хороше доповнення: не залежить від шрифтів і ОС, а «зникла кнопка» ловить так само."],
                refs: [R.aria]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Еталони",
                question: "Де мають зберігатися еталони скриншотів?",
                options: [
                    { text: "У репозиторії поруч із тестами (теки `*-snapshots`), разом зі змінами коду в PR", why: "Так: еталон — частина тесту." },
                    { text: "Лише на комп'ютері розробника", why: "CI і колеги їх не побачать." },
                    { text: "У `test-results`", why: "Це тимчасові результати прогону, їх не комітять." },
                    { text: "У `.gitignore`", why: "Тоді на CI еталонів не буде." }
                ],
                answer: 0,
                explanation: ["Для великих наборів зображень іноді використовують Git LFS."],
                refs: [R.snapshots]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Стабілізація",
                question: "Скриншот іноді знімається до завантаження зображень товарів. Що робити?",
                options: [
                    { text: "`waitForTimeout(5000)` перед скриншотом", why: "Повільно й без гарантії." },
                    { text: "Підняти поріг", why: "Зображення займають великі ділянки." },
                    { text: "Знімати без зображень, видаливши їх з продукту", why: "Ні." },
                    { text: "Дочекатися стану (зображення завантажені, скелетон зник) або замокати зображення локальними файлами", why: "Так: детерміновані дані й явна умова готовності." }
                ],
                answer: 3,
                explanation: [{ code: "await expect(page.getByTestId('skeleton')).toHaveCount(0);\nawait expect(page.getByTestId('catalog')).toHaveScreenshot('catalog.png');" }],
                refs: [R.mock, R.pageShot]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Основи", lang: "ts",
                context: "Порівняй сторінку з еталоном.",
                task: "Допиши matcher.",
                code: "await expect(page).{{blank}}('landing.png');",
                accept: ["toHaveScreenshot"],
                hint: "toHave…",
                explanation: ["Перевірка зі стабілізацією й порівнянням з еталоном."],
                refs: [R.pageShot]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Процес", lang: "bash",
                context: "Перезапиши еталони поточними скриншотами.",
                task: "Допиши прапорець.",
                code: "npx playwright test tests/visual --{{blank}}",
                accept: ["update-snapshots"],
                hint: "update-…",
                explanation: ["Коротко — `-u`. Запускай у тому самому середовищі, що й CI."],
                refs: [R.cli]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Стабілізація", lang: "ts",
                context: "Закрий годинник на сторінці прямокутником.",
                task: "Допиши опцію.",
                code: "await expect(page).toHaveScreenshot({ {{blank}}: [page.getByTestId('clock')] });",
                accept: ["mask"],
                hint: "Маска.",
                explanation: ["Колір маски — `maskColor`."],
                refs: [R.pageShot]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Пороги", lang: "ts",
                context: "Дозволь до 100 різних пікселів.",
                task: "Допиши опцію.",
                code: "await expect(card).toHaveScreenshot({ {{blank}}: 100 });",
                accept: ["maxDiffPixels"],
                hint: "maxDiff…",
                explanation: ["Частка замість кількості — `maxDiffPixelRatio`."],
                refs: [R.pageShot]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Основи", lang: "ts",
                context: "Зніми всю сторінку з прокруткою, а не лише видиму частину.",
                task: "Допиши опцію.",
                code: "await expect(page).toHaveScreenshot({ {{blank}}: true });",
                accept: ["fullPage"],
                hint: "Повна сторінка.",
                explanation: ["Чим більша ділянка — тим більше шансів на шум."],
                refs: [R.pageShot]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Стабілізація", lang: "ts",
                context: "Явно вимкни анімації (так і за замовчуванням).",
                task: "Допиши значення.",
                code: "await expect(page).toHaveScreenshot({ animations: '{{blank}}' });",
                accept: ["disabled"],
                mistakes: [{ match: "^allow$", example: "allow", say: "`allow` залишає анімації — джерело нестабільності." }],
                hint: "Вимкнено.",
                explanation: ["Скінченні анімації перемотуються, нескінченні — скидаються."],
                refs: [R.pageShot]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Стабілізація", lang: "ts",
                context: "Сховай курсор у текстовому полі (так і за замовчуванням).",
                task: "Допиши значення.",
                code: "await expect(form).toHaveScreenshot({ caret: '{{blank}}' });",
                accept: ["hide"],
                hint: "Сховати.",
                explanation: ["Мерехтливий курсор — класичне джерело різниці."],
                refs: [R.pageShot]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Стабілізація", lang: "ts",
                context: "Зафіксуй час сторінки на конкретному моменті.",
                task: "Допиши метод clock.",
                code: "await page.clock.{{blank}}(new Date('2026-12-06T10:00:00'));",
                accept: ["setFixedTime"],
                hint: "set…Time",
                explanation: ["Дата й час на сторінці будуть однакові в кожному прогоні."],
                refs: [R.clock]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Пороги", lang: "ts",
                context: "Спільний поріг для всіх скриншотів у config: не більше 1% різних пікселів.",
                task: "Допиши опцію.",
                code: "export default { expect: { toHaveScreenshot: { {{blank}}: 0.01 } } };",
                accept: ["maxDiffPixelRatio"],
                mistakes: [{ match: "^threshold$", example: "threshold", say: "`threshold` — чутливість до кольору, а не частка пікселів." }],
                hint: "Частка різних пікселів.",
                explanation: ["Окремі тести можуть перевизначити поріг."],
                refs: [R.expectConfig]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Еталони", lang: "text",
                context: "Еталони лежать поруч із тестом у теці з назвою `<файл тесту>-…`.",
                task: "Чим закінчується назва теки?",
                accept: ["-snapshots", "snapshots"],
                hint: "Знімки.",
                explanation: ["Наприклад, `home.spec.ts-snapshots/`."],
                refs: [R.snapshots]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "ARIA snapshot", lang: "ts",
                context: "Перевір структуру навігації без пікселів.",
                task: "Допиши matcher.",
                code: "await expect(page.getByRole('navigation')).{{blank}}(`\n  - link \"Головна\"\n  - link \"Кошик\"\n`);",
                accept: ["toMatchAriaSnapshot"],
                hint: "toMatchAria…",
                explanation: ["Ролі й назви, без залежності від шрифтів і ОС."],
                refs: [R.aria]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Стабілізація", lang: "ts",
                context: "Підключи CSS, що ховає нестабільні елементи лише під час скриншота.",
                task: "Допиши опцію.",
                code: "await expect(page).toHaveScreenshot({ {{blank}}: 'tests/screenshot.css' });",
                accept: ["stylePath"],
                hint: "Шлях до стилів.",
                explanation: ["Наприклад, `.ads, .chat-widget { visibility: hidden; }`."],
                refs: [R.pageShot]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "advanced", category: "Пороги", lang: "ts",
                context: "Тест перестав падати, навіть коли зникла ціна. Хтось «полагодив» flaky через дату.",
                code: [
                    "test('order summary looks right', async ({ page }) => {",
                    "  await page.goto('/orders/42');",
                    "  await expect(page.getByTestId('summary')).toHaveScreenshot('summary.png', {",
                    "    maxDiffPixelRatio: 0.3,",
                    "  });",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "    mask: [page.getByTestId('order-date')],",
                notes: { 2: "Конкретне замовлення — стабільні дані.", 3: "Скриншот елемента, а не сторінки, — добре." },
                hint: "Як 30% різниці впливають на помітність змін?",
                explanation: ["Поріг 30% ховає будь-що. Нестабільну дату треба замаскувати (або зафіксувати clock), а поріг лишити суворим."],
                refs: [R.pageShot]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Основи", lang: "ts",
                context: "Тест ніколи не падає, навіть коли верстка зламана.",
                code: [
                    "test('dashboard matches design', async ({ page }) => {",
                    "  await page.goto('/dashboard');",
                    "  await expect(page.getByRole('heading', { name: 'Панель' })).toBeVisible();",
                    "  await page.screenshot({ path: 'dashboard.png' });",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await expect(page).toHaveScreenshot('dashboard.png');",
                notes: { 2: "Перехід на сторінку.", 3: "Чекаємо, поки сторінка готова, — добре." },
                hint: "Що з чим порівнюється?",
                explanation: ["`page.screenshot()` лише зберігає файл. Порівняння з еталоном робить `toHaveScreenshot`."],
                refs: [R.pageShot]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "CI", lang: "yaml",
                context: "Візуальні тести на CI ніколи не падають, а зламана верстка доходить до релізу.",
                code: [
                    "name: visual",
                    "on: [pull_request]",
                    "jobs:",
                    "  visual:",
                    "    runs-on: ubuntu-latest",
                    "    container: mcr.microsoft.com/playwright:v1.49.0-noble",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx playwright test tests/visual --update-snapshots"
                ].join("\n"),
                bug: 10,
                fix: "      - run: npx playwright test tests/visual",
                notes: { 6: "Docker-образ Playwright — те саме середовище для еталонів.", 8: "Код репозиторію.", 9: "Залежності." },
                hint: "Що робить `--update-snapshots`?",
                explanation: ["На CI еталони перезаписуються поточними скриншотами — порівнювати ні з чим."],
                refs: [R.cli, R.docker]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "Процес", lang: "text",
                context: "Домовленості команди про візуальні тести. Один пункт гарантує вічні падіння на CI.",
                code: [
                    "Процес оновлення еталонів скриншотів:",
                    "- тест упав — відкриваємо HTML-звіт і дивимося diff;",
                    "- кожен змінений еталон перевіряє людина: зміна очікувана?",
                    "- якщо тест падає на CI, а локально ні, — оновлюємо еталони локально на Mac;",
                    "- еталони комітяться разом зі зміною коду в одному PR."
                ].join("\n"),
                bug: 4,
                fix: "- еталони генеруємо в тому самому середовищі, що й CI (Docker-образ Playwright);",
                notes: { 2: "Звіт показує expected, actual і diff.", 3: "Свідоме оновлення.", 5: "Еталони — частина зміни." },
                hint: "Чи збігається рендеринг Mac і Linux?",
                explanation: ["Еталон з Mac (`-darwin`) не підходить для Linux на CI, а шрифти рендеряться інакше."],
                refs: [R.docker]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Стабілізація", lang: "ts",
                prompt: "Напиши візуальний тест головної сторінки.",
                code: [
                    "test('home page', async ({ page }) => {",
                    "  await page.goto('https://example.com');",
                    "  await page.waitForTimeout(3000);",
                    "  await expect(page).toHaveScreenshot({ fullPage: true, maxDiffPixelRatio: 0.5 });",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`waitForTimeout` зайвий: `toHaveScreenshot` сам чекає стабільного вигляду", real: true, why: "Якщо чогось бракує — чекати конкретного стану." },
                    { text: "`maxDiffPixelRatio: 0.5` — половина сторінки може змінитися непомітно", real: true, why: "Поріг близько нуля + маски для динамічного." },
                    { text: "Уся сторінка з банерами й динамічним контентом без масок", real: true, why: "Маски або скриншоти окремих блоків." },
                    { text: "`toHaveScreenshot` вимагає назву файлу", real: false, why: "Назва необов'язкова — Playwright згенерує її з назви тесту." }
                ],
                explanation: ["Хороший візуальний тест — суворий поріг і стабілізований вміст."],
                refs: [R.pageShot]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Пороги", lang: "ts",
                prompt: "Налаштуй config для візуальних тестів.",
                code: [
                    "export default defineConfig({",
                    "  expect: { toHaveScreenshot: { threshold: 0.9 } },",
                    "  use: { viewport: null },",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`threshold: 0.9` — майже будь-яка зміна кольору ігнорується", real: true, why: "Значення за замовчуванням 0.2 зазвичай підходить." },
                    { text: "`viewport: null` — розмір залежить від вікна машини, скриншоти будуть різні", real: true, why: "Фіксований viewport, наприклад 1280×720." },
                    { text: "Опція `expect` не може бути в config", real: false, why: "Може: це спільні налаштування assertions." },
                    { text: "`defineConfig` не можна використовувати з візуальними тестами", real: false, why: "Можна." }
                ],
                explanation: ["Налаштування мають зменшувати шум, а не сліпити тести."],
                refs: [R.expectConfig, R.useOptions]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Процес", lang: "bash",
                prompt: "Візуальні тести впали після оновлення дизайну. Як полагодити?",
                code: [
                    "npx playwright test --update-snapshots",
                    "git add .",
                    "git commit -m \"fix visual tests\""
                ].join("\n"),
                issues: [
                    { text: "Оновлено всі еталони без перегляду diff — справжні баги теж стануть «еталоном»", real: true, why: "Спершу звіт, оновлювати лише очікувані зміни." },
                    { text: "Еталони згенеровано на локальній ОС, а не в середовищі CI", real: true, why: "Docker-образ Playwright тієї самої версії." },
                    { text: "`git add .` додасть зайве: `test-results`, звіти", real: true, why: "Додавати лише теки `*-snapshots` (і перевірити `.gitignore`)." },
                    { text: "Прапорця `--update-snapshots` не існує", real: false, why: "Існує, коротко — `-u`." }
                ],
                explanation: ["Оновлення еталонів — зміна «правди», тож потребує того ж рев'ю, що й код."],
                refs: [R.cli, R.docker]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Стабілізація", lang: "ts",
                prompt: "Візуальний тест картки профілю з динамічними даними.",
                code: [
                    "await page.goto('/profile');",
                    "await expect(page.getByTestId('profile-card')).toHaveScreenshot('profile.png', {",
                    "  mask: [page.locator('.avatar'), page.locator('.last-login')],",
                    "  animations: 'allow',",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "`animations: 'allow'` повертає анімації — джерело нестабільності", real: true, why: "Прибрати: за замовчуванням `disabled`." },
                    { text: "Маски за CSS-класами крихкі: перейменування класу — і динамічне знову в кадрі", real: true, why: "`getByTestId` чи ролі." },
                    { text: "`mask` не приймає кілька локаторів", real: false, why: "Приймає масив." },
                    { text: "Скриншот окремого елемента зробити не можна", real: false, why: "Можна: `expect(locator).toHaveScreenshot()`." }
                ],
                explanation: ["Маски — правильний підхід; важливо, щоб локатори масок були стабільними."],
                refs: [R.locatorShot]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "CI", lang: "yaml",
                prompt: "Налаштуй CI для візуальних тестів (еталони згенеровано в Docker на Linux).",
                code: [
                    "name: visual",
                    "on: [push]",
                    "jobs:",
                    "  visual:",
                    "    runs-on: macos-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx playwright install --with-deps",
                    "      - run: npx playwright test tests/visual"
                ].join("\n"),
                issues: [
                    { text: "macOS-раннер шукатиме еталони `-darwin`, а їх згенеровано для Linux — усі тести впадуть", real: true, why: "Той самий Docker-образ: `container: mcr.microsoft.com/playwright:...`." },
                    { text: "Звіт з diff не зберігається як артефакт", real: true, why: "`actions/upload-artifact` з `if: always()` — інакше падіння не роздивитися." },
                    { text: "Тригер `on: [push]` — синтаксична помилка", real: false, why: "Валідний синтаксис." },
                    { text: "`npx playwright install` не можна запускати на CI", real: false, why: "Можна; у Docker-образі браузери вже є." }
                ],
                explanation: ["Середовище CI має збігатися із середовищем, де створені еталони."],
                refs: [R.docker, R.ghArtifacts]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Процес",
                task: "Розстав кроки додавання нового візуального тесту.",
                steps: [
                    "стабілізувати сторінку: дані, час, маски динамічного",
                    "запустити тест у Docker-образі CI — він створить еталон",
                    "переглянути еталон очима",
                    "закомітити тест разом з еталоном",
                    "далі тест порівнює кожен прогін з еталоном"
                ],
                hint: "Стабілізувати → створити → перевірити → закомітити → порівнювати.",
                explanation: ["Еталон, який ніхто не переглянув, може зафіксувати баг як норму."],
                refs: [R.snapshots, R.docker]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Процес",
                task: "Розстав кроки, коли візуальний тест упав.",
                steps: [
                    "відкрити HTML-звіт",
                    "порівняти expected, actual і diff",
                    "з'ясувати причину: баг, очікувана зміна чи нестабільність",
                    "виправити баг, оновити еталон у CI-середовищі або стабілізувати тест",
                    "переглянути зміни в PR і перезапустити"
                ],
                hint: "Звіт → diff → причина → дія → рев'ю.",
                explanation: ["Поріг піднімають в останню чергу і з поясненням чому."],
                refs: [R.htmlReport]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Основи",
                front: "Як працює toHaveScreenshot?",
                back: ["Чекає стабільного вигляду (два однакові скриншоти поспіль), порівнює з еталоном. Перший запуск падає й записує еталон. Оновлення — `--update-snapshots`."],
                keyPoints: ["стабільний вигляд", "еталон", "перший запуск падає", "-u"],
                refs: [R.pageShot]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Еталони",
                front: "Де еталони і чому в назві платформа?",
                back: ["У теці `<test>-snapshots` поруч із тестом, у репозиторії. Назва `name-<project>-<platform>.png`: рендеринг відрізняється між браузерами й ОС."],
                keyPoints: ["*-snapshots", "у репозиторії", "проєкт і платформа"],
                refs: [R.snapshots]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Середовище",
                front: "Чому візуальні тести падають на CI, а локально — ні?",
                back: ["Різні ОС і шрифти, розмір вікна, дані. Рішення — генерувати й порівнювати еталони в одному Docker-образі Playwright однієї версії."],
                keyPoints: ["шрифти ОС", "одне середовище", "Docker"],
                refs: [R.docker]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Стабілізація",
                front: "Способи стабілізації скриншотів.",
                back: ["`animations: 'disabled'` і `caret: 'hide'` (за замовчуванням), `mask`, `stylePath`, `page.clock`, моки даних, скриншот елемента, фіксований viewport."],
                keyPoints: ["mask", "clock", "моки", "елемент", "viewport"],
                refs: [R.pageShot, R.clock]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Пороги",
                front: "maxDiffPixels, maxDiffPixelRatio, threshold.",
                back: ["Кількість різних пікселів; частка різних пікселів; чутливість до різниці кольору (0–1, за замовчуванням 0.2). Великі пороги ховають справжні зміни."],
                keyPoints: ["кількість", "частка", "чутливість кольору", "не роздувати"],
                refs: [R.pageShot]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Процес",
                front: "Як оновлювати еталони?",
                back: ["Переглянути diff у HTML-звіті → оновити лише очікувані зміни в CI-середовищі → переглянути змінені PNG у PR. Ніколи не `-u` на CI."],
                keyPoints: ["diff у звіті", "CI-середовище", "рев'ю в PR", "не -u на CI"],
                refs: [R.htmlReport, R.cli]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Основи",
                front: "toHaveScreenshot vs page.screenshot.",
                back: ["Перше — перевірка з очікуванням і порівнянням з еталоном. Друге — лише знімок для звіту чи дебагу, ніколи не валить тест."],
                keyPoints: ["перевірка", "лише знімок"],
                refs: [R.pageShot]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "ARIA snapshot",
                front: "Що таке ARIA snapshot і коли він кращий?",
                back: ["`toMatchAriaSnapshot` порівнює дерево доступності (ролі, назви) у текстовому вигляді. Стабільний між ОС, ловить структурні зміни; не бачить кольорів і верстки."],
                keyPoints: ["ролі й назви", "без пікселів", "стабільний"],
                refs: [R.aria]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Стратегія",
                front: "Коли візуальні тести доречні?",
                back: ["Дизайн-система, ключові сторінки, кілька в'юпортів, canvas. Не для контенту, що постійно змінюється, і не замість функціональних перевірок."],
                keyPoints: ["компоненти", "ключові сторінки", "не замість функціональних"],
                refs: [R.snapshots]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "CI",
                front: "Візуальні тести на CI: чекліст.",
                back: ["Той самий Docker-образ, що для еталонів; без `--update-snapshots`; HTML-звіт з diff як артефакт (`if: always()`); фіксований viewport."],
                keyPoints: ["той самий образ", "без -u", "артефакт звіту"],
                refs: [R.docker, R.ghArtifacts]
            }
        ]
    });
})();
