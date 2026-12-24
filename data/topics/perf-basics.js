/**
 * Topic: performance testing basics — load, stress, spike, soak and capacity tests; metrics
 * (percentiles, throughput, error rate, concurrency, saturation) and why the average misleads;
 * goals and thresholds; k6 scripts (vus, stages, checks, thresholds, think time); environment,
 * data and monitoring; reading results; frontend metrics (Core Web Vitals, Lighthouse).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const K6 = "https://grafana.com/docs/k6/latest";
    const R = {
        types: { title: "Grafana k6: Load test types", url: `${K6}/testing-guides/test-types/` },
        metrics: { title: "Grafana k6: Built-in metrics", url: `${K6}/using-k6/metrics/reference/` },
        thresholds: { title: "Grafana k6: Thresholds", url: `${K6}/using-k6/thresholds/` },
        checks: { title: "Grafana k6: Checks", url: `${K6}/using-k6/checks/` },
        options: { title: "Grafana k6: Options (vus, duration, stages)", url: `${K6}/using-k6/k6-options/reference/` },
        scenarios: { title: "Grafana k6: Scenarios and executors", url: `${K6}/using-k6/scenarios/` },
        thinkTime: { title: "Grafana k6: Running large tests / think time", url: `${K6}/testing-guides/running-large-tests/` },
        percentiles: { title: "Google SRE Book: Service Level Objectives", url: "https://sre.google/sre-book/service-level-objectives/" },
        webVitals: { title: "web.dev: Web Vitals", url: "https://web.dev/articles/vitals" },
        lighthouse: { title: "Chrome Developers: Lighthouse overview", url: "https://developer.chrome.com/docs/lighthouse/overview" },
        istqbPerf: { title: "ISTQB: Performance Testing syllabus", url: "https://www.istqb.org/certifications/performance-tester/" }
    };

    QS.registerTopic({
        id: "perf-basics",
        sources: [R.types, R.metrics, R.thresholds, R.percentiles],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Performance-тестування — як перевіряти міст не одним пішоходом, а натовпом: чи витримає 100 людей, 1000, і що буде, якщо всі побіжать одночасно.",
            qa: "повільний застосунок для користувача — те саме, що зламаний. QA допомагає знайти межу раніше, ніж її знайдуть клієнти в Чорну п'ятницю."
        },
        intro: [
            {
                title: "Види performance-тестів",
                blocks: [
                    { simple: "Load — звичайна година пік. Stress — натовп, якого міст не розрахований витримати. Soak — та сама година пік, але цілу добу: так проявляється «втома» на кшталт витоку пам'яті." },
                    { list: [
                        "**smoke** (perf) — мінімальне навантаження, щоб перевірити, що скрипт і система працюють;",
                        "**load** — очікуване звичайне й пікове навантаження: чи виконуються цілі (SLO);",
                        "**stress** — понад очікуване, до деградації: де межа і як система поводиться за нею;",
                        "**spike** — різкий стрибок (розсилка, розпродаж): чи витримує і чи відновлюється;",
                        "**soak / endurance** — помірне навантаження годинами: витоки пам'яті, переповнення логів, з'єднань;",
                        "**capacity / breakpoint** — поступово збільшувати до відмови, щоб знайти максимум."
                    ] }
                ]
            },
            {
                title: "Метрики",
                blocks: [
                    { simple: "Середній час — як середня температура по лікарні: один пацієнт з 40° ховається серед 99 здорових. p95 показує, що відчувають найповільніші 5% користувачів." },
                    { list: [
                        "**час відповіді** у **перцентилях**: p50 (медіана), p95, p99 — «95% запитів швидші за X» (відсортуй 100 запитів за часом: p95 — час 95-го, тобто 95 запитів не повільніші за нього, а 5 — повільніші);",
                        "**середнє вводить в оману**: 99 запитів по 100 мс і один на 10 с дають середнє ~200 мс (99 × 100 + 10 000 = 19 900 мс на 100 запитів, тобто 199 мс), хоча кожен сотий користувач чекає 10 с;",
                        "**throughput** — запитів за секунду (RPS) чи транзакцій;",
                        "**error rate** — частка помилок (5xx, таймаути, неуспішні checks);",
                        "**concurrency** — одночасні віртуальні користувачі (VUs);",
                        "**saturation** — CPU, пам'ять, з'єднання з БД, черги на сервері: що закінчується першим."
                    ] }
                ]
            },
            {
                title: "Цілі й пороги",
                blocks: [
                    { list: [
                        "ціль — вимірна й погоджена: «p95 < 300 мс і помилок < 1% при 200 RPS»;",
                        "цілі беруть з SLO, даних продакшену (реальні піки, профіль запитів) і бізнес-подій;",
                        "у k6 цілі — **thresholds**: тест падає (ненульовий exit code), якщо поріг порушено, — зручно для CI;",
                        "**checks** — перевірки відповідей (статус, тіло); вони не валять тест самі, але дають частку успішних;",
                        "без цілі результат «p95 = 420 мс» нічого не означає."
                    ] }
                ]
            },
            {
                title: "k6: перший скрипт",
                blocks: [
                    { list: [
                        "скрипт на JavaScript; функція `default` — що робить один віртуальний користувач за ітерацію;",
                        "`options`: `vus` і `duration` або `stages` (розгін → плато → спад);",
                        "`check()` — перевірки відповіді; `sleep()` — **think time**, пауза як у реального користувача;",
                        "запуск: `k6 run script.js`; змінні: `k6 run -e BASE_URL=... script.js` → `__ENV.BASE_URL`."
                    ] },
                    { diagram: "perf-profiles" },
                    { code: "import http from 'k6/http';\nimport { check, sleep } from 'k6';\n\nexport const options = {\n  stages: [\n    { duration: '2m', target: 50 },\n    { duration: '5m', target: 50 },\n    { duration: '1m', target: 0 },\n  ],\n  thresholds: {\n    http_req_duration: ['p(95)<300'],\n    http_req_failed: ['rate<0.01'],\n  },\n};\n\nexport default function () {\n  const res = http.get(`${__ENV.BASE_URL}/api/products`);\n  check(res, { 'status is 200': (r) => r.status === 200 });\n  sleep(1);\n}" }
                ]
            },
            {
                title: "Середовище, дані, моніторинг",
                blocks: [
                    { list: [
                        "середовище, близьке до продакшену за ресурсами й даними; не спільний staging у робочий час;",
                        "**ніколи не навантажувати продакшен чи чужі сервіси без погодження** — це схоже на DoS;",
                        "зовнішні інтеграції (платежі, SMS) — моки, щоб не платити й не спамити;",
                        "реалістичні дані: різні користувачі й товари, а не один і той самий запит (кеш спотворить результат);",
                        "моніторинг сервера під час тесту: CPU, пам'ять, БД, логи помилок — інакше не знайти вузьке місце;",
                        "генератор навантаження сам не має бути вузьким місцем (CPU машини з k6)."
                    ] }
                ]
            },
            {
                title: "Аналіз результатів і фронтенд",
                blocks: [
                    { list: [
                        "графік «навантаження ↔ час відповіді»: спершу рівно, потім **точка перегину**, далі різке зростання й помилки;",
                        "порівнювати з **базовою лінією** (попередній реліз), а не з відчуттями;",
                        "кілька прогонів: один — шум;",
                        "у звіті: ціль, профіль навантаження, середовище, результати vs цілі, вузьке місце, рекомендації;",
                        "фронтенд: **Core Web Vitals** — LCP (завантаження головного контенту), INP (відгук на дії), CLS (стрибки верстки); Lighthouse для аудиту."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Види",
                question: "Який тест перевіряє, чи система тримає очікуване пікове навантаження в межах цілей?",
                options: [
                    { text: "Stress", why: "Stress — понад очікуване, до деградації." },
                    { text: "Soak", why: "Soak — довго, помірно." },
                    { text: "Load", why: "Так." },
                    { text: "Spike", why: "Spike — різкий стрибок." }
                ],
                answer: 2,
                explanation: ["Load — базовий тест: «чи виконуємо SLO при реальних піках»."],
                refs: [R.types]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Метрики",
                question: "Чому час відповіді описують перцентилями, а не середнім?",
                options: [
                    { text: "Середнє ховає повільний «хвіст»: кілька дуже довгих запитів майже не змінюють його", why: "Так." },
                    { text: "Середнє важко порахувати", why: "Легко." },
                    { text: "Перцентилі завжди менші", why: "Ні." },
                    { text: "Так просто заведено", why: "Є причина." }
                ],
                answer: 0,
                explanation: ["p95 = 800 мс означає: кожен 20-й запит повільніший за 800 мс."],
                refs: [R.percentiles]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Види",
                scenario: "Після 6 годин роботи під помірним навантаженням сервіс починає відповідати повільно, пам'ять зростає.",
                question: "Який тест це виявив?",
                options: [
                    { text: "Spike", why: "Spike — короткий стрибок." },
                    { text: "Smoke", why: "Smoke — мінімальна перевірка." },
                    { text: "Stress", why: "Stress — висока інтенсивність." },
                    { text: "Soak (endurance)", why: "Так: тривалий тест, типова знахідка — витік пам'яті." }
                ],
                answer: 3,
                explanation: ["Такі проблеми не видно за 10 хвилин load-тесту."],
                refs: [R.types]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Цілі",
                question: "Яка ціль performance-тесту найкраща?",
                options: [
                    { text: "«Сайт має працювати швидко»", why: "Не вимірно." },
                    { text: "«p95 < 300 мс і помилок < 1% при 200 RPS на каталог»", why: "Так: метрика, поріг, навантаження." },
                    { text: "«Як у конкурентів»", why: "Не вимірно." },
                    { text: "«Середнє < 1 с»", why: "Середнє ховає хвіст і немає умов навантаження." }
                ],
                answer: 1,
                explanation: ["Ціль без умов навантаження теж неповна."],
                refs: [R.thresholds]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "k6",
                question: "Що робить `thresholds` у k6?",
                options: [
                    { text: "Обмежує кількість користувачів", why: "Це `vus`." },
                    { text: "Додає паузи між запитами", why: "Це `sleep`." },
                    { text: "Задає критерії успіху: якщо порушено — k6 завершується з помилкою", why: "Так: зручно для CI." },
                    { text: "Відправляє звіт у Slack", why: "Ні." }
                ],
                answer: 2,
                explanation: [{ code: "thresholds: { http_req_duration: ['p(95)<300'] }" }],
                refs: [R.thresholds]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "k6",
                question: "Чим `check()` відрізняється від threshold?",
                options: [
                    { text: "`check` перевіряє окрему відповідь і не валить тест; threshold — критерій для всієї метрики, що валить тест", why: "Так." },
                    { text: "Це синоніми", why: "Ні." },
                    { text: "`check` валить тест одразу при першій помилці", why: "Ні, лише рахує." },
                    { text: "Threshold перевіряє тіло відповіді", why: "Threshold працює з метриками." }
                ],
                answer: 0,
                explanation: ["Часто роблять threshold на checks: `checks: ['rate>0.99']`."],
                refs: [R.checks, R.thresholds]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Етика",
                question: "Де можна запускати stress-тест?",
                options: [
                    { text: "На продакшені в робочий час без попередження", why: "Ризик відмови для користувачів." },
                    { text: "На API зовнішнього платіжного провайдера", why: "Чужа система; схоже на атаку." },
                    { text: "На спільному staging, поки колеги тестують", why: "Заважатиме всім і спотворить результати." },
                    { text: "На виділеному середовищі, близькому до продакшену, з погодженням команди", why: "Так." }
                ],
                answer: 3,
                explanation: ["Навантаження на чужі системи без дозволу — фактично DoS."],
                refs: [R.istqbPerf]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Методика",
                question: "Скрипт k6 без `sleep` робить запити в нескінченному циклі. Чим це погано для load-тесту?",
                options: [
                    { text: "k6 не дозволяє такий скрипт", why: "Дозволяє." },
                    { text: "Кожен VU генерує набагато більше запитів, ніж реальний користувач, — профіль навантаження нереалістичний", why: "Так: без think time." },
                    { text: "Тест не запуститься", why: "Запуститься." },
                    { text: "Результати стануть точнішими", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Для цільового RPS краще executors `constant-arrival-rate`."],
                refs: [R.thinkTime, R.scenarios]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Метрики",
                question: "Що таке throughput?",
                options: [
                    { text: "Кількість оброблених запитів (транзакцій) за одиницю часу, наприклад RPS", why: "Так." },
                    { text: "Час відповіді", why: "Це latency." },
                    { text: "Кількість помилок", why: "Це error rate." },
                    { text: "Кількість серверів", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Throughput росте з навантаженням до точки насичення, потім падає."],
                refs: [R.metrics]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Методика",
                question: "Тест увесь час запитує один і той самий товар `/api/products/1`. Чому результат може бути оманливим?",
                options: [
                    { text: "k6 не повторює запити", why: "Повторює." },
                    { text: "Товар 1 може не існувати", why: "Не головне." },
                    { text: "Відповідь кешується, і тест вимірює швидкість кешу, а не реальну роботу системи", why: "Так: потрібні різноманітні дані." },
                    { text: "Так тест буде повільнішим", why: "Навпаки — оманливо швидким." }
                ],
                answer: 2,
                explanation: ["Дані для тесту — з CSV/JSON через `SharedArray`."],
                refs: [R.thinkTime]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Аналіз",
                question: "Час відповіді стабільний до 150 VUs, а далі різко зростає й з'являються помилки. Що це?",
                options: [
                    { text: "Помилка k6", why: "Типова поведінка системи." },
                    { text: "Нормально, ігнорувати", why: "Це важлива інформація." },
                    { text: "Проблема мережі тестувальника", why: "Можливо, але першою гіпотезою має бути насичення системи." },
                    { text: "Точка перегину: система насичується (CPU, БД, пул з'єднань) — шукати вузьке місце в моніторингу", why: "Так." }
                ],
                answer: 3,
                explanation: ["Перевір і генератор навантаження — він теж може вичерпатися."],
                refs: [R.types]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Фронтенд",
                question: "Що вимірює LCP?",
                options: [
                    { text: "Скільки запитів робить сторінка", why: "Ні." },
                    { text: "Час, за який відображається найбільший видимий елемент контенту", why: "Так: Largest Contentful Paint." },
                    { text: "Стрибки верстки", why: "Це CLS." },
                    { text: "Відгук на кліки", why: "Це INP." }
                ],
                answer: 1,
                explanation: ["Core Web Vitals: LCP, INP, CLS."],
                refs: [R.webVitals]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Методика",
                question: "Навіщо моніторити сервер під час навантажувального тесту?",
                options: [
                    { text: "Щоб знайти вузьке місце: CPU, пам'ять, БД, з'єднання, черги", why: "Так: k6 бачить симптоми, моніторинг — причини." },
                    { text: "Щоб тест йшов швидше", why: "Ні." },
                    { text: "Моніторинг не потрібен, вистачає k6", why: "k6 показує лише клієнтський бік." },
                    { text: "Щоб економити трафік", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Grafana + Prometheus чи APM — типові інструменти."],
                refs: [R.metrics]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Види",
                scenario: "Маркетинг надсилає push усім користувачам о 10:00 — за хвилину трафік зростає в 20 разів.",
                question: "Який тест потрібен?",
                options: [
                    { text: "Soak", why: "Не про різкий стрибок." },
                    { text: "Smoke", why: "Замало." },
                    { text: "Unit", why: "Не про навантаження." },
                    { text: "Spike: різкий стрибок і перевірка відновлення після нього", why: "Так." }
                ],
                answer: 3,
                explanation: ["Важливо й те, чи система повертається до норми після піку."],
                refs: [R.types]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "k6", lang: "bash",
                context: "Запусти k6-скрипт.",
                task: "Допиши підкоманду.",
                code: "k6 {{blank}} load-test.js",
                accept: ["run"],
                hint: "Запустити.",
                explanation: ["Змінні: `k6 run -e BASE_URL=... load-test.js`."],
                refs: [R.options]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "k6", lang: "js",
                context: "Поріг: 95% запитів швидші за 300 мс.",
                task: "Допиши вираз порога.",
                code: "export const options = {\n  thresholds: { http_req_duration: ['{{blank}}'] },\n};",
                accept: ["p(95)<300"],
                hint: "p(95)<…",
                explanation: ["Можна кілька: `['p(95)<300', 'p(99)<800']`."],
                refs: [R.thresholds]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "k6", lang: "js",
                context: "Поріг: помилок менше 1%.",
                task: "Допиши вираз.",
                code: "export const options = {\n  thresholds: { http_req_failed: ['{{blank}}'] },\n};",
                accept: ["rate<0.01"],
                mistakes: [{ match: "^rate<1$", example: "rate<1", say: "`rate` — частка від 0 до 1; 1% — це 0.01." }],
                hint: "rate<…",
                explanation: ["`http_req_failed` — вбудована метрика частки невдалих запитів."],
                refs: [R.thresholds]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "k6", lang: "js",
                context: "Пауза 1 секунду між діями віртуального користувача.",
                task: "Допиши функцію.",
                code: "export default function () {\n  http.get(`${__ENV.BASE_URL}/api/products`);\n  {{blank}}(1);\n}",
                accept: ["sleep"],
                hint: "Спати.",
                explanation: ["Think time робить профіль реалістичним."],
                refs: [R.thinkTime]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "k6", lang: "js",
                context: "Перевір статус відповіді.",
                task: "Допиши функцію k6.",
                code: "{{blank}}(res, { 'status is 200': (r) => r.status === 200 });",
                accept: ["check"],
                hint: "Перевірка.",
                explanation: ["Не валить тест, але рахує частку успішних."],
                refs: [R.checks]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "k6", lang: "js",
                context: "Розгін до 50 VUs за 2 хвилини, плато 5 хвилин, спад.",
                task: "Допиши назву опції.",
                code: "export const options = {\n  {{blank}}: [\n    { duration: '2m', target: 50 },\n    { duration: '5m', target: 50 },\n    { duration: '1m', target: 0 },\n  ],\n};",
                accept: ["stages"],
                hint: "Етапи.",
                explanation: ["Простіший варіант — `vus` і `duration`."],
                refs: [R.options]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Метрики", lang: "text",
                context: "Медіана часу відповіді — перцентиль номер…",
                task: "Напиши як pNN.",
                accept: ["p50", "50"],
                hint: "Половина запитів.",
                explanation: ["Половина запитів швидша, половина — повільніша."],
                refs: [R.percentiles]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Метрики", lang: "text",
                context: "Кількість запитів за секунду.",
                task: "Абревіатура?",
                accept: ["rps", "requests per second"],
                hint: "Requests Per …",
                explanation: ["Міра throughput."],
                refs: [R.metrics]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Види", lang: "text",
                context: "Тривалий тест під помірним навантаженням, що шукає витоки пам'яті.",
                task: "Як він називається (англійською)?",
                accept: ["soak", "soak test", "endurance", "endurance test", "soak testing", "endurance testing"],
                hint: "Замочити.",
                explanation: ["Години, а не хвилини."],
                refs: [R.types]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "k6", lang: "js",
                context: "Візьми базовий URL зі змінної, переданої через `-e BASE_URL=...`.",
                task: "Допиши глобальний об'єкт k6.",
                code: "const baseUrl = {{blank}}.BASE_URL;\nconst res = http.get(`${baseUrl}/api/products`);",
                accept: ["__ENV"],
                mistakes: [{ match: "^process\\.env$", example: "process.env", say: "k6 — не Node.js; змінні в `__ENV`." }],
                hint: "Два підкреслення.",
                explanation: ["`k6 run -e BASE_URL=https://staging... script.js`."],
                refs: [R.options]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Фронтенд", lang: "text",
                context: "Метрика Core Web Vitals про неочікувані зсуви верстки.",
                task: "Абревіатура?",
                accept: ["cls", "cumulative layout shift"],
                hint: "Cumulative Layout …",
                explanation: ["Наприклад, кнопка «стрибає» через пізно завантажений банер."],
                refs: [R.webVitals]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Метрики", lang: "text",
                context: "Віртуальні користувачі в k6, що одночасно виконують сценарій.",
                task: "Абревіатура?",
                accept: ["vus", "vu", "virtual users"],
                hint: "Virtual …",
                explanation: ["VUs — це конкурентність, а не RPS."],
                refs: [R.options]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "k6", lang: "js",
                context: "Load-тест каталогу ніколи не падає на CI, навіть коли p95 = 2 секунди. Ціль — p95 < 300 мс.",
                code: [
                    "import http from 'k6/http';",
                    "import { check, sleep } from 'k6';",
                    "export const options = {",
                    "  vus: 50, duration: '5m',",
                    "  thresholds: { http_req_duration: ['p(95)<3000'] },",
                    "};",
                    "export default function () {",
                    "  const res = http.get(`${__ENV.BASE_URL}/api/products`);",
                    "  check(res, { 'status is 200': (r) => r.status === 200 });",
                    "  sleep(1);",
                    "}"
                ].join("\n"),
                bug: 5,
                fix: "  thresholds: { http_req_duration: ['p(95)<300'] },",
                notes: { 1: "HTTP-модуль.", 2: "Перевірки й паузи.", 4: "Профіль навантаження.", 8: "Запит каталогу.", 9: "Перевірка статусу.", 10: "Think time." },
                hint: "Порівняй поріг із ціллю.",
                explanation: ["Поріг 3000 мс замість 300 — тест мовчить про регресію."],
                refs: [R.thresholds]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Метрики", lang: "text",
                context: "Висновок звіту про навантажувальний тест. Один рядок робить неправильний висновок.",
                code: [
                    "Результати load-тесту каталогу (200 RPS, 30 хв):",
                    "- p50 = 120 мс, p95 = 2400 мс, p99 = 6100 мс;",
                    "- помилок 0.3%;",
                    "- середній час 210 мс — ціль «до 300 мс» виконано, проблем немає;",
                    "- CPU БД досягав 95% на піках."
                ].join("\n"),
                bug: 4,
                fix: "- p95 у 8 разів вище за ціль 300 мс — ціль не виконано, вузьке місце ймовірно в БД;",
                notes: { 1: "Умови тесту.", 2: "Перцентилі.", 3: "Error rate.", 5: "Насичення ресурсу." },
                hint: "Що каже p95?",
                explanation: ["Середнє ховає хвіст: кожен 20-й запит довший за 2.4 с."],
                refs: [R.percentiles]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Етика", lang: "text",
                context: "План performance-тестування на реліз. Один пункт недопустимий.",
                code: [
                    "План performance-тестування 4.0:",
                    "- load: 200 RPS на перф-стенді, 30 хвилин;",
                    "- stress: до відмови на перф-стенді, погоджено з DevOps;",
                    "- spike: 20× трафіку на API платіжного провайдера, щоб перевірити й їхню частину;",
                    "- soak: 6 годин уночі на перф-стенді з моніторингом пам'яті."
                ].join("\n"),
                bug: 4,
                fix: "- spike: 20× трафіку на перф-стенді, платіжний провайдер замоканий;",
                notes: { 2: "Load на своєму стенді.", 3: "Погоджено.", 5: "Тривалий тест з моніторингом." },
                hint: "Чия це система?",
                explanation: ["Навантаження на чужий API без дозволу — порушення умов і схоже на атаку. Зовнішні сервіси мокають."],
                refs: [R.istqbPerf]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Методика", lang: "js",
                context: "Тест оформлення замовлення показує неправдоподібно швидкі відповіді й генерує 10× більше запитів, ніж очікувалося.",
                code: [
                    "import http from 'k6/http';",
                    "import { check } from 'k6';",
                    "export const options = { vus: 100, duration: '10m' };",
                    "export default function () {",
                    "  const res = http.get(`${__ENV.BASE_URL}/api/products/1`);",
                    "  check(res, { 'status is 200': (r) => r.status === 200 });",
                    "}"
                ].join("\n"),
                bug: 5,
                fix: "  const res = http.get(`${__ENV.BASE_URL}/api/products/${Math.floor(Math.random() * 1000) + 1}`);",
                notes: { 1: "HTTP-модуль.", 3: "Профіль.", 6: "Перевірка." },
                hint: "Що з цього запиту закешується?",
                explanation: ["Один і той самий товар — тест вимірює кеш. Ще бракує `sleep` (think time) після check."],
                refs: [R.thinkTime]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "k6", lang: "js",
                prompt: "Напиши k6 load-тест на 200 користувачів для API каталогу.",
                code: [
                    "import http from 'k6/http';",
                    "export const options = { vus: 200, duration: '30s' };",
                    "export default function () {",
                    "  http.get('https://shop.example.com/api/products');",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Немає thresholds — тест ніколи не впаде, критеріїв успіху немає", real: true, why: "`p(95)` і `rate` пороги з цілі." },
                    { text: "Немає check відповіді — 500-ки теж «швидкі»", real: true, why: "`check(res, { status 200 })`." },
                    { text: "Немає розгону й think time: 200 VUs одразу і без пауз", real: true, why: "`stages` і `sleep()`." },
                    { text: "URL продакшену захардкоджено — навантаження піде на прод", real: true, why: "`__ENV.BASE_URL` перф-стенду." },
                    { text: "k6 не підтримує `export const options`", real: false, why: "Саме так задаються опції." }
                ],
                explanation: ["Load-тест = профіль + цілі + перевірки + правильне середовище."],
                refs: [R.thresholds, R.options]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "k6", lang: "js",
                prompt: "Перевір, що логін витримує навантаження.",
                code: [
                    "import http from 'k6/http';",
                    "import { check, sleep } from 'k6';",
                    "export const options = { vus: 50, duration: '5m' };",
                    "export default function () {",
                    "  const res = http.post(`${__ENV.BASE_URL}/api/login`, JSON.stringify({ email: 'qa@example.com', password: 'Test123!' }));",
                    "  check(res, { 'logged in': (r) => r.status === 200 });",
                    "  sleep(1);",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Один користувач для всіх VUs — спрацює rate limiting/блокування, і тест вимірює не те", real: true, why: "Набір користувачів через `SharedArray`." },
                    { text: "Немає заголовка `Content-Type: application/json`", real: true, why: "Сервер може не розпізнати тіло." },
                    { text: "Пароль у скрипті", real: true, why: "`__ENV` або файл даних поза репозиторієм." },
                    { text: "Немає thresholds", real: true, why: "Додати критерії." },
                    { text: "`sleep` у k6 заборонений", real: false, why: "Рекомендований для think time." }
                ],
                explanation: ["Реалістичні дані важливіші за кількість VUs."],
                refs: [R.checks, R.thinkTime]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Аналіз", lang: "ts",
                prompt: "Порахуй, чи виконано ціль «час відповіді < 300 мс» за масивом вимірів.",
                code: [
                    "function meetsGoal(durationsMs: number[]): boolean {",
                    "  const avg = durationsMs.reduce((a, b) => a + b, 0) / durationsMs.length;",
                    "  return avg < 300;",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Середнє замість перцентиля — повільний хвіст ховається", real: true, why: "Сортувати й брати p95." },
                    { text: "Порожній масив дає `NaN`, і функція поверне `false` без пояснення", real: true, why: "Явна обробка порожніх даних." },
                    { text: "`reduce` не працює з числами", real: false, why: "Працює." },
                    { text: "TypeScript не дозволяє ділення", real: false, why: "Дозволяє." }
                ],
                explanation: ["Ціль має формулюватися в перцентилях: «p95 < 300 мс»."],
                refs: [R.percentiles]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Методика", lang: "yaml",
                prompt: "Запускай performance-тест у CI на кожен PR.",
                code: [
                    "name: perf",
                    "on: [pull_request]",
                    "jobs:",
                    "  k6:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - uses: grafana/setup-k6-action@v1",
                    "      - run: k6 run -e BASE_URL=https://shop.example.com tests/perf/stress.js"
                ].join("\n"),
                issues: [
                    { text: "Stress-тест на продакшен-URL з кожного PR", real: true, why: "Перф-стенд; на PR — короткий smoke perf." },
                    { text: "Повний stress на кожен PR — довго й дорого", real: true, why: "Stress/soak — за розкладом чи перед релізом." },
                    { text: "Спільний раннер GitHub — нестабільний генератор, результати шумні", real: true, why: "Виділений раннер або хмарний генератор." },
                    { text: "k6 неможливо запустити в GitHub Actions", real: false, why: "Можна; є офіційний action." }
                ],
                explanation: ["На PR — швидкий сигнал; важкі тести — окремо й на правильному середовищі."],
                refs: [R.types]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Фронтенд", lang: "ts",
                prompt: "Перевір у Playwright, що головна сторінка швидка.",
                code: [
                    "test('home is fast', async ({ page }) => {",
                    "  const start = Date.now();",
                    "  await page.goto('/');",
                    "  expect(Date.now() - start).toBeLessThan(1000);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Один вимір на CI-машині — шум, а не метрика", real: true, why: "Кілька вимірів, перцентилі, стабільне середовище." },
                    { text: "`goto` чекає події load — це не LCP і не те, що бачить користувач", real: true, why: "Lighthouse / web-vitals для LCP, INP, CLS." },
                    { text: "Це не навантажувальний тест — один користувач", real: true, why: "Для навантаження — k6." },
                    { text: "`Date.now()` недоступний у Playwright", real: false, why: "Доступний." }
                ],
                explanation: ["E2E може ловити грубі регресії, але не замінює perf-тестування."],
                refs: [R.webVitals, R.lighthouse]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Методика",
                task: "Розстав кроки підготовки й проведення load-тесту.",
                steps: [
                    "узгодити вимірні цілі й профіль навантаження",
                    "підготувати перф-стенд, дані й моки зовнішніх сервісів",
                    "написати скрипт з checks, think time і thresholds",
                    "запустити smoke perf з мінімальним навантаженням",
                    "провести load-тест з моніторингом сервера",
                    "проаналізувати результати й написати звіт"
                ],
                hint: "Цілі → середовище → скрипт → перевірка → тест → аналіз.",
                explanation: ["Smoke perf ловить помилки скрипта до дорогого прогону."],
                refs: [R.types, R.thresholds]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Види",
                task: "Розстав типи тестів від найменшого навантаження до найбільшого (за інтенсивністю).",
                steps: [
                    "smoke perf",
                    "load (очікуване навантаження)",
                    "stress (понад очікуване)",
                    "breakpoint (до відмови)"
                ],
                hint: "Мінімум → норма → понад норму → межа.",
                explanation: ["Soak і spike — про тривалість і форму, а не лише інтенсивність."],
                refs: [R.types]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Види",
                front: "Види performance-тестів.",
                back: ["Smoke — мінімум; load — очікуване; stress — понад; spike — різкий стрибок; soak — довго; breakpoint — до відмови."],
                keyPoints: ["load", "stress", "spike", "soak", "breakpoint"],
                refs: [R.types]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Метрики",
                front: "Ключові метрики.",
                back: ["Час відповіді (p50, p95, p99), throughput (RPS), error rate, concurrency (VUs), saturation (CPU, пам'ять, БД)."],
                keyPoints: ["перцентилі", "RPS", "помилки", "VUs", "насичення"],
                refs: [R.metrics]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Метрики",
                front: "Чому не середнє?",
                back: ["Середнє ховає хвіст: кілька дуже повільних запитів майже не змінюють його. p95/p99 показують досвід найменш щасливих користувачів."],
                keyPoints: ["хвіст", "p95", "p99"],
                refs: [R.percentiles]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Цілі",
                front: "Хороша performance-ціль.",
                back: ["Метрика + поріг + умови: «p95 < 300 мс і помилок < 1% при 200 RPS». Джерела: SLO, дані продакшену, бізнес-події."],
                keyPoints: ["метрика", "поріг", "навантаження"],
                refs: [R.thresholds]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "k6",
                front: "Структура k6-скрипта.",
                back: ["`options` (vus/duration або stages, thresholds); `default` — ітерація VU: запит, `check`, `sleep`. Запуск `k6 run -e BASE_URL=...`."],
                keyPoints: ["options", "default", "check", "sleep", "__ENV"],
                refs: [R.options]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "k6",
                front: "check vs threshold.",
                back: ["check — перевірка відповіді, рахує частку успішних, не валить тест. threshold — критерій метрики, порушення → ненульовий exit code."],
                keyPoints: ["check рахує", "threshold валить", "CI"],
                refs: [R.checks, R.thresholds]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Методика",
                front: "Реалістичний профіль навантаження.",
                back: ["Розгін (stages), think time (`sleep`), різні дані (не один id — кеш), суміш запитів як у продакшені, моки зовнішніх сервісів."],
                keyPoints: ["stages", "think time", "різні дані", "моки"],
                refs: [R.thinkTime]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Етика",
                front: "Де можна навантажувати?",
                back: ["Виділений перф-стенд, з погодженням. Не продакшен без домовленості, не спільний staging у робочий час, не чужі API."],
                keyPoints: ["перф-стенд", "погодження", "не чужі системи"],
                refs: [R.istqbPerf]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Аналіз",
                front: "Як аналізувати результати?",
                back: ["Результати vs цілі; точка перегину на графіку; вузьке місце з моніторингу; порівняння з базовою лінією; кілька прогонів."],
                keyPoints: ["цілі", "перегин", "моніторинг", "baseline"],
                refs: [R.types]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Фронтенд",
                front: "Core Web Vitals.",
                back: ["LCP — відображення головного контенту; INP — відгук на дії; CLS — стрибки верстки. Аудит — Lighthouse."],
                keyPoints: ["LCP", "INP", "CLS", "Lighthouse"],
                refs: [R.webVitals, R.lighthouse]
            }
        ]
    });
})();
