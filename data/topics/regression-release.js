/**
 * Topic: regression and releases — retest vs regression, impact analysis and selective regression,
 * keeping a regression suite alive (priorities, tags, Playwright --grep / --only-changed / --last-failed),
 * the release cycle (freeze, release candidate, go / no-go), release criteria and the test summary report,
 * production smoke and monitoring, hotfix vs rollback, feature flags, canary and blue-green releases.
 * Basics of smoke / sanity / risk-based testing live in the test-strategy topic.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const PW = "https://playwright.dev/docs";
    const R = {
        istqb: { title: "ISTQB: Certified Tester Foundation Level", url: "https://www.istqb.org/certifications/certified-tester-foundation-level" },
        glossary: { title: "ISTQB Glossary", url: "https://glossary.istqb.org/" },
        tags: { title: "Playwright: Tag tests", url: `${PW}/test-annotations#tag-tests` },
        cli: { title: "Playwright: Command line", url: `${PW}/test-cli` },
        semver: { title: "Semantic Versioning 2.0.0", url: "https://semver.org/" },
        changelog: { title: "Keep a Changelog", url: "https://keepachangelog.com/en/1.1.0/" },
        sre: { title: "Google SRE book: Release Engineering", url: "https://sre.google/sre-book/release-engineering/" },
        toggles: { title: "Martin Fowler: Feature Toggles", url: "https://martinfowler.com/articles/feature-toggles.html" },
        canary: { title: "Martin Fowler: CanaryRelease", url: "https://martinfowler.com/bliki/CanaryRelease.html" },
        blueGreen: { title: "Martin Fowler: BlueGreenDeployment", url: "https://martinfowler.com/bliki/BlueGreenDeployment.html" },
        ghReleases: { title: "GitHub Docs: About releases", url: "https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases" },
        pwCi: { title: "Playwright: Continuous Integration", url: `${PW}/ci` }
    };

    QS.registerTopic({
        id: "regression-release",
        sources: [R.istqb, R.tags, R.sre, R.toggles],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        intro: [
            {
                title: "Регресія і retest",
                blocks: [
                    { list: [
                        "**retest** (confirmation testing) — перевірити, що **конкретний баг** виправлено: ті самі кроки, той самий результат більше не відтворюється;",
                        "**regression testing** — перевірити, що зміна **не зламала того, що вже працювало**: поруч із фіксом, у залежних модулях, у головних сценаріях."
                    ] },
                    "Регрес потрібен після будь-якої зміни: нова фіча, фікс, оновлення бібліотеки, зміна конфігурації чи інфраструктури. Найнебезпечніше — «маленька» зміна в спільному модулі: її використовують місця, про які автор не думав.",
                    { list: [
                        "**повний регрес** — увесь набір; надійно, але довго;",
                        "**вибірковий (selective)** — лише те, що зачепила зміна, + smoke решти;",
                        "**risk-based** — спершу те, що найімовірніше зламалось і найдорожче коштує бізнесу."
                    ] },
                    "**Impact analysis** — відповідь на «що могла зачепити зміна»: що змінено (diff, задача), хто використовує цей код (спільні компоненти, API, БД), які сценарії через нього проходять. Спитати розробника «де ще це використовується» — нормальна частина роботи QA."
                ]
            },
            {
                title: "Живий регрес-набір",
                blocks: [
                    "Регрес-набір старіє: фічі змінюються, з'являються дублікати, тести перестають знаходити нові баги (**pesticide paradox** — ті самі тести знову й знову проходять по тих самих стежках). Його треба доглядати так само, як код.",
                    { list: [
                        "пріоритети: P1 — головні бізнес-сценарії (завжди), P2 — важливе (за впливом зміни), P3 — решта (рідко або повним регресом);",
                        "видаляти застарілі й дублікати; оновлювати тест-кейси разом із фічею;",
                        "кожен баг, що втік у prod (**escaped defect**), — привід додати тест і зрозуміти, чому регрес його не зловив;",
                        "стабільне й повторюване — кандидат в автотести; ручний регрес — для того, що дорого автоматизувати."
                    ] },
                    { code: "test('checkout with card', { tag: ['@smoke', '@payments'] }, async ({ page }) => {\n  // ...\n});\n\n// npx playwright test --grep @smoke                      only smoke\n// npx playwright test --grep @payments --grep-invert @slow\n// npx playwright test --only-changed=origin/main          test files changed vs main\n// npx playwright test --last-failed                       only what failed last run" }
                ]
            },
            {
                title: "Релізний цикл",
                blocks: [
                    { list: [
                        "**feature freeze / code freeze** — після цієї точки в реліз потрапляють лише фікси, щоб не тестувати рухому ціль;",
                        "**release branch** (`release/4.13`) — гілка релізу; main живе далі;",
                        "**release candidate (RC)** — збірка-кандидат на stage, максимально схожому на prod; на ній — smoke, регрес, приймання нових фіч;",
                        "**bug triage** — для кожного знайденого бага: виправляти зараз (фікс → retest → регрес довкола) чи відомий ризик (known issue, прапорець вимкнено);",
                        "**go / no-go** — зустріч, де за release criteria вирішують, чи випускати;",
                        "**release notes** — що нового, що виправлено, відомі обмеження."
                    ] },
                    "Версії часто за **semver**: `MAJOR.MINOR.PATCH`. PATCH — сумісний фікс (4.13.0 → 4.13.1), MINOR — нова сумісна функціональність (→ 4.14.0), MAJOR — несумісна зміна API (→ 5.0.0)."
                ]
            },
            {
                title: "Release criteria і звіт",
                blocks: [
                    "Release criteria (exit criteria релізу) — **перевірювані** умови: однаково оцінить будь-хто.",
                    { list: [
                        "smoke і регрес на RC зелені (або падіння розібрані й не блокують);",
                        "немає відкритих blocker і critical;",
                        "нові фічі прийняті за acceptance criteria;",
                        "відомі major-баги погоджені з PO і описані в release notes;",
                        "є план відкату."
                    ] },
                    "**Test summary report** перед go / no-go: обсяг (що входить у реліз), що перевірено і що **не** перевірено, результати, відкриті баги з severity, ризики, рекомендація QA.",
                    "QA **рекомендує** й чесно називає ризики; рішення про реліз приймає команда чи власник продукту. «Не перевірено через брак часу» в звіті — нормально; приховати це — ні."
                ]
            },
            {
                title: "Після релізу: smoke на prod, hotfix, відкат",
                blocks: [
                    { list: [
                        "**production smoke** — кілька коротких перевірок одразу після деплою: версія збірки, логін тестовим акаунтом, головні сторінки й сценарії, які **не** створюють справжніх замовлень і платежів (або створюють позначені тестові, що потім прибираються);",
                        "**моніторинг** — error rate, логи, алерти, бізнес-метрики (замовлення за годину) перші хвилини й години після релізу;",
                        "**rollback** (або вимкнути прапорець) — коли зламане критичне і причина неясна: спершу повернути робочий стан, розбиратися потім;",
                        "**hotfix** — коли причина відома і фікс малий: гілка від тегу поточного релізу (не від main з новими фічами), тест, що відтворює баг, регрес зачепленого, PATCH-версія."
                    ] },
                    "Фікс з hotfix-гілки обов'язково переносять у main (merge або cherry-pick) — інакше в наступному релізі баг повернеться.",
                    "Після інциденту — postmortem без пошуку винних: що сталося, чому не зловили, який тест чи перевірка це зловить наступного разу."
                ]
            },
            {
                title: "Безпечніші релізи",
                blocks: [
                    { list: [
                        "**feature flag (toggle)** — фіча в коді, але вмикається конфігурацією без деплою; можна вимкнути за секунди. Тестувати **обидва** стани (і перемикання), а старі прапорці прибирати;",
                        "**canary release** — нова версія спершу для малої частки користувачів (1–5%); метрики в нормі — розширюють;",
                        "**blue-green deployment** — два однакові середовища; трафік перемикають на нове, відкат — перемкнути назад;",
                        "**staged rollout** у мобайлі — поступове відкриття оновлення в App Store і Google Play."
                    ] },
                    "Що менший і частіший реліз, то менший регрес: менше змін — легше знайти, що зламалося. Тому автоматизований регрес на CI — передумова частих релізів."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Retest vs regression",
                question: "Чим retest відрізняється від регресійного тестування?",
                options: [
                    { text: "Нічим: це синоніми", why: "Це різні цілі перевірки." },
                    { text: "Retest перевіряє, що конкретний баг виправлено; регрес — що зміна не зламала те, що вже працювало", why: "Так: після фікса потрібні обидва — retest бага і регрес довкола." },
                    { text: "Retest — автоматичний, регрес — ручний", why: "Обидва можуть бути і ручними, і автоматизованими." },
                    { text: "Регрес роблять лише перед мажорним релізом", why: "Регрес потрібен після будь-якої зміни." }
                ],
                answer: 1,
                explanation: ["Класична помилка — закрити баг після retest і не подивитися, що фікс зачепив поруч."],
                refs: [R.glossary]
            },
            {
                id: "mc-002", type: "mc", level: "advanced", category: "Impact analysis",
                scenario: "У релізі змінили модуль розрахунку цін. Його використовують кошик, оформлення замовлення й генерація рахунків. На регрес — один день.",
                question: "Що перевірити насамперед?",
                options: [
                    { text: "Лише сторінку, де змінювали код", why: "Спільний модуль ламає залежні місця, яких у задачі не видно." },
                    { text: "Повний регрес усього застосунку за порядком тест-кейсів", why: "За день не встигнеш, а найризиковіше може опинитися в кінці." },
                    { text: "Нічого: розробник написав unit-тести", why: "Unit-тести не покажуть, як ціна виглядає в кошику чи рахунку." },
                    { text: "Цінові сценарії в кошику, оформленні й рахунках (межі, знижки, округлення) + smoke решти", why: "Так: змінене і все, що від нього залежить, а решта — поверхнево." }
                ],
                answer: 3,
                explanation: ["Impact analysis: що змінено → хто це використовує → які сценарії через це проходять. Список залежностей варто уточнити в розробника."],
                refs: [R.istqb]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Регрес-набір",
                question: "Що таке pesticide paradox?",
                options: [
                    { text: "Ті самі тести, повторювані знову й знову, з часом перестають знаходити нові баги — набір треба оновлювати", why: "Так: один із семи принципів тестування ISTQB." },
                    { text: "Що більше тестів, то більше багів у продукті", why: "Тести не створюють баги." },
                    { text: "Автотести знаходять менше багів, ніж ручні", why: "Принцип не про спосіб виконання." },
                    { text: "Виправлення одного бага завжди створює інший", why: "Таке трапляється (тому й регрес), але принцип не про це." }
                ],
                answer: 0,
                explanation: ["Ліки: переглядати набір, додавати нові дані й сценарії, тести на escaped defects, exploratory-сесії."],
                refs: [R.istqb]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Теги",
                question: "Як у Playwright запустити лише тести з тегом `@smoke`?",
                options: [
                    { text: "`npx playwright test --project=smoke`", why: "Працює, лише якщо в конфігу є такий project; теги так не фільтруються." },
                    { text: "`npx playwright test --tag smoke`", why: "Такого прапорця немає." },
                    { text: "`npx playwright test --grep @smoke`", why: "Так: `--grep` шукає за назвою й тегами тесту." },
                    { text: "`npx playwright test smoke.spec.ts`", why: "Це фільтр за файлом, а не за тегом." }
                ],
                answer: 2,
                explanation: ["Тег задають `test('…', { tag: '@smoke' }, …)` або в назві. Виключити — `--grep-invert @slow`."],
                refs: [R.tags, R.cli]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Релізний цикл",
                question: "Що означає code freeze перед релізом?",
                options: [
                    { text: "Розробники йдуть у відпустку до релізу", why: "Робота триває: фікси й наступні фічі в main." },
                    { text: "У реліз потрапляють лише фікси знайдених багів, нових фіч уже не додають", why: "Так: щоб регрес не тестував рухому ціль." },
                    { text: "Заборонено виправляти будь-які баги", why: "Фікси якраз дозволені — під контролем." },
                    { text: "Автотести вимикаються, щоб не заважати", why: "Навпаки: на RC тести особливо потрібні." }
                ],
                answer: 1,
                explanation: ["Кожен фікс після freeze — це retest + регрес довкола, тому їх беруть обережно."],
                refs: [R.sre]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Go / no-go",
                scenario: "За день до релізу на RC знайдено major-баг: експорт звіту в CSV ламає кирилицю. Фікс — день роботи.",
                question: "Яка роль QA в рішенні?",
                options: [
                    { text: "Описати баг, вплив і ризики, запропонувати варіанти (відкласти, випустити як known issue, сховати функцію) — рішення ухвалює команда чи PO", why: "Так: QA дає інформацію й рекомендацію, а рішення — бізнесове." },
                    { text: "QA одноосібно блокує реліз", why: "QA не власник продукту; блокування — рішення команди за критеріями." },
                    { text: "Промовчати, щоб не зривати реліз", why: "Приховати відомий ризик — найгірший варіант." },
                    { text: "Знизити severity, щоб пройти release criteria", why: "Підганяти severity під критерії — нечесно, і критерії втрачають сенс." }
                ],
                answer: 0,
                explanation: ["Відомий баг можна свідомо випустити, якщо він описаний у release notes і погоджений. Невідомий ризик — ні."],
                refs: [R.istqb]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Semver",
                question: "Версія 4.13.0. Випускаєш виправлення бага без змін API. Яка наступна версія за semver?",
                options: [
                    { text: "5.0.0", why: "MAJOR — для несумісних змін." },
                    { text: "4.14.0", why: "MINOR — для нової сумісної функціональності." },
                    { text: "4.13.0.1", why: "Semver має три числа." },
                    { text: "4.13.1", why: "Так: PATCH — сумісне виправлення." }
                ],
                answer: 3,
                explanation: ["MAJOR.MINOR.PATCH: несумісна зміна API → MAJOR, нова сумісна функціональність → MINOR, сумісний фікс → PATCH."],
                refs: [R.semver]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Production smoke",
                question: "Який підхід до smoke-перевірки на prod найкращий?",
                options: [
                    { text: "Прогнати повний E2E-регрес на prod", why: "Створить сотні справжніх записів, замовлень і листів, і навантажить prod." },
                    { text: "Нічого не перевіряти: на stage усе пройшло", why: "Prod відрізняється конфігом, даними й інтеграціями — саме там і ламається." },
                    { text: "Кілька коротких перевірок тестовим акаунтом без справжніх платежів (або з позначеними тестовими даними, що прибираються) + моніторинг помилок", why: "Так: швидко, безпечно і з реальним сигналом." },
                    { text: "Купити товар власною карткою й не скасовувати", why: "Справжнє замовлення потрапить у склад, бухгалтерію й аналітику." }
                ],
                answer: 2,
                explanation: ["Prod smoke відповідає на «реліз живий?»: версія, логін, головні сторінки, ключовий сценарій без побічних ефектів. Разом із дашбордами помилок."],
                refs: [R.sre]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Rollback vs hotfix",
                scenario: "Через 10 хвилин після релізу оплата не працює для всіх користувачів. Причина поки неясна.",
                question: "Що робити першим?",
                options: [
                    { text: "Відкотити реліз (або вимкнути прапорець фічі), а розбиратися з причиною вже на робочій версії", why: "Так: критичне зламано для всіх, і невідомо, скільки займе фікс." },
                    { text: "Шукати причину й робити hotfix, поки оплата лежить", why: "Кожна хвилина — втрачені замовлення; hotfix доречний, коли причина ясна і фікс малий." },
                    { text: "Чекати, поки користувачі напишуть у підтримку", why: "Моніторинг уже показує проблему." },
                    { text: "Запустити повний регрес на prod", why: "Регрес не відновить оплату." }
                ],
                answer: 0,
                explanation: ["Тому план відкату — частина release criteria: його треба мати й перевірити до релізу."],
                refs: [R.sre, R.toggles]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "Feature flags",
                question: "Нова фіча вийде за feature flag, вимкненим за замовчуванням. Що тестувати?",
                options: [
                    { text: "Лише стан «увімкнено»: це нова фіча", why: "Більшість користувачів спершу побачать стан «вимкнено» — і він теж мусить працювати." },
                    { text: "Обидва стани (і перемикання між ними), бо реліз піде з вимкненим прапорцем", why: "Так: обидві гілки коду потрапляють у prod." },
                    { text: "Нічого, доки прапорець не увімкнуть", why: "Код з прапорцем уже в релізі й може зламати стару поведінку." },
                    { text: "Лише стан «вимкнено»", why: "Тоді фіча вийде неперевіреною, щойно прапорець увімкнуть." }
                ],
                answer: 1,
                explanation: ["Прапорці — технічний борг: після повного запуску їх прибирають, інакше комбінацій для тестування стає забагато."],
                refs: [R.toggles]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Canary",
                question: "Що таке canary release?",
                options: [
                    { text: "Реліз лише для тестувальників", why: "Це внутрішнє тестування, а не canary." },
                    { text: "Два однакові середовища з перемиканням трафіку", why: "Це blue-green deployment." },
                    { text: "Реліз, у якому всі фічі за прапорцями", why: "Прапорці можуть допомагати, але canary — про частку користувачів." },
                    { text: "Нова версія спершу для малої частки користувачів; якщо метрики в нормі — її поступово розширюють", why: "Так: проблема зачепить 1–5%, а не всіх." }
                ],
                answer: 3,
                explanation: ["Для QA canary означає: стежити за метриками й помилками саме нової версії і мати критерії, коли зупинити розгортання."],
                refs: [R.canary]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Escaped defect",
                scenario: "Користувачі знайшли на prod баг, який регрес не зловив. Розробник виправив.",
                question: "Що QA варто зробити, крім retest?",
                options: [
                    { text: "Нічого: баг виправлено", why: "Без висновків такий самий баг втече знову." },
                    { text: "Знайти, хто винен", why: "Пошук винних не робить процес кращим." },
                    { text: "Додати в регрес тест, що відтворює баг, і розібрати, чому його не зловили (дані, середовище, сценарій)", why: "Так: кожен escaped defect — підказка, де в регресі діра." },
                    { text: "Подвоїти кількість ручних тест-кейсів", why: "Кількість не замінює точного тесту на конкретну діру." }
                ],
                answer: 2,
                explanation: ["Корисне питання: на якому найнижчому рівні (unit, API, E2E) цей баг можна було зловити?"],
                refs: [R.istqb]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Регрес-набір",
                scenario: "Ручний регрес — 2000 тест-кейсів і займає два тижні. Релізи — кожні два тижні.",
                question: "Що робити?",
                options: [
                    { text: "Пріоритезувати за ризиком, прибрати застарілі й дублікати, автоматизувати стабільне й цінне, на кожен реліз — вибірковий регрес + P1", why: "Так: регрес, що не встигає за релізами, перестає бути регресом." },
                    { text: "Наймати тестувальників, доки не встигатимемо", why: "Масштабує проблему, а не вирішує її." },
                    { text: "Відмовитися від регресу", why: "Тоді регресії потраплятимуть у prod." },
                    { text: "Автоматизувати всі 2000 кейсів дослівно", why: "Частина застаріла чи дублюється, а частину дешевше перевіряти на unit- чи API-рівні." }
                ],
                answer: 0,
                explanation: ["Автоматизувати старий ручний набір дослівно — пастка: спершу почистити й перерозподілити по рівнях."],
                refs: [R.istqb]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Hotfix",
                scenario: "Hotfix 4.13.1 зроблено з гілки від тегу v4.13.0 і випущено.",
                question: "Що обов'язково ще зробити?",
                options: [
                    { text: "Видалити тег v4.13.0", why: "Теги релізів — історія; їх не видаляють." },
                    { text: "Перенести фікс у main (merge або cherry-pick), інакше в 4.14 баг повернеться", why: "Так: main не містить коміт з hotfix-гілки сам собою." },
                    { text: "Нічого: main оновиться автоматично", why: "Гілки не синхронізуються самі." },
                    { text: "Повторно випустити 4.13.0", why: "Це поверне баг." }
                ],
                answer: 1,
                explanation: ["Регресія фікса — коли виправлений баг повертається в наступному релізі. Тест, що відтворює баг, у main це ловить."],
                refs: [R.ghReleases]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Retest", lang: "text",
                context: "Перевірка, що конкретний баг виправлено: ті самі кроки, і баг більше не відтворюється.",
                task: "Як вона називається англійською?",
                accept: ["retest", "re-test", "confirmation testing"],
                mistakes: [{ match: "^regression", example: "regression testing", say: "Регрес шукає нові поломки довкола зміни. Тут — перевірка самого фікса." }],
                hint: "Re-…",
                explanation: ["Retest (confirmation testing). Після нього — регрес довкола фікса."],
                refs: [R.glossary]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Регрес-набір", lang: "text",
                context: "Принцип ISTQB: ті самі тести, повторювані знову й знову, перестають знаходити нові баги.",
                task: "Допиши назву: … paradox",
                accept: ["pesticide"],
                hint: "Засіб від комах, до якого вони звикають.",
                explanation: ["Pesticide paradox: регрес-набір треба оновлювати."],
                refs: [R.istqb]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Теги", lang: "ts",
                context: "Познач тест тегом `@smoke` (Playwright 1.42+).",
                task: "Допиши значення.",
                code: "test('checkout with card', { tag: {{blank}} }, async ({ page }) => {\n  await page.goto('/checkout');\n});",
                accept: ["'@smoke'", "['@smoke']"],
                mistakes: [{ match: "^'smoke'$", example: "'smoke'", say: "Тег має починатися з `@`." }],
                hint: "Рядок або масив рядків, що починаються з @.",
                explanation: ["`{ tag: '@smoke' }` або `{ tag: ['@smoke', '@payments'] }`. Запуск — `--grep @smoke`."],
                refs: [R.tags]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Теги", lang: "bash",
                context: "Запусти тести з тегом `@regression`, але без повільних (`@slow`).",
                task: "Допиши прапорці.",
                code: "npx playwright test {{blank}}",
                accept: ["--grep @regression --grep-invert @slow", "--grep-invert @slow --grep @regression"],
                hint: "`--grep` і його протилежність.",
                explanation: ["`--grep` — включити, `--grep-invert` — виключити. Те саме можна задати в config: `grep`, `grepInvert`."],
                refs: [R.cli]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Вибірковий регрес", lang: "bash",
                context: "Запусти лише тестові файли, змінені відносно `origin/main` (Playwright 1.46+).",
                task: "Допиши прапорець.",
                code: "npx playwright test {{blank}}",
                accept: ["--only-changed=origin/main"],
                hint: "--only-…=…",
                explanation: ["`--only-changed=origin/main` — швидкий сигнал на PR. Він бере змінені тестові файли й ті, що імпортують змінені файли (helpers, POM). Код продукту E2E-тести не імпортують, тож зміну в продукті він не помітить — повний регрес усе одно потрібен."],
                refs: [R.cli]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Вибірковий регрес", lang: "bash",
                context: "Перезапусти лише ті тести, що впали в останньому прогоні.",
                task: "Допиши прапорець.",
                code: "npx playwright test {{blank}}",
                accept: ["--last-failed"],
                hint: "--last-…",
                explanation: ["`--last-failed` — зручно після фікса: спершу впалі, потім повний прогін."],
                refs: [R.cli]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Semver", lang: "text",
                context: "Версія 3.7.2. Реліз містить несумісну зміну API.",
                task: "Наступна версія за semver?",
                accept: ["4.0.0"],
                mistakes: [{ match: "^3\\.8\\.0$", example: "3.8.0", say: "MINOR — для нової **сумісної** функціональності. Несумісна зміна піднімає інше число." }],
                hint: "Несумісна зміна → перше число, решта обнуляються.",
                explanation: ["MAJOR + 1, MINOR і PATCH → 0: 4.0.0."],
                refs: [R.semver]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Go / no-go", lang: "text",
                context: "Зустріч перед релізом, де за release criteria вирішують, випускати чи ні.",
                task: "Як її називають англійською?",
                accept: ["go/no-go", "go-no-go", "go/no-go meeting"],
                hint: "Іти / не йти.",
                explanation: ["Go / no-go: test summary report, відкриті баги, ризики, план відкату."],
                refs: [R.sre]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Feature flags", lang: "text",
                context: "Механізм, що вмикає чи вимикає фічу конфігурацією, без нового деплою.",
                task: "Як він називається англійською? Два слова.",
                accept: ["feature flag", "feature toggle", "feature flags", "feature toggles"],
                hint: "Feature …",
                explanation: ["Feature flag (toggle): тестуй обидва стани."],
                refs: [R.toggles]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Canary", lang: "text",
                context: "Нова версія спершу доступна 2% користувачів; метрики в нормі — частку збільшують.",
                task: "Як називається такий реліз англійською?",
                accept: ["canary", "canary release", "canary deployment"],
                mistakes: [{ match: "blue", example: "blue-green", say: "Blue-green — два середовища й перемикання всього трафіку. Тут — поступово, частка користувачів." }],
                hint: "Пташка, яку брали в шахти.",
                explanation: ["Canary release — як канарка в шахті: першою показує проблему."],
                refs: [R.canary]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Blue-green", lang: "text",
                context: "Два однакові prod-середовища: трафік перемикають на нову версію, а відкат — перемкнути назад.",
                task: "Як називається такий підхід англійською?",
                accept: ["blue-green", "blue-green deployment", "blue/green"],
                hint: "Два кольори.",
                explanation: ["Blue-green deployment: швидкий відкат, але подвійна інфраструктура й увага до міграцій БД."],
                refs: [R.blueGreen]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Semver", lang: "list",
                context: "Три частини версії за semver.",
                task: "Назви їх через кому англійською.",
                accept: ["major, minor, patch"],
                hint: "Великий, малий, латка.",
                explanation: ["MAJOR.MINOR.PATCH, наприклад 4.13.1."],
                refs: [R.semver]
            },

            // =========================================================
            // Find the bug (a line of a release plan or procedure)
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "План регресу", lang: "text",
                context: "План регресу релізу 4.13. Один пункт пропускає ризикове місце.",
                code: [
                    "Реліз 4.13: змінено розрахунок знижок у спільному модулі pricing.",
                    "- Smoke на RC: логін, пошук, кошик, оформлення.",
                    "- Нові фічі релізу — за acceptance criteria задач.",
                    "- Регрес pricing: лише сторінка «Акції», бо зміна була там.",
                    "- Retest 12 виправлених багів + регрес довкола кожного фікса.",
                    "- Решта модулів — нічний автоматичний регрес."
                ].join("\n"),
                bug: 4,
                fix: "- Регрес pricing: ціни й знижки в кошику, оформленні й рахунках (межі, округлення).",
                notes: { 2: "Smoke на RC — правильний перший крок.", 5: "Retest + регрес довкола фікса — саме так.", 6: "Нічний автоматичний регрес для решти — розумний розподіл." },
                hint: "Хто ще використовує спільний модуль?",
                explanation: ["Спільний модуль — це кошик, оформлення, рахунки. Регрес лише там, де міняли код, пропускає залежні місця."],
                refs: [R.istqb]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Release criteria", lang: "text",
                context: "Release criteria. Один пункт дозволить випустити реліз зі зламаним головним сценарієм.",
                code: [
                    "Release criteria 4.13:",
                    "- smoke і регрес на RC зелені;",
                    "- пройдено щонайменше 90% тест-кейсів, які саме — неважливо;",
                    "- немає відкритих blocker і critical;",
                    "- відомі major-баги погоджені з PO і описані в release notes;",
                    "- план відкату перевірено на stage."
                ].join("\n"),
                bug: 3,
                fix: "- усі тест-кейси P1 пройдені; провалені P2 — погоджені з PO;",
                notes: { 2: "Перевірюваний і важливий критерій.", 4: "Класичний критерій релізу.", 6: "План відкату — частина готовності до релізу." },
                hint: "Що, якщо 10% непройдених — це оплата?",
                explanation: ["Відсоток без пріоритету нічого не каже: 10% провалених можуть бути саме головними сценаріями."],
                refs: [R.istqb]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Production smoke", lang: "text",
                context: "Чекліст перевірки після деплою на prod. Один пункт сам створить проблему.",
                code: [
                    "Після деплою на prod:",
                    "- Відкрити головну, звірити версію збірки у футері.",
                    "- Увійти тестовим акаунтом smoke-бота, відкрити профіль і історію замовлень.",
                    "- Перевірити дашборд помилок і логи за 30 хв після деплою.",
                    "- Прогнати повний E2E-регрес на prod: він створить ~500 замовлень і користувачів.",
                    "- Звіт у канал релізу: версія, що перевірено, посилання на дашборд."
                ].join("\n"),
                bug: 5,
                fix: "- Ключовий сценарій до кроку оплати (або позначене тестове замовлення, яке потім видаляється).",
                notes: { 2: "Перевірка версії — щоб знати, що задеплоєно саме те.", 3: "Окремий тестовий акаунт і перевірки без побічних ефектів — правильно.", 4: "Моніторинг після релізу — обов'язковий." },
                hint: "Що станеться зі складом, листами й аналітикою?",
                explanation: ["Повний регрес на prod створює справжні дані: листи, замовлення, резерв товару, викривлену аналітику. Prod smoke — коротко й без побічних ефектів."],
                refs: [R.sre]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Hotfix", lang: "text",
                context: "Процес hotfix у команді. Один крок робить hotfix ризикованішим за баг.",
                code: [
                    "Процес hotfix:",
                    "- Гілка hotfix/… від тегу поточного релізу (v4.13.0).",
                    "- Фікс + автотест, що відтворює баг.",
                    "- Тести не запускаємо: hotfix терміновий, кожна хвилина на рахунку.",
                    "- Реліз v4.13.1, smoke на prod.",
                    "- Фікс переносимо в main (merge або cherry-pick)."
                ].join("\n"),
                bug: 4,
                fix: "- CI: тест на баг + smoke і регрес зачепленого модуля.",
                notes: { 2: "Від тегу релізу, а не від main — правильно.", 3: "Тест, що відтворює баг, — найкращий захист від повернення.", 6: "Без цього кроку баг повернеться в 4.14." },
                hint: "Що, якщо фікс зламає щось інше?",
                explanation: ["Поспіх — головна причина, чому hotfix ламає щось нове. Короткий smoke і регрес зачепленого займають хвилини і варті їх."],
                refs: [R.sre]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Теги", lang: "ts",
                prompt: "Познач тести тегами, щоб на кожен PR ішов smoke, а щоночі — повний регрес.",
                code: [
                    "test('login with valid user', { tag: '@smoke' }, async ({ page }) => { await page.goto('/login'); });",
                    "test('checkout with card', { tag: '@smoke' }, async ({ page }) => { await page.goto('/checkout'); });",
                    "test('discount for 1000+', { tag: '@smoke' }, async ({ page }) => { await page.goto('/cart'); });",
                    "test('export orders to CSV', { tag: '@smoke' }, async ({ page }) => { await page.goto('/orders'); });",
                    "test('upload profile avatar', { tag: '@smoke' }, async ({ page }) => { await page.goto('/profile'); });",
                    "test.skip('refund flow', async ({ page }) => { await page.goto('/refunds'); });"
                ].join("\n"),
                issues: [
                    { text: "Усе позначено `@smoke` — smoke перетворився на весь набір і перестав бути швидким", real: true, why: "Smoke — кілька головних сценаріїв; експорт CSV і аватар туди не належать." },
                    { text: "Тест повернення коштів мовчки вимкнено `test.skip` без причини й задачі", real: true, why: "Ризиковий сценарій випадає з регресу, і ніхто цього не помітить. Потрібні причина, посилання на задачу або `test.fixme`." },
                    { text: "Без тегу `@regression` нічний прогін не знайде жодного тесту", real: false, why: "Нічний повний регрес — це запуск без `--grep`: він бере всі тести." },
                    { text: "Синтаксис `{ tag: '@smoke' }` неправильний", real: false, why: "Правильний: це API тегів Playwright 1.42+." }
                ],
                explanation: ["AI виконав «познач тегами» буквально. Рев'юер питає: що реально має йти на кожен PR за 5 хвилин?"],
                refs: [R.tags]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Release workflow", lang: "yaml",
                prompt: "Напиши GitHub Actions workflow релізу: на тег v* — тести, потім деплой на prod.",
                code: [
                    "name: release",
                    "on:",
                    "  push:",
                    "    tags: ['v*']",
                    "jobs:",
                    "  test:",
                    "    runs-on: ubuntu-latest",
                    "    continue-on-error: true",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx playwright test --grep @smoke",
                    "  deploy:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: ./scripts/deploy.sh production"
                ].join("\n"),
                issues: [
                    { text: "У `deploy` немає `needs: test` — деплой іде паралельно з тестами, незалежно від результату", real: true, why: "Jobs без `needs` запускаються одночасно. «Потім» треба задати явно." },
                    { text: "`continue-on-error: true` робить падіння тестів невидимим для статусу workflow", real: true, why: "Навіть із `needs` упалі тести не зупинили б реліз." },
                    { text: "Не встановлено браузери (`npx playwright install --with-deps`)", real: true, why: "На чистому runner тести впадуть ще до запуску." },
                    { text: "Реліз за тегом `v*` — неправильна практика, треба лише push у main", real: false, why: "Тег версії — поширений і нормальний тригер релізу." }
                ],
                explanation: ["Найнебезпечніше в релізних workflow — те, що мовчки пропускає перевірки: відсутній `needs`, `continue-on-error`, `|| true`."],
                refs: [R.pwCi]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Hotfix", lang: "bash",
                prompt: "На prod баг у v4.13.0, а в main уже фічі для 4.14. Дай команди для hotfix.",
                code: [
                    "git switch main",
                    "git pull",
                    "git switch -c hotfix/payment-timeout",
                    "# fix the bug",
                    "git commit -am \"fix: payment timeout\"",
                    "git tag v4.13.1",
                    "git push origin hotfix/payment-timeout --tags"
                ].join("\n"),
                issues: [
                    { text: "Гілка від main потягне в hotfix невипущені фічі 4.14", real: true, why: "Hotfix роблять від тегу релізу: `git switch -c hotfix/payment-timeout v4.13.0`." },
                    { text: "Тег ставиться до тестів і CI — немає тесту, що відтворює баг, і регресу", real: true, why: "Тег — це вже реліз; спершу тест на баг і зелений CI." },
                    { text: "Немає кроку перенесення фікса в main", real: true, why: "Без merge чи cherry-pick баг повернеться в 4.14." },
                    { text: "Назва гілки має починатися з `release/`, інакше Git її не прийме", real: false, why: "Git не має правил щодо назв гілок за змістом; `hotfix/…` — звична конвенція." }
                ],
                explanation: ["AI дав робочі команди для звичайної фічі. Особливість hotfix — база гілки й повернення фікса в main."],
                refs: [R.ghReleases]
            },
            {
                id: "ai-004", type: "review", level: "basic", category: "Production smoke", lang: "ts",
                prompt: "Напиши smoke-тест, що запускатиметься на prod одразу після деплою.",
                code: [
                    "test('prod smoke: checkout', async ({ page }) => {",
                    "  await page.goto('https://shop.example.com');",
                    "  await page.getByRole('button', { name: 'Додати в кошик' }).first().click();",
                    "  await page.getByRole('link', { name: 'Кошик' }).click();",
                    "  await page.getByLabel('Номер картки').fill(process.env.QA_CARD ?? '');",
                    "  await page.getByRole('button', { name: 'Оплатити' }).click();",
                    "  await page.waitForTimeout(5000);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Справжня оплата на prod: реальне замовлення, списання, резерв товару", real: true, why: "Prod smoke не має створювати справжніх платежів; дійти до кроку оплати або використати позначений тестовий режим." },
                    { text: "Жодного `expect` — тест пройде, навіть якщо оплата впала з помилкою", real: true, why: "Smoke без перевірок завжди зелений." },
                    { text: "`waitForTimeout(5000)` замість очікування конкретного результату", real: true, why: "Фіксована пауза — або зайва, або замала. Чекати треба на `expect(...)`." },
                    { text: "URL зашитий у тест замість `baseURL` з конфігу", real: true, why: "Той самий smoke зручно запускати і на stage, і на prod." },
                    { text: "`process.env` не можна використовувати в тестах Playwright", real: false, why: "Можна: тести виконуються в Node, і секрети зазвичай беруться з env." }
                ],
                explanation: ["Prod smoke — про «чи живий реліз» без побічних ефектів: версія, логін, головні сторінки, сценарій до кроку з реальними наслідками."],
                refs: [R.sre]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "Feature flags", lang: "ts",
                prompt: "Нова оплата Apple Pay вийде за feature flag `applePay` (за замовчуванням вимкнений). Напиши тести.",
                code: [
                    "test.beforeEach(async ({ page }) => {",
                    "  await page.addInitScript(() => localStorage.setItem('flags', JSON.stringify({ applePay: true })));",
                    "});",
                    "",
                    "test('Apple Pay button is shown', async ({ page }) => {",
                    "  await page.goto('/checkout');",
                    "  await expect(page.getByRole('button', { name: 'Apple Pay' })).toBeVisible();",
                    "});",
                    "",
                    "test('checkout with Apple Pay', async ({ page }) => {",
                    "  await page.goto('/checkout');",
                    "  await page.getByRole('button', { name: 'Apple Pay' }).click();",
                    "  await expect(page.getByText('Замовлення оформлено')).toBeVisible();",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Перевірено лише стан «увімкнено», а реліз піде з вимкненим прапорцем — стара оплата без кнопки не перевірена", real: true, why: "Більшість користувачів спершу побачать саме стан «вимкнено»." },
                    { text: "Прапорець задано через localStorage — якщо справжні прапорці приходять із сервера, тест перевіряє не той механізм", real: true, why: "Перемикати прапорець треба так, як це робить продукт (API чи конфіг сервісу прапорців), інакше тест зелений, а в prod фіча не вмикається." },
                    { text: "`addInitScript` виконується після завантаження сторінки, тож прапорець не застосується", real: false, why: "Навпаки: init script виконується до скриптів сторінки." },
                    { text: "Замість `toBeVisible()` треба `expect(await locator.isVisible()).toBe(true)`", real: false, why: "Це гірше: `isVisible()` не чекає, а `toBeVisible()` — web-first assertion з очікуванням." }
                ],
                explanation: ["Для фічі за прапорцем мінімум — обидва стани. Плюс перевірка, що перемикання справді працює тим самим механізмом, що й у prod."],
                refs: [R.toggles]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Релізний цикл",
                task: "Розстав етапи релізу від заморожування коду до спостереження за prod.",
                steps: [
                    "code freeze: у реліз — лише фікси",
                    "збірка release candidate на stage",
                    "smoke на RC",
                    "регрес і приймання нових фіч, triage знайдених багів",
                    "go / no-go за release criteria",
                    "деплой на prod і production smoke",
                    "моніторинг помилок і метрик"
                ],
                hint: "Заморозити → зібрати → перевірити → вирішити → випустити → стежити.",
                explanation: ["Між кроками 4 і 5 — test summary report: що перевірено, що ні, відкриті баги й ризики."],
                refs: [R.sre]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Hotfix",
                task: "Розстав кроки hotfix.",
                steps: [
                    "гілка hotfix від тегу поточного релізу",
                    "тест, що відтворює баг (червоний)",
                    "фікс (тест зелений)",
                    "CI: smoke і регрес зачепленого модуля",
                    "реліз PATCH-версії і smoke на prod",
                    "перенести фікс у main"
                ],
                hint: "База → червоний тест → фікс → перевірки → реліз → не забути main.",
                explanation: ["Тест, написаний до фікса, доводить, що він ловить саме цей баг."],
                refs: [R.ghReleases]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Retest vs regression",
                front: "Retest vs regression testing.",
                back: [
                    "Retest (confirmation) — перевірити, що конкретний баг виправлено. Регрес — що зміна не зламала те, що працювало: поруч із фіксом, у залежних модулях, у головних сценаріях.",
                    "Після фікса потрібні обидва."
                ],
                keyPoints: ["retest — сам баг", "регрес — довкола", "обидва після фікса"],
                refs: [R.glossary]
            },
            {
                id: "f-002", type: "flash", level: "advanced", category: "Impact analysis",
                front: "Як вирішити, що регресити, коли часу мало?",
                back: [
                    "Impact analysis: що змінено (diff, задачі) → хто використовує цей код (спільні модулі, API, БД) → які сценарії через нього проходять. Далі за ризиком: імовірність поломки × ціна для бізнесу.",
                    "Змінене і залежне — глибоко, решта — smoke, повний — автоматично вночі."
                ],
                keyPoints: ["що змінено", "хто залежить", "ризик", "smoke решти"],
                refs: [R.istqb]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Регрес-набір",
                front: "Як тримати регрес-набір живим?",
                back: [
                    { list: [
                        "пріоритети P1/P2/P3;",
                        "видаляти застарілі й дублікати, оновлювати разом із фічами;",
                        "тест на кожен escaped defect;",
                        "стабільне й цінне — автоматизувати, розподіляючи по рівнях;",
                        "pesticide paradox: нові дані й сценарії, exploratory."
                    ] }
                ],
                keyPoints: ["пріоритети", "чистка", "escaped defects", "автоматизація", "pesticide paradox"],
                refs: [R.istqb]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Теги",
                front: "Теги й вибіркові запуски в Playwright.",
                back: [
                    { code: "test('…', { tag: ['@smoke', '@payments'] }, async () => {});\n// --grep @smoke    --grep-invert @slow\n// --only-changed=origin/main    --last-failed" },
                    "Smoke на PR, повний регрес — уночі без фільтра."
                ],
                keyPoints: ["tag", "--grep / --grep-invert", "--only-changed", "--last-failed"],
                refs: [R.tags, R.cli]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Релізний цикл",
                front: "Етапи релізу: freeze, RC, go / no-go.",
                back: [
                    "Code freeze (лише фікси) → release branch → release candidate на stage → smoke, регрес, приймання фіч, triage → test summary report → go / no-go → деплой, prod smoke, моніторинг → release notes."
                ],
                keyPoints: ["freeze", "RC на stage", "triage", "go / no-go", "prod smoke"],
                refs: [R.sre]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Release criteria",
                front: "Які бувають release criteria і якими вони мають бути?",
                back: [
                    "Перевірювані: smoke і регрес зелені; немає blocker і critical; P1-кейси пройдені; нові фічі прийняті; відомі major погоджені з PO й описані в release notes; є план відкату.",
                    "Не «команда відчуває» і не «90% кейсів» без пріоритету."
                ],
                keyPoints: ["перевірювані", "без blocker/critical", "P1 пройдені", "known issues погоджені", "план відкату"],
                refs: [R.istqb]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Звіт",
                front: "Що в test summary report перед релізом?",
                back: [
                    "Обсяг релізу; що перевірено і що **не** перевірено; результати (пройдено / впало / заблоковано); відкриті баги з severity; ризики; рекомендація QA.",
                    "QA рекомендує, рішення — за командою чи PO."
                ],
                keyPoints: ["обсяг", "не перевірено", "відкриті баги", "ризики", "рекомендація"],
                refs: [R.istqb]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Production smoke",
                front: "Що таке production smoke і чого в ньому не робити?",
                back: [
                    "Кілька коротких перевірок одразу після деплою: версія збірки, логін тестовим акаунтом, головні сторінки, ключовий сценарій без побічних ефектів + дашборди помилок.",
                    "Не робити: повний регрес на prod, справжні платежі й замовлення, масове створення даних."
                ],
                keyPoints: ["версія", "тестовий акаунт", "без побічних ефектів", "моніторинг"],
                refs: [R.sre]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Rollback vs hotfix",
                front: "Rollback чи hotfix?",
                back: [
                    "Rollback (або вимкнути прапорець) — коли зламане критичне і причина неясна: спершу повернути робочий стан.",
                    "Hotfix — коли причина ясна і фікс малий: гілка від тегу релізу, тест на баг, регрес зачепленого, PATCH-версія, фікс у main."
                ],
                keyPoints: ["rollback — швидко повернути", "hotfix — від тегу", "тест на баг", "фікс у main"],
                refs: [R.sre]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Безпечні релізи",
                front: "Feature flag, canary, blue-green: що це і що для QA?",
                back: [
                    { list: [
                        "feature flag — вмикати без деплою; тестувати обидва стани, прибирати старі;",
                        "canary — спершу мала частка користувачів; стежити за метриками нової версії;",
                        "blue-green — два середовища, перемикання трафіку; швидкий відкат, увага до міграцій БД."
                    ] }
                ],
                keyPoints: ["обидва стани прапорця", "частка користувачів", "перемикання трафіку", "метрики"],
                refs: [R.toggles, R.canary, R.blueGreen]
            }
        ]
    });
})();
