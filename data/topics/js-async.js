/**
 * Topic: JavaScript async — Promise, async/await, event loop, combinators, errors.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 *
 * "What does it print" questions carry `runnable: true`: content tests execute the snippet
 * in Node and require the correct option to equal the real output (console.log lines joined by ", ").
 */
(function () {
    const MDN = "https://developer.mozilla.org/en-US/docs/Web/JavaScript";
    const R = {
        promise: { title: "MDN: Promise", url: `${MDN}/Reference/Global_Objects/Promise` },
        usingPromises: { title: "MDN: Using promises", url: `${MDN}/Guide/Using_promises` },
        asyncFn: { title: "MDN: async function", url: `${MDN}/Reference/Statements/async_function` },
        await: { title: "MDN: await", url: `${MDN}/Reference/Operators/await` },
        all: { title: "MDN: Promise.all", url: `${MDN}/Reference/Global_Objects/Promise/all` },
        allSettled: { title: "MDN: Promise.allSettled", url: `${MDN}/Reference/Global_Objects/Promise/allSettled` },
        race: { title: "MDN: Promise.race", url: `${MDN}/Reference/Global_Objects/Promise/race` },
        any: { title: "MDN: Promise.any", url: `${MDN}/Reference/Global_Objects/Promise/any` },
        eventLoop: { title: "MDN: Event loop", url: `${MDN}/Event_loop` },
        microtasks: { title: "MDN: Microtasks", url: "https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide" },
        setTimeout: { title: "MDN: setTimeout", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout" },
        forEach: { title: "MDN: Array.prototype.forEach", url: `${MDN}/Reference/Global_Objects/Array/forEach` },
        forOf: { title: "MDN: for...of", url: `${MDN}/Reference/Statements/for...of` },
        tryCatch: { title: "MDN: try...catch", url: `${MDN}/Reference/Statements/try...catch` },
        unhandled: { title: "Node.js: unhandledRejection", url: "https://nodejs.org/api/process.html#event-unhandledrejection" },
        lint: { title: "typescript-eslint: no-floating-promises", url: "https://typescript-eslint.io/rules/no-floating-promises/" }
    };

    QS.registerTopic({
        id: "js-async",
        sources: [R.usingPromises, R.asyncFn, R.await, R.eventLoop, R.microtasks],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Promise — як номерок у кав'ярні: каву не віддають одразу, але обіцяють покликати, коли буде готова. Ти тим часом займаєш столик, а не стоїш біля каси.",
            qa: "майже все в Playwright асинхронне. Розуміючи Promise і `await`, ти пишеш тести, які чекають на те, що треба, і не потрапляєш у пастку забутого `await`."
        },
        intro: [
            {
                title: "Promise: обіцянка результату",
                blocks: [
                    "Promise — об'єкт, що колись стане **fulfilled** (зі значенням) або **rejected** (з помилкою). Поки ні те, ні інше — **pending**.",
                    "Після переходу у fulfilled чи rejected стан більше не змінюється: promise «settled».",
                    "Функція-executor у `new Promise((resolve, reject) => ...)` виконується **одразу й синхронно**. Асинхронні лише обробники `then` / `catch` / `finally`."
                ]
            },
            {
                title: "async/await",
                blocks: [
                    "`async`-функція **завжди** повертає Promise: `return 42` → `Promise<42>`, `throw err` → rejected promise.",
                    "`await` зупиняє лише **цю** функцію до завершення promise, решта програми працює далі. Код після `await` продовжиться як мікрозадача.",
                    { code: "async function getUser(id) {\n  const response = await fetch(`/api/users/${id}`);\n  if (!response.ok) throw new Error(`HTTP ${response.status}`);\n  return response.json();\n}" },
                    "Для Playwright це щодня: майже кожен виклик (`click`, `fill`, `goto`, `expect(locator)...`) повертає Promise, і без `await` тест піде далі, не дочекавшись."
                ]
            },
            {
                title: "Event loop: порядок виконання",
                blocks: [
                    { simple: "Event loop — кухар з однією плитою. Поки вариться паста (мережевий запит), він не стоїть над каструлею, а ріже салат. Дзенькнув таймер — кухар повертається до пасти, щойно закінчить поточну справу." },
                    "1. Увесь **синхронний** код поточного кроку.",
                    "2. **Мікрозадачі**: обробники promise (`then`, продовження після `await`), `queueMicrotask` — поки черга не спорожніє.",
                    "3. Одна **макрозадача**: `setTimeout`, `setInterval`, події, I/O. Потім знову мікрозадачі.",
                    { diagram: "event-loop" },
                    { code: "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');\n// A, D, C, B" },
                    "`setTimeout(fn, 0)` не означає «одразу»: лише «не раніше ніж через 0 мс і після мікрозадач»."
                ]
            },
            {
                title: "Паралельно чи послідовно",
                blocks: [
                    { simple: "`await` по черзі — як стояти в трьох чергах одна за одною. `Promise.all` — як відправити трьох друзів у три черги одночасно: чекаєш лише найдовшу." },
                    "`await` у циклі `for...of` — **послідовно**: наступний запит стартує після попереднього.",
                    "`await Promise.all([...])` — **паралельно**: усі стартують одразу, чекаємо всі.",
                    { code: "// послідовно: ~3 × час запиту\nfor (const id of ids) await deleteUser(id);\n\n// паралельно: ~1 × час запиту\nawait Promise.all(ids.map(id => deleteUser(id)));" },
                    "Пастка: `ids.forEach(async id => { await deleteUser(id); })` **не чекає** нічого: `forEach` ігнорує повернені promise, і код після нього виконується раніше, ніж видалення завершаться."
                ]
            },
            {
                title: "Комбінатори Promise",
                blocks: [
                    { list: [
                        "`Promise.all` — усі успішні → масив значень у порядку вхідних; перша помилка → одразу reject (решта операцій не скасовуються, просто їх результат ігнорується).",
                        "`Promise.allSettled` — чекає всі; повертає `{ status: 'fulfilled', value }` або `{ status: 'rejected', reason }` для кожного.",
                        "`Promise.race` — перший, що settled (успіх **або** помилка). Класика: таймаут для операції.",
                        "`Promise.any` — перший **успішний**; якщо всі впали — `AggregateError`."
                    ] }
                ]
            },
            {
                title: "Помилки в асинхронному коді",
                blocks: [
                    { simple: "Promise без `await` чи `.catch` — як лист без зворотної адреси: якщо його повернуть з помилкою, ніхто про це не дізнається." },
                    "`try/catch` ловить rejected promise лише тоді, коли його **чекають** через `await` всередині `try`.",
                    { code: "try {\n  return save();        // помилка save() НЕ потрапить у catch\n} catch (e) { ... }\n\ntry {\n  return await save();  // потрапить\n} catch (e) { ... }" },
                    "Promise з помилкою, яку ніхто не обробив, — **unhandled rejection**. У Node.js (з версії 15) це за замовчуванням зупиняє процес, у тестах — дає падіння не в тому місці.",
                    "Захист від забутого `await`: ESLint-правило `@typescript-eslint/no-floating-promises`."
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer: what does it print (runnable) + concepts
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Event loop · порядок",
                question: "Що виведе код?",
                snippet: "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "A, B, C, D", why: "Це порядок рядків у коді, але `setTimeout` і `then` виконуються пізніше за синхронний код." },
                    { text: "A, D, B, C", why: "`setTimeout` — макрозадача, вона йде після всіх мікрозадач (`then`)." },
                    { text: "A, D, C, B", why: "Так: спершу синхронний код (A, D), потім мікрозадача (C), потім макрозадача (B)." },
                    { text: "A, C, D, B", why: "`then` не виконується посеред синхронного коду: лише коли стек порожній." }
                ],
                answer: 2,
                explanation: ["Синхронний код → мікрозадачі (promise) → макрозадачі (таймери). Навіть `setTimeout(..., 0)` чекає мікрозадач."],
                refs: [R.eventLoop, R.microtasks]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "async/await · порядок",
                question: "Що виведе код?",
                snippet: "async function run() {\n  console.log('1');\n  await null;\n  console.log('2');\n}\nrun();\nconsole.log('3');",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "1, 3, 2", why: "Так: до першого `await` функція виконується синхронно (1), потім віддає керування (3), а продовження — мікрозадача (2)." },
                    { text: "1, 2, 3", why: "`await` навіть на готовому значенні відкладає продовження функції в мікрозадачу." },
                    { text: "3, 1, 2", why: "Виклик `run()` починає виконувати тіло одразу й синхронно, тож 1 іде раніше за 3." },
                    { text: "3, 2, 1", why: "Порядок усередині функції не змінюється: 1 завжди перед 2." }
                ],
                answer: 0,
                explanation: ["`async`-функція синхронна до першого `await`. Решта тіла продовжується пізніше, коли звільниться стек."],
                refs: [R.await]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Promise · executor",
                question: "Що виведе код?",
                snippet: "new Promise(resolve => {\n  console.log('a');\n  resolve();\n}).then(() => console.log('b'));\nconsole.log('c');",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "c, a, b", why: "Executor не відкладається: він виконується в момент `new Promise`." },
                    { text: "a, b, c", why: "`then` виконується асинхронно, навіть якщо promise уже resolved." },
                    { text: "a, c, b", why: "Так: executor синхронний (a), далі синхронний код (c), потім обробник then (b)." },
                    { text: "b, a, c", why: "Обробник не може виконатися раніше, ніж promise створено й виконано executor." }
                ],
                answer: 2,
                explanation: ["Executor `new Promise` — синхронний. Асинхронні лише обробники `then` / `catch` / `finally`."],
                refs: [R.promise]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "async · що повертає",
                question: "Що виведе код?",
                snippet: "async function getCount() {\n  return 42;\n}\nconsole.log(getCount() instanceof Promise);\ngetCount().then(v => console.log(v));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "42, 42", why: "`getCount()` без `await` — це Promise, а не 42." },
                    { text: "false, 42", why: "`async`-функція завжди повертає Promise, навіть з `return 42`." },
                    { text: "true, undefined", why: "Promise виконується зі значенням, яке повернула функція: 42." },
                    { text: "true, 42", why: "Так: результат `async`-функції — Promise, що виконується з поверненим значенням." }
                ],
                answer: 3,
                explanation: ["Тому `const count = getCount()` без `await` дає Promise. У тестах це видно як `expect(received).toBe(42)` з `received: Promise {}`."],
                refs: [R.asyncFn]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "forEach + async",
                question: "Що виведе код?",
                snippet: "async function run() {\n  [1, 2].forEach(async id => {\n    await null;\n    console.log(id);\n  });\n  console.log('done');\n}\nrun();",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "1, 2, done", why: "`forEach` не чекає promise, які повертає async-колбек. 'done' виводиться першим." },
                    { text: "done, 1, 2", why: "Так: `forEach` запускає обидва колбеки, вони зупиняються на `await`, а 'done' виконується одразу." },
                    { text: "done", why: "Колбеки все-таки виконаються, просто пізніше." },
                    { text: "1, done, 2", why: "Обидва колбеки дійшли до `await` раніше, ніж виконався `console.log('done')`." }
                ],
                answer: 1,
                explanation: ["У тесті так ховається гонка: `items.forEach(async i => await api.delete(i))` — і перевірка «список порожній» біжить раніше, ніж видалення завершились. Рішення: `for...of` з `await` або `await Promise.all(items.map(...))`."],
                refs: [R.forEach, R.forOf]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Event loop · таймери",
                question: "Що виведе код?",
                snippet: "setTimeout(() => console.log('t20'), 20);\nsetTimeout(() => console.log('t10'), 10);\nPromise.resolve().then(() => console.log('p'));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "t20, t10, p", why: "Таймери виконуються за часом спрацювання, а не за порядком реєстрації, і вже після мікрозадач." },
                    { text: "p, t20, t10", why: "Таймер на 10 мс спрацює раніше за таймер на 20 мс." },
                    { text: "t10, t20, p", why: "Мікрозадача (`then`) виконується раніше за будь-який таймер." },
                    { text: "p, t10, t20", why: "Так: мікрозадача одразу після синхронного коду, далі таймери за часом." }
                ],
                answer: 3,
                explanation: ["Таймери — макрозадачі, виконуються за часом спрацювання. Мікрозадачі завжди раніше."],
                refs: [R.setTimeout, R.eventLoop]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Помилки · return без await",
                question: "Що виведе код?",
                snippet: "async function save() {\n  throw new Error('boom');\n}\nasync function run() {\n  try {\n    return save();\n  } catch (e) {\n    console.log('caught');\n  }\n}\nrun().catch(() => console.log('rejected'));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "caught", why: "`return save()` без `await` повертає promise назовні: помилка виникає вже поза `try`." },
                    { text: "rejected", why: "Так: `try` завершився, щойно promise повернуто. Rejection дістався викликачу і потрапив у його `.catch`." },
                    { text: "caught, rejected", why: "Помилка обробляється лише в одному місці, і це не внутрішній `catch`." },
                    { text: "нічого не виведе", why: "Rejected promise обробив `.catch` викликача — він і виведе повідомлення." }
                ],
                answer: 1,
                explanation: ["`return await save()` всередині `try` — і помилку зловить внутрішній `catch`. Поза `try` різниці між `return x` і `return await x` майже немає."],
                refs: [R.tryCatch, R.await]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Promise.all · fail fast",
                question: "Що виведе код?",
                snippet: "const slow = new Promise(resolve => setTimeout(() => resolve('slow'), 20));\nconst fail = Promise.reject(new Error('fail'));\nPromise.all([slow, fail])\n  .then(values => console.log(values.join()))\n  .catch(e => console.log(e.message));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "slow", why: "`Promise.all` повертає масив лише тоді, коли **всі** успішні." },
                    { text: "slow,fail", why: "Rejected promise не дає значення в масив: він відхиляє весь `Promise.all`." },
                    { text: "fail", why: "Так: перша помилка одразу відхиляє `Promise.all`, не чекаючи `slow`." },
                    { text: "undefined", why: "Обробник `catch` отримує помилку, і `e.message` — це 'fail'." }
                ],
                answer: 2,
                explanation: ["Fail-fast: `Promise.all` відхиляється з першою помилкою. `slow` при цьому все одно виконається — просто його результат нікому не потрібен."],
                refs: [R.all]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Promise.allSettled",
                question: "Що виведе код?",
                snippet: "Promise.allSettled([Promise.resolve(1), Promise.reject(new Error('no'))])\n  .then(results => console.log(results.map(r => r.status).join(' ')));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "fulfilled rejected", why: "Так: `allSettled` чекає всі й описує результат кожного." },
                    { text: "resolved rejected", why: "Статус називається `fulfilled`, а не resolved." },
                    { text: "1 no", why: "Значення лежать у полях `value` і `reason`, а тут виводиться `status`." },
                    { text: "нічого: allSettled відхиляється через помилку", why: "`allSettled` ніколи не відхиляється через помилки вхідних promise." }
                ],
                answer: 0,
                explanation: ["Корисно для cleanup у тестах: видалити 10 тестових сутностей і зібрати, які не видалились, не зупиняючись на першій помилці."],
                refs: [R.allSettled]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Мікрозадачі · ланцюжки",
                question: "Що виведе код?",
                snippet: "Promise.resolve().then(() => console.log(1)).then(() => console.log(2));\nPromise.resolve().then(() => console.log(3));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "1, 2, 3", why: "Другий `then` ланцюжка стає в чергу лише після виконання першого, тож 3 встигає раніше." },
                    { text: "3, 1, 2", why: "Перший ланцюжок зареєстровано раніше, тож 1 у черзі перед 3." },
                    { text: "1, 3, 2", why: "Так: у черзі спершу 1 і 3; після виконання 1 у чергу стає 2." },
                    { text: "2, 1, 3", why: "Обробник ланцюжка не може виконатися раніше за попередній." }
                ],
                answer: 2,
                explanation: ["Кожен наступний `then` у ланцюжку потрапляє в чергу мікрозадач лише тоді, коли попередній виконався."],
                refs: [R.microtasks]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Паралельність",
                scenario: "Перед тестом треба створити 5 незалежних тестових користувачів через API, кожен запит — ~400 мс.",
                question: "Який код найшвидший і коректно чекає всіх?",
                codeOptions: true, codeLang: "js",
                options: [
                    { text: "for (const u of users) { await createUser(u); }", why: "Коректно, але послідовно: ~5 × 400 мс = 2 с." },
                    { text: "users.forEach(async u => { await createUser(u); });", why: "Швидко, але не чекає: тест стартує раніше, ніж користувачі створені." },
                    { text: "await Promise.all(users.map(u => createUser(u)));", why: "Так: усі запити стартують одразу, чекаємо всі разом — ~400 мс." },
                    { text: "users.map(u => createUser(u));", why: "Запити стартують, але ніхто не чекає результату й не ловить помилки." }
                ],
                answer: 2,
                explanation: ["Паралельно — лише для **незалежних** операцій. Якщо другий запит потребує результату першого (створити замовлення для користувача) — послідовно."],
                refs: [R.all, R.forOf]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Забутий await",
                scenario: "Тест з Playwright іноді падає на наступному кроці, бо форма ще не заповнена.",
                question: "Що не так у цьому коді?",
                snippet: "await page.goto('/login');\npage.getByLabel('Email').fill('ann@example.com');\nawait page.getByRole('button', { name: 'Увійти' }).click();",
                snippetLang: "ts",
                options: [
                    { text: "`goto` треба викликати без `await`", why: "Навпаки: `goto` повертає Promise, і чекати його правильно." },
                    { text: "Бракує `await` перед `fill`: заповнення ще триває, а тест уже клікає «Увійти»", why: "Так: `fill` асинхронний, без `await` тест не чекає його завершення — гонка." },
                    { text: "Треба `waitForTimeout(500)` після `fill`", why: "Пауза приховає симптом. Причина — забутий `await`." },
                    { text: "`getByLabel` не працює з `fill`", why: "Працює: це типова пара." }
                ],
                answer: 1,
                explanation: ["Забутий `await` — одна з найчастіших причин flaky-тестів. ESLint `no-floating-promises` знаходить такі рядки автоматично."],
                refs: [R.await, R.lint]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Promise.race · таймаут",
                scenario: "Хочеш обмежити очікування відповіді сервісу 3 секундами.",
                question: "Який комбінатор для цього природний?",
                options: [
                    { text: "`Promise.all([request, timeout])`", why: "`all` чекатиме і запит, і таймер — тобто щонайменше 3 секунди." },
                    { text: "`Promise.allSettled([request, timeout])`", why: "Теж чекає обидва." },
                    { text: "`Promise.any([request, timeout])`", why: "`any` ігнорує rejection таймауту й чекатиме успішного запиту." },
                    { text: "`Promise.race([request, timeout])`", why: "Так: що перше завершиться — запит чи rejected таймер, — те й визначить результат." }
                ],
                answer: 3,
                explanation: [
                    { code: "const timeout = new Promise((_, reject) =>\n  setTimeout(() => reject(new Error('Timeout 3s')), 3000));\nconst data = await Promise.race([fetchData(), timeout]);" },
                    "Сам запит при цьому не скасовується. Для справжнього скасування є `AbortController`."
                ],
                refs: [R.race]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Promise.any",
                scenario: "Є три дзеркала API. Потрібна відповідь від першого, яке відповість **успішно**.",
                question: "Що обрати?",
                options: [
                    { text: "`Promise.any`", why: "Так: перший успішний результат; помилки ігноруються, доки є шанс на успіх." },
                    { text: "`Promise.race`", why: "`race` віддасть і першу **помилку**, якщо дзеркало впало швидше, ніж інші відповіли." },
                    { text: "`Promise.all`", why: "`all` чекає всі три і падає від першої помилки." },
                    { text: "`Promise.allSettled`", why: "Чекає всі три, а потрібен перший успішний." }
                ],
                answer: 0,
                explanation: ["Якщо впали всі — `Promise.any` відхиляється з `AggregateError`, де в полі `errors` усі причини."],
                refs: [R.any]
            },
            {
                id: "mc-015", type: "mc", level: "basic", category: "Стани Promise",
                question: "Яке твердження про стан Promise правильне?",
                options: [
                    { text: "Fulfilled promise можна перевести в rejected, викликавши `reject` пізніше", why: "Після settle стан незмінний; повторні `resolve`/`reject` ігноруються." },
                    { text: "Promise має три стани: pending, fulfilled, rejected; settled — змінитися вже не може", why: "Так: settled = fulfilled або rejected, і це остаточно." },
                    { text: "Promise має стан `resolved`, окремий від fulfilled", why: "«Resolved» — термін для «долю вирішено» (зокрема прив'язано до іншого promise), але станів лише три." },
                    { text: "Promise виконується лише тоді, коли викликано `then`", why: "Робота стартує при створенні. `then` лише підписується на результат." }
                ],
                answer: 1,
                explanation: ["Тому на один promise можна підписатися кілька разів: усі обробники отримають той самий результат."],
                refs: [R.promise]
            },
            {
                id: "mc-016", type: "mc", level: "advanced", category: "Unhandled rejection",
                scenario: "Тест створює promise `api.cleanup()` без `await` і без `.catch()`. Cleanup падає з помилкою.",
                question: "Що станеться в Node.js 15+ за замовчуванням?",
                options: [
                    { text: "Нічого: помилка просто загубиться", why: "Так було в давніх версіях Node.js. Тепер unhandled rejection — серйозна подія." },
                    { text: "Помилка автоматично потрапить у найближчий `try/catch`", why: "`try/catch` ловить лише те, що чекають через `await` всередині нього." },
                    { text: "Виникне unhandled rejection; за замовчуванням Node.js зупиняє процес з помилкою", why: "Так: режим `--unhandled-rejections=throw` за замовчуванням з Node 15. Test runner покаже падіння, часто не в тому тесті." },
                    { text: "Promise повториться ще раз автоматично", why: "Автоматичних повторів у Promise немає." }
                ],
                answer: 2,
                explanation: ["Кожен promise має бути або `await`-нутий, або мати `.catch()`. Інакше помилки «вилазять» у випадкових місцях і тести стають нестабільними."],
                refs: [R.unhandled]
            },
            {
                id: "mc-017", type: "mc", level: "basic", category: "async · значення без await",
                scenario: "Тест перевіряє `const title = page.title(); expect(title).toBe('Кошик');` і падає з `Received: Promise {}`.",
                question: "Чому?",
                options: [
                    { text: "`page.title()` повертає Promise; без `await` у змінній опиняється сам Promise", why: "Так: `const title = await page.title();`. А ще краще — `await expect(page).toHaveTitle('Кошик')`." },
                    { text: "`toBe` не вміє порівнювати рядки", why: "Вміє. Проблема в тому, що порівнюється не рядок." },
                    { text: "Сторінка ще не завантажилась", why: "Навіть після завантаження результат був би тим самим: у `title` лежить Promise." },
                    { text: "Треба використати `toEqual` замість `toBe`", why: "`toEqual` порівнює вміст, але Promise не дорівнює рядку ні так, ні так." }
                ],
                answer: 0,
                explanation: ["Повідомлення `Received: Promise {}` — майже завжди забутий `await`."],
                refs: [R.await]
            },
            {
                id: "mc-018", type: "mc", level: "advanced", category: "Послідовність · залежні кроки",
                scenario: "Треба створити користувача, потім замовлення для нього (потрібен `user.id`).",
                question: "Який код правильний?",
                codeOptions: true, codeLang: "js",
                options: [
                    { text: "const [user, order] = await Promise.all([createUser(), createOrder(user.id)]);", why: "`user` ще не існує, коли викликається `createOrder(user.id)` — ReferenceError. Залежні кроки не можна паралелити." },
                    { text: "const user = createUser();\nconst order = await createOrder(user.id);", why: "Без `await` `user` — це Promise, а `user.id` — `undefined`." },
                    { text: "createUser().then(user => createOrder(user.id));", why: "Логіка правильна, але результат ніхто не чекає й помилки не ловить: тест піде далі." },
                    { text: "const user = await createUser();\nconst order = await createOrder(user.id);", why: "Так: другий крок залежить від першого, тому послідовно." }
                ],
                answer: 3,
                explanation: ["Правило: залежні кроки — послідовно (`await` по черзі), незалежні — паралельно (`Promise.all`)."],
                refs: [R.await, R.all]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Promise.all", lang: "js",
                context: "Треба паралельно отримати користувача і його замовлення: `getUser()` і `getOrders()` незалежні.",
                task: "Допиши вираз, що чекає обидва результати.",
                code: "const [user, orders] = {{blank}};",
                accept: ["await Promise.all([getUser(), getOrders()])"],
                mistakes: [
                    { match: "allSettled", example: "await Promise.allSettled([getUser(), getOrders()])", say: "`allSettled` повертає об'єкти `{ status, value }`, а не самі значення." },
                    { match: "Promise\\.all\\(\\s*getUser", example: "await Promise.all(getUser(), getOrders())", say: "`Promise.all` приймає **масив** promise." }
                ],
                hint: "`await Promise.all([...])`",
                explanation: ["`await Promise.all([getUser(), getOrders()])` — обидва запити стартують одразу; деструктуризація бере значення в порядку масиву."],
                refs: [R.all]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "await", lang: "js",
                context: "`fetchUser(id)` повертає Promise з користувачем.",
                task: "Допиши, щоб у `user` опинився сам користувач.",
                code: "async function load(id) {\n  const user = {{blank}};\n  return user.name;\n}",
                accept: ["await fetchUser(id)"],
                hint: "Ключове слово перед викликом.",
                explanation: ["Без `await` у `user` лежить Promise, і `user.name` — `undefined`."],
                refs: [R.await]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Promise · sleep", lang: "js",
                context: "Потрібна утиліта `sleep(ms)`, що повертає Promise, який виконується через `ms` мілісекунд (наприклад, для демо-сервера).",
                task: "Допиши тіло стрілочної функції.",
                code: "const sleep = ms => {{blank}};",
                accept: ["new Promise(resolve => setTimeout(resolve, ms))", "new Promise((resolve) => setTimeout(resolve, ms))", "new Promise(r => setTimeout(r, ms))"],
                mistakes: [{ match: "^setTimeout", example: "setTimeout(() => {}, ms)", say: "`setTimeout` повертає id таймера, а не Promise. Обгорни його в `new Promise`." }],
                hint: "`new Promise(resolve => ...)` + `setTimeout`.",
                explanation: ["`new Promise(resolve => setTimeout(resolve, ms))`. У тестах Playwright замість sleep — web-first assertions."],
                refs: [R.promise, R.setTimeout]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Послідовно · for...of", lang: "js",
                context: "Треба видаляти користувачів по одному: API не витримує паралельних запитів.",
                task: "Допиши тіло циклу.",
                code: "for (const id of ids) {\n  {{blank}};\n}",
                accept: ["await deleteUser(id)"],
                hint: "Чекай кожен виклик `deleteUser(id)`.",
                explanation: ["`await` у `for...of` — послідовне виконання. `forEach` з async-колбеком так не вміє."],
                refs: [R.forOf]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Помилки · try/catch", lang: "js",
                context: "Треба зловити помилку `save()` і вивести її.",
                task: "Допиши частину між блоками.",
                code: "try {\n  await save();\n} {{blank}} {\n  console.error(error.message);\n}",
                accept: ["catch (error)"],
                mistakes: [{ match: "^catch\\s*\\(\\s*(e|err)\\s*\\)$", example: "catch (e)", say: "Назва змінної має збігатися з тією, що в блоці нижче: там `error`." }],
                hint: "`catch (...)` з правильною назвою змінної.",
                explanation: ["`catch (error)`. Помилку `save()` буде зловлено, бо її чекають через `await` усередині `try`."],
                refs: [R.tryCatch]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "Помилки · return await", lang: "js",
                context: "Внутрішній `catch` має ловити помилки `save()`.",
                task: "Допиши рядок усередині try.",
                code: "async function run() {\n  try {\n    {{blank}};\n  } catch (e) {\n    return 'fallback';\n  }\n}",
                accept: ["return await save()"],
                mistakes: [{ match: "^return\\s+save", example: "return save()", say: "Без `await` promise повертається назовні, і його помилка не потрапить у цей `catch`." }],
                hint: "`return` + чекання.",
                explanation: ["`return await save()` — помилка виникає всередині `try` і ловиться."],
                refs: [R.tryCatch, R.await]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "Promise.allSettled", lang: "js",
                context: "Після `const results = await Promise.allSettled(tasks);` треба відібрати невдалі.",
                task: "Допиши значення статусу.",
                code: "const failed = results.filter(r => r.status === {{blank}});",
                accept: ["'rejected'"],
                mistakes: [{ match: "error|failed", example: "'error'", say: "Статуси `allSettled`: `'fulfilled'` і `'rejected'`." }],
                hint: "Протилежність `'fulfilled'`.",
                explanation: ["`'rejected'`; у таких елементах причина лежить у полі `reason`, а значення успішних — у `value`."],
                refs: [R.allSettled]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "async · оголошення", lang: "js",
                context: "Функція використовує `await` усередині.",
                task: "Допиши оголошення функції.",
                code: "{{blank}} login(page) {\n  await page.goto('/login');\n}",
                accept: ["async function"],
                mistakes: [{ match: "^function$", example: "function", say: "`await` можна використовувати лише в `async`-функції (або на верхньому рівні модуля)." }],
                hint: "Два ключові слова.",
                explanation: ["`async function login(page) { ... }` — функція повертає Promise і може використовувати `await`."],
                refs: [R.asyncFn]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "then → await", lang: "js",
                context: "Переписуєш `getUser().then(user => console.log(user.name));` на async/await.",
                task: "Напиши еквівалент у два рядки через крапку з комою.",
                code: "async function main() {\n  {{blank}};\n}",
                accept: ["const user = await getUser(); console.log(user.name)", "let user = await getUser(); console.log(user.name)"],
                hint: "Отримай `user` з `await`, потім виведи `user.name`.",
                explanation: ["`const user = await getUser(); console.log(user.name);` — те саме, що й ланцюжок `then`, але читається зверху вниз."],
                refs: [R.await]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "Promise.race", lang: "js",
                context: "`timeout` — promise, що відхиляється через 3 секунди. Треба взяти те, що завершиться першим: запит чи таймаут.",
                task: "Допиши вираз.",
                code: "const data = {{blank}};",
                accept: ["await Promise.race([fetchData(), timeout])", "await Promise.race([timeout, fetchData()])"],
                mistakes: [{ match: "Promise\\.any", example: "await Promise.any([fetchData(), timeout])", say: "`any` ігнорує rejection таймауту — він ніколи не спрацює, поки запит може вдатися." }],
                hint: "Комбінатор «хто перший завершиться».",
                explanation: ["`await Promise.race([fetchData(), timeout])` — перший settled визначає результат."],
                refs: [R.race]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Promise · reject", lang: "js",
                context: "Promise має відхилитися з помилкою «Timeout».",
                task: "Допиши виклик усередині executor.",
                code: "const timeout = new Promise((resolve, reject) => {\n  setTimeout(() => {{blank}}, 3000);\n});",
                accept: ["reject(new Error('Timeout'))"],
                mistakes: [
                    { match: "^reject\\(\\s*['\"`]", example: "reject('Timeout')", say: "Працює, але відхиляй з `Error`: у нього є stack trace і `message`." },
                    { match: "^throw", example: "throw new Error('Timeout')", say: "`throw` усередині колбека `setTimeout` не відхилить promise: помилка вилетить окремо. Потрібен `reject`." }
                ],
                hint: "`reject(new Error(...))`",
                explanation: ["`reject(new Error('Timeout'))`. Виняток, кинутий в асинхронному колбеку, не пов'язаний з promise — тільки `reject` його відхиляє."],
                refs: [R.promise]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Паралельно · map", lang: "js",
                context: "Треба паралельно видалити всіх користувачів зі списку `ids` і дочекатися завершення.",
                task: "Допиши рядок.",
                code: "{{blank}};",
                accept: ["await Promise.all(ids.map(id => deleteUser(id)))", "await Promise.all(ids.map((id) => deleteUser(id)))", "await Promise.all(ids.map(deleteUser))"],
                mistakes: [{ match: "forEach", example: "ids.forEach(async id => await deleteUser(id))", say: "`forEach` не чекає async-колбеків. Потрібен масив promise і `Promise.all`." }],
                hint: "`await Promise.all(ids.map(...))`",
                explanation: ["`map` повертає масив promise, `Promise.all` чекає всі."],
                refs: [R.all]
            },
            {
                id: "w-013", type: "write", level: "basic", category: "Playwright · await", lang: "ts",
                context: "Тест іноді клікає «Увійти» раніше, ніж заповнено email.",
                task: "Виправ рядок заповнення.",
                code: "await page.goto('/login');\n{{blank}};\nawait page.getByRole('button', { name: 'Увійти' }).click();",
                accept: ["await page.getByLabel('Email').fill('ann@example.com')"],
                mistakes: [{ match: "waitForTimeout", example: "await page.waitForTimeout(500)", say: "Пауза лише маскує проблему. Проблема — незачеканий `fill`." }],
                hint: "Поле `getByLabel('Email')`, значення `ann@example.com`, і не забудь головне.",
                explanation: ["`await page.getByLabel('Email').fill('ann@example.com')` — без `await` дія не дочікується."],
                refs: [R.await, R.lint]
            },
            {
                id: "w-014", type: "write", level: "advanced", category: "Мікрозадачі", lang: "js",
                context: "Треба поставити функцію `flush` у чергу мікрозадач (не макрозадач).",
                task: "Допиши виклик.",
                code: "{{blank}};",
                accept: ["queueMicrotask(flush)", "Promise.resolve().then(flush)"],
                mistakes: [{ match: "setTimeout", example: "setTimeout(flush, 0)", say: "`setTimeout` — макрозадача: виконається після всіх мікрозадач." }],
                hint: "Спеціальна глобальна функція, або resolved promise з `then`.",
                explanation: ["`queueMicrotask(flush)` або `Promise.resolve().then(flush)`."],
                refs: [R.microtasks]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Event loop",
                front: "Поясни порядок: синхронний код, мікрозадачі, макрозадачі. Що куди потрапляє?",
                back: [
                    "1. Синхронний код до кінця. 2. Усі мікрозадачі: `then`/`catch`/`finally`, продовження після `await`, `queueMicrotask`. 3. Одна макрозадача: `setTimeout`, `setInterval`, події, I/O. Далі знову мікрозадачі.",
                    "Тому `setTimeout(fn, 0)` виконається після всіх готових `then`."
                ],
                keyPoints: ["sync → micro → macro", "await = мікрозадача", "setTimeout(0) не «одразу»"],
                refs: [R.eventLoop, R.microtasks]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "async/await",
                front: "Що повертає async-функція і що робить await?",
                back: [
                    "Async-функція **завжди** повертає Promise: `return x` → fulfilled з x, `throw e` → rejected з e.",
                    "`await` призупиняє лише цю функцію до settle promise; продовження — мікрозадача. До першого `await` функція виконується синхронно."
                ],
                keyPoints: ["завжди Promise", "throw → rejected", "await зупиняє лише цю функцію"],
                refs: [R.asyncFn, R.await]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Паралельність",
                front: "Чому `forEach` з async-колбеком — пастка і чим замінити?",
                back: [
                    "`forEach` ігнорує повернені promise: колбеки стартують, але код після `forEach` не чекає їх завершення, а помилки стають unhandled.",
                    "Послідовно: `for (const x of list) await f(x);`. Паралельно: `await Promise.all(list.map(f));`."
                ],
                keyPoints: ["forEach не чекає", "for...of — послідовно", "Promise.all + map — паралельно"],
                refs: [R.forEach, R.forOf]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Комбінатори",
                front: "all, allSettled, race, any — коли який?",
                back: [
                    { list: [
                        "`all` — потрібні всі результати; перша помилка — fail fast.",
                        "`allSettled` — дочекатися всіх і дізнатися, які впали (cleanup, звіт).",
                        "`race` — перший settled (таймаут для операції).",
                        "`any` — перший успішний (дзеркала, fallback); всі впали → AggregateError."
                    ] }
                ],
                keyPoints: ["all = усі або помилка", "allSettled = звіт по кожному", "race = перший будь-який", "any = перший успішний"],
                refs: [R.all, R.allSettled, R.race, R.any]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Помилки",
                front: "Коли try/catch НЕ зловить помилку асинхронного виклику?",
                back: [
                    "Коли promise не чекають через `await` усередині `try`: `return save()` без `await`, виклик без `await`, `then` без повернення.",
                    "Також `throw` усередині колбека `setTimeout` — це окрема макрозадача, не пов'язана з `try` і з promise."
                ],
                keyPoints: ["лише з await у try", "return await", "throw у setTimeout — окремо"],
                refs: [R.tryCatch]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Promise",
                front: "Назви стани Promise і що означає settled.",
                back: [
                    "**pending** → **fulfilled** (зі значенням) або **rejected** (з причиною). Settled = fulfilled або rejected; стан більше не змінюється.",
                    "Executor `new Promise(...)` виконується синхронно; підписка `then` — у будь-який момент, навіть після settle."
                ],
                keyPoints: ["pending / fulfilled / rejected", "settled незмінний", "executor синхронний"],
                refs: [R.promise]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Playwright",
                front: "Як забутий await проявляється в Playwright-тестах і як його ловити заздалегідь?",
                back: [
                    { list: [
                        "дія ще триває, а тест уже на наступному кроці → flaky;",
                        "`expect(...)` без `await` для локатора → перевірка не дочікується, тест зелений завжди;",
                        "`Received: Promise {}` у повідомленні;",
                        "помилки в несподіваних місцях (unhandled rejection)."
                    ] },
                    "Ловити: ESLint `@typescript-eslint/no-floating-promises` (+ TypeScript)."
                ],
                keyPoints: ["гонка", "вічно зелений тест", "Promise {}", "no-floating-promises"],
                refs: [R.lint]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "Unhandled rejection",
                front: "Що таке unhandled rejection і чим він небезпечний у тестах?",
                back: [
                    "Rejected promise, на який ніхто не підписався через `await`, `.catch()` чи другий аргумент `then`.",
                    "У Node.js 15+ за замовчуванням зупиняє процес. У тестах — падіння в іншому тесті чи хуку, ніж той, що створив promise: важко дебажити."
                ],
                keyPoints: ["немає обробника", "Node 15+ падає", "падіння «не там»"],
                refs: [R.unhandled]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Послідовно vs паралельно",
                front: "Як вирішити: послідовно чи паралельно?",
                back: [
                    "**Залежні** кроки (другому потрібен результат першого) — послідовно: `await` по черзі.",
                    "**Незалежні** — паралельно: `Promise.all`. Виграш у часі = сума → максимум.",
                    "Але враховуй обмеження: rate limit API, спільні дані, порядок, який важливий для бізнес-логіки."
                ],
                keyPoints: ["залежні — послідовно", "незалежні — Promise.all", "rate limit і спільні дані"],
                refs: [R.all]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Таймаути",
                front: "Як зробити таймаут для довільної асинхронної операції і що він НЕ робить?",
                back: [
                    { code: "const timeout = ms => new Promise((_, reject) =>\n  setTimeout(() => reject(new Error(`Timeout ${ms}ms`)), ms));\nawait Promise.race([operation(), timeout(3000)]);" },
                    "Він не скасовує саму операцію: вона продовжує виконуватися. Для скасування — `AbortController` (fetch, Playwright `request` теж має `timeout`)."
                ],
                keyPoints: ["Promise.race", "reject з Error", "не скасовує операцію"],
                refs: [R.race]
            },
            {
                id: "f-011", type: "flash", level: "basic", category: "async · що повертає",
                front: "Чому `expect(page.title()).toBe('Кошик')` падає з `Received: Promise {}`?",
                back: [
                    "`page.title()` асинхронний і повертає Promise. Без `await` порівнюється сам Promise з рядком.",
                    "Виправлення: `expect(await page.title()).toBe('Кошик')`, а краще web-first: `await expect(page).toHaveTitle('Кошик')`."
                ],
                keyPoints: ["Promise замість значення", "await", "toHaveTitle"],
                refs: [R.await]
            },
            {
                id: "f-012", type: "flash", level: "advanced", category: "Мікрозадачі",
                front: "У якому порядку виконуються `then` двох незалежних ланцюжків?",
                back: [
                    "По черзі по одному кроку: перші `then` обох ланцюжків стоять у черзі мікрозадач, а наступний `then` ланцюжка додається лише після виконання попереднього.",
                    "Тому `p1.then(1).then(2)` і `p2.then(3)` дають 1, 3, 2."
                ],
                keyPoints: ["черга мікрозадач", "наступний then — після попереднього", "1, 3, 2"],
                refs: [R.microtasks]
            },
            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "forEach + async", lang: "js",
                context: "Після cleanup наступний тест усе ще бачить «видалених» користувачів.",
                code: [
                    "async function cleanupTestUsers(api) {",
                    "  const ids = await api.listTestUsers();",
                    "  ids.forEach(async id => await api.deleteUser(id));",
                    "  console.log(`deleted ${ids.length} users`);",
                    "}"
                ].join("\n"),
                bug: 3,
                fix: "  await Promise.all(ids.map(id => api.deleteUser(id)));",
                notes: { 2: "Тут `await` є: список отримано до того, як почати видаляти." },
                hint: "Чи чекає хтось на promise, які повертає колбек?",
                explanation: ["`forEach` ігнорує повернені promise: функція завершується, поки видалення ще тривають. `Promise.all` + `map` — паралельно й з очікуванням; `for...of` з `await` — послідовно."],
                refs: [R.forEach, R.all]
            },
            {
                id: "b-002", type: "bug", level: "advanced", category: "Помилки · return без await", lang: "js",
                context: "Для неіснуючого id функція має повертати `null`, а натомість кидає помилку.",
                code: [
                    "async function getUserOrNull(api, id) {",
                    "  try {",
                    "    return api.getUser(id);",
                    "  } catch (e) {",
                    "    return null;",
                    "  }",
                    "}"
                ].join("\n"),
                bug: 3,
                fix: "    return await api.getUser(id);",
                notes: { 5: "Повернути `null` — саме те, що треба. Біда в тому, що `catch` ніколи не спрацьовує." },
                hint: "Коли саме виникає помилка: всередині `try` чи вже після нього?",
                explanation: ["Без `await` promise повертається назовні, `try` завершується, і rejection дістається викликачу. З `return await` помилка виникає всередині `try`."],
                refs: [R.tryCatch, R.await]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "Забутий await", lang: "js",
                context: "Падає з `TypeError: users.filter is not a function`.",
                code: [
                    "async function getActiveCount(api) {",
                    "  const users = api.getUsers();",
                    "  return users.filter(u => u.active).length;",
                    "}"
                ].join("\n"),
                bug: 2,
                fix: "  const users = await api.getUsers();",
                hint: "Що насправді лежить у `users`?",
                explanation: ["Без `await` у `users` — Promise, а в нього немає `filter`. Помилка показується в рядку 3, але причина — у рядку 2."],
                refs: [R.await]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Promise · таймаут", lang: "js",
                context: "Таймаут спрацьовує, але `withTimeout` так і не відхиляється, а процес падає з uncaught exception.",
                code: [
                    "function withTimeout(promise, ms) {",
                    "  const timeout = new Promise((resolve, reject) => {",
                    "    setTimeout(() => { throw new Error(`Timeout ${ms}ms`); }, ms);",
                    "  });",
                    "  return Promise.race([promise, timeout]);",
                    "}"
                ].join("\n"),
                bug: 3,
                fix: "    setTimeout(() => reject(new Error(`Timeout ${ms}ms`)), ms);",
                notes: { 5: "`Promise.race` для таймауту — правильний вибір." },
                hint: "Чи пов'язаний `throw` у колбеку таймера з цим promise?",
                explanation: ["Колбек `setTimeout` виконується окремою макрозадачею, вже поза executor. `throw` там не відхиляє promise, а стає неперехопленою помилкою. Відхиляє лише `reject`."],
                refs: [R.promise, R.race]
            },
            {
                id: "b-005", type: "bug", level: "advanced", category: "Комбінатори", lang: "js",
                context: "Функція має повертати кількість невдалих видалень, але при першій же помилці кидає виняток.",
                code: [
                    "async function countFailedDeletes(api, ids) {",
                    "  const results = await Promise.all(ids.map(id => api.deleteUser(id)));",
                    "  const failed = results.filter(r => r.status === 'rejected');",
                    "  return failed.length;",
                    "}"
                ].join("\n"),
                bug: 2,
                fix: "  const results = await Promise.allSettled(ids.map(id => api.deleteUser(id)));",
                notes: { 3: "Для результатів `allSettled` така перевірка правильна." },
                hint: "Який комбінатор не падає від помилок і дає `status` для кожного?",
                explanation: ["`Promise.all` відхиляється з першою помилкою, і до `filter` справа не доходить. `allSettled` чекає всі й описує кожен результат."],
                refs: [R.allSettled, R.all]
            },
            {
                id: "b-006", type: "bug", level: "basic", category: "Ланцюжок then", lang: "js",
                context: "Падає з `TypeError: Cannot read properties of undefined (reading 'length')`.",
                code: [
                    "function countOrders(api, id) {",
                    "  return api.getUser(id)",
                    "    .then(user => {",
                    "      api.getOrders(user.id);",
                    "    })",
                    "    .then(orders => orders.length);",
                    "}"
                ].join("\n"),
                bug: 4,
                fix: "      return api.getOrders(user.id);",
                notes: { 6: "Тут `orders` уже `undefined`: проблема в попередньому кроці." },
                hint: "Що повертає колбек у фігурних дужках без `return`?",
                explanation: ["Наступний `then` отримує те, що повернув попередній. Без `return` це `undefined`, і ланцюжок не чекає на `getOrders`."],
                refs: [R.usingPromises]
            },
            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Event loop · вивід",
                task: "У якому порядку виведуться рядки?",
                snippet: "console.log('script start');\nsetTimeout(() => console.log('timeout'), 0);\nPromise.resolve()\n  .then(() => console.log('promise 1'))\n  .then(() => console.log('promise 2'));\nconsole.log('script end');",
                runnable: true, code: true,
                steps: ["script start", "script end", "promise 1", "promise 2", "timeout"],
                hint: "Синхронний код → усі мікрозадачі → макрозадача.",
                explanation: ["Обидва `then` — мікрозадачі: другий стає в чергу після першого, але все одно раніше за таймер."],
                refs: [R.eventLoop, R.microtasks]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "await · вивід",
                task: "У якому порядку виведуться рядки?",
                snippet: "async function main() {\n  console.log('main start');\n  await null;\n  console.log('main after await');\n}\nsetTimeout(() => console.log('timeout'), 0);\nmain();\nqueueMicrotask(() => console.log('microtask'));\nconsole.log('sync end');",
                runnable: true, code: true,
                steps: ["main start", "sync end", "main after await", "microtask", "timeout"],
                hint: "Продовження після `await` стає в чергу мікрозадач раніше, ніж `queueMicrotask`.",
                explanation: ["До `await` функція синхронна. Продовження потрапляє в чергу мікрозадач у момент `await`, тобто раніше за `queueMicrotask`. Таймер — останній."],
                refs: [R.await, R.microtasks]
            },
            {
                id: "o-003", type: "order", level: "basic", category: "Event loop · етапи",
                task: "Розстав етапи одного «оберту» event loop.",
                steps: [
                    "Виконати синхронний код до кінця (стек порожній)",
                    "Виконати всі мікрозадачі: then, продовження після await",
                    "Браузер може перемалювати сторінку",
                    "Взяти одну макрозадачу: таймер, подію, I/O",
                    "Знову виконати всі мікрозадачі, що з'явились"
                ],
                hint: "Мікрозадачі виконуються після кожної макрозадачі — до кінця черги.",
                explanation: ["Тому нескінченний ланцюжок мікрозадач «заморожує» сторінку: до перемальовування й таймерів справа не доходить."],
                refs: [R.eventLoop]
            }
        ]
    });
})();
