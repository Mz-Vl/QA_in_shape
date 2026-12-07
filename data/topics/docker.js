/**
 * Topic: Docker for test automation — images vs containers, the official Playwright image and
 * version matching, docker run flags (volumes, --rm, --ipc=host, -e), a Dockerfile for tests,
 * .dockerignore, docker compose for app + database + tests (service names as hosts, healthchecks,
 * depends_on conditions, volumes, down -v), containers in CI and debugging (logs, exec).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const DD = "https://docs.docker.com";
    const R = {
        overview: { title: "Docker Docs: What is a container?", url: `${DD}/get-started/docker-concepts/the-basics/what-is-a-container/` },
        run: { title: "Docker Docs: docker container run", url: `${DD}/reference/cli/docker/container/run/` },
        dockerfile: { title: "Docker Docs: Dockerfile reference", url: `${DD}/reference/dockerfile/` },
        ignore: { title: "Docker Docs: .dockerignore files", url: `${DD}/build/concepts/context/#dockerignore-files` },
        compose: { title: "Docker Docs: Compose file reference (services)", url: `${DD}/reference/compose-file/services/` },
        composeStartup: { title: "Docker Docs: Control startup order in Compose", url: `${DD}/compose/how-tos/startup-order/` },
        composeNetwork: { title: "Docker Docs: Networking in Compose", url: `${DD}/compose/how-tos/networking/` },
        composeDown: { title: "Docker Docs: docker compose down", url: `${DD}/reference/cli/docker/compose/down/` },
        logs: { title: "Docker Docs: docker container logs", url: `${DD}/reference/cli/docker/container/logs/` },
        pwDocker: { title: "Playwright: Docker", url: "https://playwright.dev/docs/docker" },
        pwCi: { title: "Playwright: Continuous Integration", url: "https://playwright.dev/docs/ci" },
        ghContainer: { title: "GitHub Docs: Running jobs in a container", url: "https://docs.github.com/en/actions/writing-workflows/choosing-where-your-workflow-runs/running-jobs-in-a-container" },
        ghServices: { title: "GitHub Docs: About service containers", url: "https://docs.github.com/en/actions/use-cases-and-examples/using-containerized-services/about-service-containers" }
    };

    QS.registerTopic({
        id: "docker",
        sources: [R.overview, R.pwDocker, R.compose, R.composeStartup],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Docker-контейнер — як ланчбокс: усе потрібне для обіду (код, залежності, налаштування) лежить усередині, і він однаковий хоч в офісі, хоч у парку. «У мене працює» перестає бути проблемою.",
            qa: "з Docker тести на ноутбуці й у CI йдуть в однаковому оточенні, а застосунок разом з базою піднімається однією командою."
        },
        intro: [
            {
                title: "Навіщо Docker тестувальнику",
                blocks: [
                    { list: [
                        "**однакове середовище** скрізь: локально, у колеги, на CI — без «у мене працює»;",
                        "залежності тестів (БД, Redis, mock-сервер) підіймаються однією командою;",
                        "візуальні тести: еталони скриншотів генеруються й порівнюються в одному образі;",
                        "**образ (image)** — шаблон: ОС, бібліотеки, браузери; **контейнер** — запущений екземпляр образу;",
                        "образи беруть з реєстру (Docker Hub, `mcr.microsoft.com`) за тегом: `postgres:16`, `mcr.microsoft.com/playwright:v1.49.0-noble`."
                    ] }
                ]
            },
            {
                title: "Playwright у контейнері",
                blocks: [
                    { list: [
                        "офіційний образ `mcr.microsoft.com/playwright:v<версія>-noble` містить браузери й системні залежності;",
                        "**версія образу має збігатися** з версією `@playwright/test` у `package.json`, інакше браузери не знайдуться;",
                        "`-v $(pwd):/work -w /work` — змонтувати проєкт у контейнер і зробити робочою текою;",
                        "`--rm` — видалити контейнер після завершення; `--ipc=host` — рекомендовано для Chromium (інакше може падати через нестачу спільної пам'яті);",
                        "`-e BASE_URL=...` — передати змінну середовища."
                    ] },
                    { code: "docker run --rm --ipc=host \\\n  -v \"$(pwd)\":/work -w /work \\\n  -e BASE_URL=https://staging.shop.example.com \\\n  mcr.microsoft.com/playwright:v1.49.0-noble \\\n  /bin/bash -c \"npm ci && npx playwright test\"" }
                ]
            },
            {
                title: "Dockerfile для тестів",
                blocks: [
                    { simple: "Dockerfile — рецепт, image — приготована за ним страва, яку можна заморозити й роздати, а container — порція, яку розігріли і їдять просто зараз." },
                    { list: [
                        "`FROM` — базовий образ; `WORKDIR` — робоча тека; `COPY` — файли в образ; `RUN` — команда при збірці; `CMD` — команда за замовчуванням при запуску;",
                        "спершу копіювати `package.json` і `package-lock.json` і робити `npm ci`, потім решту коду — так шар залежностей кешується;",
                        "**.dockerignore**: `node_modules`, `test-results`, `playwright-report`, `.env` — не тягнути зайве й секрети в образ;",
                        "секрети не вшивати в образ (`ENV PASSWORD=...`) — передавати при запуску."
                    ] },
                    { code: "FROM mcr.microsoft.com/playwright:v1.49.0-noble\nWORKDIR /work\nCOPY package.json package-lock.json ./\nRUN npm ci\nCOPY . .\nCMD [\"npx\", \"playwright\", \"test\"]" }
                ]
            },
            {
                title: "docker compose: застосунок + БД + тести",
                blocks: [
                    { simple: "docker compose — як комплексний обід: суп, друге й компот приходять разом і в правильному порядку, а не окремими замовленнями." },
                    { list: [
                        "`compose.yaml` описує кілька сервісів, мережу й томи; `docker compose up -d` — запустити у фоні;",
                        "сервіси бачать одне одного **за іменем сервісу**: тести ходять на `http://app:3000`, застосунок — на `db:5432`; `localhost` усередині контейнера — це сам контейнер;",
                        "`ports: \"3000:3000\"` — відкрити порт на хост-машину (для браузера з хоста);",
                        "`depends_on` з `condition: service_healthy` + `healthcheck` — чекати готовності БД, а не лише старту контейнера;",
                        "`docker compose down -v` — зупинити й видалити разом з томами (чиста БД для наступного прогону)."
                    ] },
                    { code: "services:\n  db:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: test\n    healthcheck:\n      test: [\"CMD-SHELL\", \"pg_isready -U postgres\"]\n      interval: 2s\n      retries: 15\n  app:\n    build: .\n    environment:\n      DATABASE_URL: postgres://postgres:test@db:5432/postgres\n    ports:\n      - \"3000:3000\"\n    depends_on:\n      db:\n        condition: service_healthy" }
                ]
            },
            {
                title: "Контейнери на CI",
                blocks: [
                    { list: [
                        "GitHub Actions: `container: mcr.microsoft.com/playwright:v1.49.0-noble` — увесь job у контейнері, браузери вже є;",
                        "`services:` у workflow — допоміжні контейнери (postgres, redis) поруч із job;",
                        "у контейнерному job сервіси доступні за іменем (`postgres:5432`), без контейнера — через `localhost` і проброшені порти;",
                        "або `docker compose up -d --wait` на звичайному раннері (`--wait` чекає healthcheck);",
                        "звіти й артефакти — з примонтованої теки, після прогону — `docker compose down -v`."
                    ] }
                ]
            },
            {
                title: "Дебаг контейнерів",
                blocks: [
                    { list: [
                        "`docker ps` — що запущено; `docker compose ps` — стан сервісів, зокрема healthy/unhealthy;",
                        "`docker compose logs -f app` — логи сервісу в реальному часі;",
                        "`docker compose exec db psql -U postgres` — зайти всередину контейнера й перевірити дані;",
                        "`docker compose config` — показати фінальний конфіг з підставленими змінними;",
                        "типові проблеми: тести стукають на `localhost` замість імені сервісу; БД ще не готова; стара версія образу (`docker compose pull`); зайнятий порт на хості."
                    ] },
                    { code: "docker compose up -d --wait\ndocker compose ps\ndocker compose logs --tail=50 app\ndocker compose exec db psql -U postgres -c 'select count(*) from orders;'\ndocker compose down -v" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Основи",
                question: "Чим образ відрізняється від контейнера?",
                options: [
                    { text: "Це синоніми", why: "Ні." },
                    { text: "Контейнер — шаблон, образ — запущений процес", why: "Навпаки." },
                    { text: "Образ — шаблон (ОС, бібліотеки, файли); контейнер — запущений екземпляр образу", why: "Так." },
                    { text: "Образ працює лише на Linux, контейнер — скрізь", why: "Ні." }
                ],
                answer: 2,
                explanation: ["З одного образу можна запустити багато контейнерів."],
                refs: [R.overview]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Playwright",
                scenario: "У контейнері `mcr.microsoft.com/playwright:v1.45.0-noble` тести падають: «Executable doesn't exist». У `package.json` — `@playwright/test` 1.49.0.",
                question: "Що виправити?",
                options: [
                    { text: "Узгодити версію образу з версією `@playwright/test` (v1.49.0)", why: "Так: кожна версія Playwright очікує свої браузери." },
                    { text: "Додати `--ipc=host`", why: "Не про відсутні браузери." },
                    { text: "Видалити `node_modules`", why: "Не допоможе." },
                    { text: "Запустити від root", why: "Не про це." }
                ],
                answer: 0,
                explanation: ["Оновлюючи Playwright, оновлюй і тег образу."],
                refs: [R.pwDocker]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Compose",
                scenario: "Застосунок і тести в compose. Тести звертаються до `http://localhost:3000` і отримують «connection refused».",
                question: "Чому?",
                options: [
                    { text: "Порт 3000 заборонений у Docker", why: "Ні." },
                    { text: "Треба HTTPS", why: "Ні." },
                    { text: "Compose не підтримує HTTP", why: "Ні." },
                    { text: "`localhost` у контейнері тестів — це сам контейнер тестів; треба `http://app:3000` (ім'я сервісу)", why: "Так." }
                ],
                answer: 3,
                explanation: ["Сервіси в одній compose-мережі бачать одне одного за іменами."],
                refs: [R.composeNetwork]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Compose",
                question: "Застосунок стартує раніше, ніж БД готова приймати з'єднання, і падає. `depends_on: [db]` вже є. Що додати?",
                options: [
                    { text: "`sleep 30` перед стартом застосунку", why: "Повільно й без гарантії." },
                    { text: "`healthcheck` у db і `depends_on: db: condition: service_healthy`", why: "Так: чекати готовності, а не старту." },
                    { text: "`restart: always` і чекати", why: "Маскує проблему." },
                    { text: "Запускати БД вручну заздалегідь", why: "Не відтворювано." }
                ],
                answer: 1,
                explanation: ["Звичайний `depends_on` чекає лише запуску контейнера."],
                refs: [R.composeStartup]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Playwright",
                question: "Навіщо прапорець `-v \"$(pwd)\":/work` у `docker run`?",
                options: [
                    { text: "Вмикає verbose-режим", why: "`-v` тут — volume." },
                    { text: "Задає версію образу", why: "Версія — у тегу." },
                    { text: "Монтує поточну теку проєкту в контейнер як `/work`", why: "Так: код і звіти спільні з хостом." },
                    { text: "Відкриває порт", why: "Порт — `-p`." }
                ],
                answer: 2,
                explanation: ["Звіт `playwright-report` після прогону з'явиться в теці проєкту на хості."],
                refs: [R.run]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Dockerfile",
                question: "Чому в Dockerfile спершу копіюють `package*.json` і роблять `npm ci`, а потім `COPY . .`?",
                options: [
                    { text: "Шар із залежностями кешується: зміна коду тестів не перевстановлює пакети", why: "Так." },
                    { text: "Інакше `npm ci` не працює", why: "Працює, але щоразу з нуля." },
                    { text: "Так вимагає Playwright", why: "Це загальна практика Docker." },
                    { text: "Щоб образ був більшим", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Кожна інструкція — шар; шар перебудовується, лише коли змінилися його вхідні файли."],
                refs: [R.dockerfile]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Dockerfile",
                question: "Що варто додати в `.dockerignore` проєкту автотестів?",
                options: [
                    { text: "`package.json`", why: "Він потрібен для встановлення." },
                    { text: "`playwright.config.ts`", why: "Потрібен для запуску." },
                    { text: "`tests/`", why: "Це самі тести." },
                    { text: "`node_modules`, `test-results`, `playwright-report`, `.env`", why: "Так: зайве й секрети." }
                ],
                answer: 3,
                explanation: ["`node_modules` з хоста ще й може бути зібраний під іншу ОС."],
                refs: [R.ignore]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Compose",
                question: "Як отримати чисту БД для кожного прогону compose?",
                options: [
                    { text: "`docker compose stop`", why: "Дані лишаються." },
                    { text: "`docker compose down -v` — видалити контейнери разом з томами", why: "Так." },
                    { text: "`docker compose restart`", why: "Дані лишаються." },
                    { text: "Перезавантажити комп'ютер", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Обережно: `-v` видаляє дані назавжди — лише для тестових томів."],
                refs: [R.composeDown]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Дебаг",
                question: "Сервіс `app` у compose постійно перезапускається. Що подивитися першим?",
                options: [
                    { text: "`docker compose logs app`", why: "Так: причина зазвичай у логах." },
                    { text: "`docker image prune`", why: "Видалить образи, причину не покаже." },
                    { text: "`docker compose down -v`", why: "Знищить стан, не з'ясувавши причини." },
                    { text: "Нічого, саме мине", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Далі — `docker compose ps` (стан і healthcheck) і `exec` усередину."],
                refs: [R.logs]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "CI",
                question: "Як у GitHub Actions запустити job у образі Playwright?",
                options: [
                    { text: "`runs-on: mcr.microsoft.com/playwright`", why: "`runs-on` — тип раннера, не образ." },
                    { text: "`uses: playwright/docker`", why: "Такого action немає." },
                    { text: "`container: mcr.microsoft.com/playwright:v1.49.0-noble`", why: "Так." },
                    { text: "`image:` на рівні workflow", why: "Немає такого ключа." }
                ],
                answer: 2,
                explanation: ["Тоді `npx playwright install --with-deps` не потрібен."],
                refs: [R.ghContainer, R.pwCi]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Безпека",
                question: "У Dockerfile є `ENV ADMIN_PASSWORD=Sup3rS3cret`. Чим це погано?",
                options: [
                    { text: "Нічим, так зручно", why: "Секрет вшито в образ." },
                    { text: "ENV не працює в Dockerfile", why: "Працює." },
                    { text: "Образ стане більшим", why: "Не в цьому проблема." },
                    { text: "Пароль назавжди в шарах образу — його побачить кожен, хто має доступ до образу", why: "Так: секрети передають при запуску." }
                ],
                answer: 3,
                explanation: [{ code: "docker run -e ADMIN_PASSWORD=\"$ADMIN_PASSWORD\" my-tests" }],
                refs: [R.dockerfile]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Compose",
                question: "Що робить `ports: - \"5432:5432\"` у сервісі db?",
                options: [
                    { text: "Дає доступ контейнерам між собою", why: "Між собою вони бачаться без цього." },
                    { text: "Відкриває порт БД на хост-машині: `localhost:5432` з хоста веде в контейнер", why: "Так." },
                    { text: "Змінює порт усередині БД", why: "Ні." },
                    { text: "Закриває порт", why: "Навпаки." }
                ],
                answer: 1,
                explanation: ["Формат: `хост:контейнер`. Якщо 5432 на хості зайнятий — `5433:5432`."],
                refs: [R.compose]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Playwright",
                question: "Навіщо `--ipc=host` при запуску Chromium у Docker?",
                options: [
                    { text: "Без нього Chromium може падати через нестачу спільної пам'яті", why: "Так: рекомендація документації Playwright." },
                    { text: "Відкриває доступ до інтернету", why: "Ні." },
                    { text: "Пришвидшує збірку образу", why: "Ні." },
                    { text: "Вмикає headed-режим", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Альтернатива — збільшити `--shm-size`."],
                refs: [R.pwDocker]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Основи",
                question: "Яку головну проблему тестувальника розв'язує Docker?",
                options: [
                    { text: "Пише тести замість людини", why: "Ні." },
                    { text: "Робить тести швидшими в 10 разів", why: "Не головне." },
                    { text: "Знаходить баги", why: "Ні." },
                    { text: "Однакове відтворюване середовище локально й на CI, залежності однією командою", why: "Так." }
                ],
                answer: 3,
                explanation: ["«У мене працює» → «працює в образі X»."],
                refs: [R.overview]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Compose", lang: "bash",
                context: "Підніми всі сервіси compose у фоні.",
                task: "Допиши прапорець.",
                code: "docker compose up {{blank}}",
                accept: ["-d", "--detach"],
                hint: "Detached.",
                explanation: ["`--wait` додатково дочекається healthcheck."],
                refs: [R.compose]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Compose", lang: "bash",
                context: "Зупини сервіси й видали томи (чиста БД).",
                task: "Допиши прапорець.",
                code: "docker compose down {{blank}}",
                accept: ["-v", "--volumes"],
                hint: "Volumes.",
                explanation: ["Лише для тестових даних."],
                refs: [R.composeDown]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Дебаг", lang: "bash",
                context: "Подивись логи сервісу `app` в реальному часі.",
                task: "Допиши підкоманду.",
                code: "docker compose {{blank}} -f app",
                accept: ["logs"],
                hint: "Журнали.",
                explanation: ["`--tail=50` — лише останні рядки."],
                refs: [R.logs]
            },
            {
                id: "w-004", type: "write", level: "advanced", category: "Дебаг", lang: "bash",
                context: "Виконай SQL-запит усередині запущеного контейнера db.",
                task: "Допиши підкоманду.",
                code: "docker compose {{blank}} db psql -U postgres -c 'select count(*) from orders;'",
                accept: ["exec"],
                mistakes: [{ match: "^run$", example: "run", say: "`run` створить новий контейнер; у запущений — `exec`." }],
                hint: "Execute.",
                explanation: ["Зручно перевіряти дані, створені тестами."],
                refs: [R.compose]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Playwright", lang: "bash",
                context: "Видали контейнер автоматично після завершення тестів.",
                task: "Допиши прапорець.",
                code: "docker run {{blank}} --ipc=host -v \"$(pwd)\":/work -w /work mcr.microsoft.com/playwright:v1.49.0-noble npx playwright test",
                accept: ["--rm"],
                hint: "Remove.",
                explanation: ["Інакше зупинені контейнери накопичуються."],
                refs: [R.run]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Dockerfile", lang: "text",
                context: "Інструкція Dockerfile, що задає базовий образ.",
                task: "Назва інструкції?",
                accept: ["from"],
                hint: "Звідки.",
                explanation: ["Наприклад, `FROM mcr.microsoft.com/playwright:v1.49.0-noble`."],
                refs: [R.dockerfile]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Dockerfile", lang: "text",
                context: "Файл зі списком того, що не потрапляє в контекст збірки образу.",
                task: "Назва файлу?",
                accept: [".dockerignore", "dockerignore"],
                hint: "Як .gitignore.",
                explanation: ["node_modules, звіти, .env."],
                refs: [R.ignore]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Compose", lang: "text",
                context: "Умова `depends_on`, що чекає, поки healthcheck сервісу стане успішним.",
                task: "Допиши значення.",
                code: "depends_on:\n  db:\n    condition: {{blank}}",
                accept: ["service_healthy"],
                mistakes: [{ match: "^service_started$", example: "service_started", say: "`service_started` чекає лише запуску контейнера." }],
                hint: "service_…",
                explanation: ["Потрібен `healthcheck` у сервісі db."],
                refs: [R.composeStartup]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Compose", lang: "text",
                context: "Тести в compose звертаються до сервісу `app` на порту 3000.",
                task: "Який хост вказати в BASE_URL (http://…:3000)?",
                accept: ["app"],
                mistakes: [{ match: "^localhost$", example: "localhost", say: "`localhost` — це сам контейнер тестів; потрібне ім'я сервісу." }],
                hint: "Ім'я сервісу.",
                explanation: ["`BASE_URL=http://app:3000`."],
                refs: [R.composeNetwork]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Playwright", lang: "bash",
                context: "Рекомендований прапорець для стабільного Chromium у контейнері.",
                task: "Допиши прапорець.",
                code: "docker run --rm {{blank}} -v \"$(pwd)\":/work -w /work mcr.microsoft.com/playwright:v1.49.0-noble npx playwright test",
                accept: ["--ipc=host"],
                hint: "Спільна пам'ять із хостом.",
                explanation: ["Або збільшений `--shm-size`."],
                refs: [R.pwDocker]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Playwright", lang: "bash",
                context: "Передай у контейнер змінну BASE_URL.",
                task: "Допиши прапорець.",
                code: "docker run --rm {{blank}} BASE_URL=https://staging.shop.example.com my-tests",
                accept: ["-e", "--env"],
                hint: "Environment.",
                explanation: ["Секрети передають так само, а не вшивають в образ."],
                refs: [R.run]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Compose", lang: "bash",
                context: "Підніми сервіси у фоні й дочекайся, поки healthcheck усіх стане успішним.",
                task: "Допиши прапорець.",
                code: "docker compose up -d {{blank}}",
                accept: ["--wait"],
                hint: "Чекати.",
                explanation: ["Зручно на CI перед запуском тестів."],
                refs: [R.compose]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Compose", lang: "yaml",
                context: "Тести в контейнері `tests` не можуть з'єднатися із застосунком: connection refused.",
                code: [
                    "services:",
                    "  app:",
                    "    build: .",
                    "    ports:",
                    "      - \"3000:3000\"",
                    "  tests:",
                    "    image: mcr.microsoft.com/playwright:v1.49.0-noble",
                    "    environment:",
                    "      BASE_URL: http://localhost:3000",
                    "    depends_on:",
                    "      - app"
                ].join("\n"),
                bug: 9,
                fix: "      BASE_URL: http://app:3000",
                notes: { 3: "Збірка застосунку.", 5: "Порт на хост — для браузера з хоста.", 7: "Образ Playwright.", 11: "Порядок старту." },
                hint: "Що таке localhost усередині контейнера тестів?",
                explanation: ["Усередині контейнера `localhost` — це він сам. Застосунок доступний за іменем сервісу `app`."],
                refs: [R.composeNetwork]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Playwright", lang: "bash",
                context: "Скрипт запуску тестів у Docker: тести падають з «Executable doesn't exist». У package.json — `@playwright/test` 1.49.0.",
                code: [
                    "#!/usr/bin/env bash",
                    "set -euo pipefail",
                    "docker run --rm --ipc=host \\",
                    "  -v \"$(pwd)\":/work -w /work \\",
                    "  mcr.microsoft.com/playwright:v1.40.0-jammy \\",
                    "  /bin/bash -c \"npm ci && npx playwright test\""
                ].join("\n"),
                bug: 5,
                fix: "  mcr.microsoft.com/playwright:v1.49.0-noble \\",
                notes: { 2: "Зупинка при помилці — добре.", 3: "Рекомендовані прапорці.", 4: "Монтування проєкту.", 6: "Встановлення й запуск." },
                hint: "Порівняй версії.",
                explanation: ["Версія образу має збігатися з версією `@playwright/test`."],
                refs: [R.pwDocker]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Compose", lang: "yaml",
                context: "Застосунок падає при старті: «connection refused» до БД, хоча `depends_on` є.",
                code: [
                    "services:",
                    "  db:",
                    "    image: postgres:16",
                    "    environment:",
                    "      POSTGRES_PASSWORD: test",
                    "  app:",
                    "    build: .",
                    "    environment:",
                    "      DATABASE_URL: postgres://postgres:test@db:5432/postgres",
                    "    depends_on:",
                    "      - db"
                ].join("\n"),
                bug: 3,
                fix: "    image: postgres:16\n    healthcheck:\n      test: [\"CMD-SHELL\", \"pg_isready -U postgres\"]\n      interval: 2s\n      retries: 15",
                notes: { 5: "Пароль для тестової БД.", 9: "Хост `db` — ім'я сервісу, правильно.", 11: "Порядок старту." },
                hint: "Як compose дізнається, що БД готова?",
                explanation: ["Без healthcheck compose знає лише, що контейнер стартував. Додай healthcheck і `condition: service_healthy` в app."],
                refs: [R.composeStartup]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Dockerfile", lang: "text",
                context: "Dockerfile для тестів. Один рядок робить образ небезпечним для публікації в реєстр.",
                code: [
                    "FROM mcr.microsoft.com/playwright:v1.49.0-noble",
                    "WORKDIR /work",
                    "ENV ADMIN_PASSWORD=Sup3rS3cret",
                    "COPY package.json package-lock.json ./",
                    "RUN npm ci",
                    "COPY . .",
                    "CMD [\"npx\", \"playwright\", \"test\"]"
                ].join("\n"),
                bug: 3,
                fix: "ENV CI=true",
                notes: { 1: "Образ Playwright з потрібною версією.", 2: "Робоча тека.", 4: "Спершу маніфести — кеш шару.", 5: "Залежності.", 6: "Код тестів.", 7: "Запуск за замовчуванням." },
                hint: "Що лишиться в шарах образу?",
                explanation: ["Секрет у `ENV` вшивається в образ. Пароль передають при запуску: `docker run -e ADMIN_PASSWORD=...`."],
                refs: [R.dockerfile]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "CI", lang: "yaml",
                prompt: "Запусти e2e у GitHub Actions у контейнері Playwright з Postgres.",
                code: [
                    "name: e2e",
                    "on: [pull_request]",
                    "jobs:",
                    "  e2e:",
                    "    runs-on: ubuntu-latest",
                    "    container: mcr.microsoft.com/playwright:v1.49.0-noble",
                    "    services:",
                    "      postgres:",
                    "        image: postgres:16",
                    "        env:",
                    "          POSTGRES_PASSWORD: test",
                    "    env:",
                    "      DATABASE_URL: postgres://postgres:test@localhost:5432/postgres",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx playwright test"
                ].join("\n"),
                issues: [
                    { text: "У контейнерному job сервіс доступний за іменем `postgres`, а не `localhost`", real: true, why: "`@postgres:5432`." },
                    { text: "Немає healthcheck для postgres — тести можуть стартувати до готовності БД", real: true, why: "`options: --health-cmd pg_isready ...`." },
                    { text: "Звіт не зберігається як артефакт", real: true, why: "`upload-artifact` з `if: always()`." },
                    { text: "У контейнері Playwright треба ще `npx playwright install --with-deps`", real: false, why: "Браузери вже є в образі." }
                ],
                explanation: ["Мережа контейнерного job — як у compose: імена сервісів."],
                refs: [R.ghServices, R.ghContainer]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Dockerfile", lang: "bash",
                prompt: "Збери образ з тестами й запусти його.",
                code: [
                    "docker build -t my-tests .",
                    "docker run my-tests",
                    "docker run my-tests",
                    "docker ps -a"
                ].join("\n"),
                issues: [
                    { text: "Без `--rm` зупинені контейнери накопичуються (видно в `docker ps -a`)", real: true, why: "`docker run --rm`." },
                    { text: "Звіти лишаються всередині контейнера — немає volume для `playwright-report`", real: true, why: "`-v \"$(pwd)/playwright-report\":/work/playwright-report`." },
                    { text: "Немає `--ipc=host` для Chromium", real: true, why: "Рекомендація Playwright." },
                    { text: "`docker build` без `-f` не знайде Dockerfile", real: false, why: "За замовчуванням бере `./Dockerfile`." }
                ],
                explanation: ["Контейнер — тимчасовий: усе, що треба зберегти, — через volume."],
                refs: [R.run, R.pwDocker]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Compose", lang: "yaml",
                prompt: "Опиши compose для тестів: застосунок, БД, тести.",
                code: [
                    "services:",
                    "  db:",
                    "    image: postgres:latest",
                    "    environment:",
                    "      POSTGRES_PASSWORD: test",
                    "  app:",
                    "    build: .",
                    "    depends_on:",
                    "      - db",
                    "  tests:",
                    "    image: mcr.microsoft.com/playwright:latest",
                    "    command: npx playwright test"
                ].join("\n"),
                issues: [
                    { text: "Теги `latest` — середовище змінюється без попередження, прогони невідтворювані", real: true, why: "Фіксовані версії: `postgres:16`, `playwright:v1.49.0-noble`." },
                    { text: "Сервіс tests не має коду (volume) і робочої теки", real: true, why: "`volumes: [\".:/work\"]`, `working_dir: /work`." },
                    { text: "tests не чекає готовності app і не знає BASE_URL", real: true, why: "`depends_on` з healthcheck і `BASE_URL: http://app:3000`." },
                    { text: "В одному compose не можна мати три сервіси", real: false, why: "Можна скільки завгодно." }
                ],
                explanation: ["Відтворюваність починається з фіксованих версій."],
                refs: [R.compose, R.pwDocker]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Дебаг", lang: "bash",
                prompt: "Тести в compose падають, полагодь.",
                code: [
                    "docker compose down -v",
                    "docker system prune -af",
                    "docker compose up -d",
                    "sleep 60",
                    "npx playwright test"
                ].join("\n"),
                issues: [
                    { text: "Спершу треба з'ясувати причину: `docker compose ps`, `logs` — а не все знищити", real: true, why: "Знищено стан, у якому був баг." },
                    { text: "`docker system prune -af` видаляє всі образи й контейнери на машині, не лише цього проєкту", real: true, why: "Надмірно й руйнівно." },
                    { text: "`sleep 60` замість очікування healthcheck", real: true, why: "`docker compose up -d --wait`." },
                    { text: "`docker compose down -v` — синтаксична помилка", real: false, why: "Валідна команда." }
                ],
                explanation: ["Дебаг: стан → логи → exec → гіпотеза. «Знести все» — останній крок."],
                refs: [R.logs, R.composeDown]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Dockerfile", lang: "bash",
                prompt: "Створи .dockerignore і збери образ тестів.",
                code: [
                    "cat > .dockerignore <<'EOF'",
                    "playwright-report",
                    "EOF",
                    "docker build -t my-tests ."
                ].join("\n"),
                issues: [
                    { text: "`node_modules` не виключено — величезний контекст і пакети, зібрані під ОС хоста", real: true, why: "Додати `node_modules`." },
                    { text: "`.env` із секретами потрапить в образ", real: true, why: "Додати `.env`." },
                    { text: "`test-results` теж зайві", real: true, why: "Додати `test-results`." },
                    { text: "heredoc не можна використовувати для створення файлу", real: false, why: "Можна." }
                ],
                explanation: [".dockerignore — і про швидкість, і про безпеку."],
                refs: [R.ignore]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Compose",
                task: "Розстав кроки прогону тестів з compose на CI.",
                steps: [
                    "docker compose up -d --wait",
                    "перевірити стан сервісів (docker compose ps)",
                    "запустити тести з BASE_URL на сервіс",
                    "зберегти звіт як артефакт",
                    "docker compose down -v"
                ],
                hint: "Підняти → перевірити → тести → звіт → прибрати.",
                explanation: ["Прибирання — навіть якщо тести впали (`if: always()`)."],
                refs: [R.compose, R.composeDown]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Dockerfile",
                task: "Розстав інструкції Dockerfile для тестів.",
                steps: [
                    "FROM mcr.microsoft.com/playwright:v1.49.0-noble",
                    "WORKDIR /work",
                    "COPY package.json package-lock.json ./",
                    "RUN npm ci",
                    "COPY . .",
                    "CMD [\"npx\", \"playwright\", \"test\"]"
                ],
                hint: "Основа → тека → маніфести → залежності → код → команда.",
                explanation: ["Такий порядок кешує шар залежностей."],
                refs: [R.dockerfile]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Основи",
                front: "Образ vs контейнер.",
                back: ["Образ — шаблон (ОС, бібліотеки, файли) з тегом версії. Контейнер — запущений екземпляр образу, тимчасовий."],
                keyPoints: ["шаблон", "екземпляр", "тег"],
                refs: [R.overview]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Playwright",
                front: "Playwright у Docker: головні правила.",
                back: ["Офіційний образ `mcr.microsoft.com/playwright:v<версія>-noble`; версія = `@playwright/test`; `--ipc=host`; volume з проєктом; `--rm`."],
                keyPoints: ["офіційний образ", "та сама версія", "--ipc=host", "volume"],
                refs: [R.pwDocker]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Dockerfile",
                front: "Основні інструкції Dockerfile.",
                back: ["FROM — основа; WORKDIR — тека; COPY — файли; RUN — команда збірки; CMD — команда запуску; ENV — змінні (не для секретів)."],
                keyPoints: ["FROM", "COPY", "RUN", "CMD"],
                refs: [R.dockerfile]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Dockerfile",
                front: "Кеш шарів і .dockerignore.",
                back: ["Спершу `package*.json` + `npm ci`, потім `COPY . .` — зміна коду не перевстановлює пакети. `.dockerignore`: node_modules, звіти, .env."],
                keyPoints: ["маніфести першими", "кеш", "node_modules", ".env"],
                refs: [R.dockerfile, R.ignore]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Compose",
                front: "Мережа в compose.",
                back: ["Сервіси бачать одне одного за іменем (`app:3000`, `db:5432`). `localhost` у контейнері — він сам. `ports` — для доступу з хоста."],
                keyPoints: ["ім'я сервісу", "не localhost", "ports для хоста"],
                refs: [R.composeNetwork]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "Compose",
                front: "Як чекати готовності БД?",
                back: ["`healthcheck` у сервісі БД + `depends_on: db: condition: service_healthy`; на CI — `docker compose up -d --wait`. Не `sleep`."],
                keyPoints: ["healthcheck", "service_healthy", "--wait", "не sleep"],
                refs: [R.composeStartup]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Compose",
                front: "Основні команди compose.",
                back: ["`up -d` (`--wait`), `ps`, `logs -f <svc>`, `exec <svc> <cmd>`, `config`, `down -v`."],
                keyPoints: ["up", "ps", "logs", "exec", "down -v"],
                refs: [R.compose]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "CI",
                front: "Контейнери в GitHub Actions.",
                back: ["`container:` — job в образі (браузери вже є); `services:` — БД поруч; у контейнерному job сервіси — за іменем, з healthcheck в `options`."],
                keyPoints: ["container", "services", "ім'я сервісу", "healthcheck"],
                refs: [R.ghContainer, R.ghServices]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Безпека",
                front: "Секрети й Docker.",
                back: ["Не вшивати в образ (`ENV`, `COPY .env`). Передавати при запуску (`-e`, `env_file`) або через secrets CI. `.env` — у .dockerignore."],
                keyPoints: ["не в образ", "-e при запуску", ".dockerignore"],
                refs: [R.dockerfile]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Дебаг",
                front: "Типові проблеми тестів у Docker.",
                back: ["localhost замість імені сервісу; БД ще не готова; версія образу ≠ Playwright; зайнятий порт; latest-теги; звіти лишилися в контейнері без volume."],
                keyPoints: ["localhost", "готовність", "версія", "volume"],
                refs: [R.logs, R.pwDocker]
            }
        ]
    });
})();
