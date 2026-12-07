/**
 * Topic: Linux command line for QA — files and navigation, searching logs (grep with context,
 * tail -f), pipes and redirection (sort | uniq -c, wc, cut, awk, 2>&1), curl for API checks
 * (methods, headers, body, status code), jq for JSON (filters, select, -r), processes, ports,
 * environment variables, exit codes and safe scripts (set -euo pipefail).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const R = {
        grep: { title: "GNU grep manual", url: "https://www.gnu.org/software/grep/manual/grep.html" },
        coreutils: { title: "GNU Coreutils manual (sort, uniq, wc, cut, tail)", url: "https://www.gnu.org/software/coreutils/manual/coreutils.html" },
        bashRedir: { title: "GNU Bash manual: Redirections", url: "https://www.gnu.org/software/bash/manual/html_node/Redirections.html" },
        bashSet: { title: "GNU Bash manual: The Set Builtin", url: "https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html" },
        curl: { title: "curl man page", url: "https://curl.se/docs/manpage.html" },
        curlWrite: { title: "Everything curl: --write-out", url: "https://everything.curl.dev/usingcurl/verbose/writeout.html" },
        jq: { title: "jq manual", url: "https://jqlang.org/manual/" },
        awk: { title: "GNU awk user's guide", url: "https://www.gnu.org/software/gawk/manual/gawk.html" },
        lsof: { title: "lsof(8) man page", url: "https://man7.org/linux/man-pages/man8/lsof.8.html" },
        missingSemester: { title: "MIT Missing Semester: The Shell", url: "https://missing.csail.mit.edu/2020/course-shell/" }
    };

    QS.registerTopic({
        id: "linux-cli",
        sources: [R.missingSemester, R.grep, R.curl, R.jq],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Командний рядок — як розмова з комп'ютером короткими реченнями замість клацання по меню. Кожна команда робить одну річ, а пайп `|` з'єднує їх у ланцюжок, як деталі LEGO.",
            qa: "на серверах і в CI немає графічного інтерфейсу. Знайти помилку в логах, перевірити API через curl і розібрати JSON через jq — щоденні задачі."
        },
        intro: [
            {
                title: "Файли й навігація",
                blocks: [
                    { list: [
                        "`pwd` — де я; `ls -la` — файли з правами й прихованими; `cd -` — назад у попередню папку;",
                        "`cat` — показати файл; `less` — гортати великий (`/текст` — пошук, `q` — вийти); `head -n 20` / `tail -n 20` — початок / кінець;",
                        "`find . -name '*.log' -mtime -1` — файли за маскою, змінені за останню добу;",
                        "`df -h` — місце на дисках; `du -sh *` — розмір папок (чому «закінчилося місце» на стенді);",
                        "`chmod +x run.sh` — дозволити запуск скрипта; `./run.sh` — запустити з поточної папки."
                    ] }
                ]
            },
            {
                title: "Пошук у логах",
                blocks: [
                    { list: [
                        "`grep 'text' file` — рядки з текстом; `-i` — без урахування регістру; `-n` — номери рядків; `-r` — рекурсивно по папці;",
                        "`-v` — рядки **без** тексту; `-c` — кількість рядків; `-E` — розширені регулярні вирази (`'ERROR|WARN'`);",
                        "`-A 5` / `-B 5` / `-C 5` — 5 рядків після / до / навколо збігу: stack trace і контекст запиту;",
                        "`tail -f app.log` — дивитися лог наживо під час відтворення бага; `tail -F` — і після ротації файлу;",
                        "шукати за **request id** чи **trace id** з відповіді API або HAR — найшвидший шлях до потрібного запиту в логах."
                    ] },
                    { code: "grep -n -C 5 'request_id=7f3a9c' /var/log/app/api.log\ntail -f /var/log/app/api.log | grep --line-buffered -i error" }
                ]
            },
            {
                title: "Пайпи й перенаправлення",
                blocks: [
                    { simple: "Пайп — як конвеєр на кухні: один кухар чистить картоплю й передає наступному, той ріже, третій смажить. `grep ERROR app.log | sort | uniq -c` — три кухарі в ряд." },
                    { list: [
                        "`|` передає вивід однієї команди на вхід іншої;",
                        "`>` — записати у файл (перезаписати); `>>` — дописати в кінець;",
                        "`2>&1` — направити помилки (stderr) туди ж, куди й звичайний вивід; `> /dev/null` — викинути вивід;",
                        "`sort | uniq -c | sort -nr | head` — «топ» значень: найчастіші помилки, IP, ендпоінти;",
                        "`wc -l` — кількість рядків; `cut -d' ' -f1` — перше поле через пробіл; `awk '{print $9}'` — дев'яте поле (наприклад, статус у access log)."
                    ] },
                    { code: "# top 5 status codes in an nginx access log\nawk '{print $9}' access.log | sort | uniq -c | sort -nr | head -5\n\n# run tests, keep the full output in a file and see it live\nnpx playwright test 2>&1 | tee test.log" }
                ]
            },
            {
                title: "curl для API",
                blocks: [
                    { list: [
                        "`-X POST` — метод; `-H 'Content-Type: application/json'` — заголовок; `-d '{...}'` або `-d @body.json` — тіло;",
                        "`-i` — показати заголовки відповіді; `-v` — повний обмін (TLS, редіректи, заголовки запиту);",
                        "`-s` — без прогрес-бару; `-S` — але показувати помилки; `-f` — ненульовий код виходу на HTTP 4xx/5xx;",
                        "`-o file` — зберегти тіло; `-w '%{http_code}'` — надрукувати статус; `-L` — йти за редіректами;",
                        "`-k` вимикає перевірку TLS-сертифіката — не використовуй його, щоб «запрацювало»: можна пропустити справжню проблему."
                    ] },
                    { code: "curl -sS -X POST \"$BASE_URL/api/orders\" \\\n  -H 'Content-Type: application/json' \\\n  -H \"Authorization: Bearer $TOKEN\" \\\n  -d @order.json \\\n  -w '\\nstatus: %{http_code}\\n'" }
                ]
            },
            {
                title: "jq для JSON",
                blocks: [
                    { list: [
                        "`jq .` — красиво відформатувати; `.field` — поле; `.items[]` — кожен елемент масиву; `.items | length` — кількість;",
                        "`select(.status == \"failed\")` — фільтр; `map(.id)` — масив значень;",
                        "`-r` — сирий рядок без лапок: потрібно, щоб підставити значення в іншу команду (токен, id);",
                        "`-e` — ненульовий код виходу, якщо результат `null` чи `false`: зручно для перевірок у скриптах;",
                        "типові задачі QA: дістати токен після логіну, знайти впалі тести у JSON-звіті, порівняти поля відповіді."
                    ] },
                    { code: "TOKEN=$(curl -sS -X POST \"$BASE_URL/api/login\" -H 'Content-Type: application/json' -d @creds.json | jq -r '.token')\njq -r '.suites[].specs[] | select(.ok == false) | .title' report.json" }
                ]
            },
            {
                title: "Процеси, змінні, коди виходу",
                blocks: [
                    { simple: "Код виходу — відповідь «так чи ні» після кожної команди: 0 — усе добре, будь-що інше — щось пішло не так. CI дивиться саме на нього, а не на текст у консолі." },
                    { list: [
                        "`ps aux | grep node` — запущені процеси; `lsof -i :3000` — хто зайняв порт; `kill <pid>` — зупинити;",
                        "`export BASE_URL=https://staging.example.com` — змінна для дочірніх процесів; `echo \"$BASE_URL\"` — перевірити;",
                        "`$?` — код виходу останньої команди: 0 — успіх, інше — помилка; `a && b` — b лише якщо a успішна; `a || b` — b якщо a впала;",
                        "у скриптах `set -euo pipefail`: зупинка на помилці, на невизначеній змінній і на помилці всередині пайпа;",
                        "змінні в лапках (`\"$FILE\"`), щоб пробіли й порожні значення не ламали команду; `ssh user@host` — зайти на стенд, `scp` — скопіювати лог."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Логи",
                question: "Як дивитися лог наживо, поки відтворюєш баг?",
                options: [
                    { text: "`cat app.log` кожні кілька секунд", why: "Незручно." },
                    { text: "`head -f app.log`", why: "У head немає -f." },
                    { text: "`tail -f app.log`", why: "Так." },
                    { text: "`grep -f app.log`", why: "У grep `-f` — файл з шаблонами." }
                ],
                answer: 2,
                explanation: ["`tail -F` — ще й переживає ротацію файлу."],
                refs: [R.coreutils]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Логи",
                question: "Що робить `grep -C 5 'request_id=7f3a' api.log`?",
                options: [
                    { text: "Показує рядки зі збігом і по 5 рядків до й після", why: "Так: контекст запиту й stack trace." },
                    { text: "Рахує 5 збігів", why: "Рахує `-c`." },
                    { text: "Шукає у 5 файлах", why: "Ні." },
                    { text: "Показує 5 перших рядків", why: "Це head." }
                ],
                answer: 0,
                explanation: ["`-A` — після, `-B` — до."],
                refs: [R.grep]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Пайпи",
                question: "Чим `>` відрізняється від `>>`?",
                options: [
                    { text: "Нічим", why: "Різниця суттєва." },
                    { text: "`>>` записує лише помилки", why: "Помилки — `2>`." },
                    { text: "`>` працює лише з текстом", why: "Ні." },
                    { text: "`>` перезаписує файл, `>>` дописує в кінець", why: "Так." }
                ],
                answer: 3,
                explanation: ["`>` у циклі залишить лише останній результат."],
                refs: [R.bashRedir]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "curl",
                question: "Як отримати лише HTTP-статус відповіді через curl?",
                options: [
                    { text: "`curl -i URL`", why: "Покаже всі заголовки й тіло." },
                    { text: "`curl -s -o /dev/null -w '%{http_code}' URL`", why: "Так." },
                    { text: "`curl --status URL`", why: "Немає такої опції." },
                    { text: "`curl -X STATUS URL`", why: "Це метод, а не вивід." }
                ],
                answer: 1,
                explanation: ["Зручно для перевірок у скриптах і CI."],
                refs: [R.curlWrite]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "jq",
                question: "Навіщо `jq -r`?",
                options: [
                    { text: "Рекурсивний пошук", why: "Ні." },
                    { text: "Читає файл з кінця", why: "Ні." },
                    { text: "Виводить рядки без лапок — для підстановки в інші команди", why: "Так." },
                    { text: "Вмикає кольори", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Без `-r` токен буде `\"abc\"` з лапками, і заголовок зламається."],
                refs: [R.jq]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Процеси",
                scenario: "Локальний сервер не стартує: «port 3000 already in use».",
                question: "Як знайти, хто зайняв порт?",
                options: [
                    { text: "`lsof -i :3000`", why: "Так — покаже процес і PID." },
                    { text: "`grep 3000`", why: "Без файлу нічого не знайде." },
                    { text: "`df -h`", why: "Це диск." },
                    { text: "`curl localhost:3000`", why: "Покаже відповідь, але не процес." }
                ],
                answer: 0,
                explanation: ["Далі — `kill <pid>`, якщо це твій старий процес."],
                refs: [R.lsof]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Пайпи",
                question: "Що виведе `awk '{print $9}' access.log | sort | uniq -c | sort -nr | head -3`?",
                options: [
                    { text: "Три перші рядки логу", why: "Ні." },
                    { text: "Три випадкові статуси", why: "Ні." },
                    { text: "Кількість рядків логу", why: "Це `wc -l`." },
                    { text: "Три найчастіші значення 9-го поля (наприклад, статус-коди) з кількістю", why: "Так." }
                ],
                answer: 3,
                explanation: ["`uniq -c` рахує лише сусідні однакові рядки — тому спершу `sort`."],
                refs: [R.awk, R.coreutils]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "curl",
                scenario: "curl до staging падає з помилкою сертифіката. Колега радить додати `-k`.",
                question: "Що відповісти?",
                options: [
                    { text: "Додати й забути", why: "Можна пропустити справжню проблему." },
                    { text: "`-k` вимикає перевірку TLS — краще з'ясувати причину (прострочений сертифікат, неправильний домен) і, можливо, завести баг", why: "Так." },
                    { text: "Перейти на http", why: "Ще гірше." },
                    { text: "Помилки сертифіката не бувають на staging", why: "Бувають." }
                ],
                answer: 1,
                explanation: ["Прострочений сертифікат на staging часто означає таку саму проблему й у продакшені."],
                refs: [R.curl]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Скрипти",
                question: "Що означає код виходу `0` у `$?`?",
                options: [
                    { text: "Остання команда завершилася успішно", why: "Так." },
                    { text: "Команда впала", why: "Ненульовий — помилка." },
                    { text: "Нічого не знайдено", why: "Залежить від команди (grep дає 1)." },
                    { text: "Змінна не задана", why: "Ні." }
                ],
                answer: 0,
                explanation: ["CI вважає крок упалим, якщо код виходу не 0."],
                refs: [R.bashSet]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Скрипти",
                question: "Що дає `set -euo pipefail` на початку скрипта?",
                options: [
                    { text: "Пришвидшує скрипт", why: "Ні." },
                    { text: "Вмикає кольоровий вивід", why: "Ні." },
                    { text: "Зупинка на помилці, на невизначеній змінній і на помилці всередині пайпа", why: "Так." },
                    { text: "Запускає скрипт від root", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Без `pipefail` пайп «успішний», якщо успішна лише остання команда."],
                refs: [R.bashSet]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "jq",
                question: "Як вивести назви впалих тестів з JSON-звіту, де кожен елемент `.tests[]` має `title` і `status`?",
                options: [
                    { text: "`jq '.tests.failed' report.json`", why: "Такого поля немає." },
                    { text: "`grep failed report.json`", why: "Знайде рядки, а не назви." },
                    { text: "`jq '.title' report.json`", why: "Поле в кожному елементі масиву." },
                    { text: "`jq -r '.tests[] | select(.status == \"failed\") | .title' report.json`", why: "Так." }
                ],
                answer: 3,
                explanation: ["`select` — фільтр, `-r` — без лапок."],
                refs: [R.jq]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Пайпи",
                question: "Як зберегти у файл і звичайний вивід, і помилки тестів?",
                options: [
                    { text: "`npm test > test.log`", why: "stderr не потрапить у файл." },
                    { text: "`npm test > test.log 2>&1`", why: "Так." },
                    { text: "`npm test 2> test.log`", why: "Лише помилки." },
                    { text: "`npm test | test.log`", why: "Пайп — у команду, а не у файл." }
                ],
                answer: 1,
                explanation: ["Порядок важливий: спершу `>`, потім `2>&1`."],
                refs: [R.bashRedir]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Логи",
                question: "Як знайти всі рядки з ERROR або WARN без урахування регістру?",
                options: [
                    { text: "`grep -iE 'error|warn' app.log`", why: "Так." },
                    { text: "`grep 'ERROR' 'WARN' app.log`", why: "Другий аргумент сприймається як файл." },
                    { text: "`grep -v 'error|warn' app.log`", why: "`-v` — навпаки." },
                    { text: "`find error app.log`", why: "find шукає файли." }
                ],
                answer: 0,
                explanation: ["`-E` — розширені регулярні вирази з `|`."],
                refs: [R.grep]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Скрипти",
                scenario: "Скрипт видаляє тимчасові файли: `rm -rf $TMP_DIR/*`. Змінна `TMP_DIR` не задана.",
                question: "Що станеться і як захиститися?",
                options: [
                    { text: "Нічого, rm пропустить", why: "Розгорнеться в `rm -rf /*`." },
                    { text: "rm попросить підтвердження", why: "З `-f` — ні." },
                    { text: "Скрипт не запуститься", why: "Запуститься." },
                    { text: "Команда стане `rm -rf /*`; захист — `set -u`, лапки й перевірка `${TMP_DIR:?}`", why: "Так." }
                ],
                answer: 3,
                explanation: ["`\"${TMP_DIR:?not set}\"` зупиняє скрипт з повідомленням, якщо змінна порожня."],
                refs: [R.bashSet]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Логи", lang: "bash",
                context: "Знайди помилки незалежно від регістру (error, Error, ERROR).",
                task: "Допиши опцію.",
                code: "grep {{blank}} 'error' /var/log/app/api.log",
                accept: ["-i", "--ignore-case"],
                hint: "Ignore case.",
                explanation: ["`-n` додасть номери рядків."],
                refs: [R.grep]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Логи", lang: "bash",
                context: "Дивись лог наживо під час відтворення бага.",
                task: "Допиши опцію.",
                code: "tail {{blank}} /var/log/app/api.log",
                accept: ["-f", "-F", "--follow"],
                hint: "Follow.",
                explanation: ["`-F` — ще й після ротації файлу."],
                refs: [R.coreutils]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Логи", lang: "bash",
                context: "Покажи по 5 рядків до й після збігу, щоб побачити stack trace.",
                task: "Допиши опцію.",
                code: "grep {{blank}} 5 'request_id=7f3a9c' api.log",
                accept: ["-C"],
                mistakes: [{ match: "^-c$", example: "-c", say: "Маленька `-c` рахує рядки; контекст — велика `-C`." }],
                hint: "Context.",
                explanation: ["`-A` — після, `-B` — до."],
                refs: [R.grep]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Пайпи", lang: "bash",
                context: "Порахуй, скільки рядків з ERROR у лозі.",
                task: "Допиши команду після пайпа.",
                code: "grep 'ERROR' api.log | {{blank}}",
                accept: ["wc -l"],
                hint: "Word count, lines.",
                explanation: ["Або одразу `grep -c 'ERROR' api.log`."],
                refs: [R.coreutils]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Пайпи", lang: "bash",
                context: "Знайди топ-5 IP-адрес у access log.",
                task: "Допиши команду в середині пайпа.",
                code: "cut -d' ' -f1 access.log | sort | {{blank}} | sort -nr | head -5",
                accept: ["uniq -c"],
                hint: "Унікальні з лічильником.",
                explanation: ["Спершу sort, бо uniq рахує лише сусідні рядки."],
                refs: [R.coreutils]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Пайпи", lang: "bash",
                context: "Збережи в один файл і вивід тестів, і помилки.",
                task: "Допиши перенаправлення.",
                code: "npx playwright test > test.log {{blank}}",
                accept: ["2>&1"],
                hint: "stderr туди ж, куди stdout.",
                explanation: ["`| tee test.log` — ще й бачити наживо."],
                refs: [R.bashRedir]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "curl", lang: "bash",
                context: "Виведи лише HTTP-статус health-check ендпоінта.",
                task: "Допиши значення опції -w.",
                code: "curl -s -o /dev/null -w {{blank}} \"$BASE_URL/health\"",
                accept: ["'%{http_code}'"],
                hint: "%{…}",
                explanation: ["Далі порівняти з 200 у скрипті."],
                refs: [R.curlWrite]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "curl", lang: "bash",
                context: "Надішли JSON-тіло з файлу order.json.",
                task: "Допиши опцію для тіла.",
                code: "curl -sS -X POST \"$BASE_URL/api/orders\" -H 'Content-Type: application/json' {{blank}} @order.json",
                accept: ["-d", "--data", "--data-binary"],
                hint: "Data.",
                explanation: ["`@` означає «взяти з файлу»."],
                refs: [R.curl]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "jq", lang: "bash",
                context: "Дістань токен із відповіді логіну без лапок, щоб підставити в заголовок.",
                task: "Допиши опцію jq.",
                code: "TOKEN=$(jq {{blank}} '.token' login.json)",
                accept: ["-r", "--raw-output"],
                hint: "Raw.",
                explanation: ["Інакше токен буде в лапках."],
                refs: [R.jq]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "jq", lang: "bash",
                context: "Виведи id замовлень зі статусом failed.",
                task: "Допиши функцію jq.",
                code: "jq -r '.orders[] | {{blank}}(.status == \"failed\") | .id' orders.json",
                accept: ["select"],
                hint: "Вибрати.",
                explanation: ["`map(select(...))` — якщо потрібен масив."],
                refs: [R.jq]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Процеси", lang: "bash",
                context: "Хто слухає порт 3000?",
                task: "Допиши аргумент.",
                code: "lsof -i {{blank}}",
                accept: [":3000", "tcp:3000"],
                hint: "Двокрапка й порт.",
                explanation: ["Покаже процес і PID."],
                refs: [R.lsof]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Скрипти", lang: "text",
                context: "Змінна оболонки з кодом виходу останньої команди.",
                task: "Як вона записується?",
                accept: ["$?"],
                hint: "Знак долара й знак питання.",
                explanation: ["0 — успіх."],
                refs: [R.bashSet]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Пайпи", lang: "bash",
                context: "Скрипт має порахувати помилки в лозі, але завжди друкує `errors: 1`.",
                code: [
                    "#!/usr/bin/env bash",
                    "set -uo pipefail",
                    "LOG=/var/log/app/api.log",
                    "errors=$(grep -c 'ERROR' \"$LOG\" | wc -l)",
                    "echo \"errors: $errors\""
                ].join("\n"),
                bug: 4,
                fix: "errors=$(grep -c 'ERROR' \"$LOG\")",
                notes: { 2: "Безпечні налаштування.", 3: "Шлях у змінній.", 5: "Вивід." },
                hint: "Скільки рядків друкує `grep -c`?",
                explanation: ["`grep -c` друкує одне число в одному рядку, а `wc -l` рахує цей один рядок."],
                refs: [R.grep]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Пайпи", lang: "bash",
                context: "Скрипт перевіряє статус багатьох замовлень, але у файлі результатів завжди лише одне.",
                code: [
                    "#!/usr/bin/env bash",
                    ": > results.txt",
                    "while read -r id; do",
                    "  curl -sS -w '\\n' \"$BASE_URL/api/orders/$id\" > results.txt",
                    "done < order-ids.txt",
                    "grep -c '\"status\":\"failed\"' results.txt"
                ].join("\n"),
                bug: 4,
                fix: "  curl -sS -w '\\n' \"$BASE_URL/api/orders/$id\" >> results.txt",
                notes: { 2: "Очищаємо файл перед циклом.", 3: "Читаємо id по рядку.", 5: "Вхід циклу.", 6: "Рахуємо впалі." },
                hint: "Що відбувається з файлом на кожній ітерації?",
                explanation: ["`>` перезаписує файл щоразу — лишається тільки остання відповідь. Потрібно `>>`."],
                refs: [R.bashRedir]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "jq", lang: "bash",
                context: "Після логіну запит до `/api/me` повертає 401, хоча токен правильний.",
                code: [
                    "#!/usr/bin/env bash",
                    "set -euo pipefail",
                    "TOKEN=$(curl -sS -X POST \"$BASE_URL/api/login\" -H 'Content-Type: application/json' -d @creds.json | jq '.token')",
                    "curl -sS -H \"Authorization: Bearer $TOKEN\" \"$BASE_URL/api/me\" -o me.json",
                    "jq -r '.email' me.json"
                ].join("\n"),
                bug: 3,
                fix: "TOKEN=$(curl -sS -X POST \"$BASE_URL/api/login\" -H 'Content-Type: application/json' -d @creds.json | jq -r '.token')",
                notes: { 2: "Безпечні налаштування.", 4: "Запит з токеном.", 5: "Перевірка email." },
                hint: "Як виглядає значення TOKEN?",
                explanation: ["Без `-r` jq повертає `\"eyJ...\"` разом з лапками, і заголовок стає некоректним."],
                refs: [R.jq]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "curl", lang: "bash",
                context: "Health-check у CI завжди падає з повідомленням `health check failed:` і порожнім статусом.",
                code: [
                    "#!/usr/bin/env bash",
                    "set -euo pipefail",
                    "status=$(curl -s -o /dev/null \"$BASE_URL/health\")",
                    "if [ \"$status\" != \"200\" ]; then",
                    "  echo \"health check failed: $status\"",
                    "  exit 1",
                    "fi"
                ].join("\n"),
                bug: 3,
                fix: "status=$(curl -s -o /dev/null -w '%{http_code}' \"$BASE_URL/health\")",
                notes: { 2: "Безпечні налаштування.", 4: "Порівняння.", 5: "Повідомлення.", 6: "Падіння кроку." },
                hint: "Що curl друкує, якщо тіло пішло в /dev/null?",
                explanation: ["Без `-w '%{http_code}'` вивід порожній — статус треба надрукувати явно."],
                refs: [R.curlWrite]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Логи", lang: "bash",
                prompt: "Знайди помилки в лозі за сьогодні й збережи їх для баг-репорту.",
                code: [
                    "cat api.log | grep error > errors.txt",
                    "rm api.log",
                    "echo \"saved\""
                ].join("\n"),
                issues: [
                    { text: "Пошук з урахуванням регістру пропустить `ERROR` і `Error`", real: true, why: "`grep -i`." },
                    { text: "Видаляється оригінальний лог — втрачаються докази й контекст", real: true, why: "Не видаляти логи стенду." },
                    { text: "Без `-C` у файлі не буде stack trace і контексту запиту", real: true, why: "`grep -i -C 5 error`." },
                    { text: "`cat file | grep` — помилка, команда не спрацює", real: false, why: "Працює; зайвий cat — лише стиль." }
                ],
                explanation: ["Для баг-репорту потрібен контекст, а не лише рядок з ERROR."],
                refs: [R.grep]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "curl", lang: "bash",
                prompt: "Перевір API створення користувача через curl.",
                code: [
                    "curl -k http://api.staging.example.com/users -X POST -d 'name=Ann&email=ann@example.com'",
                    "echo \"user created\""
                ].join("\n"),
                issues: [
                    { text: "`-k` вимикає перевірку TLS", real: true, why: "Прибрати; з'ясувати причину помилки сертифіката." },
                    { text: "http замість https", real: true, why: "Перевіряти те, що бачать користувачі." },
                    { text: "Тіло у form-форматі без `Content-Type: application/json`, хоча API приймає JSON", real: true, why: "`-H 'Content-Type: application/json' -d @user.json`." },
                    { text: "«user created» друкується без перевірки статусу", real: true, why: "`-w '%{http_code}'` і очікувати 201." },
                    { text: "Опцію `-X` можна писати лише перед URL", real: false, why: "Порядок опцій у curl не важливий." }
                ],
                explanation: ["Перевірка без статусу й тіла відповіді — не перевірка."],
                refs: [R.curl]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Скрипти", lang: "bash",
                prompt: "Скрипт для CI: дочекатися запуску сервісу й запустити тести.",
                code: [
                    "docker compose up -d",
                    "sleep 60",
                    "npx playwright test"
                ].join("\n"),
                issues: [
                    { text: "Фіксована пауза: то зайва хвилина, то замало на повільному CI", real: true, why: "Цикл з перевіркою health-check і таймаутом." },
                    { text: "Немає `set -euo pipefail` — падіння docker compose не зупинить скрипт", real: true, why: "Додати на початок." },
                    { text: "Немає таймауту, якщо сервіс так і не підніметься", real: true, why: "Обмежити кількість спроб." },
                    { text: "`docker compose up -d` не можна запускати в скриптах", real: false, why: "Можна." }
                ],
                explanation: ["`until curl -fsS \"$BASE_URL/health\"; do sleep 2; done` з лімітом спроб."],
                refs: [R.bashSet]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "jq", lang: "bash",
                prompt: "Перевір JSON-звіт тестів і впади, якщо є падіння.",
                code: [
                    "failures=$(cat report.json | jq .stats.unexpected)",
                    "if [ $failures > 0 ]; then",
                    "  echo \"tests failed\"",
                    "fi"
                ].join("\n"),
                issues: [
                    { text: "`>` усередині `[ ]` — це перенаправлення у файл `0`, а не порівняння", real: true, why: "`[ \"$failures\" -gt 0 ]`." },
                    { text: "Змінна без лапок", real: true, why: "`\"$failures\"`." },
                    { text: "Немає `exit 1` — крок CI залишиться зеленим", real: true, why: "Додати `exit 1`." },
                    { text: "Для числа обов'язково потрібен `jq -r`", real: false, why: "Числа jq виводить без лапок." }
                ],
                explanation: ["Числа в bash порівнюють через `-gt`, `-eq`, `-lt`."],
                refs: [R.jq, R.bashSet]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Скрипти", lang: "yaml",
                prompt: "Додай у CI кроки: запустити сервер, показати лог і перевірити health-check.",
                code: [
                    "steps:",
                    "  - run: npm start > server.log 2>&1 &",
                    "  - run: chmod -R 777 .",
                    "  - run: tail -f server.log",
                    "  - run: curl -fsS http://localhost:3000/health"
                ].join("\n"),
                issues: [
                    { text: "`tail -f` ніколи не завершиться — крок зависне до таймауту", real: true, why: "`tail -n 100 server.log` або артефакт." },
                    { text: "`chmod -R 777` дає всім права на все — не лікує причину", real: true, why: "`chmod +x` лише на потрібний скрипт." },
                    { text: "Немає очікування готовності сервера перед health-check", real: true, why: "Цикл з перевіркою й таймаутом." },
                    { text: "`curl -f` не можна використовувати в CI", real: false, why: "Можна: `-f` якраз робить крок червоним на 4xx/5xx." }
                ],
                explanation: ["Команди для «подивитися наживо» в CI замінюють на артефакти."],
                refs: [R.coreutils, R.curl]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Логи",
                task: "Розстав кроки розслідування помилки API за логами.",
                steps: [
                    "взяти request id з відповіді API чи HAR",
                    "знайти його в логах сервісу: `grep -C 5`",
                    "прочитати помилку й stack trace",
                    "перевірити логи залежного сервісу за тим самим id і часом",
                    "додати знайдені рядки логів у баг-репорт"
                ],
                hint: "ID → пошук → помилка → залежності → репорт.",
                explanation: ["Час у логах — в UTC, звіряй часові пояси."],
                refs: [R.grep]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Пайпи",
                task: "Розстав команди пайпа «топ-5 IP в access log».",
                steps: [
                    "`cut -d' ' -f1 access.log`",
                    "`sort`",
                    "`uniq -c`",
                    "`sort -nr`",
                    "`head -5`"
                ],
                hint: "Поле → сортування → лічильник → за спаданням → перші 5.",
                explanation: ["uniq рахує лише сусідні однакові рядки, тому спершу sort."],
                refs: [R.coreutils]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Логи",
                front: "grep: основні опції.",
                back: ["-i регістр, -n номери, -r рекурсивно, -v без збігу, -c кількість, -E регулярки, -A/-B/-C контекст."],
                keyPoints: ["-i", "-v", "-c", "-C"],
                refs: [R.grep]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Логи",
                front: "tail, head, less.",
                back: ["tail -n 100 — кінець; tail -f / -F — наживо; head -n 20 — початок; less — гортати, /текст — пошук, q — вийти."],
                keyPoints: ["tail -f", "tail -n", "less"],
                refs: [R.coreutils]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Пайпи",
                front: "Перенаправлення.",
                back: ["| — у наступну команду; > — перезаписати файл; >> — дописати; 2>&1 — stderr туди ж; > /dev/null — викинути; tee — і у файл, і на екран."],
                keyPoints: [">", ">>", "2>&1", "tee"],
                refs: [R.bashRedir]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Пайпи",
                front: "«Топ» значень у лозі.",
                back: ["awk '{print $N}' або cut → sort → uniq -c → sort -nr → head. uniq рахує лише сусідні рядки."],
                keyPoints: ["sort", "uniq -c", "sort -nr", "head"],
                refs: [R.coreutils]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "curl",
                front: "curl для API.",
                back: ["-X метод, -H заголовок, -d тіло (@файл), -i заголовки відповіді, -v усе, -sS тихо з помилками, -f падати на 4xx/5xx, -o файл, -w '%{http_code}'."],
                keyPoints: ["-X/-H/-d", "-i/-v", "-f", "-w"],
                refs: [R.curl]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "curl",
                front: "Чому не `curl -k`?",
                back: ["-k вимикає перевірку TLS-сертифіката: «запрацювало», але справжню проблему (прострочений сертифікат, не той домен) пропущено."],
                keyPoints: ["TLS", "пропущена проблема"],
                refs: [R.curl]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "jq",
                front: "jq: основне.",
                back: [". формат, .field, .items[], length, select(умова), map(.id), -r сирий рядок, -e код виходу для null/false."],
                keyPoints: [".items[]", "select", "-r", "-e"],
                refs: [R.jq]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Процеси",
                front: "Процеси й порти.",
                back: ["ps aux | grep node — процеси; lsof -i :3000 — хто на порту; kill <pid> — зупинити; df -h / du -sh — місце на диску."],
                keyPoints: ["ps", "lsof -i", "kill", "df/du"],
                refs: [R.lsof]
            },
            {
                id: "f-009", type: "flash", level: "advanced", category: "Скрипти",
                front: "Безпечний bash-скрипт.",
                back: ["set -euo pipefail; змінні в лапках; ${VAR:?} для обов'язкових; перевірки з таймаутом замість sleep; exit 1 при помилці."],
                keyPoints: ["set -euo pipefail", "лапки", "${VAR:?}", "exit 1"],
                refs: [R.bashSet]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Скрипти",
                front: "Коди виходу.",
                back: ["$? — код останньої команди; 0 — успіх. a && b — b після успіху a; a || b — b після падіння a. CI падає на ненульовому коді."],
                keyPoints: ["$?", "0 = успіх", "&& / ||"],
                refs: [R.bashSet]
            }
        ]
    });
})();
