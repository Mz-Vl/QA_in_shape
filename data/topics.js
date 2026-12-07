/**
 * Topic registry. The home page builds its menu from these lists,
 * and topic.html?id=<id> loads the matching data file.
 *
 * QS.TOPIC_GROUPS — sections of the home page, in display order.
 * Every registry entry belongs to one group (group: '<id>');
 * inside a group, topics are shown in registry order.
 *
 * demand: how often the skill appears in QA job ads (Djinni, Dec 2026, 74 vacancies):
 *   'high'   — in 50%+ of ads of at least one track (Automation or Manual/General),
 *   'medium' — 25–50%, 'low' — below 25%.
 *   Manual overrides, with a reason: AI in QA → high (fast-growing, explicitly required);
 *   test design → high (inseparable from test documentation, which is in 71–88% of ads).
 *   High-demand topics show "🔥 часто у вакансіях" and get more new items in daily practice.
 *
 * status: 'ready'   — the topic is available
 *         'planned' — shown on the home page as "coming soon"
 */
QS.TOPIC_GROUPS = [
    { id: 'general', icon: '🧭', title: 'General QA', description: 'Тест-дизайн, баг-репорти, регресія й релізи, exploratory, побудова QA-процесу.' },
    { id: 'web-api', icon: '🌐', title: 'Web і API', description: 'HTTP, REST, авторизація, DevTools і HAR, безпека, контракти, accessibility.' },
    { id: 'sql', icon: '🗄️', title: 'SQL для QA', description: 'Запити й перевірка даних після дій в UI чи API.' },
    { id: 'js', icon: '🟨', title: 'JavaScript', description: 'Async/await, event loop, scope, closures, масиви й об\'єкти.' },
    { id: 'ts', icon: '🟦', title: 'TypeScript', description: 'Типи, union, narrowing, generics і tsconfig для тестів.' },
    { id: 'playwright', icon: '🎭', title: 'Playwright', description: 'Локатори, assertions, fixtures, config, мережа, flaky-тести, агенти.' },
    { id: 'ci-arch', icon: '⚙️', title: 'Архітектура автотестів і CI/CD', description: 'GitHub Actions, стратегія, структура проєкту, Docker, репорти.' },
    { id: 'git', icon: '🌿', title: 'Git', description: 'Гілки, rebase і merge, конфлікти, PR-рев\'ю.' },
    { id: 'perf', icon: '⚡', title: 'Performance', description: 'Види навантаження, p95, throughput, перший сценарій k6.' },
    { id: 'mobile', icon: '📱', title: 'Mobile QA', description: 'iOS і Android, пристрої й емулятори, переривання, логи.' },
    { id: 'infra', icon: '☁️', title: 'Cloud і Linux', description: 'Середовища, логи в хмарі, grep, tail, curl, jq.' },
    { id: 'ai', icon: '🤖', title: 'AI у роботі QA', description: 'Рев\'ю згенерованих тестів, задачі для AI, тестування LLM-фіч, агенти й MCP, evals.' },
    { id: 'interview', icon: '🎤', title: 'Співбесіда', description: 'Технічний скринінг Playwright і типові QA-питання з планом відповіді.' }
];

