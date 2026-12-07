/**
 * Topic: cloud basics for QA — accounts/projects and environments, regions, the core services in
 * AWS and GCP (compute, containers, serverless, storage, databases, queues, CDN), finding logs
 * (CloudWatch Logs, Cloud Logging) by request id and time, metrics and alarms, IAM and least
 * privilege, the CLIs (aws, gcloud), storage and presigned URLs, CDN caches, eventual
 * consistency, costs and cleanup.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const AWS = "https://docs.aws.amazon.com";
    const GCP = "https://cloud.google.com";
    const R = {
        awsOverview: { title: "AWS: Overview of Amazon Web Services", url: `${AWS}/whitepapers/latest/aws-overview/introduction.html` },
        gcpProducts: { title: "Google Cloud: Products overview", url: `${GCP}/products` },
        regions: { title: "AWS: Regions and Availability Zones", url: "https://aws.amazon.com/about-aws/global-infrastructure/regions_az/" },
        cwLogs: { title: "AWS: CloudWatch Logs Insights query syntax", url: `${AWS}/AmazonCloudWatch/latest/logs/CWL_QuerySyntax.html` },
        logsTail: { title: "AWS CLI: aws logs tail", url: `${AWS}/cli/latest/reference/logs/tail.html` },
        gcpLogging: { title: "Google Cloud: Logging query language", url: `${GCP}/logging/docs/view/logging-query-language` },
        gcloudLogging: { title: "gcloud logging read", url: `${GCP}/sdk/gcloud/reference/logging/read` },
        iam: { title: "AWS IAM: Security best practices (least privilege)", url: `${AWS}/IAM/latest/UserGuide/best-practices.html` },
        gcpIam: { title: "Google Cloud: IAM overview", url: `${GCP}/iam/docs/overview` },
        awsProfiles: { title: "AWS CLI: Configuration and credential file settings (profiles)", url: `${AWS}/cli/latest/userguide/cli-configure-files.html` },
        s3Presign: { title: "AWS CLI: aws s3 presign", url: `${AWS}/cli/latest/reference/s3/presign.html` },
        cfInvalidation: { title: "Amazon CloudFront: Invalidating files", url: `${AWS}/AmazonCloudFront/latest/DeveloperGuide/Invalidation.html` },
        sqsDlq: { title: "Amazon SQS: Dead-letter queues", url: `${AWS}/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html` },
        tagging: { title: "AWS: Tagging best practices", url: `${AWS}/whitepapers/latest/tagging-best-practices/tagging-best-practices.html` }
    };

    QS.registerTopic({
        id: "cloud-basics",
        sources: [R.awsOverview, R.gcpProducts, R.cwLogs, R.gcpLogging],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Хмара — як оренда квартири замість будівництва будинку: не купуєш сервери, а береш потрібну потужність на годину чи місяць, а дах і проводку лагодить хтось інший.",
            qa: "QA в хмарі шукає логи потрібного запиту, перевіряє черги й файли в сховищі і розуміє, чим stage відрізняється від prod."
        },
        intro: [
            {
                title: "Хмара очима QA",
                blocks: [
                    { list: [
                        "середовища часто — **окремі акаунти (AWS) чи проєкти (GCP)**: `shop-dev`, `shop-staging`, `shop-prod`;",
                        "**регіон** — географічне розташування (`eu-central-1`, `europe-west1`); ресурс у іншому регіоні «не видно» в консолі, поки не перемкнеш регіон;",
                        "QA зазвичай потрібне: знайти логи, подивитися метрики, перевірити файл у сховищі, повідомлення в черзі, перезапуск чи версію сервісу;",
                        "права QA — мінімально потрібні: читання логів і метрик на staging, без доступу до продакшен-даних без потреби."
                    ] }
                ]
            },
            {
                title: "Основні сервіси: AWS ↔ GCP",
                blocks: [
                    { list: [
                        "віртуальні машини: **EC2** ↔ **Compute Engine**;",
                        "контейнери: **ECS / EKS** ↔ **Cloud Run / GKE**;",
                        "serverless-функції: **Lambda** ↔ **Cloud Functions / Cloud Run functions**;",
                        "файли й об'єкти: **S3** ↔ **Cloud Storage (GCS)**;",
                        "керовані БД: **RDS / Aurora / DynamoDB** ↔ **Cloud SQL / Firestore**;",
                        "черги й події: **SQS / SNS / EventBridge** ↔ **Pub/Sub**;",
                        "CDN: **CloudFront** ↔ **Cloud CDN**;",
                        "логи й метрики: **CloudWatch** ↔ **Cloud Logging / Cloud Monitoring**."
                    ] }
                ]
            },
            {
                title: "Логи: як знайти потрібне",
                blocks: [
                    { simple: "Correlation ID — як номер відправлення в службі доставки: за ним знаходиш усі етапи посилки на різних складах. Без нього шукаєш одну коробку серед мільйона." },
                    { list: [
                        "звужуй: **сервіс** (log group / resource), **час** (±5 хвилин від відтворення), **рівень** (ERROR), **request id / trace id**;",
                        "request id часто є в заголовку відповіді (`x-request-id`, `x-amzn-requestid`) — бери з DevTools і шукай у логах;",
                        "AWS: CloudWatch Logs Insights (`fields @timestamp, @message | filter ...`) або `aws logs tail`;",
                        "GCP: Logs Explorer з мовою запитів (`resource.type=...`, `severity>=ERROR`) або `gcloud logging read`;",
                        "у баг-репорт: час (з часовою зоною, краще UTC), request id, фрагмент логу без персональних даних."
                    ] },
                    { code: "# AWS: errors of a Lambda for the last 15 minutes, live\naws logs tail /aws/lambda/orders-api --since 15m --follow --filter-pattern ERROR\n\n# GCP: errors of a Cloud Run service for the last hour\ngcloud logging read 'resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"orders-api\" AND severity>=ERROR' --freshness=1h --limit=20" }
                ]
            },
            {
                title: "Доступи й CLI",
                blocks: [
                    { list: [
                        "**IAM**: принцип найменших привілеїв — QA-ролі на читання логів/метрик, окремі права на тестові бакети;",
                        "AWS CLI: **profiles** для середовищ (`--profile staging`), перевірка «хто я»: `aws sts get-caller-identity`;",
                        "gcloud: активний проєкт `gcloud config set project shop-staging`; `gcloud config list`;",
                        "ключі доступу не комітять і не вставляють у тести; на CI — OIDC-ролі чи secrets;",
                        "**найчастіша помилка** — команда виконана не в тому акаунті/проєкті чи регіоні."
                    ] },
                    { code: "aws sts get-caller-identity --profile staging\naws s3 ls s3://shop-staging-uploads/invoices/ --profile staging\ngcloud config set project shop-staging\ngcloud storage ls gs://shop-staging-uploads/invoices/" }
                ]
            },
            {
                title: "Сховища, черги, CDN",
                blocks: [
                    { simple: "Черга — як поштова скринька між сервісами: один кидає лист і йде далі, інший забирає, коли має час. Якщо отримувач «захворів», листи чекають, а не губляться." },
                    { list: [
                        "перевірити, що файл (звіт, рахунок, аватар) справді з'явився в бакеті з правильними іменем, типом і розміром;",
                        "**presigned URL** — тимчасове посилання на приватний файл; перевір, що після терміну дії воно не працює і що бакет не публічний;",
                        "черги: повідомлення, що не обробилися, потрапляють у **DLQ** (dead-letter queue) — перевіряй її після тестів асинхронних сценаріїв;",
                        "**CDN кешує**: після деплою можна бачити стару версію — перевір заголовки (`age`, `x-cache`) і чи зроблено invalidation;",
                        "**eventual consistency**: дані з'являються не миттєво (репліки, черги, індекси пошуку) — у тестах чекати стану (`expect.poll`), а не `sleep`."
                    ] }
                ]
            },
            {
                title: "Метрики, алерти, витрати",
                blocks: [
                    { list: [
                        "метрики сервісу: кількість запитів, помилки 5xx, латентність, CPU/пам'ять — особливо під час навантажувальних тестів;",
                        "алерти після релізу: якщо після деплою зросли помилки — це сигнал для QA теж;",
                        "тестові ресурси коштують грошей: прибирати тимчасові середовища, ставити **теги** (`owner`, `purpose`, `ttl`);",
                        "не створювати в хмарі нічого «руками назавжди» — краще через інфраструктуру як код (Terraform) або короткоживучі стенди;",
                        "персональні дані з продакшену не копіювати в тестові акаунти без анонімізації."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Основи",
                scenario: "Колега каже: «Lambda `orders-api` є», а ти в консолі AWS її не бачиш. Акаунт правильний.",
                question: "Що перевірити першим?",
                options: [
                    { text: "Перезавантажити браузер", why: "Не допоможе." },
                    { text: "Вибраний регіон у консолі", why: "Так: ресурси прив'язані до регіону." },
                    { text: "Чи не видалили AWS", why: "Ні." },
                    { text: "Пароль від акаунта", why: "Ти вже в акаунті." }
                ],
                answer: 1,
                explanation: ["Регіон — у правому верхньому куті консолі; у CLI — `--region`."],
                refs: [R.regions]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Сервіси",
                question: "Який сервіс GCP відповідає AWS S3?",
                options: [
                    { text: "Cloud SQL", why: "Це керовані БД." },
                    { text: "Pub/Sub", why: "Це черги й події." },
                    { text: "Compute Engine", why: "Це віртуальні машини." },
                    { text: "Cloud Storage (GCS)", why: "Так: об'єктне сховище." }
                ],
                answer: 3,
                explanation: ["Адреси: `s3://bucket/key` ↔ `gs://bucket/object`."],
                refs: [R.gcpProducts]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Логи",
                question: "Як найшвидше знайти в логах помилку конкретного запиту, який ти відтворив?",
                options: [
                    { text: "За request id з заголовка відповіді (`x-request-id`) у потрібному сервісі й часовому вікні", why: "Так." },
                    { text: "Читати всі логи за день", why: "Довго." },
                    { text: "Шукати слово «error» за весь тиждень", why: "Тисячі нерелевантних рядків." },
                    { text: "Попросити розробника", why: "Можна, але QA може зробити це сам." }
                ],
                answer: 0,
                explanation: ["Request id з DevTools → пошук у логах → точний ланцюжок подій."],
                refs: [R.cwLogs, R.gcpLogging]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Доступи",
                question: "Яку роль доречно дати QA на staging?",
                options: [
                    { text: "Адміністратора всього акаунта", why: "Порушує принцип найменших привілеїв." },
                    { text: "Жодної — хай просить розробників", why: "Сповільнює роботу." },
                    { text: "Читання логів і метрик, доступ до тестових бакетів і черг — те, що потрібно для роботи", why: "Так: least privilege." },
                    { text: "Root-обліковий запис", why: "Root не використовують для щоденної роботи." }
                ],
                answer: 2,
                explanation: ["Права розширюють за потреби, а не «про всяк випадок»."],
                refs: [R.iam, R.gcpIam]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "CLI",
                question: "Як перевірити, під яким акаунтом і роллю працює AWS CLI?",
                options: [
                    { text: "`aws whoami`", why: "Такої команди немає." },
                    { text: "`aws sts get-caller-identity`", why: "Так." },
                    { text: "`aws login`", why: "Не показує поточну ідентичність." },
                    { text: "`aws s3 ls`", why: "Не каже, хто ти." }
                ],
                answer: 1,
                explanation: ["Корисно перед будь-якою командою, що щось змінює."],
                refs: [R.awsProfiles]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "CDN",
                scenario: "Після деплою фронтенду частина користувачів бачить стару версію сторінки.",
                question: "Що найімовірніше?",
                options: [
                    { text: "CDN віддає закешовану стару версію — перевірити заголовки кешу й invalidation", why: "Так." },
                    { text: "Деплой не відбувся зовсім", why: "Тоді стару версію бачили б усі." },
                    { text: "Помилка в базі даних", why: "Статику віддає CDN." },
                    { text: "Користувачі в іншій часовій зоні", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Заголовки `age`, `x-cache: Hit from cloudfront` підкажуть."],
                refs: [R.cfInvalidation]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Черги",
                question: "Повідомлення про замовлення не обробилося споживачем після кількох спроб. Де його шукати?",
                options: [
                    { text: "У логах браузера", why: "Це бекенд." },
                    { text: "Воно зникло назавжди", why: "Зазвичай налаштовано DLQ." },
                    { text: "У CDN", why: "Ні." },
                    { text: "У dead-letter queue (DLQ)", why: "Так." }
                ],
                answer: 3,
                explanation: ["Порожня DLQ після тестів асинхронних сценаріїв — хороша перевірка."],
                refs: [R.sqsDlq]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Сховища",
                question: "Що перевірити для presigned URL на завантаження рахунку?",
                options: [
                    { text: "Що посилання працює вічно", why: "Навпаки." },
                    { text: "Що бакет публічний", why: "Бакет має бути приватним." },
                    { text: "Що посилання працює до терміну дії, після — ні, і файл без нього недоступний", why: "Так." },
                    { text: "Що в посиланні немає параметрів", why: "Підпис — це параметри." }
                ],
                answer: 2,
                explanation: [{ code: "aws s3 presign s3://shop-staging-uploads/invoices/42.pdf --expires-in 300" }],
                refs: [R.s3Presign]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Eventual consistency",
                question: "Після створення товару через API він з'являється в пошуку через 1–5 секунд. Як писати тест?",
                options: [
                    { text: "Чекати стану: `expect.poll` / повторювана перевірка з таймаутом", why: "Так." },
                    { text: "`sleep(10000)` завжди", why: "Повільно й без гарантії." },
                    { text: "Перевіряти одразу й позначити тест flaky", why: "Ні." },
                    { text: "Не тестувати пошук", why: "Ні." }
                ],
                answer: 0,
                explanation: [{ code: "await expect.poll(async () => (await api.search('QA mug')).total, { timeout: 15_000 }).toBe(1);" }],
                refs: [R.awsOverview]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "Логи",
                question: "Що додати в баг-репорт з логів хмари?",
                options: [
                    { text: "Весь лог за годину", why: "Ніхто не прочитає." },
                    { text: "Час (UTC), сервіс, request id і релевантний фрагмент без персональних даних", why: "Так." },
                    { text: "Скриншот усієї консолі AWS", why: "Мало корисного." },
                    { text: "Ключі доступу до акаунта", why: "Ніколи." }
                ],
                answer: 1,
                explanation: ["Часова зона важлива: консоль може показувати локальний час."],
                refs: [R.cwLogs]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "Доступи",
                question: "Тест на CI має читати файли з тестового бакета. Як дати доступ?",
                options: [
                    { text: "Закомітити ключі доступу в репозиторій", why: "Витік." },
                    { text: "Використати ключі адміна", why: "Надмірні права." },
                    { text: "Дати публічний доступ до бакета", why: "Небезпечно." },
                    { text: "OIDC-роль CI з правами лише на цей бакет (або secrets)", why: "Так: короткоживучі облікові дані й найменші права." }
                ],
                answer: 3,
                explanation: ["GitHub Actions підтримує OIDC для AWS і GCP."],
                refs: [R.iam]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Витрати",
                question: "Після тижня тестів у хмарі лишилося 12 тимчасових стендів. Як запобігти цьому?",
                options: [
                    { text: "Нічого, хмара безкоштовна", why: "Не безкоштовна." },
                    { text: "Видаляти все підряд раз на місяць", why: "Можна видалити чуже." },
                    { text: "Теги `owner`/`ttl`, автоматичне видалення короткоживучих стендів, інфраструктура як код", why: "Так." },
                    { text: "Створювати стенди лише вручну", why: "Гірше: ніхто не пам'ятає, що створено." }
                ],
                answer: 2,
                explanation: ["Тег `ttl` дозволяє скрипту прибирати прострочені ресурси."],
                refs: [R.tagging]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "CLI",
                question: "Команда `aws s3 ls` показує бакети продакшену, хоча ти хотів staging. Чому?",
                options: [
                    { text: "Використано профіль за замовчуванням, налаштований на prod — треба `--profile staging`", why: "Так." },
                    { text: "S3 спільний для всіх акаунтів", why: "Ні." },
                    { text: "Помилка AWS", why: "Ні." },
                    { text: "Staging не має бакетів", why: "Малоймовірно." }
                ],
                answer: 0,
                explanation: ["Безпечніше, коли профіль за замовчуванням — не prod."],
                refs: [R.awsProfiles]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Сервіси",
                question: "Що таке serverless-функція (Lambda, Cloud Functions)?",
                options: [
                    { text: "Функція без коду", why: "Код є." },
                    { text: "Сервер без інтернету", why: "Ні." },
                    { text: "База даних", why: "Ні." },
                    { text: "Код, що запускається на подію (HTTP, файл, повідомлення), без керування серверами; оплата за виклики", why: "Так." }
                ],
                answer: 3,
                explanation: ["Для QA: холодний старт, таймаути, ліміти, логи кожного виклику."],
                refs: [R.awsOverview]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "CLI", lang: "bash",
                context: "Дізнайся, під яким акаунтом працює AWS CLI.",
                task: "Допиши команду.",
                code: "aws sts {{blank}}",
                accept: ["get-caller-identity"],
                hint: "get-caller-…",
                explanation: ["Показує акаунт, користувача чи роль."],
                refs: [R.awsProfiles]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "CLI", lang: "bash",
                context: "Виконай команду в профілі staging.",
                task: "Допиши прапорець.",
                code: "aws s3 ls s3://shop-staging-uploads/ --{{blank}} staging",
                accept: ["profile"],
                hint: "Профіль.",
                explanation: ["Або `export AWS_PROFILE=staging`."],
                refs: [R.awsProfiles]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Логи", lang: "bash",
                context: "Дивись логи Lambda в реальному часі.",
                task: "Допиши підкоманду.",
                code: "aws logs {{blank}} /aws/lambda/orders-api --follow",
                accept: ["tail"],
                hint: "Хвіст.",
                explanation: ["`--since 15m`, `--filter-pattern ERROR`."],
                refs: [R.logsTail]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "CLI", lang: "bash",
                context: "Зроби staging активним проєктом gcloud.",
                task: "Допиши підкоманду.",
                code: "gcloud config {{blank}} project shop-staging",
                accept: ["set"],
                hint: "Встановити.",
                explanation: ["Перевірити: `gcloud config list`."],
                refs: [R.gcloudLogging]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Логи", lang: "text",
                context: "Фільтр Cloud Logging: лише помилки й гірше.",
                task: "Допиши вираз.",
                code: "resource.type=\"cloud_run_revision\" AND {{blank}}",
                accept: ["severity>=ERROR", "severity >= ERROR", "severity>=\"ERROR\""],
                hint: "severity…",
                explanation: ["Рівні: DEFAULT, DEBUG, INFO, WARNING, ERROR, CRITICAL…"],
                refs: [R.gcpLogging]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Сховища", lang: "bash",
                context: "Створи тимчасове посилання на приватний файл на 5 хвилин.",
                task: "Допиши підкоманду.",
                code: "aws s3 {{blank}} s3://shop-staging-uploads/invoices/42.pdf --expires-in 300",
                accept: ["presign"],
                hint: "Попередньо підписати.",
                explanation: ["Після 300 секунд посилання має повертати 403."],
                refs: [R.s3Presign]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Черги", lang: "text",
                context: "Черга, куди потрапляють повідомлення, що не вдалося обробити.",
                task: "Абревіатура?",
                accept: ["dlq", "dead-letter queue", "dead letter queue"],
                hint: "Dead-letter …",
                explanation: ["Перевіряй її після асинхронних тестів."],
                refs: [R.sqsDlq]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Доступи", lang: "text",
                context: "Принцип: давати лише ті права, що потрібні для задачі.",
                task: "Як він називається (англійською)?",
                accept: ["least privilege", "principle of least privilege", "least-privilege"],
                hint: "Least …",
                explanation: ["Для QA — читання логів і метрик, доступ до тестових ресурсів."],
                refs: [R.iam]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Сервіси", lang: "text",
                context: "Сервіс AWS для логів і метрик.",
                task: "Назва?",
                accept: ["cloudwatch", "amazon cloudwatch", "cloudwatch logs"],
                hint: "Cloud…",
                explanation: ["У GCP — Cloud Logging і Cloud Monitoring."],
                refs: [R.cwLogs]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "CDN", lang: "bash",
                context: "Скинь кеш CloudFront для всіх шляхів після деплою.",
                task: "Допиши підкоманду.",
                code: "aws cloudfront {{blank}} --distribution-id E123ABC --paths \"/*\"",
                accept: ["create-invalidation"],
                hint: "create-…",
                explanation: ["Зазвичай це крок пайплайна деплою, а не ручна дія."],
                refs: [R.cfInvalidation]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Сховища", lang: "bash",
                context: "Подивись файли в теці бакета GCS.",
                task: "Допиши підкоманду.",
                code: "gcloud storage {{blank}} gs://shop-staging-uploads/invoices/",
                accept: ["ls"],
                hint: "Як у Linux.",
                explanation: ["Старий інструмент — `gsutil ls`."],
                refs: [R.gcpProducts]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Витрати", lang: "text",
                context: "Мітки ресурсів хмари на кшталт `owner=qa`, `ttl=2d`, щоб знати власника й прибирати вчасно.",
                task: "Як вони називаються в AWS (англійською)?",
                accept: ["tags", "tag", "labels"],
                hint: "Ярлики.",
                explanation: ["У GCP — labels."],
                refs: [R.tagging]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "CLI", lang: "bash",
                context: "Скрипт очищення тестових файлів після прогону. Видалив файли не в тому середовищі.",
                code: [
                    "#!/usr/bin/env bash",
                    "set -euo pipefail",
                    "export AWS_REGION=eu-central-1",
                    "aws sts get-caller-identity",
                    "aws s3 rm s3://shop-prod-uploads/test-runs/ --recursive",
                    "echo \"cleanup done\""
                ].join("\n"),
                bug: 5,
                fix: "aws s3 rm s3://shop-staging-uploads/test-runs/ --recursive --profile staging",
                notes: { 2: "Зупинка при помилці — добре.", 3: "Регіон.", 4: "Перевірка акаунта — добре, але на результат ніхто не дивиться.", 6: "Повідомлення." },
                hint: "Який бакет і профіль?",
                explanation: ["Бакет продакшену й профіль за замовчуванням. Тестове прибирання — лише в тестовому середовищі з явним профілем."],
                refs: [R.awsProfiles]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Логи", lang: "text",
                context: "Баг-репорт з даними з логів. Один рядок не дозволить знайти подію.",
                code: [
                    "Баг: замовлення не створюється, відповідь 500.",
                    "Сервіс: orders-api (staging, eu-central-1).",
                    "Request id: 8f2c1a7e-4b1d-4e0a-9c3e-2f6d5b7a9e10.",
                    "Час: десь після обіду.",
                    "Лог: ERROR NullPointerException at OrderService.applyPromo."
                ].join("\n"),
                bug: 4,
                fix: "Час: 2026-12-07 13:42:10 UTC.",
                notes: { 1: "Симптом.", 2: "Сервіс і середовище.", 3: "Request id.", 5: "Ключовий рядок логу." },
                hint: "Як звузити пошук у логах?",
                explanation: ["Точний час з часовою зоною (краще UTC) — обов'язковий фільтр у логах."],
                refs: [R.cwLogs]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Доступи", lang: "yaml",
                context: "Workflow CI читає тестові дані з S3. Один рядок — витік.",
                code: [
                    "name: e2e",
                    "on: [pull_request]",
                    "jobs:",
                    "  e2e:",
                    "    runs-on: ubuntu-latest",
                    "    env:",
                    "      AWS_ACCESS_KEY_ID: AKIAIOSFODNN7EXAMPLE",
                    "      AWS_REGION: eu-central-1",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: aws s3 cp s3://shop-staging-fixtures/data.json fixtures/"
                ].join("\n"),
                bug: 7,
                fix: "      AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}",
                notes: { 2: "Тригер.", 8: "Регіон — не секрет.", 10: "Код.", 11: "Тестові дані зі staging." },
                hint: "Що з цього — облікові дані?",
                explanation: ["Ключі — лише через secrets, а краще OIDC-роль без довгоживучих ключів."],
                refs: [R.iam]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Eventual consistency", lang: "ts",
                context: "Тест іноді падає: товар не знаходиться в пошуку одразу після створення.",
                code: [
                    "test('new product appears in search', async ({ api }) => {",
                    "  const product = await api.createProduct({ name: `QA mug ${Date.now()}` });",
                    "  const result = await api.search(product.name);",
                    "  expect(result.total).toBe(1);",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  await expect.poll(async () => (await api.search(product.name)).total, { timeout: 15_000 }).toBe(1);",
                notes: { 2: "Унікальна назва — добре.", 3: "Перший пошук." },
                hint: "Чи миттєво оновлюється індекс пошуку?",
                explanation: ["Індекс оновлюється асинхронно. Потрібна повторювана перевірка з таймаутом."],
                refs: [R.awsOverview]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Логи", lang: "bash",
                prompt: "Знайди в логах, чому впав запит на створення замовлення на staging.",
                code: [
                    "aws logs tail /aws/lambda/orders-api --since 7d > all-logs.txt",
                    "grep -i error all-logs.txt | head -n 1000"
                ].join("\n"),
                issues: [
                    { text: "Тиждень логів замість вузького вікна навколо часу відтворення", real: true, why: "`--since 15m` або конкретний час." },
                    { text: "Пошук за словом error замість request id запиту", real: true, why: "`--filter-pattern` з request id." },
                    { text: "Не вказано профіль — можна читати не той акаунт", real: true, why: "`--profile staging`." },
                    { text: "`aws logs tail` не існує", real: false, why: "Існує в AWS CLI v2." }
                ],
                explanation: ["Час + сервіс + request id = кілька рядків замість тисяч."],
                refs: [R.logsTail]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Сховища", lang: "ts",
                prompt: "Перевір, що після генерації рахунку файл з'являється в S3.",
                code: [
                    "test('invoice is uploaded', async ({ api }) => {",
                    "  const order = await api.createOrder({ sku: 'A1' });",
                    "  await new Promise((r) => setTimeout(r, 10000));",
                    "  const res = await fetch(`https://shop-staging-uploads.s3.amazonaws.com/invoices/${order.id}.pdf`);",
                    "  expect(res.status).toBe(200);",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Фіксоване очікування 10 с замість повторюваної перевірки", real: true, why: "`expect.poll` з таймаутом." },
                    { text: "Файл доступний за прямим URL без підпису — отже бакет публічний, і тест цього не помічає", real: true, why: "Перевіряти через SDK/presigned URL і окремо — що прямий доступ дає 403." },
                    { text: "Не перевіряються тип і розмір файлу", real: true, why: "`content-type: application/pdf`, ненульовий розмір." },
                    { text: "`fetch` недоступний у Node 18+", real: false, why: "Доступний вбудовано." }
                ],
                explanation: ["Тест має ловити і функціональний, і безпековий аспект."],
                refs: [R.s3Presign]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Витрати", lang: "bash",
                prompt: "Підніми тимчасовий стенд для тестування PR.",
                code: [
                    "aws ec2 run-instances --image-id ami-0abcdef1234567890 --instance-type m5.4xlarge --count 3",
                    "echo \"stand is ready\""
                ].join("\n"),
                issues: [
                    { text: "Немає тегів власника й терміну життя — стенд забудуть і він коштуватиме гроші", real: true, why: "`--tag-specifications` з `owner`, `ttl`." },
                    { text: "Три великі інстанси для тесту PR — ймовірно надмірно", real: true, why: "Мінімальні ресурси або контейнери." },
                    { text: "Немає кроку видалення після тестів", real: true, why: "Прибирання — частина пайплайна." },
                    { text: "`run-instances` не створює EC2", real: false, why: "Створює." }
                ],
                explanation: ["Тимчасове має бути справді тимчасовим."],
                refs: [R.tagging]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Доступи", lang: "yaml",
                prompt: "Дай CI доступ до AWS для e2e-тестів.",
                code: [
                    "permissions:",
                    "  id-token: write",
                    "  contents: read",
                    "jobs:",
                    "  e2e:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: aws-actions/configure-aws-credentials@v4",
                    "        with:",
                    "          role-to-assume: arn:aws:iam::123456789012:role/AdministratorAccess",
                    "          aws-region: eu-central-1",
                    "      - run: npx playwright test"
                ].join("\n"),
                issues: [
                    { text: "Роль з правами адміністратора для тестів — порушення least privilege", real: true, why: "Окрема роль лише з потрібними правами." },
                    { text: "Не видно, що роль обмежена репозиторієм/гілкою в trust policy", real: true, why: "Умова на `sub` токена OIDC." },
                    { text: "`id-token: write` — небезпечний дозвіл, його треба прибрати", real: false, why: "Потрібен для OIDC." },
                    { text: "OIDC гірший за статичні ключі", real: false, why: "Навпаки: короткоживучі облікові дані." }
                ],
                explanation: ["OIDC — правильний механізм; права ролі — мінімальні."],
                refs: [R.iam]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Черги", lang: "ts",
                prompt: "Перевір, що після оплати надсилається подія `order.paid` і її обробляють.",
                code: [
                    "test('order.paid is processed', async ({ api }) => {",
                    "  const order = await api.createOrder({ sku: 'A1' });",
                    "  await api.pay(order.id);",
                    "  const status = (await api.getOrder(order.id)).status;",
                    "  expect(status).toBe('paid');",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Асинхронну обробку перевіряють одразу, без очікування стану", real: true, why: "`expect.poll` на статус." },
                    { text: "Не перевіряється, що повідомлення не потрапило в DLQ", real: true, why: "Перевірити DLQ або відсутність помилок у логах споживача." },
                    { text: "Статус `paid` може ставити синхронний API ще до обробки події — тест не доводить, що подію оброблено", real: true, why: "Перевіряти наслідок обробки (лист, рахунок, складський резерв)." },
                    { text: "Асинхронні процеси неможливо тестувати автотестами", real: false, why: "Можна, з очікуванням стану." }
                ],
                explanation: ["Асинхронність: чекати наслідку, а не лише першої відповіді."],
                refs: [R.sqsDlq]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Логи",
                task: "Розстав кроки пошуку причини 500 у хмарних логах.",
                steps: [
                    "відтворити запит і взяти request id та час з DevTools",
                    "перевірити акаунт/проєкт і регіон",
                    "відкрити логи потрібного сервісу у вузькому часовому вікні",
                    "відфільтрувати за request id і рівнем ERROR",
                    "додати час (UTC), request id і фрагмент логу в баг-репорт"
                ],
                hint: "Ідентифікатор → середовище → сервіс → фільтр → репорт.",
                explanation: ["Без правильного акаунта й регіону логів просто не буде видно."],
                refs: [R.cwLogs, R.gcpLogging]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Витрати",
                task: "Розстав життєвий цикл тимчасового тестового стенду.",
                steps: [
                    "створити стенд з тегами owner і ttl",
                    "задеплоїти версію з PR",
                    "запустити тести",
                    "зберегти звіти й логи",
                    "видалити стенд"
                ],
                hint: "Створити → задеплоїти → тестувати → зберегти → прибрати.",
                explanation: ["Прибирання — навіть коли тести впали."],
                refs: [R.tagging]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Сервіси",
                front: "Основні сервіси AWS ↔ GCP.",
                back: ["EC2 ↔ Compute Engine; ECS/EKS ↔ Cloud Run/GKE; Lambda ↔ Cloud Functions; S3 ↔ GCS; RDS ↔ Cloud SQL; SQS/SNS ↔ Pub/Sub; CloudWatch ↔ Cloud Logging/Monitoring."],
                keyPoints: ["compute", "контейнери", "serverless", "сховище", "черги", "логи"],
                refs: [R.awsOverview, R.gcpProducts]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Основи",
                front: "Акаунти, проєкти, регіони.",
                back: ["Середовища — окремі акаунти (AWS) чи проєкти (GCP). Ресурси прив'язані до регіону: не бачиш — перевір регіон."],
                keyPoints: ["акаунт/проєкт", "регіон"],
                refs: [R.regions]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Логи",
                front: "Як шукати в логах хмари?",
                back: ["Сервіс + вузьке часове вікно + рівень + request id з заголовка відповіді. AWS: Logs Insights / `aws logs tail`; GCP: Logs Explorer / `gcloud logging read`."],
                keyPoints: ["сервіс", "час", "request id", "інструменти"],
                refs: [R.cwLogs, R.gcpLogging]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "CLI",
                front: "CLI: не помилитися середовищем.",
                back: ["AWS: `--profile`, `aws sts get-caller-identity`, `--region`. GCP: `gcloud config set project`, `gcloud config list`. Профіль за замовчуванням — не prod."],
                keyPoints: ["profile", "get-caller-identity", "config set project"],
                refs: [R.awsProfiles]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Доступи",
                front: "Доступи QA в хмарі.",
                back: ["Least privilege: читання логів і метрик, тестові ресурси. На CI — OIDC-роль з мінімальними правами. Ключі — ніколи в коді."],
                keyPoints: ["least privilege", "OIDC", "без ключів у коді"],
                refs: [R.iam]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Сховища",
                front: "Що перевіряти у сховищі файлів?",
                back: ["Файл з'явився з правильними іменем, типом, розміром; бакет приватний; presigned URL працює до терміну дії, після — ні."],
                keyPoints: ["файл є", "приватний", "presigned"],
                refs: [R.s3Presign]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Черги",
                front: "Асинхронні сценарії й черги.",
                back: ["Чекати наслідку (`expect.poll`), а не перших відповідей; перевіряти DLQ і логи споживача; ідемпотентність при повторній доставці."],
                keyPoints: ["expect.poll", "DLQ", "ідемпотентність"],
                refs: [R.sqsDlq]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "CDN",
                front: "Стара версія після деплою.",
                back: ["CDN-кеш: заголовки `age`, `x-cache`; invalidation (`aws cloudfront create-invalidation`); хешовані імена статичних файлів."],
                keyPoints: ["кеш CDN", "заголовки", "invalidation"],
                refs: [R.cfInvalidation]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Eventual consistency",
                front: "Що таке eventual consistency для тестів?",
                back: ["Дані з'являються не миттєво (репліки, індекси, черги). Тест чекає стану з таймаутом, а не робить `sleep` чи миттєву перевірку."],
                keyPoints: ["не миттєво", "чекати стану", "без sleep"],
                refs: [R.awsOverview]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Витрати",
                front: "Тестові ресурси й витрати.",
                back: ["Теги owner/ttl, короткоживучі стенди, автоприбирання, інфраструктура як код, мінімальні розміри ресурсів."],
                keyPoints: ["теги", "ttl", "прибирання", "IaC"],
                refs: [R.tagging]
            }
        ]
    });
})();
