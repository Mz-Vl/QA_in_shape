/**
 * Topic: mobile QA basics — app types, iOS vs Android, emulators / simulators / real devices and the device
 * matrix, mobile-specific checks (interruptions, lifecycle, permissions, network, updates, deep links),
 * logs and tools (adb, logcat, proxy and SSL pinning), the mobile bug report, automation options
 * (Appium, Maestro, Espresso, XCUITest; what Playwright device emulation is and is not),
 * store releases (TestFlight, staged rollout, old app versions in the wild).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const AND = "https://developer.android.com";
    const R = {
        adb: { title: "Android Developers: Android Debug Bridge (adb)", url: `${AND}/tools/adb` },
        logcat: { title: "Android Developers: Logcat command-line tool", url: `${AND}/tools/logcat` },
        emulator: { title: "Android Developers: Run apps on the Android Emulator", url: `${AND}/studio/run/emulator` },
        lifecycle: { title: "Android Developers: The activity lifecycle", url: `${AND}/guide/components/activities/activity-lifecycle` },
        permissions: { title: "Android Developers: Request runtime permissions", url: `${AND}/training/permissions/requesting` },
        netConfig: { title: "Android Developers: Network security configuration", url: `${AND}/privacy-and-security/security-config` },
        bundle: { title: "Android Developers: About Android App Bundles", url: `${AND}/guide/app-bundle` },
        appLinks: { title: "Android Developers: Handling Android App Links", url: `${AND}/training/app-links` },
        espresso: { title: "Android Developers: Espresso", url: `${AND}/training/testing/espresso` },
        simulator: { title: "Apple: Running your app in Simulator or on a device", url: "https://developer.apple.com/documentation/xcode/running-your-app-in-simulator-or-on-a-device" },
        testflight: { title: "Apple: TestFlight", url: "https://developer.apple.com/testflight/" },
        xcuitest: { title: "Apple: User interface tests (XCTest)", url: "https://developer.apple.com/documentation/xctest/user_interface_tests" },
        phased: { title: "App Store Connect: Release a version update in phases", url: "https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases" },
        staged: { title: "Google Play Console: Release app updates with staged rollouts", url: "https://support.google.com/googleplay/android-developer/answer/6346149" },
        appium: { title: "Appium documentation", url: "https://appium.io/docs/en/latest/" },
        uia2: { title: "Appium UiAutomator2 driver", url: "https://github.com/appium/appium-uiautomator2-driver" },
        maestro: { title: "Maestro documentation", url: "https://docs.maestro.dev/" },
        pwEmulation: { title: "Playwright: Emulation", url: "https://playwright.dev/docs/emulation" }
    };

    QS.registerTopic({
        id: "mobile-basics",
        sources: [R.adb, R.simulator, R.appium, R.maestro],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Мобільний застосунок живе не в стерильному браузері, а в кишені: дзвінки, слабкий зв'язок, низький заряд, тисячі моделей екранів. Тестувати мобайл — як перевіряти парасольку не в магазині, а під справжньою зливою з вітром.",
            qa: "більшість мобільних багів спричиняє «життя навколо»: переривання, мережа, оновлення ОС. На ідеальному емуляторі їх не видно."
        },
        intro: [
            {
                title: "Мобайл: що тестуємо",
                blocks: [
                    { list: [
                        "**native** — застосунок під конкретну платформу (Swift / Kotlin), повний доступ до пристрою;",
                        "**cross-platform** (React Native, Flutter) — один код, нативний застосунок на обох платформах;",
                        "**hybrid** — веб-сторінки всередині нативної оболонки (WebView);",
                        "**mobile web / PWA** — сайт у мобільному браузері; PWA можна «встановити» на екран."
                    ] },
                    { list: [
                        "**Android** — фрагментація: сотні моделей, версії ОС, оболонки виробників (Samsung One UI, Xiaomi HyperOS), різні екрани;",
                        "**iOS** — менше пристроїв, користувачі швидше оновлюються, але суворіше рев'ю в App Store;",
                        "збірки: Android — `.apk` (встановити напряму) і `.aab` (App Bundle для Google Play); iOS — `.ipa`;",
                        "бета-розповсюдження: TestFlight (iOS), внутрішнє тестування Google Play, Firebase App Distribution."
                    ] }
                ]
            },
            {
                title: "Пристрої: емулятор, симулятор, реальний",
                blocks: [
                    { simple: "Емулятор — як тренажер для пілота: дуже схоже й зручно, але справжній літак (реальний пристрій) поводиться трохи інакше: батарея, камера, сенсори." },
                    { list: [
                        "**Android emulator** — віртуальний пристрій зі справжнім образом Android;",
                        "**iOS simulator** — застосунок, зібраний під Mac, у середовищі, що імітує iPhone: не емулює залізо;",
                        "**реальний пристрій** — справжня продуктивність, батарея, камера, біометрія, мобільна мережа, оболонка виробника."
                    ] },
                    "Емулятори й симулятори — швидко і дешево для більшості функціональних перевірок і автотестів. Реальні пристрої — для продуктивності, заліза, push-сповіщень, переривань і фінальної перевірки релізу.",
                    "**Матриця пристроїв** — з аналітики користувачів: топ моделей і версій ОС, мінімальна підтримувана версія, найменший і найбільший екран, обидві платформи. Решту — у хмарних фермах (BrowserStack, Sauce Labs, Firebase Test Lab, AWS Device Farm)."
                ]
            },
            {
                title: "Мобільна специфіка",
                blocks: [
                    { simple: "Переривання — як дзвінок у двері посеред готування: застосунок має «відкласти ніж», а після повернення продовжити з того самого місця, а не починати страву спочатку." },
                    { list: [
                        "**переривання** — дзвінок, push, SMS, будильник, низький заряд, блокування екрана: після повернення стан і дані збережені, без крашу;",
                        "**lifecycle** — згорнути й розгорнути; система може вбити процес у фоні (Android: «Don't keep activities» у Developer options) — стан має відновитися;",
                        "**орієнтація** — поворот екрана посеред дії (на Android перестворює екран);",
                        "**дозволи** — дозволити, заборонити, «лише цього разу», відкликати в налаштуваннях: застосунок пояснює й пропонує альтернативу, а не падає;",
                        "**мережа** — офлайн, повільна мережа, перемикання Wi-Fi ↔ мобільна, режим польоту посеред запиту;",
                        "**оновлення** — з попередньої версії поверх старої з даними (міграція), примусове оновлення;",
                        "**deep links** — застосунок встановлено / ні, користувач залогінений / ні, невалідні параметри;",
                        "**доступність і налаштування** — великий шрифт, темна тема, VoiceOver і TalkBack, мова й регіон."
                    ] }
                ]
            },
            {
                title: "Логи, трафік, баг-репорт",
                blocks: [
                    { code: "adb devices                      # connected devices and emulators\nadb install -r app-debug.apk     # install or update over the old version\nadb logcat                       # device log stream (crashes: FATAL EXCEPTION)\nadb shell screenrecord /sdcard/bug.mp4\nadb shell screencap /sdcard/bug.png\nadb pull /sdcard/bug.mp4" },
                    { list: [
                        "iOS: логи — Console на Mac або Xcode; краші — у Crashlytics чи Xcode Organizer;",
                        "трафік — Charles / Proxyman: проксі у Wi-Fi телефона + сертифікат проксі;",
                        "Android 7+ за замовчуванням не довіряє сертифікатам, встановленим користувачем: для перехоплення потрібна debug-збірка з network security config. **SSL pinning** — застосунок приймає лише свій сертифікат; у тестовій збірці його вимикають."
                    ] },
                    "**Мобільний баг-репорт**: модель пристрою, версія ОС, версія застосунку **і номер збірки**, середовище, мережа, кроки, факт і очікування, відео, лог (logcat чи краш з Crashlytics)."
                ]
            },
            {
                title: "Автоматизація",
                blocks: [
                    { list: [
                        "**Appium** — WebDriver-протокол для мобайлу; драйвери UiAutomator2 (Android) і XCUITest (iOS); пишуть на JS/TS (WebdriverIO), Java, Python; Appium Inspector — дерево елементів;",
                        "**Maestro** — flow у YAML, вбудовані очікування, швидкий старт; підходить для smoke і ключових сценаріїв;",
                        "**Espresso** (Android) і **XCUITest** (iOS) — нативні фреймворки платформ: швидкі, стабільні, але окремо під кожну платформу й у коді застосунку;",
                        "**Detox** — для React Native."
                    ] },
                    "Локатори: найкраще **accessibility id** (`~login-button` у WebdriverIO) або resource-id; довгі XPath за структурою — крихкі й повільні; текст змінюється з перекладом.",
                    { code: "// Playwright: mobile WEB in an emulated viewport, not a native app\ntest.use({ ...devices['iPhone 15'] });  // viewport, userAgent, touch, deviceScaleFactor" },
                    "Емуляція Playwright перевіряє адаптивну верстку й тач у десктопному рушії. Нативний застосунок, push-сповіщення і справжній Safari на iPhone вона не замінює."
                ]
            },
            {
                title: "Релізи в магазинах",
                blocks: [
                    { list: [
                        "встановлений застосунок **не відкотити**: користувачі оновлюються днями й тижнями, а деякі — ніколи;",
                        "тому бекенд мусить підтримувати старі версії застосунку (зворотна сумісність API), а для критичних випадків є примусове оновлення (force update) і мінімальна підтримувана версія;",
                        "**staged rollout** у Google Play (відсоток користувачів) і **phased release** в App Store (7 днів) — щоб проблема зачепила не всіх;",
                        "App Store review може відхилити збірку — закладай час у план релізу;",
                        "remote config і feature flags дозволяють вимкнути фічу без нової збірки."
                    ] },
                    "Що це означає для QA: тестувати нову збірку проти **поточного** бекенду і **стару** збірку проти **нового** бекенду."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Емулятор і симулятор",
                question: "Чим Android emulator відрізняється від iOS simulator?",
                options: [
                    { text: "Нічим: обидва емулюють залізо", why: "iOS simulator не емулює залізо iPhone." },
                    { text: "Emulator запускає справжній образ Android на віртуальному пристрої; simulator запускає застосунок, зібраний під Mac, в імітованому середовищі iOS", why: "Так: тому деяка поведінка на симуляторі відрізняється від iPhone." },
                    { text: "Simulator точніший за реальний пристрій", why: "Жоден віртуальний пристрій не точніший за реальний." },
                    { text: "Emulator працює лише в хмарі", why: "Він запускається локально з Android Studio." }
                ],
                answer: 1,
                explanation: ["Практичний наслідок: продуктивність, камеру, біометрію, push і батарею перевіряють на реальних пристроях."],
                refs: [R.emulator, R.simulator]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Реальні пристрої",
                question: "Що з цього найкраще перевіряти саме на реальному пристрої?",
                options: [
                    { text: "Валідацію полів форми реєстрації", why: "Логіку форм добре перевіряти на емуляторі чи симуляторі." },
                    { text: "Тексти й переклади екранів", why: "Тексти однакові на віртуальному й реальному пристрої." },
                    { text: "Навігацію між екранами", why: "Працює однаково на емуляторі." },
                    { text: "Продуктивність, споживання батареї, камеру, поведінку на справжній мобільній мережі", why: "Так: це залежить від заліза й реального оточення." }
                ],
                answer: 3,
                explanation: ["Розумний розподіл: функціональне й автотести — на емуляторах, залізо й фінальна перевірка релізу — на реальних пристроях або в хмарній фермі."],
                refs: [R.emulator]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Playwright і мобайл",
                question: "Що перевіряє тест Playwright з `test.use({ ...devices['iPhone 15'] })`?",
                options: [
                    { text: "Мобільну веб-версію сайту в емульованому viewport, userAgent і тачі — у десктопному рушії браузера", why: "Так: це про адаптивний веб, а не про застосунок." },
                    { text: "Нативний iOS-застосунок на симуляторі", why: "Playwright не автоматизує нативні застосунки." },
                    { text: "Сайт у справжньому Safari на iPhone", why: "Це збірка WebKit на десктопі, а не Safari на iOS." },
                    { text: "Push-сповіщення на iPhone", why: "Push — функція ОС, а не сторінки." }
                ],
                answer: 0,
                explanation: ["Для нативних застосунків — Appium, Maestro, XCUITest, Espresso."],
                refs: [R.pwEmulation]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Переривання",
                scenario: "Користувач заповнює довгу форму замовлення, і тут вхідний дзвінок. Після розмови він повертається в застосунок.",
                question: "Що головне перевірити?",
                options: [
                    { text: "Що дзвінок чути", why: "Це перевірка ОС, а не застосунку." },
                    { text: "Що застосунок закрився, щоб не заважати", why: "Закриття з втратою даних — якраз баг." },
                    { text: "Що введені дані й стан екрана збереглися, застосунок не впав, таймери (наприклад, оплати) поводяться коректно", why: "Так: переривання не має коштувати користувачу роботи." },
                    { text: "Що форма очистилась для безпеки", why: "Зазвичай це втрата даних; виняток — чутливі поля на кшталт CVV, і це має бути свідомою вимогою." }
                ],
                answer: 2,
                explanation: ["Те саме для push, будильника, блокування екрана, низького заряду, перемикання застосунків."],
                refs: [R.lifecycle]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Lifecycle",
                question: "Навіщо в Developer options Android вмикають «Don't keep activities»?",
                options: [
                    { text: "Щоб пришвидшити пристрій", why: "Мета не в продуктивності." },
                    { text: "Щоб вимкнути анімації", why: "Анімації вимикаються іншими налаштуваннями." },
                    { text: "Щоб імітувати знищення екрана системою у фоні й перевірити, що стан відновлюється після повернення", why: "Так: на слабких пристроях система так і робить, і баги «все зникло після повернення» ловляться цим способом." },
                    { text: "Щоб заборонити застосунку працювати у фоні назавжди", why: "Це не про фонову роботу як таку." }
                ],
                answer: 2,
                explanation: ["Ще одна перевірка: поворот екрана посеред дії — він теж перестворює екран на Android."],
                refs: [R.lifecycle]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Дозволи",
                scenario: "Користувач заборонив доступ до камери, а потім натиснув «Сканувати QR».",
                question: "Яка поведінка правильна?",
                options: [
                    { text: "Пояснити, навіщо потрібна камера, і запропонувати альтернативу (ввести код вручну) або перехід у налаштування", why: "Так: користувач має шлях уперед." },
                    { text: "Показати порожній чорний екран", why: "Користувач не зрозуміє, що сталося." },
                    { text: "Закрити застосунок", why: "Краш через відмову в дозволі — баг." },
                    { text: "Питати дозвіл у нескінченному циклі", why: "Після повторної відмови система перестає показувати запит, а цикл дратує." }
                ],
                answer: 0,
                explanation: ["Сценарії: дозволити, заборонити, «лише цього разу», відкликати в налаштуваннях посеред роботи."],
                refs: [R.permissions]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Оновлення",
                scenario: "Нова версія застосунку змінює структуру локальної бази даних (кошик, налаштування).",
                question: "Що обов'язково перевірити, крім чистого встановлення?",
                options: [
                    { text: "Лише чисте встановлення: так тестувати простіше", why: "Більшість користувачів оновлюються, а не встановлюють заново." },
                    { text: "Видалення застосунку", why: "Корисно, але головний ризик не тут." },
                    { text: "Що іконка змінилася", why: "Не пов'язано з міграцією даних." },
                    { text: "Оновлення з попередньої (і найстарішої підтримуваної) версії поверх старої з наявними даними", why: "Так: міграція даних — класичне місце крашів після релізу." }
                ],
                answer: 3,
                explanation: ["На Android: `adb install -r` нової збірки поверх старої. Видалення перед установкою перетворює тест на чисте встановлення."],
                refs: [R.adb]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Релізи",
                question: "Чому зміну API бекенду для мобільного застосунку треба робити обережніше, ніж для сайту?",
                options: [
                    { text: "Мобільні застосунки не використовують API", why: "Використовують, і саме тому питання постає." },
                    { text: "Користувачі оновлюють застосунок не одразу, а встановлену версію не відкотити — старі версії ще довго звертаються до нового бекенду", why: "Так: потрібна зворотна сумісність або force update." },
                    { text: "App Store забороняє змінювати API", why: "Магазини не контролюють бекенд." },
                    { text: "Мобільні застосунки кешують API назавжди", why: "Справа не в кешуванні." }
                ],
                answer: 1,
                explanation: ["Тест-ідея: стара збірка з магазину проти нового бекенду на stage перед релізом бекенду."],
                refs: [R.staged, R.phased]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Appium · локатори",
                question: "Який локатор в Appium найнадійніший?",
                options: [
                    { text: "Accessibility id (`~login-button`), який розробники задають елементу", why: "Так: стабільний, швидкий і корисний для доступності." },
                    { text: "Довгий XPath за структурою дерева", why: "Ламається від будь-якої зміни верстки і повільний." },
                    { text: "Координати тапу", why: "Залежать від екрана й орієнтації." },
                    { text: "Видимий текст кнопки", why: "Змінюється з перекладом і правками копірайтера." }
                ],
                answer: 0,
                explanation: ["Попроси розробників додавати accessibility id (iOS) / content-description чи resource-id (Android) — це той самий аналог `data-testid`."],
                refs: [R.appium]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "Maestro",
                question: "Що таке Maestro?",
                options: [
                    { text: "Хмарна ферма реальних пристроїв", why: "Це BrowserStack, Sauce Labs, Firebase Test Lab." },
                    { text: "Інструмент перехоплення трафіку", why: "Це Charles і Proxyman." },
                    { text: "Нативний фреймворк Apple для UI-тестів", why: "Це XCUITest." },
                    { text: "Фреймворк мобільних UI-тестів, де flow описують у YAML, з вбудованими очікуваннями", why: "Так: швидкий старт для smoke і ключових сценаріїв на Android та iOS." }
                ],
                answer: 3,
                explanation: [{ code: "appId: com.shop.app\n---\n- launchApp\n- tapOn: \"Увійти\"\n- assertVisible: \"Головна\"" }],
                refs: [R.maestro]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Логи",
                scenario: "Android-застосунок падає під час оплати. Потрібен лог краша для баг-репорту.",
                question: "Де його взяти?",
                options: [
                    { text: "У налаштуваннях Wi-Fi", why: "Там немає логів застосунків." },
                    { text: "`adb logcat` (шукати FATAL EXCEPTION) або Logcat в Android Studio, чи звіт у Crashlytics", why: "Так: stack trace краша — найцінніше вкладення." },
                    { text: "У консолі браузера", why: "Нативний застосунок не пише в консоль браузера." },
                    { text: "Лише в розробника — QA доступу немає", why: "Підключити пристрій і зняти лог — звичайна задача QA." }
                ],
                answer: 1,
                explanation: [{ code: "adb logcat -c                 # clear old logs\n# reproduce the crash\nadb logcat -d > crash.txt     # dump to a file" }],
                refs: [R.logcat]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Трафік",
                scenario: "Ти налаштував Charles для Android-телефона. Сайти в браузері видно, а запити застосунку падають з помилкою SSL; без проксі застосунок працює.",
                question: "Найімовірніша причина?",
                options: [
                    { text: "Charles не підтримує Android", why: "Підтримує." },
                    { text: "У застосунку зламане API", why: "Без проксі все працює." },
                    { text: "Застосунок не довіряє сертифікату проксі (Android 7+ ігнорує сертифікати користувача) або використовує SSL pinning — потрібна debug-збірка з дозволом", why: "Так: це налаштування збірки, а не баг." },
                    { text: "Треба вимкнути Wi-Fi", why: "Тоді трафік не піде через проксі взагалі." }
                ],
                answer: 2,
                explanation: ["Попроси в розробників debug-збірку з network security config, що довіряє сертифікатам користувача, і без pinning."],
                refs: [R.netConfig]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Матриця пристроїв",
                question: "Як найкраще скласти матрицю пристроїв для тестування релізу?",
                options: [
                    { text: "З аналітики користувачів: топ моделей і версій ОС, мінімальна підтримувана версія, крайні розміри екранів, обидві платформи; решта — у хмарній фермі", why: "Так: тестуєш там, де реально твої користувачі." },
                    { text: "Лише найновіший флагман кожної платформи", why: "Більшість користувачів на інших пристроях і старіших версіях." },
                    { text: "Усі доступні моделі Android", why: "Їх тисячі — непосильно й без пріоритетів." },
                    { text: "Лише пристрої команди", why: "Вони зазвичай новіші й не відображають аудиторію." }
                ],
                answer: 0,
                explanation: ["Переглядай матрицю раз на квартал: аудиторія й ринок пристроїв змінюються."],
                refs: [R.emulator]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Deep links",
                question: "Що перевірити для deep link `shop://orders/1042` (і App Link `https://shop.example.com/orders/1042`)?",
                options: [
                    { text: "Лише що посилання відкриває застосунок", why: "Цього мало: важливо, який екран і за яких умов." },
                    { text: "Що посилання можна скопіювати", why: "Не про поведінку застосунку." },
                    { text: "Застосунок встановлено / ні (магазин чи веб), користувач залогінений / ні (логін і повернення на потрібний екран), чуже чи неіснуюче замовлення, невалідні параметри", why: "Так: deep link — вхідна точка з багатьма станами." },
                    { text: "Лише на iOS: на Android deep links не працюють", why: "Працюють: App Links на Android, Universal Links на iOS." }
                ],
                answer: 2,
                explanation: ["Відкрити посилання на Android: `adb shell am start -a android.intent.action.VIEW -d \"shop://orders/1042\"`."],
                refs: [R.appLinks]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "adb", lang: "bash",
                context: "Покажи список підключених Android-пристроїв і емуляторів.",
                task: "Допиши команду.",
                code: "adb {{blank}}",
                accept: ["devices", "devices -l"],
                hint: "Пристрої англійською.",
                explanation: ["`adb devices`; `-l` додає модель пристрою."],
                refs: [R.adb]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "adb", lang: "bash",
                context: "Встанови нову збірку `app-debug.apk` поверх наявної версії, зберігши дані.",
                task: "Допиши команду.",
                code: "adb {{blank}}",
                accept: ["install -r app-debug.apk"],
                mistakes: [{ match: "^uninstall", example: "uninstall com.shop.app", say: "Видалення зітре дані — тоді це перевірка чистого встановлення, а не оновлення." }],
                hint: "install з прапорцем replace.",
                explanation: ["`adb install -r` — оновлення зі збереженням даних, як у магазині."],
                refs: [R.adb]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "adb", lang: "bash",
                context: "Виведи потік системних логів пристрою, щоб зловити краш.",
                task: "Допиши команду.",
                code: "adb {{blank}}",
                accept: ["logcat"],
                hint: "log + cat.",
                explanation: ["`adb logcat`; `-c` очищає, `-d` вивантажує й завершується. Краш шукай за FATAL EXCEPTION."],
                refs: [R.logcat]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "adb", lang: "bash",
                context: "Запиши відео екрана Android-пристрою у файл для баг-репорту.",
                task: "Допиши команду.",
                code: "adb shell {{blank}} /sdcard/bug.mp4",
                accept: ["screenrecord"],
                mistakes: [{ match: "^screencap$", example: "screencap", say: "`screencap` робить знімок, а не відео." }],
                hint: "screen + record.",
                explanation: ["Зупинити — Ctrl+C, забрати — `adb pull /sdcard/bug.mp4`."],
                refs: [R.adb]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Збірки", lang: "text",
                context: "Формат збірки Android, який завантажують у Google Play (а не встановлюють напряму).",
                task: "Як він називається? Абревіатура з трьох літер.",
                accept: ["aab", ".aab", "android app bundle"],
                mistakes: [{ match: "apk", example: "apk", say: "APK встановлюють напряму; для Google Play завантажують App Bundle." }],
                hint: "Android App Bundle.",
                explanation: ["`.aab` — Google Play сам збирає з нього APK під конкретний пристрій."],
                refs: [R.bundle]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Збірки", lang: "text",
                context: "Сервіс Apple для розповсюдження бета-збірок iOS тестувальникам.",
                task: "Як він називається?",
                accept: ["testflight"],
                hint: "Тестовий політ.",
                explanation: ["TestFlight: внутрішні й зовнішні тестувальники, збірки — до 90 днів."],
                refs: [R.testflight]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Автоматизація", lang: "text",
                context: "Нативний фреймворк Google для UI-тестів Android-застосунків.",
                task: "Як він називається?",
                accept: ["espresso"],
                hint: "Кава.",
                explanation: ["Espresso: тести живуть у коді застосунку, швидкі й синхронізовані з UI-потоком."],
                refs: [R.espresso]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Автоматизація", lang: "text",
                context: "Нативний фреймворк Apple для UI-тестів iOS (і назва драйвера Appium для iOS).",
                task: "Як він називається?",
                accept: ["xcuitest"],
                hint: "XC + UI + Test.",
                explanation: ["XCUITest — частина XCTest; Appium для iOS працює поверх нього."],
                refs: [R.xcuitest]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Appium", lang: "text",
                context: "Драйвер Appium для автоматизації Android.",
                task: "Як він називається?",
                accept: ["uiautomator2"],
                mistakes: [{ match: "^xcuitest$", example: "xcuitest", say: "XCUITest — драйвер для iOS." }],
                hint: "UI Automator, версія 2.",
                explanation: ["`'appium:automationName': 'UiAutomator2'`."],
                refs: [R.uia2]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Playwright і мобайл", lang: "ts",
                context: "Емулюй iPhone 15 для мобільної веб-версії сайту.",
                task: "Допиши дескриптор пристрою.",
                code: "test.use({ ...{{blank}} });",
                accept: ["devices['iPhone 15']"],
                hint: "devices['…']",
                explanation: ["`devices` імпортують з `@playwright/test`; дескриптор задає viewport, userAgent, тач і deviceScaleFactor."],
                refs: [R.pwEmulation]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Maestro", lang: "text",
                context: "Команда Maestro, що натискає на елемент з текстом «Увійти»: `- …: \"Увійти\"`.",
                task: "Як вона називається?",
                accept: ["tapOn"],
                hint: "tap + On.",
                explanation: ["`- tapOn: \"Увійти\"`; Maestro сам чекає, поки елемент з'явиться."],
                refs: [R.maestro]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Типи застосунків", lang: "list",
                context: "Три класичні типи мобільних застосунків.",
                task: "Назви їх через кому англійською.",
                accept: ["native, hybrid, mobile web", "native, hybrid, web"],
                hint: "Нативний, гібридний, у браузері.",
                explanation: ["Native, hybrid (WebView в оболонці), mobile web (і PWA як різновид)."],
                refs: [R.pwEmulation]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Баг-репорт", lang: "text",
                context: "Мобільний баг-репорт. Розробник не може відтворити: одного поля бракує найбільше.",
                code: [
                    "Назва: Кошик: застосунок закривається після повернення з фону під час оплати",
                    "Пристрій: телефон",
                    "Застосунок: 4.13.0 (build 812), stage",
                    "Мережа: Wi-Fi",
                    "Кроки: товар у кошик → «Оплатити» → згорнути на 30 с → відкрити",
                    "Факт: застосунок закривається; краш з Crashlytics у вкладенні"
                ].join("\n"),
                bug: 2,
                fix: "Пристрій: Pixel 7, Android 14",
                notes: { 3: "Версія і номер збірки — саме те, що потрібно.", 5: "Конкретні кроки з тривалістю фону.", 6: "Краш-лог — найцінніше вкладення." },
                hint: "Який пристрій і яка ОС?",
                explanation: ["Мобільні баги часто залежать від моделі, оболонки й версії ОС. «Телефон» не каже нічого."],
                refs: [R.logcat]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Матриця пристроїв", lang: "text",
                context: "План пристроїв для регресу релізу. Один пункт пропускає цілий клас багів.",
                code: [
                    "Матриця пристроїв для релізу:",
                    "- iOS: дві останні мажорні версії, малий і великий екран;",
                    "- Android: топ-5 моделей з аналітики, мінімальна підтримувана версія ОС;",
                    "- хмарна ферма для рідкісних моделей;",
                    "- усе на емуляторах і симуляторах, реальні пристрої не потрібні;",
                    "- планшети — лише якщо в аналітиці помітна частка."
                ].join("\n"),
                bug: 5,
                fix: "- функціональне — на емуляторах; продуктивність, push, переривання й фінальний smoke — на реальних пристроях;",
                notes: { 3: "Аналітика + мінімальна версія ОС — правильна основа.", 4: "Хмарна ферма для рідкісних моделей — розумно.", 6: "Планшети за даними аналітики — правильний пріоритет." },
                hint: "Що симулятор не відтворить?",
                explanation: ["Продуктивність, батарея, камера, біометрія, оболонки виробників, справжня мобільна мережа — лише на реальних пристроях."],
                refs: [R.simulator, R.emulator]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Оновлення", lang: "bash",
                context: "Перевірка, що оновлення 4.12 → 4.13 зберігає кошик. Тест «пройшов», а після релізу кошики в користувачів зникли.",
                code: [
                    "# Check that upgrade 4.12 -> 4.13 keeps the cart",
                    "adb install shop-4.12.apk",
                    "# log in, add 3 items to the cart",
                    "adb uninstall com.shop.app",
                    "adb install -r shop-4.13.apk",
                    "adb logcat -d | grep -i 'fatal exception'"
                ].join("\n"),
                bug: 4,
                fix: "# keep 4.12 installed: install -r below updates it in place",
                notes: { 2: "Почати зі старої версії — правильно.", 3: "Створити дані перед оновленням — саме так.", 5: "`-r` — оновлення поверх старої версії.", 6: "Перевірка логів на краш після оновлення — добре." },
                hint: "Що стало з даними 4.12 перед установкою 4.13?",
                explanation: ["Після `uninstall` дані зникли — і тест перевірив чисте встановлення, а не міграцію. Оновлення — лише поверх старої версії."],
                refs: [R.adb]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Appium · локатор", lang: "js",
                context: "Appium-тест (WebdriverIO) почав падати після того, як дизайнер додав банер над формою логіну.",
                code: [
                    "it('logs in', async () => {",
                    "  await $('~email').setValue('ann@example.com');",
                    "  await $('~password').setValue(process.env.TEST_PASSWORD);",
                    "  await $('//android.widget.LinearLayout[2]/android.widget.FrameLayout[1]/android.widget.Button').click();",
                    "  await expect($('~home-title')).toBeDisplayed();",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await $('~login-button').click();",
                notes: { 2: "Accessibility id — найкращий локатор.", 3: "Пароль з env, а не в коді.", 5: "`toBeDisplayed` в expect-webdriverio чекає сам." },
                hint: "Який локатор залежить від структури екрана?",
                explanation: ["XPath за індексами в дереві ламається від будь-якого нового елемента. Accessibility id прив'язаний до самої кнопки."],
                refs: [R.appium]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Playwright і мобайл", lang: "ts",
                prompt: "Протестуй через Playwright наш нативний iOS-застосунок: натискання на push-сповіщення відкриває замовлення.",
                code: [
                    "import { test, expect, devices } from '@playwright/test';",
                    "",
                    "test.use({ ...devices['iPhone 15'] });",
                    "",
                    "test('push notification opens the order', async ({ page }) => {",
                    "  await page.goto('https://shop.example.com');",
                    "  await page.getByText('Ваше замовлення відправлено').click();",
                    "  await expect(page).toHaveURL(/orders/);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Playwright емулює мобільний веб у браузері — тест перевіряє сайт, а не нативний застосунок", real: true, why: "Для нативного iOS — XCUITest, Appium чи Maestro." },
                    { text: "Push-сповіщення — функція ОС; на сторінці сайту його немає", real: true, why: "Клік по тексту на сторінці — не натискання на push." },
                    { text: "Емуляція iPhone — це десктопний WebKit, а не Safari на справжньому iOS", real: true, why: "Навіть для мобільного вебу фінальна перевірка — на реальному пристрої чи в фермі." },
                    { text: "Дескриптора `devices['iPhone 15']` не існує", real: false, why: "Існує в актуальних версіях Playwright." }
                ],
                explanation: ["AI виконав «через Playwright» буквально і створив тест, який нічого з запитаного не перевіряє. Правильна відповідь — сказати, що інструмент не підходить."],
                refs: [R.pwEmulation, R.xcuitest]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "Appium", lang: "js",
                prompt: "Напиши Appium-тест (WebdriverIO): додати кросівки в кошик, на іконці кошика — 1.",
                code: [
                    "it('adds an item to the cart', async () => {",
                    "  await driver.pause(8000);",
                    "  await $('//android.widget.TextView[@text=\"Кросівки Air\"]').click();",
                    "  await $('~add-to-cart').click();",
                    "  await driver.pause(3000);",
                    "  const badge = await $('~cart-badge').getText();",
                    "  expect(badge).toBe('1');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Фіксовані паузи `driver.pause` — повільно і все одно нестабільно", real: true, why: "Чекати на конкретний стан: `waitForDisplayed` чи `expect(...).toHaveText`." },
                    { text: "XPath за текстом товару — залежить від даних і перекладу", real: true, why: "Краще accessibility id картки чи пошук товару за стабільним атрибутом." },
                    { text: "`getText()` один раз без очікування: лічильник може ще не оновитися", real: true, why: "`await expect($('~cart-badge')).toHaveText('1')` повторює перевірку до таймауту." },
                    { text: "Префікс `~` у селекторі неправильний для accessibility id", real: false, why: "Правильний: у WebdriverIO `~` означає accessibility id." }
                ],
                explanation: ["Ті самі принципи, що в Playwright: стабільні локатори, очікування стану замість пауз, assertions з повтором."],
                refs: [R.appium]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Maestro", lang: "yaml",
                prompt: "Напиши Maestro flow логіну.",
                code: [
                    "appId: com.shop.app",
                    "---",
                    "- launchApp",
                    "- tapOn: \"Увійти\"",
                    "- inputText: \"ann@example.com\"",
                    "- tapOn: \"Пароль\"",
                    "- inputText: \"Qwerty123!\"",
                    "- tapOn: \"Продовжити\"",
                    "- assertVisible: \"Головна\""
                ].join("\n"),
                issues: [
                    { text: "Email вводиться без фокусу на полі email — `inputText` друкує в поточне поле, і текст може піти не туди", real: true, why: "Спершу `- tapOn: \"Email\"`, потім `inputText`." },
                    { text: "Пароль зашитий у flow", real: true, why: "Передавати через змінну: `inputText: ${PASSWORD}` і `maestro test -e PASSWORD=…`." },
                    { text: "`launchApp` без `clearState: true` — застосунок може стартувати вже залогіненим, і flow перевірить не те або впаде", real: true, why: "Незалежний тест починається з відомого стану." },
                    { text: "Перед кожним `tapOn` потрібна явна пауза, інакше Maestro не знайде елемент", real: false, why: "Maestro має вбудоване очікування елементів." }
                ],
                explanation: [{ code: "- launchApp:\n    clearState: true\n- tapOn: \"Email\"\n- inputText: ${EMAIL}" }],
                refs: [R.maestro]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Переривання · adb", lang: "bash",
                prompt: "Як через adb перевірити поведінку застосунку при вхідному дзвінку й низькому заряді?",
                code: [
                    "adb shell am start -a android.intent.action.CALL -d tel:+380501112233",
                    "adb shell dumpsys battery set level 5",
                    "adb shell dumpsys battery unplug",
                    "# check the app, then restore:",
                    "adb shell dumpsys battery reset"
                ].join("\n"),
                issues: [
                    { text: "`ACTION_CALL` робить **вихідний** дзвінок — на реальному пристрої це справжній дзвінок на чужий номер", real: true, why: "Запитано вхідний дзвінок; це інший сценарій, і він має реальні наслідки." },
                    { text: "Вхідний дзвінок на емуляторі імітують `adb emu gsm call <номер>`, а на реальному пристрої — дзвінком з іншого телефона", real: true, why: "Так перевіряється саме переривання застосунку вхідним дзвінком." },
                    { text: "`dumpsys battery set level` не існує", real: false, why: "Існує: так імітують рівень заряду без розрядки." },
                    { text: "Для `dumpsys battery` потрібен root", real: false, why: "Через `adb shell` він працює без root." }
                ],
                explanation: ["`dumpsys battery reset` наприкінці — правильно: інакше пристрій лишиться з «підробленим» станом батареї."],
                refs: [R.adb, R.emulator]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Appium · capabilities", lang: "js",
                prompt: "Дай Appium capabilities для запуску тестів нашого Android-застосунку на Pixel 7.",
                code: [
                    "const capabilities = {",
                    "  platformName: 'Android',",
                    "  'appium:automationName': 'XCUITest',",
                    "  'appium:deviceName': 'Pixel 7',",
                    "  'appium:app': '/Users/ann/Downloads/app-release.apk',",
                    "  'appium:noReset': true,",
                    "};"
                ].join("\n"),
                issues: [
                    { text: "`XCUITest` — драйвер для iOS; для Android потрібен `UiAutomator2`", real: true, why: "З драйвером іншої платформи сесія не стартує." },
                    { text: "Абсолютний шлях до APK на чиємусь ноутбуці — на CI й у колег не спрацює", real: true, why: "Шлях — з env чи артефакту збірки." },
                    { text: "`noReset: true` зберігає стан між запусками — тести починають залежати один від одного", real: true, why: "Для незалежних тестів — чистий стан (або свідомо керований)." },
                    { text: "`platformName` має бути `android` маленькими літерами", real: false, why: "Регістр не важливий: `Android` — звичайне написання." }
                ],
                explanation: [{ code: "'appium:automationName': 'UiAutomator2',\n'appium:app': process.env.APP_PATH," }],
                refs: [R.uia2, R.appium]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Трафік",
                task: "Розстав кроки, щоб побачити трафік Android-застосунку в Charles.",
                steps: [
                    "запустити Charles і дізнатися IP комп'ютера й порт проксі",
                    "у Wi-Fi телефона вказати проксі: IP і порт",
                    "встановити на телефон сертифікат Charles",
                    "увімкнути SSL proxying для потрібного домену",
                    "відтворити сценарій у debug-збірці й переглянути запити"
                ],
                hint: "Проксі → маршрут → довіра → розшифрування → сценарій.",
                explanation: ["Debug-збірка потрібна, бо release-збірка на Android 7+ не довіряє сертифікату користувача."],
                refs: [R.netConfig]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Оновлення",
                task: "Розстав кроки перевірки оновлення застосунку.",
                steps: [
                    "встановити попередню версію",
                    "створити дані: логін, кошик, налаштування",
                    "встановити нову версію поверх старої",
                    "перевірити, що дані й сесія збереглися"
                ],
                hint: "Стара версія → дані → оновлення → перевірка.",
                explanation: ["Повтори з найстарішої підтримуваної версії: міграція може йти через кілька кроків."],
                refs: [R.adb]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Типи застосунків",
                front: "Native, cross-platform, hybrid, mobile web: у чому різниця?",
                back: [
                    "Native — під платформу (Swift / Kotlin). Cross-platform — один код, нативні застосунки (React Native, Flutter). Hybrid — веб у WebView всередині оболонки. Mobile web / PWA — сайт у мобільному браузері."
                ],
                keyPoints: ["native", "cross-platform", "hybrid = WebView", "mobile web / PWA"],
                refs: [R.pwEmulation]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Пристрої",
                front: "Емулятор, симулятор, реальний пристрій: що де тестувати?",
                back: [
                    "Android emulator — справжній образ Android; iOS simulator — застосунок під Mac в імітованому середовищі. Функціональне й автотести — на віртуальних. Продуктивність, батарея, камера, біометрія, push, переривання, оболонки виробників, фінальний smoke — на реальних."
                ],
                keyPoints: ["emulator ≠ simulator", "функціональне — віртуальні", "залізо — реальні"],
                refs: [R.emulator, R.simulator]
            },
            {
                id: "f-003", type: "flash", level: "advanced", category: "Матриця пристроїв",
                front: "Як скласти матрицю пристроїв?",
                back: [
                    "З аналітики: топ моделей і версій ОС, мінімальна підтримувана версія, крайні розміри екранів, обидві платформи, планшети за часткою. Рідкісне — у хмарній фермі. Переглядати регулярно."
                ],
                keyPoints: ["аналітика", "мін. версія ОС", "крайні екрани", "хмарна ферма"],
                refs: [R.emulator]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Мобільна специфіка",
                front: "Мобільні перевірки, яких немає у вебі.",
                back: [
                    { list: [
                        "переривання: дзвінок, push, SMS, низький заряд, блокування;",
                        "згорнути / розгорнути, вбитий у фоні процес, поворот екрана;",
                        "дозволи: дозволити, заборонити, відкликати;",
                        "мережа: офлайн, повільна, перемикання;",
                        "оновлення поверх старої версії, deep links, великий шрифт, темна тема."
                    ] }
                ],
                keyPoints: ["переривання", "lifecycle", "дозволи", "мережа", "оновлення"],
                refs: [R.lifecycle, R.permissions]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Lifecycle",
                front: "Як перевірити відновлення стану на Android?",
                back: [
                    "Developer options → «Don't keep activities»: система знищує екран, щойно він іде у фон. Згорнути посеред дії, повернутися — дані й екран мають бути на місці. Плюс поворот екрана посеред дії."
                ],
                keyPoints: ["Don't keep activities", "згорнути й повернутися", "поворот екрана"],
                refs: [R.lifecycle]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "adb",
                front: "Основні команди adb для QA.",
                back: [
                    { code: "adb devices\nadb install -r app.apk\nadb logcat            # -c clear, -d dump\nadb shell screenrecord /sdcard/bug.mp4\nadb pull /sdcard/bug.mp4\nadb shell am start -a android.intent.action.VIEW -d \"shop://orders/1\"" }
                ],
                keyPoints: ["devices", "install -r", "logcat", "screenrecord", "deep link через am start"],
                refs: [R.adb, R.logcat]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Баг-репорт",
                front: "Що обов'язково в мобільному баг-репорті?",
                back: [
                    "Модель пристрою, версія ОС, версія застосунку + номер збірки, середовище, мережа, кроки, факт і очікування, відео, лог (logcat / Crashlytics)."
                ],
                keyPoints: ["модель + ОС", "версія + build", "мережа", "відео", "лог краша"],
                refs: [R.logcat]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Трафік",
                front: "Чому трафік застосунку не видно в Charles і що робити?",
                back: [
                    "Android 7+ не довіряє сертифікатам користувача за замовчуванням; плюс можливий SSL pinning. Потрібна debug-збірка з network security config, що довіряє сертифікатам користувача, і без pinning."
                ],
                keyPoints: ["Android 7+", "user CA", "SSL pinning", "debug-збірка"],
                refs: [R.netConfig]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Автоматизація",
                front: "Appium, Maestro, Espresso, XCUITest, Playwright: що для чого?",
                back: [
                    "Appium — WebDriver для мобайлу (UiAutomator2 / XCUITest), будь-яка мова. Maestro — YAML-flow, вбудовані очікування. Espresso / XCUITest — нативні, швидкі, окремо під платформу. Playwright `devices` — лише мобільний веб в емуляції, не нативні застосунки.",
                    "Локатори: accessibility id, а не довгий XPath."
                ],
                keyPoints: ["Appium", "Maestro", "Espresso / XCUITest", "Playwright — лише веб", "accessibility id"],
                refs: [R.appium, R.maestro]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Релізи",
                front: "Чим мобільний реліз відрізняється від веб-релізу?",
                back: [
                    "Встановлену версію не відкотити, користувачі оновлюються повільно — бекенд підтримує старі версії, є force update. Staged rollout (Google Play) і phased release (App Store, 7 днів). Рев'ю в магазині займає час. Remote config і прапорці — вимкнути фічу без збірки.",
                    "QA: нова збірка проти поточного бекенду і стара збірка проти нового бекенду."
                ],
                keyPoints: ["не відкотити", "старі версії", "force update", "staged / phased", "remote config"],
                refs: [R.staged, R.phased]
            }
        ]
    });
})();