(function () {
    /** Shorthand for a registry entry. */
    const T = (group, id, icon, title, description, demand, status = 'planned') =>
        ({ id, group, file: `data/topics/${id}.js`, icon, title, description, demand, status });

    QS.TOPIC_REGISTRY = [
        // ---------- General QA ----------
        T('general', 'test-design', '📐', 'Тест-дизайн і тест-кейси', 'Класи еквівалентності, граничні значення, decision table, state transition, pairwise; test cases і checklists.', 'high', 'ready'),
        T('general', 'bug-reports', '🐞', 'Баг-репорти', 'Severity vs priority, хороший і поганий репорт, logs, HAR, відео.', 'high', 'ready'),
        T('general', 'regression-release', '🚦', 'Регресія й релізи', 'Regression і smoke, release acceptance, release criteria, risk-based testing.', 'high', 'ready'),
        T('general', 'testing-basics', '🧱', 'Рівні й види тестування', 'Unit → E2E, функціональне й нефункціональне, SDLC і STLC.', 'medium', 'ready'),
        T('general', 'exploratory', '🧭', 'Exploratory testing', 'Charters, heuristics, сесії й нотатки.', 'medium', 'ready'),
        T('general', 'qa-process', '🏗️', 'QA-процес з нуля', 'Карта функціональності й ризиків, test plan, метрики, що автоматизувати першим.', 'medium', 'ready'),
        T('general', 'agile-jira', '🔁', 'Agile, Scrum і Jira', 'Ритуали, DoR і DoD, роль QA в команді.', 'medium', 'ready'),
        T('general', 'bdd-gherkin', '🥒', 'BDD і Gherkin', 'Читати й писати сценарії Given / When / Then.', 'low', 'ready'),

        // ---------- Web & API ----------
        T('web-api', 'http-api', '📡', 'HTTP і REST API', 'Методи й ідемпотентність, статус-коди, заголовки, кешування, cookies, REST і JSON.', 'high', 'ready'),
        T('web-api', 'auth', '🔐', 'Авторизація', 'Session і cookies, JWT, OAuth, ролі й доступи.', 'high', 'ready'),
        T('web-api', 'devtools-har', '🛠️', 'DevTools, HAR і проксі', 'Network, HAR, Charles і Proxyman: підміна відповідей, повільна мережа.', 'medium', 'ready'),
        T('web-api', 'security-basics', '🛡️', 'Основи безпеки', 'OWASP Top 10 на рівні «що перевірити», XSS, IDOR.', 'medium', 'ready'),
        T('web-api', 'contract-testing', '🤝', 'Contract testing', 'Ідея Pact, OpenAPI як контракт.', 'low', 'ready'),
        T('web-api', 'a11y', '♿', 'Accessibility', 'WCAG, ролі, accessible name і getByRole.', 'low', 'ready'),

        // ---------- SQL ----------
        T('sql', 'sql-basics', '🗄️', 'SQL: запити', 'SELECT, WHERE, JOIN, GROUP BY, HAVING.', 'medium', 'ready'),
        T('sql', 'sql-data-checks', '🔎', 'SQL: перевірка даних', 'Що перевірити в БД після дії: цілісність, дублікати, NULL.', 'medium', 'ready'),

        // ---------- JavaScript ----------
        T('js', 'js-async', '⏳', 'Async/await і event loop', 'Promise, async/await, Promise.all, обробка помилок, порядок виконання.', 'medium', 'ready'),
        T('js', 'js-core', '🧩', 'Типи, scope, closures, this', 'Як JS насправді виконує твій код.', 'medium', 'ready'),
        T('js', 'js-arrays-objects', '🧮', 'Масиви й об\'єкти', 'map, filter, reduce, destructuring, spread.', 'medium', 'ready'),
        T('js', 'js-modules-errors', '📦', 'Модулі й помилки', 'ESM, try/catch, власні помилки.', 'low', 'ready'),

        // ---------- TypeScript ----------
        T('ts', 'ts-basics', '🟦', 'TypeScript: основи', 'Типи й інтерфейси, union і literal, type narrowing.', 'medium', 'ready'),
        T('ts', 'ts-advanced', '🧬', 'TypeScript: глибше', 'Generics, utility types, tsconfig для тестів.', 'low', 'ready'),

        // ---------- Playwright ----------
        T('playwright', 'pw-locators', '🎯', 'Локатори й assertions', 'getByRole, getByTestId, filter, chaining, web-first assertions, auto-waiting.', 'high', 'ready'),
        T('playwright', 'pw-fixtures-pom', '🧰', 'Fixtures і Page Object', 'Власні fixtures, scope, Page Object Model.', 'high', 'ready'),
        T('playwright', 'pw-config', '⚙️', 'Config і паралельність', 'projects, retries, workers, baseURL, шардинг.', 'high', 'ready'),
        T('playwright', 'pw-network-api', '🌐', 'API, мережа й storageState', 'request, page.route, моки, авторизація через storageState.', 'high', 'ready'),
        T('playwright', 'pw-debug-flaky', '🐛', 'Дебаг і flaky-тести', 'Trace viewer, причини нестабільності, антипатерни.', 'high', 'ready'),
        T('playwright', 'pw-complex-ui', '🧱', 'Складні UI', 'iframes, нові вкладки, завантаження файлів, великі таблиці, real-time.', 'medium', 'ready'),
        T('playwright', 'pw-visual', '🖼️', 'Visual comparisons', 'toHaveScreenshot і його підводні камені.', 'low', 'ready'),
        T('playwright', 'pw-agents', '🤖', 'Playwright MCP і агенти', 'Що агент робить добре і де помиляється.', 'medium', 'ready'),

        // ---------- CI/CD & test architecture ----------
        T('ci-arch', 'github-actions', '🚀', 'GitHub Actions і CI', 'Workflow, matrix, шардинг, артефакти; Jenkins і GitLab як концепції.', 'high', 'ready'),
        T('ci-arch', 'test-strategy', '🔺', 'Стратегія тестування', 'Піраміда тестів, що автоматизувати, а що ні.', 'high', 'ready'),
        T('ci-arch', 'test-architecture', '🏛️', 'Структура автотестів', 'Структура проєкту, test data, конфіги середовищ.', 'medium', 'ready'),
        T('ci-arch', 'docker', '🐳', 'Docker для тестів', 'Запуск у контейнері, docker compose для залежностей.', 'medium', 'ready'),
        T('ci-arch', 'reporting', '📊', 'Репорти', 'Allure, HTML report, що має бути у звіті.', 'medium', 'ready'),

        // ---------- Git ----------
        T('git', 'git-daily', '🌿', 'Git щодня', 'branch, rebase vs merge, конфлікти, stash, PR-рев\'ю.', 'high', 'ready'),

        // ---------- Performance ----------
        T('perf', 'perf-basics', '⚡', 'Основи performance', 'load, stress, spike, soak; p95, throughput, error rate; k6.', 'medium', 'ready'),

        // ---------- Mobile ----------
        T('mobile', 'mobile-basics', '📱', 'Основи Mobile QA', 'iOS і Android, пристрої й емулятори, переривання, Appium і Maestro.', 'high', 'ready'),

        // ---------- Cloud & Linux ----------
        T('infra', 'linux-cli', '🐧', 'Linux CLI', 'grep, tail -f, curl, jq, пайпи.', 'low', 'ready'),
        T('infra', 'cloud-basics', '☁️', 'Cloud для QA', 'Середовища й логи в AWS і GCP.', 'medium', 'ready'),

        // ---------- AI in QA ----------
        T('ai', 'ai-review', '🔍', 'Рев\'ю AI-тестів', 'Пропущені негативи, хибні assertions, вигадані API.', 'high', 'ready'),
        T('ai', 'ai-prompting', '💬', 'Задачі для AI', 'Як ставити задачу AI для тест-дизайну й тестових даних.', 'high', 'ready'),
        T('ai', 'llm-testing', '🧪', 'Тестування LLM-фіч', 'Недетермінованість, галюцинації, prompt injection.', 'high', 'ready'),
        T('ai', 'agents-mcp', '🕸️', 'Агенти й MCP', 'Агенти, skills і MCP як концепції.', 'medium', 'ready'),
        T('ai', 'ai-evals', '📏', 'AI evals', 'Датасети, grader-и, LLM-суддя, метрики, порівняння версій, evals для skills.', 'medium', 'ready'),

        // ---------- Interview ----------
        T('interview', 'interview-playwright', '🎭', 'Скринінг Playwright', 'Типові питання технічного скринінгу й план сильної відповіді.', 'high', 'ready'),
        T('interview', 'interview-general', '🎤', 'Типові QA-питання', 'Коротко й по суті: план відповіді на часті питання.', 'medium', 'ready')
    ];
})();
