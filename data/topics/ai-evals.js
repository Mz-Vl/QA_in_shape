/**
 * Topic: AI evals in depth — eval datasets (golden set, edge cases, held-out split, contamination),
 * grader types (code, rubric, LLM-as-a-judge, human) and judge calibration and biases, metrics
 * (pass rate, pass@k vs pass^k, precision/recall/F1, cost and latency), comparing prompts and
 * models against a baseline with enough samples, evals in CI, and evaluating agent skills
 * (triggering, with vs without the skill, output checks, variance).
 * Complements llm-testing (basics of evals) and agents-mcp (agents and skills as concepts).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const ANT = "https://docs.anthropic.com/en/docs/test-and-evaluate";
    const R = {
        developTests: { title: "Anthropic Docs: Create strong empirical evaluations", url: `${ANT}/develop-tests` },
        evalTool: { title: "Anthropic Docs: Using the Evaluation Tool", url: `${ANT}/eval-tool` },
        skills: { title: "Anthropic: Equipping agents for the real world with Agent Skills", url: "https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills" },
        judgePaper: { title: "Zheng et al.: Judging LLM-as-a-Judge (arXiv)", url: "https://arxiv.org/abs/2306.05685" },
        passAtK: { title: "Chen et al.: Evaluating Large Language Models Trained on Code (pass@k, arXiv)", url: "https://arxiv.org/abs/2107.03374" },
        tauBench: { title: "Yao et al.: τ-bench (pass^k, arXiv)", url: "https://arxiv.org/abs/2406.12045" },
        promptfoo: { title: "promptfoo: Getting started", url: "https://www.promptfoo.dev/docs/getting-started/" },
        openaiEvals: { title: "OpenAI: Evaluation best practices", url: "https://platform.openai.com/docs/guides/evaluation-best-practices" },
        precisionRecall: { title: "Google ML Crash Course: Accuracy, precision, recall", url: "https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall" }
    };

    QS.registerTopic({
        id: "ai-evals",
        sources: [R.developTests, R.judgePaper, R.skills, R.promptfoo],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Evals — як іспит для AI-фічі: набір питань (датасет), критерії оцінювання (grader-и) і прохідний бал. Змінив промпт чи модель — проганяєш той самий іспит і бачиш, стало краще чи гірше.",
            qa: "без evals кожна зміна промпта — вгадування, а з evals — вимірювання. Це природна територія для QA."
        },
        intro: [
            {
                title: "Навіщо evals і з чого вони складаються",
                blocks: [
                    "**Eval** — автоматизований тест якості AI-системи: набір кейсів, спосіб оцінки й поріг. Без нього «стало краще» після зміни промпта чи моделі — лише відчуття.",
                    { list: [
                        "**dataset** — вхідні дані й очікування для кожного кейсу;",
                        "**task** — що запускаємо: промпт, модель, агент, skill;",
                        "**grader** — як оцінюємо: код, рубрика, LLM-суддя, людина;",
                        "**метрика й поріг** — pass rate, точність, вартість, затримка; «≥ 90% і не гірше baseline»;",
                        "**звіт** — які кейси погіршилися й чому, а не лише одне число."
                    ] }
                ]
            },
            {
                title: "Датасет",
                blocks: [
                    { simple: "Датасет — як збірка екзаменаційних білетів: якщо там лише легкі питання, «відмінно» нічого не означає. Потрібні типові, складні й підступні випадки." },
                    { list: [
                        "**golden set** — перевірені кейси з еталонною відповіддю чи властивостями; версіонується в git, як код;",
                        "джерела: анонімізовані реальні запити, колишні збої, крайові кейси, «пастки» (injection, неоднозначні запити, запити поза темою);",
                        "**стратифікація** — пропорційно покрити типи запитів, мови, складність, а не лише «щасливий шлях»;",
                        "**held-out** набір — частину кейсів не використовують під час підбору промпта, щоб не «підігнати» промпт під тести;",
                        "**contamination** — якщо кейси з публічного бенчмарку потрапили в навчальні дані моделі, високий бал нічого не доводить;",
                        "кожен знайдений у продакшені збій стає новим кейсом — як регресійний тест для бага."
                    ] }
                ]
            },
            {
                title: "Grader-и",
                blocks: [
                    { list: [
                        "**code-based** — точне співпадіння, regex, JSON-схема, виконання згенерованого коду тестами; дешево, швидко, детерміновано — завжди першими;",
                        "**rubric** — критерії з балами («згадано термін повернення», «є посилання на джерело», «немає вигаданих фактів»);",
                        "**LLM-as-a-judge** — модель оцінює за рубрикою; давати еталон, просити структурований вердикт і коротке обґрунтування;",
                        "**pairwise** — суддя порівнює дві відповіді (A чи B краща); зручно для порівняння версій;",
                        "**human** — люди оцінюють вибірку; найдорожче, але потрібне для калібрування суддів і нових типів запитів."
                    ] },
                    { code: "const verdict = await judge({\n  rubric: ['mentions 14 days', 'cites the policy doc', 'no invented facts'],\n  reference: golden.answer,\n  answer,\n});\nexpect(verdict.passed).toBe(true);          // structured, not free text" }
                ]
            },
            {
                title: "Калібрування й упередження судді",
                blocks: [
                    { simple: "LLM-суддя — як новий екзаменатор: перш ніж довіряти його оцінкам, їх звіряють з оцінками досвідчених викладачів на тих самих роботах." },
                    { list: [
                        "суддя — теж модель і теж помиляється: перевір **згоду з людьми** на розміченій вибірці перед тим, як йому довіряти;",
                        "**position bias** — у pairwise суддя частіше обирає першу (чи другу) відповідь: міняти порядок і рахувати обидва варіанти;",
                        "**verbosity bias** — довша відповідь здається кращою: рубрика має оцінювати зміст, а не обсяг;",
                        "**self-preference** — модель може вище оцінювати відповіді своєї ж родини;",
                        "фіксувати модель і версію промпта судді: зміна судді — це зміна «лінійки», старі результати вже не порівнянні;",
                        "бінарні або вузькі шкали (pass/fail, 1–3) стабільніші за «оціни від 1 до 10»."
                    ] }
                ]
            },
            {
                title: "Метрики й порівняння",
                blocks: [
                    { list: [
                        "**pass rate** — частка успішних запусків; кожен кейс запускати кілька разів;",
                        "**pass@k** — хоча б одна з k спроб успішна (коли є перевірка й можна вибрати найкращу); **pass^k** — усі k спроб успішні (надійність агента для користувача);",
                        "для класифікації — **precision** (скільки знайденого правильне), **recall** (скільки правильного знайдено), **F1**; accuracy оманлива при дисбалансі класів;",
                        "**вартість і затримка** — токени на кейс, p95 часу відповіді; краща якість за 5× ціни — не завжди перемога;",
                        "**baseline** — порівнювати з поточною версією на тому самому наборі; дивитися не лише середнє, а й кейси, що погіршилися;",
                        "**шум**: різниця 2% на 50 кейсах (2% від 50 = лише 1 кейс) може бути випадковою — більше кейсів і запусків, перш ніж робити висновок."
                    ] }
                ]
            },
            {
                title: "Evals для skills і в CI",
                blocks: [
                    { list: [
                        "**triggering** — чи агент підвантажує skill, коли треба, і **не** підвантажує, коли не треба: набір запитів «має спрацювати» й «не має»;",
                        "**with vs without** — ті самі задачі зі skill і без нього: чи skill справді покращує результат, а не лише додає токени;",
                        "**перевірки результату** — для кожної задачі assertions: потрібні поля, формат, команди, файли;",
                        "**variance** — кілька запусків, частка успішних і розкид; skill, що працює «через раз», — ненадійний;",
                        "**CI**: швидкий набір на кожен PR, що змінює промпти, skills чи модель; повний — за розкладом; поріг блокує merge, звіт — артефакт;",
                        "інструменти як концепції: **promptfoo** (YAML-конфіг тестів для промптів), вбудовані eval-інструменти провайдерів, Braintrust, LangSmith."
                    ] },
                    { code: "# promptfoo-style config (concept)\nprompts: [file://prompts/support.txt]\nproviders: [provider:model-id]\ntests:\n  - vars: { question: 'How long is the return period?' }\n    assert:\n      - type: contains\n        value: '14'\n      - type: llm-rubric\n        value: 'Cites the return policy and invents nothing'" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Основи",
                question: "З чого складається eval?",
                options: [
                    { text: "Лише з промпта", why: "Промпт — це те, що оцінюють." },
                    { text: "Датасет кейсів, спосіб оцінки (grader), метрика й поріг", why: "Так." },
                    { text: "З одного ручного запуску", why: "Нічого не доводить." },
                    { text: "Зі скриншотів UI", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Плюс звіт: які кейси погіршилися."],
                refs: [R.developTests]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Grader-и",
                question: "Який grader запускати першим і чому?",
                options: [
                    { text: "LLM-as-a-judge — він найрозумніший", why: "Дорожчий і сам помиляється." },
                    { text: "Людей — вони найточніші", why: "Найдорожче й найповільніше." },
                    { text: "Ніякий — достатньо подивитися", why: "Ні." },
                    { text: "Code-based (схема, regex, виконання коду): дешево, швидко, детерміновано", why: "Так." }
                ],
                answer: 3,
                explanation: ["Суддю й людей — там, де код не може оцінити."],
                refs: [R.developTests]
            },
            {
                id: "mc-003", type: "mc", level: "advanced", category: "Метрики",
                question: "Чим pass@k відрізняється від pass^k?",
                options: [
                    { text: "pass@k — хоча б одна з k спроб успішна; pass^k — усі k спроб успішні", why: "Так." },
                    { text: "Це одне й те саме", why: "Ні." },
                    { text: "pass^k — це pass@k у квадраті", why: "Ні." },
                    { text: "pass@k рахують лише для зображень", why: "Ні." }
                ],
                answer: 0,
                explanation: ["pass@k — коли можна вибрати найкращу спробу; pass^k — надійність для користувача, який отримує одну відповідь щоразу."],
                refs: [R.passAtK, R.tauBench]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Суддя",
                scenario: "У pairwise-оцінці суддя обирає відповідь A у 70% випадків. Коли A і B поміняли місцями, він знову обирає першу.",
                question: "Що це?",
                options: [
                    { text: "Відповіді A справді кращі", why: "Тоді після обміну вигравала б B." },
                    { text: "Verbosity bias", why: "Це про довжину." },
                    { text: "Position bias — треба оцінювати в обох порядках і рахувати результат разом", why: "Так." },
                    { text: "Contamination", why: "Це про потрапляння тестів у навчальні дані." }
                ],
                answer: 2,
                explanation: ["Відоме упередження LLM-суддів."],
                refs: [R.judgePaper]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Датасет",
                question: "Навіщо тримати held-out частину датасету?",
                options: [
                    { text: "Щоб тести йшли швидше", why: "Ні." },
                    { text: "Щоб перевірити, що промпт не «підігнано» під кейси, на яких його налаштовували", why: "Так." },
                    { text: "Щоб ховати погані результати", why: "Ні." },
                    { text: "Щоб не платити за токени", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Те саме, що test set у машинному навчанні."],
                refs: [R.openaiEvals]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Skills",
                question: "Як перевірити, що skill справді корисний?",
                options: [
                    { text: "Запустити ті самі задачі зі skill і без нього й порівняти результати", why: "Так." },
                    { text: "Перевірити, що файл skill існує", why: "Не про якість." },
                    { text: "Спитати агента, чи сподобався skill", why: "Ні." },
                    { text: "Порахувати рядки в інструкції", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Skill, що не покращує результат, лише витрачає контекст."],
                refs: [R.skills]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Метрики",
                scenario: "Класифікатор позначає впалі тести як «product bug». Серед 100 падінь справжніх product bug — 5. Модель завжди відповідає «не product bug».",
                question: "Яка проблема з метрикою accuracy = 95%?",
                options: [
                    { text: "Немає проблеми, 95% — чудово", why: "Модель не знайшла жодного бага." },
                    { text: "Accuracy завжди дорівнює F1", why: "Ні." },
                    { text: "Треба рахувати лише швидкість", why: "Ні." },
                    { text: "При дисбалансі класів accuracy оманлива; recall для product bug = 0", why: "Так." }
                ],
                answer: 3,
                explanation: ["Дивись precision, recall і F1 для класу, що важливий."],
                refs: [R.precisionRecall]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Порівняння",
                scenario: "Новий промпт дав 86% на 50 кейсах, старий — 84%. Кожен кейс запускали один раз.",
                question: "Що можна сказати?",
                options: [
                    { text: "Новий промпт точно кращий", why: "Різниця в межах шуму." },
                    { text: "Старий кращий", why: "Теж не доведено." },
                    { text: "Різниця може бути випадковою: більше кейсів і запусків, подивитися, які кейси змінилися", why: "Так." },
                    { text: "Evals не можуть порівнювати промпти", why: "Можуть." }
                ],
                answer: 2,
                explanation: ["Один кейс на 50 — це вже 2%."],
                refs: [R.developTests]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Суддя",
                question: "Що зробити перед тим, як довіряти LLM-судді?",
                options: [
                    { text: "Перевірити згоду його оцінок з людськими на розміченій вибірці", why: "Так: калібрування." },
                    { text: "Нічого — модель розумніша за людей", why: "Ні." },
                    { text: "Дати йому шкалу від 1 до 100", why: "Широкі шкали менш стабільні." },
                    { text: "Змінювати модель судді щотижня", why: "Тоді результати не порівнянні." }
                ],
                answer: 0,
                explanation: ["Суддя — інструмент вимірювання, його теж перевіряють."],
                refs: [R.judgePaper]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Skills",
                question: "Як перевірити triggering skill «баг-репорт у форматі команди»?",
                options: [
                    { text: "Лише запити, де skill має спрацювати", why: "Не видно хибних спрацювань." },
                    { text: "Набір запитів, де skill має спрацювати, і схожих, де не має; рахувати обидві помилки", why: "Так." },
                    { text: "Один запит «напиши баг-репорт»", why: "Замало." },
                    { text: "Triggering не перевіряють", why: "Перевіряють." }
                ],
                answer: 1,
                explanation: ["Як precision і recall для спрацювання."],
                refs: [R.skills]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Датасет",
                question: "Модель показує 98% на відомому публічному бенчмарку, але погано працює на ваших запитах. Що найімовірніше?",
                options: [
                    { text: "Ваші запити неправильні", why: "Ні." },
                    { text: "Бенчмарк завжди точний", why: "Ні." },
                    { text: "Модель зламалася", why: "Ні." },
                    { text: "Contamination і інший розподіл задач: потрібен власний eval на ваших даних", why: "Так." }
                ],
                answer: 3,
                explanation: ["Публічні бали — орієнтир, не гарантія для вашого продукту."],
                refs: [R.openaiEvals]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "CI",
                question: "Як вбудувати evals у CI?",
                options: [
                    { text: "Повний дорогий набір на кожен коміт", why: "Дорого й повільно." },
                    { text: "Лише вручну перед релізом", why: "Пізно." },
                    { text: "Швидкий набір на PR зі зміною промптів, skills чи моделі; повний — за розкладом; поріг блокує merge", why: "Так." },
                    { text: "Не запускати, бо результати недетерміновані", why: "Тому й потрібні пороги й повтори." }
                ],
                answer: 2,
                explanation: ["Звіт з погіршеними кейсами — артефакт."],
                refs: [R.promptfoo]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Датасет",
                question: "У продакшені бот вигадав неіснуючу політику повернення. Що зробити з eval-набором?",
                options: [
                    { text: "Додати цей запит як новий кейс з перевіркою «немає вигаданих фактів»", why: "Так: як регресійний тест для бага." },
                    { text: "Нічого, це рідкісний випадок", why: "Повториться." },
                    { text: "Видалити схожі кейси", why: "Ні." },
                    { text: "Знизити поріг", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Набір росте з реальних збоїв."],
                refs: [R.developTests]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Метрики",
                question: "Нова модель дає +3% якості, але коштує в 4 рази більше й має p95 затримки 12 с замість 3 с. Як вирішувати?",
                options: [
                    { text: "Якість важливіша за все — переходити", why: "Не враховано вимоги продукту." },
                    { text: "Дешевше завжди краще", why: "Теж однобічно." },
                    { text: "Не порівнювати, бо метрики різні", why: "Їх і треба зважити." },
                    { text: "Зважити якість, вартість і затримку за вимогами продукту; подивитися, на яких кейсах виграш", why: "Так." }
                ],
                answer: 3,
                explanation: ["Eval-звіт має показувати всі три виміри."],
                refs: [R.developTests]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Датасет", lang: "text",
                context: "Перевірений набір кейсів з еталонними відповідями, що версіонується в git.",
                task: "Як він називається англійською? Два слова.",
                accept: ["golden set", "golden dataset"],
                hint: "Golden …",
                explanation: ["Основа будь-якого eval."],
                refs: [R.developTests]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Grader-и", lang: "list",
                context: "Чотири типи grader-ів від найдешевшого до найдорожчого.",
                task: "Перелічи англійською через кому.",
                accept: ["code, rubric, llm judge, human", "code, rubric, llm-as-a-judge, human", "code-based, rubric, llm-as-a-judge, human"],
                hint: "Код → критерії → модель → людина.",
                explanation: ["Дешеві й точні — першими."],
                refs: [R.developTests]
            },
            {
                id: "w-003", type: "write", level: "advanced", category: "Метрики", lang: "text",
                context: "Метрика: хоча б одна з k спроб успішна.",
                task: "Як вона записується?",
                accept: ["pass@k"],
                mistakes: [{ match: "\\^", example: "pass^k", say: "pass^k — усі k спроб успішні; «хоча б одна» — pass@k." }],
                hint: "pass…k",
                explanation: ["Походить з оцінки генерації коду."],
                refs: [R.passAtK]
            },
            {
                id: "w-004", type: "write", level: "advanced", category: "Суддя", lang: "text",
                context: "Упередження LLM-судді: довша відповідь здається кращою.",
                task: "Як воно називається англійською? Два слова.",
                accept: ["verbosity bias", "length bias"],
                mistakes: [{ match: "position", example: "position bias", say: "Position bias — про порядок відповідей; про довжину — verbosity bias." }],
                hint: "… bias",
                explanation: ["Рубрика має оцінювати зміст, а не обсяг."],
                refs: [R.judgePaper]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Датасет", lang: "text",
                context: "Частина датасету, яку не використовують під час підбору промпта.",
                task: "Як вона називається англійською?",
                accept: ["held-out", "held-out set", "holdout", "holdout set", "test set"],
                hint: "Held-…",
                explanation: ["Захист від підгонки під тести."],
                refs: [R.openaiEvals]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "Метрики", lang: "text",
                context: "Метрика: частка справжніх product bug, які класифікатор знайшов.",
                task: "Як вона називається англійською?",
                accept: ["recall", "sensitivity"],
                mistakes: [{ match: "precision", example: "precision", say: "Precision — скільки зі знайденого правильне; скільки правильного знайдено — recall." }],
                hint: "Не precision.",
                explanation: ["F1 поєднує precision і recall."],
                refs: [R.precisionRecall]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Порівняння", lang: "text",
                context: "Результати поточної версії, з якими порівнюють нову.",
                task: "Як вони називаються англійською?",
                accept: ["baseline"],
                hint: "Base…",
                explanation: ["Той самий набір, той самий grader."],
                refs: [R.developTests]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Датасет", lang: "text",
                context: "Ситуація, коли кейси бенчмарку потрапили в навчальні дані моделі.",
                task: "Як вона називається англійською?",
                accept: ["contamination", "data contamination", "data leakage", "leakage"],
                hint: "Забруднення.",
                explanation: ["Тоді високий бал нічого не доводить."],
                refs: [R.openaiEvals]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Grader-и", lang: "ts",
                context: "Суддя повертає структурований вердикт. Перевір, що кейс пройдено.",
                task: "Допиши matcher.",
                code: "const verdict = await judge({ rubric, reference, answer });\nexpect(verdict.passed).{{blank}}(true);",
                accept: ["toBe", "toEqual", "toStrictEqual"],
                hint: "Точне порівняння.",
                explanation: ["Структурований вердикт простіше перевіряти, ніж вільний текст."],
                refs: [R.developTests]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Метрики", lang: "ts",
                context: "Кейс запустили 10 разів. Порахуй pass rate.",
                task: "Допиши метод масиву.",
                code: "const runs: boolean[] = await runCase(caseId, 10);\nconst passRate = runs.{{blank}}(Boolean).length / runs.length;",
                accept: ["filter"],
                hint: "Залишити лише true.",
                explanation: ["Поріг, наприклад, ≥ 0.9."],
                refs: [R.developTests]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Skills", lang: "text",
                context: "Чи агент підвантажує skill, коли треба, і не підвантажує, коли не треба.",
                task: "Як це називається англійською? Одне слово.",
                accept: ["triggering", "trigger", "activation"],
                hint: "Trigger…",
                explanation: ["Набори «має спрацювати» й «не має»."],
                refs: [R.skills]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Суддя", lang: "text",
                context: "Режим оцінки, коли суддя обирає кращу з двох відповідей.",
                task: "Як він називається англійською?",
                accept: ["pairwise", "pairwise comparison", "pairwise evaluation"],
                hint: "Pair…",
                explanation: ["Міняй порядок через position bias."],
                refs: [R.judgePaper]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Метрики", lang: "ts",
                context: "Eval має вимагати, щоб кейс проходив хоча б у 9 з 10 запусків. Зараз він зелений навіть для нестабільного промпта.",
                code: [
                    "test('refund policy case is stable', async () => {",
                    "  const runs = await runCase('refund-14-days', 10);",
                    "  const passed = runs.filter(Boolean).length;",
                    "  expect(passed).toBeGreaterThan(0);",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  expect(passed).toBeGreaterThanOrEqual(9);",
                notes: { 2: "10 запусків.", 3: "Кількість успішних." },
                hint: "Який поріг насправді перевіряється?",
                explanation: ["«Хоча б один успіх» — це pass@k, а не стабільність."],
                refs: [R.tauBench]
            },
            {
                id: "b-002", type: "bug", level: "advanced", category: "Суддя", lang: "ts",
                context: "Pairwise-порівняння старого й нового промпта. Новий «виграє» підозріло часто.",
                code: [
                    "export async function compare(oldAnswer: string, newAnswer: string) {",
                    "  const first = await judgePair(newAnswer, oldAnswer);",
                    "  const winner = first === 'A' ? 'new' : 'old';",
                    "  return winner;",
                    "}"
                ].join("\n"),
                bug: 2,
                fix: "  const first = await judgePairBothOrders(newAnswer, oldAnswer);",
                notes: { 3: "Перша позиція — новий промпт.", 4: "Результат." },
                hint: "Що, якщо суддя любить першу позицію?",
                explanation: ["Новий завжди на першому місці — position bias на його користь. Треба оцінювати в обох порядках."],
                refs: [R.judgePaper]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "Датасет", lang: "text",
                context: "Опис eval-набору для бота підтримки. Один пункт робить результати оманливими.",
                code: [
                    "Eval-набір бота підтримки:",
                    "- 200 анонімізованих реальних запитів, пропорційно за темами;",
                    "- 30 пасток: injection, запити поза темою, неоднозначні;",
                    "- промпт підбираємо на всіх 230 кейсах і на них же звітуємо;",
                    "- кожен збій з продакшену додаємо як новий кейс."
                ].join("\n"),
                bug: 4,
                fix: "- промпт підбираємо на частині кейсів, а звітуємо на held-out частині;",
                notes: { 2: "Стратифікація.", 3: "Пастки.", 5: "Набір росте зі збоїв." },
                hint: "Чи не підігнано промпт під тести?",
                explanation: ["Звіт на тих самих кейсах, на яких підбирали промпт, завищує якість."],
                refs: [R.openaiEvals]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Skills", lang: "text",
                context: "План eval для skill «баг-репорт у форматі команди». Одного пункту бракує — його замінено непотрібним.",
                code: [
                    "Eval для skill «bug-report»:",
                    "- 20 запитів, де skill має спрацювати;",
                    "- оцінюємо лише запуски зі skill, без порівняння;",
                    "- assertions: є кроки, очікуваний і фактичний результат, severity;",
                    "- 20 схожих запитів, де skill не має спрацювати;",
                    "- кожну задачу запускаємо 5 разів."
                ].join("\n"),
                bug: 3,
                fix: "- ті самі задачі запускаємо зі skill і без нього й порівнюємо;",
                notes: { 2: "Triggering: позитивні.", 4: "Перевірки результату.", 5: "Triggering: негативні.", 6: "Variance." },
                hint: "Як дізнатися, що skill узагалі допомагає?",
                explanation: ["Без порівняння «with vs without» невідомо, чи skill кращий за відсутність skill."],
                refs: [R.skills]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Суддя", lang: "ts",
                prompt: "Напиши LLM-суддю для оцінки відповідей бота підтримки.",
                code: [
                    "export async function judge(answer: string): Promise<number> {",
                    "  const res = await llm.complete(`Rate this answer from 1 to 10: ${answer}`);",
                    "  return Number(res.text);",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Немає рубрики й еталону — суддя не знає, що означає «добре»", real: true, why: "Критерії й еталонні факти." },
                    { text: "Шкала 1–10 нестабільна", real: true, why: "pass/fail або вузька шкала." },
                    { text: "Немає питання користувача — суддя не бачить контексту", real: true, why: "Передавати запит, відповідь і еталон." },
                    { text: "`Number(res.text)` зламається на вільному тексті", real: true, why: "Структурований вивід (JSON)." },
                    { text: "LLM не можна використовувати для оцінки", real: false, why: "Можна, з рубрикою й калібруванням." }
                ],
                explanation: ["Суддя без рубрики вимірює настрій моделі, а не якість."],
                refs: [R.judgePaper, R.developTests]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Порівняння", lang: "ts",
                prompt: "Порівняй новий промпт зі старим і скажи, чи можна мерджити.",
                code: [
                    "const cases = dataset.slice(0, 20);",
                    "const oldScore = await score(oldPrompt, cases, { runs: 1 });",
                    "const newScore = await score(newPrompt, cases, { runs: 1, judgeModel: 'newer-judge' });",
                    "if (newScore > oldScore) console.log('ship it');"
                ].join("\n"),
                issues: [
                    { text: "20 кейсів і 1 запуск — різниця може бути шумом", real: true, why: "Весь набір, кілька запусків." },
                    { text: "Різні судді для старого й нового — результати не порівнянні", real: true, why: "Однаковий суддя для обох." },
                    { text: "Лише середнє — не видно кейсів, що погіршилися", real: true, why: "Звіт по кейсах." },
                    { text: "Рішення через `console.log`, а не поріг у CI", real: true, why: "Поріг, що блокує merge." },
                    { text: "Промпти не можна порівнювати автоматично", real: false, why: "Можна — для цього evals." }
                ],
                explanation: ["Порівнювати чесно: той самий набір, той самий суддя, достатньо запусків."],
                refs: [R.developTests]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Метрики", lang: "ts",
                prompt: "Оціни класифікатор впалих тестів (product bug / test bug / flaky).",
                code: [
                    "const predictions = await Promise.all(failures.map(f => classify(f.log)));",
                    "const correct = predictions.filter((p, i) => p === failures[i].label).length;",
                    "console.log(`accuracy: ${correct / failures.length}`);"
                ].join("\n"),
                issues: [
                    { text: "Лише accuracy — при дисбалансі класів вона оманлива", real: true, why: "Precision, recall, F1 по класах." },
                    { text: "Один запуск — не видно нестабільності", real: true, why: "Кілька запусків." },
                    { text: "Немає порогу, що робить eval тестом", real: true, why: "`expect(recall).toBeGreaterThanOrEqual(...)`." },
                    { text: "`Promise.all` не можна використовувати з `map`", real: false, why: "Можна — типовий патерн." }
                ],
                explanation: ["Метрика має відповідати ціні помилки: пропущений product bug дорожчий."],
                refs: [R.precisionRecall]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "CI", lang: "yaml",
                prompt: "Додай evals промптів у CI.",
                code: [
                    "on:",
                    "  push:",
                    "jobs:",
                    "  evals:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npx promptfoo eval --config full-suite.yaml",
                    "        env:",
                    "          ANTHROPIC_API_KEY: sk-ant-live-123",
                    "        continue-on-error: true"
                ].join("\n"),
                issues: [
                    { text: "API-ключ прямо у workflow", real: true, why: "`${{ secrets.ANTHROPIC_API_KEY }}`." },
                    { text: "`continue-on-error: true` — падіння eval нічого не блокує", real: true, why: "Поріг має блокувати merge." },
                    { text: "Повний дорогий набір на кожен push", real: true, why: "Швидкий набір на PR, повний — за розкладом." },
                    { text: "Звіт не зберігається як артефакт", real: true, why: "`actions/upload-artifact`." },
                    { text: "promptfoo не можна запускати через npx", real: false, why: "Можна." }
                ],
                explanation: ["Evals у CI — як тести: секрети, пороги, звіт."],
                refs: [R.promptfoo]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Skills", lang: "ts",
                prompt: "Напиши eval для skill, що генерує баг-репорти.",
                code: [
                    "test('bug-report skill', async () => {",
                    "  const out = await agent.run('Write a bug report: login fails', { skills: ['bug-report'] });",
                    "  expect(out.length).toBeGreaterThan(0);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Одна задача й один запуск", real: true, why: "Набір задач, кілька запусків." },
                    { text: "Перевірка «не порожньо» нічого не каже про формат", real: true, why: "Assertions на кроки, очікуваний і фактичний результат, severity." },
                    { text: "Skill примусово підключено — triggering не перевіряється", real: true, why: "Окремий набір «має / не має спрацювати»." },
                    { text: "Немає порівняння з запуском без skill", real: true, why: "With vs without." },
                    { text: "Skills не можна тестувати автоматично", real: false, why: "Можна, як промпти." }
                ],
                explanation: ["Skill — теж продукт: triggering, якість, стабільність, користь."],
                refs: [R.skills]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Основи",
                task: "Розстав кроки побудови eval з нуля.",
                steps: [
                    "визначити, що означає «добре» для задачі",
                    "зібрати датасет: реальні запити, крайові кейси, пастки",
                    "обрати grader-и: спершу код, потім рубрика й суддя",
                    "відкалібрувати суддю на людських оцінках",
                    "зафіксувати baseline і поріг",
                    "запускати на кожну зміну й додавати нові збої в набір"
                ],
                hint: "Критерії → дані → оцінка → калібрування → baseline → цикл.",
                explanation: ["Eval живе разом з продуктом."],
                refs: [R.developTests]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Skills",
                task: "Розстав кроки оцінки нового skill.",
                steps: [
                    "описати задачі, для яких skill потрібен",
                    "зібрати запити «має спрацювати» й «не має»",
                    "написати assertions для результату кожної задачі",
                    "запустити задачі зі skill і без, кілька разів",
                    "порівняти якість, triggering, вартість і розкид"
                ],
                hint: "Задачі → запити → перевірки → прогони → порівняння.",
                explanation: ["Рішення залишити skill — на основі даних."],
                refs: [R.skills]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Основи",
                front: "Складові eval.",
                back: ["Dataset, task, grader, метрика й поріг, звіт по кейсах."],
                keyPoints: ["dataset", "grader", "поріг", "звіт"],
                refs: [R.developTests]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Датасет",
                front: "Хороший eval-датасет.",
                back: ["Golden set у git; реальні запити, крайові кейси, пастки; стратифікація; held-out частина; нові збої з продакшену."],
                keyPoints: ["golden set", "пастки", "held-out", "збої"],
                refs: [R.openaiEvals]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Grader-и",
                front: "Типи grader-ів.",
                back: ["Code-based (першими) → rubric → LLM-as-a-judge (pointwise чи pairwise) → human для калібрування."],
                keyPoints: ["code", "rubric", "judge", "human"],
                refs: [R.developTests]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Суддя",
                front: "Упередження LLM-судді.",
                back: ["Position bias (міняти порядок), verbosity bias (оцінювати зміст), self-preference. Калібрувати на людях, фіксувати версію судді, вузька шкала."],
                keyPoints: ["position", "verbosity", "калібрування", "версія"],
                refs: [R.judgePaper]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Метрики",
                front: "pass@k і pass^k.",
                back: ["pass@k — хоча б одна з k спроб успішна; pass^k — усі k успішні. Друга ближча до досвіду користувача агента."],
                keyPoints: ["хоча б одна", "усі k", "надійність"],
                refs: [R.passAtK, R.tauBench]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Метрики",
                front: "Precision, recall, F1.",
                back: ["Precision — скільки зі знайденого правильне; recall — скільки правильного знайдено; F1 — їх баланс. Accuracy оманлива при дисбалансі класів."],
                keyPoints: ["precision", "recall", "F1", "дисбаланс"],
                refs: [R.precisionRecall]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Порівняння",
                front: "Чесне порівняння версій.",
                back: ["Той самий набір і суддя, кілька запусків, baseline, звіт по кейсах, що погіршилися; враховувати шум, вартість і затримку."],
                keyPoints: ["той самий суддя", "кілька запусків", "baseline", "шум"],
                refs: [R.developTests]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Skills",
                front: "Як оцінити skill?",
                back: ["Triggering (має / не має спрацювати), with vs without, assertions на результат, кілька запусків, вартість."],
                keyPoints: ["triggering", "with vs without", "assertions", "variance"],
                refs: [R.skills]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "CI",
                front: "Evals у CI.",
                back: ["Швидкий набір на PR зі зміною промптів, skills чи моделі; повний за розкладом; поріг блокує merge; ключі в secrets; звіт — артефакт."],
                keyPoints: ["швидкий на PR", "повний за розкладом", "поріг", "secrets"],
                refs: [R.promptfoo]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Датасет",
                front: "Contamination.",
                back: ["Кейси бенчмарку потрапили в навчальні дані моделі — високий бал нічого не доводить. Потрібен власний eval на своїх даних."],
                keyPoints: ["бенчмарк у навчальних даних", "власний eval"],
                refs: [R.openaiEvals]
            }
        ]
    });
})();
