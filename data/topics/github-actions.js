/**
 * Topic: GitHub Actions and CI for automated tests — workflow anatomy, triggers, jobs and steps,
 * Playwright on CI, artifacts (report, trace), matrix and sharding, secrets, caching, concurrency,
 * required checks; Jenkins and GitLab CI as concepts.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 * YAML snippets (bug, review) are checked by tests/helpers/yaml-lint.ts.
 */
(function () {
    const GH = "https://docs.github.com/en/actions";
    const R = {
        syntax: { title: "GitHub Docs: Workflow syntax", url: `${GH}/writing-workflows/workflow-syntax-for-github-actions` },
        events: { title: "GitHub Docs: Events that trigger workflows", url: `${GH}/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows` },
        matrix: { title: "GitHub Docs: Using a matrix for your jobs", url: `${GH}/writing-workflows/choosing-what-your-workflow-does/running-variations-of-jobs-in-a-workflow` },
        secrets: { title: "GitHub Docs: Using secrets in GitHub Actions", url: `${GH}/security-for-github-actions/security-guides/using-secrets-in-github-actions` },
        artifacts: { title: "GitHub Docs: Storing workflow data as artifacts", url: `${GH}/writing-workflows/choosing-what-your-workflow-does/storing-and-sharing-data-from-a-workflow` },
        caching: { title: "GitHub Docs: Caching dependencies", url: `${GH}/writing-workflows/choosing-what-your-workflow-does/caching-dependencies-to-speed-up-workflows` },
        concurrency: { title: "GitHub Docs: Control the concurrency of workflows and jobs", url: `${GH}/writing-workflows/choosing-what-your-workflow-does/control-the-concurrency-of-workflows-and-jobs` },
        expressions: { title: "GitHub Docs: Evaluate expressions (status check functions)", url: `${GH}/writing-workflows/choosing-what-your-workflow-does/evaluate-expressions-in-workflows-and-actions` },
        protected: { title: "GitHub Docs: About protected branches", url: "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches" },
        pwCi: { title: "Playwright: Continuous Integration", url: "https://playwright.dev/docs/ci" },
        pwCiGha: { title: "Playwright: Setting up CI (GitHub Actions)", url: "https://playwright.dev/docs/ci-intro" },
        pwSharding: { title: "Playwright: Sharding", url: "https://playwright.dev/docs/test-sharding" },
        jenkins: { title: "Jenkins: Pipeline syntax", url: "https://www.jenkins.io/doc/book/pipeline/syntax/" },
        gitlab: { title: "GitLab: CI/CD YAML syntax", url: "https://docs.gitlab.com/ci/yaml/" }
    };

    QS.registerTopic({
        id: "github-actions",
        sources: [R.syntax, R.pwCiGha, R.pwSharding, R.secrets],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "CI — як контроль якості на конвеєрі заводу: кожна нова деталь (коміт) автоматично проходить перевірки, перш ніж потрапити на склад (main). GitHub Actions — сам конвеєр, а workflow — інструкція для нього.",
            qa: "тести мають цінність, лише коли запускаються самі й на кожну зміну. CI робить їх сторожем, а не інструментом, про який згадують перед релізом."
        },
        intro: [
            {
                title: "Анатомія workflow",
                blocks: [
                    "Workflow — YAML-файл у `.github/workflows/`. **Події** (`on`) запускають **jobs**; job виконується на **runner** і складається з **steps**: `uses` — готова action, `run` — shell-команда.",
                    { code: "name: e2e\non:\n  pull_request:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    timeout-minutes: 30\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n          cache: npm\n      - run: npm ci\n      - run: npx playwright install --with-deps\n      - run: npx playwright test\n      - uses: actions/upload-artifact@v4\n        if: ${{ !cancelled() }}\n        with:\n          name: playwright-report\n          path: playwright-report/\n          retention-days: 14" },
                    "Jobs за замовчуванням ідуть **паралельно** на різних машинах; порядок задає `needs: [build]`. Кроки одного job — по черзі, на одній машині.",
                    { diagram: "ci-pipeline" },
                ]
            },
            {
                title: "Тригери",
                blocks: [
                    { list: [
                        "`pull_request` — перевірка PR перед мерджем;",
                        "`push` з `branches: [main]` — після мерджу (часто — деплой);",
                        "`schedule` з `cron: '0 3 * * 1-5'` — нічний регрес; час у **UTC**, запускається з default-гілки;",
                        "`workflow_dispatch` — кнопка «Run workflow», можна з `inputs` (наприклад, стенд)."
                    ] },
                    "У GitHub Actions змінна `CI=true` встановлена автоматично — саме її читає `playwright.config.ts` (`retries`, `forbidOnly`, `workers`)."
                ]
            },
            {
                title: "Артефакти: звіт і trace",
                blocks: [
                    "Після запуску машина зникає разом з файлами. Звіт, trace, скріншоти треба зберегти як **artifact** — `actions/upload-artifact`.",
                    { list: [
                        "`if: ${{ !cancelled() }}` — завантажити й тоді, коли тести впали (за замовчуванням крок після падіння не виконується);",
                        "`retention-days` — скільки зберігати;",
                        "у v4 імена артефактів в одному запуску мають бути **унікальні**: для шардів — `blob-report-${{ matrix.shardIndex }}`."
                    ] },
                    "`always()` спрацює навіть при скасуванні запуску; `!cancelled()` — при успіху й падінні, але не при скасуванні. Для звітів зазвичай досить другого."
                ]
            },
            {
                title: "Matrix і шардинг",
                blocks: [
                    { simple: "Matrix — як перевірити той самий рецепт у трьох духовках одночасно. Шардинг — як розділити 300 тарілок між чотирма посудомийниками: кожен миє свою чверть." },
                    "Matrix запускає той самий job з різними значеннями: браузери, версії Node, шарди.",
                    { code: "jobs:\n  test:\n    runs-on: ubuntu-latest\n    strategy:\n      fail-fast: false\n      matrix:\n        shardIndex: [1, 2, 3, 4]\n        shardTotal: [4]\n    steps:\n      # checkout, setup-node, npm ci, playwright install ...\n      - run: npx playwright test --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }}\n      - uses: actions/upload-artifact@v4\n        if: ${{ !cancelled() }}\n        with:\n          name: blob-report-${{ matrix.shardIndex }}\n          path: blob-report/\n  merge-reports:\n    needs: [test]\n    if: ${{ !cancelled() }}\n    runs-on: ubuntu-latest\n    steps:\n      # checkout, setup-node, npm ci ...\n      - uses: actions/download-artifact@v4\n        with:\n          path: all-blob-reports\n          pattern: blob-report-*\n          merge-multiple: true\n      - run: npx playwright merge-reports --reporter html ./all-blob-reports" },
                    "`fail-fast: false` — інакше падіння одного шарда **скасує** решту, і звіт буде неповним. Репортер шардів — `blob` (у конфігу: `reporter: process.env.CI ? 'blob' : 'html'`)."
                ]
            },
            {
                title: "Секрети, кеш, concurrency",
                blocks: [
                    { simple: "Секрет — як ключ у сейфі: інструкція (workflow) каже «візьми ключ із сейфа», але сам ключ ніде не записаний. Кеш — як заготовки з минулої зміни: не треба щоразу заново встановлювати залежності." },
                    { list: [
                        "**Секрети** — Settings → Secrets and variables → Actions; у workflow: `env: TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}`. У логах маскуються, але `echo` у файл чи base64 маскування обійде. Для PR з **форків** секрети недоступні.",
                        "**Кеш**: `setup-node` з `cache: npm` кешує завантажені пакети. Браузери Playwright кешувати не радять: відновлення з кешу займає приблизно стільки ж, скільки завантаження, а системні залежності все одно ставити.",
                        "**concurrency**: `group: ${{ github.workflow }}-${{ github.ref }}` з `cancel-in-progress: true` — новий push у PR скасовує застарілий запуск.",
                        "**Required checks** (branch protection): PR не змерджиш, поки CI червоний."
                    ] }
                ]
            },
            {
                title: "Jenkins і GitLab: ті самі ідеї",
                blocks: [
                    { list: [
                        "**Jenkins**: `Jenkinsfile` у репозиторії, `pipeline { agent … stages { stage('Test') { steps { sh 'npx playwright test' } } } post { always { … } } }`. `post { always }` — аналог `if: always()` для звітів.",
                        "**GitLab CI**: `.gitlab-ci.yml`, `stages`, jobs з `script`; артефакти — `artifacts: { when: always, paths: [playwright-report/], expire_in: 1 week }`; шардинг — `parallel: 4` і `--shard=$CI_NODE_INDEX/$CI_NODE_TOTAL`."
                    ] },
                    "Що спільне для будь-якої CI: тригери, ізольоване середовище (часто Docker-образ Playwright), секрети зі сховища, артефакти навіть при падінні, паралельність, обов'язкова перевірка перед мерджем."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Анатомія",
                question: "Де мають лежати workflow-файли GitHub Actions?",
                options: [
                    { text: "У `.github/workflows/` з розширенням `.yml` або `.yaml`", why: "Так: GitHub шукає workflow лише там." },
                    { text: "У корені репозиторію, файл `github-actions.yml`", why: "GitHub такий файл не побачить." },
                    { text: "У `.ci/` з будь-якою назвою", why: "Це не шлях GitHub Actions." },
                    { text: "У `package.json`, секція `workflows`", why: "`package.json` — для npm, не для CI." }
                ],
                answer: 0,
                explanation: ["Файлів може бути кілька: `pr.yml`, `nightly.yml`, `deploy.yml`."],
                refs: [R.syntax]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Jobs і steps",
                scenario: "У workflow два jobs: `lint` і `e2e`, без `needs`.",
                question: "Як вони виконаються?",
                options: [
                    { text: "По черзі в порядку оголошення", why: "Порядок оголошення не впливає: без `needs` jobs незалежні." },
                    { text: "В одному job, бо файл один", why: "Кожен job — окремий запуск на своєму runner." },
                    { text: "Паралельно, кожен на своїй машині", why: "Так: щоб `e2e` чекав `lint`, потрібно `needs: [lint]`." },
                    { text: "Лише перший; другий треба запускати вручну", why: "Запускаються всі jobs, що підходять під подію." }
                ],
                answer: 2,
                explanation: ["Між jobs немає спільної файлової системи: передати файли — через артефакти."],
                refs: [R.syntax]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Артефакти",
                scenario: "Тести впали на CI, але в запуску немає артефакту зі звітом. Крок `upload-artifact` стоїть після тестів, без `if`.",
                question: "Чому?",
                options: [
                    { text: "Артефакти зберігаються лише для успішних запусків", why: "Зберігаються будь-які — якщо крок виконався." },
                    { text: "Після кроку, що впав, наступні кроки за замовчуванням не виконуються; потрібно `if: ${{ !cancelled() }}`", why: "Так: тому звіт пропадає саме тоді, коли він найпотрібніший." },
                    { text: "Звіт треба комітити в репозиторій", why: "Звіти не комітять; для них і є артефакти." },
                    { text: "Потрібна платна підписка", why: "Артефакти доступні й у безкоштовному плані (з лімітами сховища)." }
                ],
                answer: 1,
                explanation: ["Те саме для `trace.zip`, скріншотів, відео: усе, що потрібне для розбору падіння."],
                refs: [R.artifacts, R.expressions]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Тригери",
                question: "Як запускати регрес щоночі о 3:00 за Києвом (UTC+2 взимку)?",
                options: [
                    { text: "`schedule: - cron: '0 3 * * *'`", why: "Cron у GitHub Actions — у UTC: це 5:00 за Києвом." },
                    { text: "`on: nightly`", why: "Такої події немає." },
                    { text: "`workflow_dispatch` з часом", why: "Це ручний запуск, не розклад." },
                    { text: "`schedule: - cron: '0 1 * * *'`", why: "Так: 1:00 UTC = 3:00 за Києвом взимку (влітку — 4:00, cron не знає про перехід на літній час)." }
                ],
                answer: 3,
                explanation: ["Ще нюанс: розклад запускається лише з default-гілки, і в години пік може затримуватися."],
                refs: [R.events]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Шардинг",
                scenario: "Matrix з 4 шардами. Шард 2 упав, а шарди 3 і 4 позначені cancelled, хоча самі не впали.",
                question: "Що змінити?",
                options: [
                    { text: "Додати `retries: 3` у конфіг Playwright", why: "Причина скасування — не в тестах, а в налаштуванні matrix." },
                    { text: "Нічого: так і має бути", why: "Тоді звіт неповний: не видно, що ще впало в шардах 3 і 4." },
                    { text: "`strategy: fail-fast: false`", why: "Так: за замовчуванням `fail-fast: true` скасовує решту job matrix після першого падіння." },
                    { text: "Запускати шарди послідовно через `needs`", why: "Втратиш увесь виграш від шардингу." }
                ],
                answer: 2,
                explanation: ["Для тестів майже завжди потрібен `fail-fast: false`: важливо бачити всі падіння, а не лише перше."],
                refs: [R.matrix, R.pwSharding]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Секрети",
                question: "Як передати пароль тестового користувача в тести на CI?",
                options: [
                    { text: "Зберегти в Actions secrets і передати через `env: TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}`", why: "Так: секрет не потрапляє в код, а в логах маскується." },
                    { text: "Записати в `playwright.config.ts`", why: "Пароль потрапить у репозиторій та історію git." },
                    { text: "Записати в YAML workflow: `env: TEST_PASSWORD: Secret123`", why: "Workflow — теж файл у репозиторії: це той самий пароль у коді." },
                    { text: "Закомітити `.env` з паролем", why: "Класичний витік секретів." }
                ],
                answer: 0,
                explanation: ["У тесті — `process.env.TEST_PASSWORD`. Локально — `.env` у `.gitignore`."],
                refs: [R.secrets]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Секрети · форки",
                scenario: "PR від зовнішнього контриб'ютора (з форку): тести падають на логіні, хоча в PR від команди все зелене.",
                question: "Найімовірніша причина?",
                options: [
                    { text: "Контриб'ютор зламав логін", why: "Можливо, але логін падає в усіх тестах — це вказує на середовище." },
                    { text: "Для `pull_request` з форків секрети репозиторію недоступні — `TEST_PASSWORD` порожній", why: "Так: це захист від крадіжки секретів через змінений workflow у PR." },
                    { text: "Форки не можуть запускати Actions", why: "Можуть (іноді з підтвердженням мейнтейнера), але без секретів." },
                    { text: "Кеш npm зіпсований", why: "Кеш не впливає на логін." }
                ],
                answer: 1,
                explanation: ["Рішення: тести без секретів для форків, ручне підтвердження, або окремий workflow після рев'ю. `pull_request_target` з checkout коду PR — небезпечний шлях."],
                refs: [R.secrets, R.events]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Кеш",
                question: "Що Playwright радить щодо кешування браузерів на CI?",
                options: [
                    { text: "Завжди кешувати `~/.cache/ms-playwright` — це головне прискорення", why: "Документація каже протилежне." },
                    { text: "Кешувати `node_modules` замість `npm ci`", why: "`npm ci` видаляє `node_modules`; кешують завантажені пакети (`cache: npm`)." },
                    { text: "Кешувати trace-файли між запусками", why: "Trace — артефакт конкретного запуску, кеш для нього не потрібен." },
                    { text: "Не кешувати: відновлення займає приблизно стільки ж, скільки завантаження, а системні залежності все одно ставити", why: "Так: `npx playwright install --with-deps` на кожному запуску простіший і надійніший." }
                ],
                answer: 3,
                explanation: ["Альтернатива — запуск у Docker-образі Playwright (`mcr.microsoft.com/playwright:v<версія>-noble`), де браузери вже є."],
                refs: [R.pwCi, R.caching]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Required checks",
                question: "Як не дати змерджити PR з червоними тестами?",
                options: [
                    { text: "Branch protection rule для `main` з required status check — job з тестами", why: "Так: кнопка Merge заблокована, поки перевірка не зелена." },
                    { text: "Попросити команду не мерджити", why: "Правило на довірі ламається з першим поспіхом." },
                    { text: "Додати `exit 1` у кінець workflow", why: "Це зробить CI червоним завжди." },
                    { text: "Запускати тести лише після мерджу", why: "Тоді червоний код уже в `main`." }
                ],
                answer: 0,
                explanation: ["Плюс `forbidOnly` у конфігу: інакше забутий `test.only` дасть зелений check з одного тесту."],
                refs: [R.protected]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "concurrency",
                scenario: "У PR зробили 5 push за 2 хвилини — на CI крутиться 5 запусків e2e, і черга runner'ів забита.",
                question: "Що допоможе?",
                options: [
                    { text: "Запускати e2e лише вручну", why: "Перевірка PR перестане бути автоматичною." },
                    { text: "`fail-fast: false`", why: "Це про matrix, а не про кілька запусків." },
                    { text: "`concurrency` з `group: ${{ github.workflow }}-${{ github.ref }}` і `cancel-in-progress: true`", why: "Так: новий запуск для тієї самої гілки скасовує попередній, застарілий." },
                    { text: "Зменшити кількість тестів", why: "Проблема не в розмірі набору, а в зайвих запусках." }
                ],
                answer: 2,
                explanation: ["Для `main` cancel-in-progress часто вимикають: там важливий кожен коміт."],
                refs: [R.concurrency]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Артефакти v4",
                scenario: "Matrix з 4 шардами, кожен завантажує артефакт з `name: blob-report`. Три шарди падають на кроці upload з конфліктом імені.",
                question: "Як виправити?",
                options: [
                    { text: "Повернутися на `upload-artifact@v3`", why: "v3 застарів; правильне рішення — унікальні імена." },
                    { text: "Завантажувати лише з першого шарда", why: "Звіт буде на чверть." },
                    { text: "Додати `overwrite: false`", why: "Конфлікт лишиться: потрібні різні імена." },
                    { text: "Зробити ім'я унікальним: `blob-report-${{ matrix.shardIndex }}`, а у фінальному job — `download-artifact` з `pattern: blob-report-*` і `merge-multiple: true`", why: "Так: у v4 артефакти незмінні, ім'я в межах запуску має бути унікальним." }
                ],
                answer: 3,
                explanation: ["Це саме той шаблон, що в документації Playwright про шардинг."],
                refs: [R.artifacts, R.pwSharding]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "npm ci",
                question: "Чому на CI `npm ci`, а не `npm install`?",
                options: [
                    { text: "`npm ci` швидше завантажує браузери", why: "Браузери ставить `npx playwright install`, не npm." },
                    { text: "`npm ci` ставить рівно версії з `package-lock.json` і падає, якщо lock розходиться з `package.json`", why: "Так: відтворюване середовище — однакові версії локально й на CI." },
                    { text: "`npm install` не працює на Linux", why: "Працює всюди." },
                    { text: "Різниці немає", why: "Є: `npm install` може оновити lock і поставити інші версії." }
                ],
                answer: 1,
                explanation: ["«У мене локально працює» часто означає різні версії залежностей — `npm ci` це прибирає."],
                refs: [R.pwCiGha]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "GitLab",
                question: "Як запустити Playwright у 4 шарди в GitLab CI?",
                options: [
                    { text: "`strategy: matrix: shardIndex: [1, 2, 3, 4]`", why: "Це синтаксис GitHub Actions." },
                    { text: "Чотири однакові jobs вручну", why: "Працює, але `parallel` робить те саме одним рядком." },
                    { text: "`parallel: 4` у job і `npx playwright test --shard=$CI_NODE_INDEX/$CI_NODE_TOTAL`", why: "Так: GitLab сам створить 4 копії job і передасть номер у змінних." },
                    { text: "`workers: 4` у конфігу", why: "Воркери — процеси на одній машині." }
                ],
                answer: 2,
                explanation: ["Ідеї однакові в усіх CI: N копій job, номер шарда зі змінної, звіти — артефактами, зведення окремим кроком."],
                refs: [R.gitlab, R.pwSharding]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Jenkins",
                question: "Що в Jenkinsfile відповідає `if: ${{ always() }}` для публікації звіту?",
                options: [
                    { text: "Блок `post { always { ... } }`", why: "Так: виконується незалежно від результату stages." },
                    { text: "`stage('Report')` в кінці `stages`", why: "Якщо stage з тестами впаде, наступні stages не виконаються." },
                    { text: "`try/catch` навколо всього pipeline", why: "Можна в scripted pipeline, але в declarative для цього є `post`." },
                    { text: "`agent any`", why: "`agent` — де виконувати, а не коли." }
                ],
                answer: 0,
                explanation: [{ code: "post {\n  always {\n    archiveArtifacts artifacts: 'playwright-report/**', allowEmptyArchive: true\n  }\n}" }],
                refs: [R.jenkins]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Анатомія", lang: "bash",
                context: "Job має виконуватися на свіжій Ubuntu від GitHub.",
                task: "Допиши рядок у job.",
                code: "jobs:\n  test:\n    {{blank}}",
                accept: ["runs-on: ubuntu-latest"],
                hint: "runs-…",
                explanation: ["`runs-on: ubuntu-latest` — hosted runner. Є й `windows-latest`, `macos-latest`, self-hosted."],
                refs: [R.syntax]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Steps", lang: "bash",
                context: "Перший крок job — отримати код репозиторію.",
                task: "Допиши крок.",
                code: "    steps:\n      - {{blank}}",
                accept: ["uses: actions/checkout@v4"],
                mistakes: [{ match: "^run:", example: "run: git clone", say: "Для цього є готова action — її підключають через `uses`." }],
                hint: "Готова action checkout.",
                explanation: ["`uses: actions/checkout@v4` — без нього на runner немає коду репозиторію."],
                refs: [R.syntax]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Playwright на CI", lang: "bash",
                context: "Встанови браузери Playwright разом із системними залежностями Linux.",
                task: "Допиши команду.",
                code: "      - run: {{blank}}",
                accept: ["npx playwright install --with-deps"],
                hint: "`npx playwright install` + прапорець залежностей.",
                explanation: ["`--with-deps` ставить системні бібліотеки, без яких браузер на чистій Ubuntu не запуститься. Можна обмежитися одним: `install --with-deps chromium`."],
                refs: [R.pwCiGha]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Артефакти", lang: "bash",
                context: "Крок завантаження звіту має виконуватися, навіть якщо тести впали (але не при скасуванні запуску).",
                task: "Допиши умову кроку.",
                code: "      - uses: actions/upload-artifact@v4\n        {{blank}}\n        with:\n          name: playwright-report\n          path: playwright-report/",
                accept: ["if: ${{ !cancelled() }}", "if: ${{!cancelled()}}", "if: !cancelled()"],
                mistakes: [{ match: "success\\(\\)", example: "if: ${{ success() }}", say: "`success()` — умова за замовчуванням: після падіння тестів крок не виконається." }],
                hint: "Функція статусу «не скасовано».",
                explanation: ["`if: ${{ !cancelled() }}` — при успіху й падінні. `always()` — ще й при скасуванні."],
                refs: [R.expressions, R.artifacts]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Тригери", lang: "bash",
                context: "Додай до тригерів кнопку ручного запуску workflow.",
                task: "Допиши подію.",
                code: "on:\n  pull_request:\n  {{blank}}",
                accept: ["workflow_dispatch:"],
                hint: "workflow_…",
                explanation: ["`workflow_dispatch:` — кнопка «Run workflow» у вкладці Actions; можна додати `inputs`."],
                refs: [R.events]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "Шардинг", lang: "bash",
                context: "Matrix має змінні `shardIndex` і `shardTotal`. Запусти свою частину тестів.",
                task: "Допиши команду.",
                code: "      - run: {{blank}}",
                accept: ["npx playwright test --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }}"],
                hint: "`--shard=${{ matrix.… }}/${{ matrix.… }}`",
                explanation: ["Кожна копія job отримає свої значення з matrix."],
                refs: [R.pwSharding, R.matrix]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "Matrix", lang: "bash",
                context: "Падіння одного шарда не має скасовувати інші.",
                task: "Допиши рядок у `strategy`.",
                code: "    strategy:\n      {{blank}}\n      matrix:\n        shardIndex: [1, 2, 3, 4]",
                accept: ["fail-fast: false"],
                hint: "fail-…",
                explanation: ["`fail-fast: false` — інакше GitHub скасує решту job matrix після першого падіння."],
                refs: [R.matrix]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Секрети", lang: "bash",
                context: "Передай у тести секрет `TEST_PASSWORD` як змінну оточення з тією самою назвою.",
                task: "Допиши рядок у `env`.",
                code: "      - run: npx playwright test\n        env:\n          {{blank}}",
                accept: ["TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}", "TEST_PASSWORD: ${{secrets.TEST_PASSWORD}}"],
                mistakes: [{ match: "env\\.TEST_PASSWORD", example: "TEST_PASSWORD: ${{ env.TEST_PASSWORD }}", say: "Секрети беруться з контексту `secrets`, а не `env`." }],
                hint: "`${{ secrets.… }}`",
                explanation: ["У тесті — `process.env.TEST_PASSWORD`. У логах значення буде замасковане `***`."],
                refs: [R.secrets]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Jobs", lang: "bash",
                context: "Job `merge-reports` має запускатися після job `test`.",
                task: "Допиши рядок.",
                code: "  merge-reports:\n    {{blank}}\n    runs-on: ubuntu-latest",
                accept: ["needs: [test]", "needs: test"],
                hint: "Залежність між jobs.",
                explanation: ["`needs: [test]` — порядок. Щоб job ішов і після падіння `test`, ще `if: ${{ !cancelled() }}`."],
                refs: [R.syntax]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Тригери", lang: "bash",
                context: "Нічний регрес у будні о 01:00 UTC.",
                task: "Допиши вираз cron (5 полів у лапках).",
                code: "on:\n  schedule:\n    - cron: {{blank}}",
                accept: ["'0 1 * * 1-5'"],
                mistakes: [{ match: "^'1 0", example: "'1 0 * * 1-5'", say: "Перше поле — хвилини, друге — години: «0 1» означає 01:00." }],
                hint: "хвилина година день місяць день_тижня",
                explanation: ["`'0 1 * * 1-5'` — о 01:00 UTC з понеділка по п'ятницю."],
                refs: [R.events]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "concurrency", lang: "bash",
                context: "Новий запуск для тієї самої гілки має скасовувати попередній.",
                task: "Допиши другий рядок `concurrency`.",
                code: "concurrency:\n  group: ${{ github.workflow }}-${{ github.ref }}\n  {{blank}}",
                accept: ["cancel-in-progress: true"],
                hint: "cancel-…",
                explanation: ["`cancel-in-progress: true` — застарілі запуски PR не займають runner'и."],
                refs: [R.concurrency]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Змінна CI", lang: "text",
                context: "Яку змінну оточення GitHub Actions (як і більшість CI) встановлює автоматично, і яку читає конфіг Playwright, щоб увімкнути retries?",
                task: "Назва змінної.",
                accept: ["CI"],
                mistakes: [{ match: "^github_actions$", example: "GITHUB_ACTIONS", say: "`GITHUB_ACTIONS` теж є, але вона лише для GitHub. Конфіг читає загальну змінну, що працює в будь-якій CI." }],
                hint: "Дві літери.",
                explanation: ["`CI=true`: `retries: process.env.CI ? 2 : 0`."],
                refs: [R.pwCi]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Артефакти", lang: "yaml",
                context: "Коли тести падають, у запуску немає звіту — саме тоді, коли він потрібен.",
                code: [
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx playwright test",
                    "      - uses: actions/upload-artifact@v4",
                    "        if: ${{ success() }}",
                    "        with:",
                    "          name: playwright-report",
                    "          path: playwright-report/"
                ].join("\n"),
                bug: 6,
                fix: "        if: ${{ !cancelled() }}",
                notes: { 4: "Запуск тестів — звичайний крок.", 9: "Шлях до звіту правильний." },
                hint: "За якої умови крок виконується?",
                explanation: ["`success()` — умова за замовчуванням: після падіння тестів крок пропускається. Для звітів — `!cancelled()`."],
                refs: [R.expressions, R.artifacts]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Секрети", lang: "yaml",
                context: "Security-сканер репозиторію підняв тривогу на workflow.",
                code: [
                    "      - run: npx playwright test",
                    "        env:",
                    "          BASE_URL: https://stage.example.com",
                    "          TEST_USER: qa@example.com",
                    "          TEST_PASSWORD: Qa-Secret-2026",
                    "      - uses: actions/upload-artifact@v4"
                ].join("\n"),
                bug: 5,
                fix: "          TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}",
                notes: { 3: "Адреса стенду — не секрет; її можна тримати і в `vars`.", 4: "Логін тестового користувача зазвичай не секрет." },
                hint: "Що з цього не можна зберігати в репозиторії?",
                explanation: ["Пароль у workflow-файлі — це пароль у git-історії. Тепер його треба змінити, а новий зберегти в Actions secrets."],
                refs: [R.secrets]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Шардинг", lang: "yaml",
                context: "Падіння в одному шарді скасовує інші, і зведений звіт показує лише частину тестів.",
                code: [
                    "jobs:",
                    "  test:",
                    "    runs-on: ubuntu-latest",
                    "    strategy:",
                    "      fail-fast: true",
                    "      matrix:",
                    "        shardIndex: [1, 2, 3, 4]",
                    "    steps:",
                    "      - run: npx playwright test --shard=${{ matrix.shardIndex }}/4"
                ].join("\n"),
                bug: 5,
                fix: "      fail-fast: false",
                notes: { 7: "Чотири шарди — нормальний поділ.", 9: "Команда шарда правильна." },
                hint: "Що відбувається з рештою matrix після першого падіння?",
                explanation: ["`fail-fast: true` (і за замовчуванням теж) скасовує решту job matrix. Для тестів — `false`."],
                refs: [R.matrix]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Артефакти v4", lang: "yaml",
                context: "У matrix з 4 шардами три з чотирьох кроків upload падають з конфліктом імені.",
                code: [
                    "      - run: npx playwright test --shard=${{ matrix.shardIndex }}/4",
                    "      - uses: actions/upload-artifact@v4",
                    "        if: ${{ !cancelled() }}",
                    "        with:",
                    "          name: blob-report",
                    "          path: blob-report/",
                    "          retention-days: 1"
                ].join("\n"),
                bug: 5,
                fix: "          name: blob-report-${{ matrix.shardIndex }}",
                notes: { 3: "Умова `!cancelled()` — правильна для звітів.", 7: "Один день для проміжних blob-звітів — розумно." },
                hint: "Що має бути унікальним у межах одного запуску?",
                explanation: ["У `upload-artifact@v4` імена в межах запуску мають бути унікальні. Фінальний job збирає їх через `pattern: blob-report-*`."],
                refs: [R.artifacts, R.pwSharding]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Workflow", lang: "yaml",
                prompt: "Напиши GitHub Actions workflow, що запускає Playwright-тести на PR.",
                code: [
                    "name: tests",
                    "on: [push, pull_request]",
                    "jobs:",
                    "  e2e:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - uses: actions/setup-node@v4",
                    "      - run: npm install",
                    "      - run: npx playwright install",
                    "      - run: npx playwright test",
                    "      - uses: actions/upload-artifact@v4",
                    "        with:",
                    "          name: playwright-report",
                    "          path: playwright-report/"
                ].join("\n"),
                issues: [
                    { text: "Звіт не завантажиться, коли тести впали: немає `if: ${{ !cancelled() }}`", real: true, why: "Крок після падіння за замовчуванням пропускається." },
                    { text: "`npm install` замість `npm ci`", real: true, why: "`npm ci` ставить рівно версії з lock-файлу — відтворюване середовище." },
                    { text: "Браузери без `--with-deps`: на чистій Ubuntu можуть бракувати системних бібліотек", real: true, why: "`npx playwright install --with-deps`." },
                    { text: "Немає `timeout-minutes`: завислий запуск займе runner до 6 годин", real: true, why: "За замовчуванням job обмежений 360 хвилинами; для e2e розумно 30–60." },
                    { text: "`on: [push, pull_request]` — синтаксична помилка", real: false, why: "Валідний короткий запис. Хіба що на PR буде два запуски (push і pull_request) — але це про зайву роботу, не про синтаксис." }
                ],
                explanation: ["Порівняй із прикладом у теорії: він закриває всі чотири пункти."],
                refs: [R.pwCiGha, R.syntax]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Шардинг", lang: "yaml",
                prompt: "Розбий Playwright-тести на 4 шарди в GitHub Actions.",
                code: [
                    "jobs:",
                    "  test:",
                    "    runs-on: ubuntu-latest",
                    "    strategy:",
                    "      matrix:",
                    "        shard: [1, 2, 3, 4]",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci && npx playwright install --with-deps",
                    "      - run: npx playwright test --shard=${{ matrix.shard }}/4",
                    "      - uses: actions/upload-artifact@v4",
                    "        if: ${{ !cancelled() }}",
                    "        with:",
                    "          name: playwright-report-${{ matrix.shard }}",
                    "          path: playwright-report/"
                ].join("\n"),
                issues: [
                    { text: "Немає `fail-fast: false` — падіння одного шарда скасує решту", real: true, why: "За замовчуванням matrix fail-fast." },
                    { text: "Чотири окремі HTML-звіти замість одного: немає blob-репортера і job з `merge-reports`", real: true, why: "Розбирати падіння по чотирьох звітах незручно; документація Playwright зводить blob-звіти в один." },
                    { text: "Немає `setup-node`: версія Node — та, що випадково є на runner", real: true, why: "Без `actions/setup-node` версія залежить від образу runner і може змінитися." },
                    { text: "`npm ci && npx playwright install` в одному кроці — помилка", real: false, why: "Працює; окремі кроки лише зручніше читати в логах." },
                    { text: "Ім'я артефакту з `${{ matrix.shard }}` — не можна використовувати змінні в імені", real: false, why: "Можна, і для v4 це якраз потрібно: імена мають бути унікальні." }
                ],
                explanation: ["Шардинг «працює», але без звіту в одному місці й без `fail-fast: false` він дає менше, ніж міг би. Порівняй із шаблоном у теорії."],
                refs: [R.pwSharding, R.matrix]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Секрети", lang: "yaml",
                prompt: "Додай у workflow логін тестового користувача і виведи, з якими даними йдуть тести, щоб легше дебажити.",
                code: [
                    "      - name: Debug env",
                    "        run: |",
                    "          echo \"User: $TEST_USER\"",
                    "          echo \"Password: $TEST_PASSWORD\" | base64",
                    "        env:",
                    "          TEST_USER: ${{ secrets.TEST_USER }}",
                    "          TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}",
                    "      - run: npx playwright test",
                    "        env:",
                    "          TEST_USER: ${{ secrets.TEST_USER }}",
                    "          TEST_PASSWORD: ${{ secrets.TEST_PASSWORD }}"
                ].join("\n"),
                issues: [
                    { text: "Пароль у base64 обходить маскування секретів у логах — фактично витік", real: true, why: "GitHub маскує точне значення секрету; закодоване значення в лог потрапить відкритим, а декодувати його — секунда." },
                    { text: "Крок дебагу з секретами не має бути в workflow взагалі", real: true, why: "Для дебагу — перевірити, що змінна не порожня (`test -n \"$TEST_PASSWORD\"`), а не виводити її." },
                    { text: "Секрети треба передавати через `with`, а не `env`", real: false, why: "`with` — входи action; для shell-команд і тестів — саме `env`." },
                    { text: "`run: |` не підтримує кілька команд", real: false, why: "Навпаки: `|` — багаторядковий скрипт." }
                ],
                explanation: ["AI виконав запит «виведи дані» буквально. На рев'ю такого кроку відповідь одна: видалити й змінити пароль."],
                refs: [R.secrets]
            },
            {
                id: "ai-004", type: "review", level: "basic", category: "Нічний регрес", lang: "yaml",
                prompt: "Зроби нічний запуск повного регресу о 2:00 за Києвом у будні.",
                code: [
                    "on:",
                    "  schedule:",
                    "    - cron: '0 2 * * 1-5'",
                    "jobs:",
                    "  regression:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "        with:",
                    "          ref: develop",
                    "      - run: npm ci && npx playwright install --with-deps",
                    "      - run: npx playwright test"
                ].join("\n"),
                issues: [
                    { text: "Cron у UTC: о 2:00 UTC — це 4:00 чи 5:00 за Києвом", real: true, why: "Для 2:00 за Києвом взимку — `0 0 * * 1-5`; влітку зсув інший, cron про це не знає." },
                    { text: "Немає звіту-артефакту: про результат нічного запуску нічим дізнатися деталі", real: true, why: "Нічний регрес без звіту й trace — лише червона чи зелена позначка." },
                    { text: "Немає кнопки ручного запуску (`workflow_dispatch`) — не перезапустиш вдень після фіксу", real: true, why: "`workflow_dispatch` поруч зі `schedule` — типовий набір." },
                    { text: "`ref: develop` у checkout не працює для schedule", real: false, why: "Працює: workflow запускається з default-гілки, а checkout бере вказаний ref." },
                    { text: "`1-5` у cron означає січень–травень", real: false, why: "П'яте поле — день тижня: понеділок–п'ятниця." }
                ],
                explanation: ["Час у UTC — найчастіша помилка в розкладах, і AI її теж робить."],
                refs: [R.events, R.artifacts]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "Конфіг для CI", lang: "ts",
                prompt: "Підготуй playwright.config.ts до запуску з шардингом у GitHub Actions.",
                code: [
                    "export default defineConfig({",
                    "  fullyParallel: false,",
                    "  retries: 2,",
                    "  workers: process.env.CI ? 1 : undefined,",
                    "  reporter: 'html',",
                    "  use: { trace: 'on-first-retry' },",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Репортер `html` на шардах: потрібен `blob`, щоб звести звіти через `merge-reports`", real: true, why: "Типово: `reporter: process.env.CI ? 'blob' : 'html'`." },
                    { text: "`fullyParallel: false` — шарди ділять по файлах і виходять нерівними", real: true, why: "З `fullyParallel: true` шардинг ділить по тестах, і шарди закінчуються приблизно одночасно." },
                    { text: "`retries: 2` і локально — flaky не видно при розробці", real: true, why: "`process.env.CI ? 2 : 0`." },
                    { text: "`trace: 'on-first-retry'` не працює з шардингом", real: false, why: "Працює: trace записується в кожному шарді й потрапляє у зведений звіт." },
                    { text: "`workers: 1` на CI заборонений при шардингу", real: false, why: "Не заборонений: шарди — це паралельність між машинами, воркери — всередині однієї." }
                ],
                explanation: ["CI — це не лише YAML: конфіг Playwright має бути до нього готовий."],
                refs: [R.pwSharding, R.pwCi]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Кроки job",
                task: "Розстав кроки job, що запускає Playwright-тести.",
                steps: [
                    "actions/checkout@v4",
                    "actions/setup-node@v4 з cache: npm",
                    "npm ci",
                    "npx playwright install --with-deps",
                    "npx playwright test",
                    "upload-artifact з if: !cancelled()"
                ],
                code: true,
                hint: "Код → Node → залежності → браузери → тести → звіт.",
                explanation: ["Кожен крок залежить від попереднього: без коду немає lock-файлу, без пакетів немає `npx playwright`."],
                refs: [R.pwCiGha]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Шлях PR",
                task: "Розстав, що відбувається від push у PR до мерджу.",
                steps: [
                    "push у гілку PR",
                    "подія pull_request запускає workflow",
                    "concurrency скасовує попередній запуск цієї гілки",
                    "jobs з тестами проходять, required check стає зеленим",
                    "branch protection дозволяє Merge"
                ],
                hint: "Від події до дозволу на мердж.",
                explanation: ["Якщо check червоний — артефакти зі звітом і trace показують чому."],
                refs: [R.events, R.protected]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Анатомія",
                front: "З чого складається workflow GitHub Actions?",
                back: [
                    "YAML у `.github/workflows/`: `on` — події; `jobs` — паралельні за замовчуванням, кожен на своєму runner (`runs-on`); `steps` — по черзі: `uses` (action) або `run` (shell).",
                    "Порядок jobs — `needs`, обмін файлами між jobs — артефакти."
                ],
                keyPoints: ["on", "jobs паралельні", "steps по черзі", "uses / run", "needs"],
                refs: [R.syntax]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Тригери",
                front: "Основні тригери для тестів і їхні нюанси.",
                back: [
                    { list: [
                        "`pull_request` — перевірка перед мерджем; з форків без секретів;",
                        "`push` у `main` — після мерджу;",
                        "`schedule` — cron у **UTC**, з default-гілки;",
                        "`workflow_dispatch` — ручний запуск з `inputs`."
                    ] }
                ],
                keyPoints: ["pull_request", "push", "schedule UTC", "workflow_dispatch"],
                refs: [R.events]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Playwright на CI",
                front: "Мінімальні кроки job для Playwright.",
                back: [
                    "`checkout` → `setup-node` (з `cache: npm`) → `npm ci` → `npx playwright install --with-deps` → `npx playwright test` → `upload-artifact` з `if: ${{ !cancelled() }}`.",
                    "Плюс `timeout-minutes` для job. Або все в Docker-образі Playwright."
                ],
                keyPoints: ["npm ci", "install --with-deps", "upload-artifact", "!cancelled()", "timeout-minutes"],
                refs: [R.pwCiGha]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Умови кроків",
                front: "success(), failure(), always(), !cancelled() — різниця.",
                back: [
                    { list: [
                        "`success()` — за замовчуванням: усі попередні кроки успішні;",
                        "`failure()` — якщо щось упало (наприклад, повідомлення в чат);",
                        "`!cancelled()` — успіх або падіння, але не скасування (звіти);",
                        "`always()` — завжди, навіть при скасуванні."
                    ] }
                ],
                keyPoints: ["success — за замовчуванням", "failure", "!cancelled — звіти", "always"],
                refs: [R.expressions]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Шардинг",
                front: "Шардинг Playwright у GitHub Actions: ключові елементи.",
                back: [
                    "Matrix `shardIndex: [1..N]`, `fail-fast: false`; `--shard=${{ matrix.shardIndex }}/N`; репортер `blob`; artifact `blob-report-${{ matrix.shardIndex }}`.",
                    "Фінальний job: `needs: [test]`, `if: ${{ !cancelled() }}`, `download-artifact` з `pattern` і `merge-multiple: true`, `npx playwright merge-reports --reporter html`."
                ],
                keyPoints: ["matrix", "fail-fast: false", "blob", "унікальні імена", "merge-reports"],
                refs: [R.pwSharding]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Секрети",
                front: "Правила роботи із секретами в CI.",
                back: [
                    "Зберігати в Actions secrets, передавати через `env: X: ${{ secrets.X }}`, у коді — `process.env.X`.",
                    "Не виводити в лог (base64 обходить маскування), не комітити `.env`. PR з форків секретів не отримують. Засвічений секрет — змінити."
                ],
                keyPoints: ["secrets → env", "маскування", "не виводити", "форки без секретів", "ротація"],
                refs: [R.secrets]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Швидкість CI",
                front: "Як прискорити e2e на CI?",
                back: [
                    { list: [
                        "шардинг між машинами + `fullyParallel: true`;",
                        "кеш npm через `setup-node` (браузери не кешувати);",
                        "`concurrency` з `cancel-in-progress` для PR;",
                        "smoke на PR, повний регрес вночі;",
                        "дані через API замість UI-кроків."
                    ] }
                ],
                keyPoints: ["шардинг", "кеш npm", "concurrency", "smoke vs регрес", "API-підготовка"],
                refs: [R.pwSharding, R.concurrency]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Required checks",
                front: "Що таке required status checks і навіщо вони?",
                back: [
                    "Правило branch protection: PR у `main` не можна змерджити, поки вказані перевірки (jobs CI) не зелені.",
                    "Разом із `forbidOnly` у конфігу Playwright — гарантія, що зелений check означає пройдений повний набір."
                ],
                keyPoints: ["branch protection", "блок Merge", "forbidOnly"],
                refs: [R.protected]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Jenkins і GitLab",
                front: "Як ті самі ідеї виглядають у Jenkins і GitLab CI?",
                back: [
                    "**Jenkins**: `Jenkinsfile`, `pipeline { agent; stages { stage { steps { sh '…' } } }; post { always { archiveArtifacts … } } }`.",
                    "**GitLab**: `.gitlab-ci.yml`, `stages`, jobs зі `script`; `artifacts: { when: always, paths, expire_in }`; шардинг — `parallel: N` і `$CI_NODE_INDEX/$CI_NODE_TOTAL`."
                ],
                keyPoints: ["Jenkinsfile", "post always", ".gitlab-ci.yml", "artifacts when: always", "parallel"],
                refs: [R.jenkins, R.gitlab]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Рев'ю AI",
                front: "Що найчастіше не так у згенерованих AI workflow?",
                back: [
                    { list: [
                        "звіт без `if: !cancelled()` — пропадає при падінні;",
                        "`npm install` замість `npm ci`, немає `setup-node`;",
                        "`install` без `--with-deps`;",
                        "matrix без `fail-fast: false`, звіти не зведені;",
                        "cron не в UTC;",
                        "секрети в коді чи в логах."
                    ] }
                ],
                keyPoints: ["!cancelled()", "npm ci", "--with-deps", "fail-fast", "UTC", "секрети"],
                refs: [R.pwCiGha, R.secrets]
            }
        ]
    });
})();
