/**
 * Topic: JavaScript modules and errors for test code — ES modules (named and default exports,
 * namespace imports, re-exports, dynamic import, live bindings), ESM vs CommonJS in Node
 * ("type": "module", .mjs/.cjs, file extensions, import.meta), circular imports, and errors
 * (throw, Error fields, built-in types, cause, custom error classes, try/catch/finally, rethrow,
 * unknown in TypeScript catch) plus asserting on errors in tests (toThrow, rejects).
 * Async error handling basics live in js-async.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const MDN = "https://developer.mozilla.org/en-US/docs/Web/JavaScript";
    const R = {
        modules: { title: "MDN: JavaScript modules", url: `${MDN}/Guide/Modules` },
        importStmt: { title: "MDN: import", url: `${MDN}/Reference/Statements/import` },
        exportStmt: { title: "MDN: export", url: `${MDN}/Reference/Statements/export` },
        dynamicImport: { title: "MDN: import()", url: `${MDN}/Reference/Operators/import` },
        nodeEsm: { title: "Node.js: Modules — ECMAScript modules", url: "https://nodejs.org/api/esm.html" },
        nodePackages: { title: "Node.js: Modules — Packages (\"type\" field)", url: "https://nodejs.org/api/packages.html#type" },
        error: { title: "MDN: Error", url: `${MDN}/Reference/Global_Objects/Error` },
        errorCause: { title: "MDN: Error: cause", url: `${MDN}/Reference/Global_Objects/Error/cause` },
        tryCatch: { title: "MDN: try...catch", url: `${MDN}/Reference/Statements/try...catch` },
        customErrors: { title: "javascript.info: Custom errors, extending Error", url: "https://javascript.info/custom-errors" },
        tsUnknownCatch: { title: "TypeScript: useUnknownInCatchVariables", url: "https://www.typescriptlang.org/tsconfig/#useUnknownInCatchVariables" },
        pwAssertions: { title: "Playwright: Generic assertions (toThrow, rejects)", url: "https://playwright.dev/docs/api/class-genericassertions" }
    };

    QS.registerTopic({
        id: "js-modules-errors",
        sources: [R.modules, R.nodeEsm, R.error, R.customErrors],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Модулі — як кімнати в квартирі з дверима: кожна кімната (файл) має свої речі, а назовні виносиш (`export`) лише те, чим готовий поділитися. Помилки — як пожежна сигналізація: `throw` вмикає її, а `catch` — той, хто на неї реагує.",
            qa: "тестовий фреймворк складається з багатьох файлів, а перевірка «тут має бути помилка» — частина щоденної роботи."
        },
        intro: [
            {
                title: "ES modules: export і import",
                blocks: [
                    { list: [
                        "**named export** — `export const baseUrl = …`, `export function createUser() {}`; імпорт за точним ім'ям у фігурних дужках;",
                        "**default export** — один на модуль; імпортують під будь-яким ім'ям без дужок;",
                        "`import { a as b }` — перейменувати; `import * as api from './api.js'` — усе як об'єкт;",
                        "**re-export**: `export { createUser } from './users.js'` — «barrel»-файл `index.ts` збирає хелпери в одне місце;",
                        "у тестових проєктах частіше обирають **named exports**: IDE краще знаходить і перейменовує, менше плутанини з назвами."
                    ] },
                    { code: "// helpers/users.ts\nexport async function createUser(request: APIRequestContext) { /* … */ }\nexport default class UsersApi { /* … */ }\n\n// tests/profile.spec.ts\nimport UsersApi, { createUser } from '../helpers/users';\nimport * as data from '../helpers/test-data';" }
                ]
            },
            {
                title: "Як працюють модулі",
                blocks: [
                    { list: [
                        "статичні `import` підіймаються й виконуються **до** коду модуля; кожен модуль виконується **один раз** і кешується;",
                        "імпортовані змінні — **live bindings** і тільки для читання: присвоїти імпортованій змінній не можна;",
                        "модулі завжди в **strict mode**;",
                        "`await import('./heavy.js')` — **динамічний імпорт**, повертає Promise; для умовного чи лінивого завантаження;",
                        "**top-level await** — `await` на верхньому рівні модуля (лише в ESM);",
                        "**циклічні імпорти** (A → B → A) можуть дати `undefined` чи `ReferenceError` під час завантаження — винести спільне в третій модуль."
                    ] }
                ]
            },
            {
                title: "ESM і CommonJS у Node.js",
                blocks: [
                    { simple: "ESM і CommonJS — як розетки двох стандартів: обидві дають струм, але вилку однієї не встромиш в іншу без перехідника. Звідси більшість помилок на кшталт «require is not defined»." },
                    { list: [
                        "**CommonJS**: `const x = require('./x')`, `module.exports = …`; історичний формат Node;",
                        "**ESM** у Node: `\"type\": \"module\"` у `package.json` або розширення `.mjs`; `.cjs` — завжди CommonJS;",
                        "в ESM відносні імпорти потребують **розширення файлу** (`./users.js`); з TypeScript `\"module\": \"nodenext\"` теж пишуть `.js`;",
                        "в ESM немає `__dirname` і `require`: `import.meta.dirname` (нові версії Node) або `fileURLToPath(import.meta.url)`;",
                        "помилки на кшталт `Cannot use import statement outside a module` чи `require is not defined in ES module scope` — ознака змішаних форматів;",
                        "Playwright Test сам транспілює TypeScript-тести, тож у spec-файлах можна писати `import` без додаткового налаштування."
                    ] }
                ]
            },
            {
                title: "Помилки: throw і Error",
                blocks: [
                    { list: [
                        "`throw new Error('message')` — кидати **об'єкти Error**, а не рядки: у рядка немає `stack`;",
                        "поля: `name`, `message`, `stack`; `cause` — початкова причина: `new Error('Login failed', { cause: err })`;",
                        "вбудовані типи: `TypeError` (не той тип, виклик не функції), `ReferenceError` (неіснуюча змінна), `RangeError`, `SyntaxError` (наприклад, `JSON.parse` невалідного JSON);",
                        "**власні класи**: `class ApiError extends Error` з `this.name` і додатковими полями (статус, тіло відповіді);",
                        "`err instanceof ApiError` — розрізнити типи помилок."
                    ] },
                    { code: "export class ApiError extends Error {\n  constructor(message: string, readonly status: number, readonly body: string) {\n    super(message);\n    this.name = 'ApiError';\n  }\n}\n\nif (!res.ok()) {\n  throw new ApiError(`POST /orders failed`, res.status(), await res.text());\n}" }
                ]
            },
            {
                title: "try / catch / finally",
                blocks: [
                    { simple: "`finally` — як вимкнути плиту, хоч би чим закінчилось готування: вдалося чи підгоріло, плиту вимикаєш завжди. Тому прибирання ставлять у `finally`." },
                    { list: [
                        "`catch` ловить помилку з `try`; `finally` виконується **завжди** — для прибирання (видалити тестові дані, закрити з'єднання);",
                        "`return` у `finally` перекриває і результат, і помилку з `try` — не роби так;",
                        "**не ковтай** помилки: порожній `catch {}` ховає баг і робить тест зеленим;",
                        "лови те, що вмієш обробити, а решту **кидай далі** (`throw err`) або загорни з `cause`;",
                        "у TypeScript змінна в `catch` має тип **`unknown`** (у strict-режимі) — звужуй через `err instanceof Error`;",
                        "у тестах try/catch зазвичай не потрібен: нехай помилка впаде й покаже stack trace."
                    ] },
                    { code: "try {\n  await api.createOrder(order);\n} catch (err) {\n  if (err instanceof ApiError && err.status === 409) {\n    return api.getOrder(order.id);   // known case: already exists\n  }\n  throw err;                          // everything else stays visible\n} finally {\n  await db.close();\n}" }
                ]
            },
            {
                title: "Перевірка помилок у тестах",
                blocks: [
                    { list: [
                        "`expect(() => parseConfig('bad')).toThrow()` — передавати **функцію**, а не результат виклику;",
                        "`toThrow(ApiError)`, `toThrow('message')`, `toThrow(/regex/)` — уточнити, яка саме помилка;",
                        "для async — `await expect(promise).rejects.toThrow(...)`; без `await` перевірка не виконається вчасно;",
                        "перевіряй **очікувану** помилку, а не будь-яку: `toThrow()` без аргументу пройде й на `TypeError` від опечатки;",
                        "у хелперах кидай зрозумілі помилки з контекстом (метод, URL, статус, фрагмент тіла) — їх видно у звіті."
                    ] },
                    { code: "expect(() => parsePrice('abc')).toThrow(RangeError);\nawait expect(api.getOrder('missing')).rejects.toThrow(/404/);" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Модулі",
                question: "Чим named export відрізняється від default export?",
                options: [
                    { text: "Нічим", why: "Різний синтаксис імпорту." },
                    { text: "Named імпортують за точним ім'ям у `{}`; default — один на модуль і під будь-яким ім'ям", why: "Так." },
                    { text: "Default працює лише в CommonJS", why: "Ні." },
                    { text: "Named export може бути лише один", why: "Навпаки — один default." }
                ],
                answer: 1,
                explanation: ["`import Api, { createUser } from './users.js'`."],
                refs: [R.exportStmt]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Помилки",
                question: "Чому краще `throw new Error('...')`, а не `throw '...'`?",
                options: [
                    { text: "Рядок кинути не можна", why: "Можна, але погано." },
                    { text: "Error швидший", why: "Не в цьому справа." },
                    { text: "Рядок зупиняє тест назавжди", why: "Ні." },
                    { text: "В об'єкта Error є stack trace, name і cause; `instanceof Error` працює", why: "Так." }
                ],
                answer: 3,
                explanation: ["Без stack важко знайти, звідки помилка."],
                refs: [R.error]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Помилки",
                question: "Коли виконується блок `finally`?",
                options: [
                    { text: "Завжди: і після успіху, і після помилки", why: "Так." },
                    { text: "Лише якщо була помилка", why: "Ні." },
                    { text: "Лише якщо помилки не було", why: "Ні." },
                    { text: "Ніколи, якщо є return", why: "Виконується і тоді." }
                ],
                answer: 0,
                explanation: ["Місце для прибирання."],
                refs: [R.tryCatch]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Тести",
                question: "Чому `expect(parsePrice('abc')).toThrow()` не працює як задумано?",
                options: [
                    { text: "toThrow не існує", why: "Існує." },
                    { text: "Треба toBeThrown", why: "Немає такого matcher-а." },
                    { text: "`parsePrice` викликається одразу, і помилка летить до expect; треба передати функцію: `expect(() => parsePrice('abc'))`", why: "Так." },
                    { text: "parsePrice має бути async", why: "Ні." }
                ],
                answer: 2,
                explanation: ["expect має сам викликати функцію й зловити помилку."],
                refs: [R.pwAssertions]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Node",
                question: "Що робить `\"type\": \"module\"` у package.json?",
                options: [
                    { text: "`.js`-файли пакета трактуються як ES modules", why: "Так." },
                    { text: "Вмикає TypeScript", why: "Ні." },
                    { text: "Забороняє npm-пакети", why: "Ні." },
                    { text: "Робить усі файли CommonJS", why: "Навпаки." }
                ],
                answer: 0,
                explanation: ["`.cjs` лишається CommonJS, `.mjs` — завжди ESM."],
                refs: [R.nodePackages]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Помилки",
                question: "Що поганого в порожньому `catch {}` у хелпері тесту?",
                options: [
                    { text: "Синтаксична помилка", why: "Optional catch binding дозволений." },
                    { text: "Повільно працює", why: "Ні." },
                    { text: "Нічого", why: "Ховає баги." },
                    { text: "Помилка зникає — тест може бути зеленим при справжньому збої", why: "Так." }
                ],
                answer: 3,
                explanation: ["Обробляй відоме, решту кидай далі."],
                refs: [R.tryCatch]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Помилки",
                question: "Як зберегти початкову помилку, загортаючи її в нову з контекстом?",
                options: [
                    { text: "`throw new Error('Login failed: ' + err)`", why: "Губиться stack оригіналу." },
                    { text: "`throw new Error('Login failed', { cause: err })`", why: "Так." },
                    { text: "`console.log(err); throw 'Login failed'`", why: "Рядок замість Error." },
                    { text: "`return err`", why: "Помилка зникає." }
                ],
                answer: 1,
                explanation: ["`err.cause` доступний далі по ланцюжку."],
                refs: [R.errorCause]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Node",
                scenario: "Запуск скрипта падає з «Cannot use import statement outside a module».",
                question: "Найімовірніша причина?",
                options: [
                    { text: "Файл трактується як CommonJS: немає `\"type\": \"module\"` чи розширення `.mjs`", why: "Так." },
                    { text: "Помилка в імені змінної", why: "Ні." },
                    { text: "Не встановлено браузер", why: "Ні." },
                    { text: "Неправильний тест", why: "Ні." }
                ],
                answer: 0,
                explanation: ["Узгодити формат модулів."],
                refs: [R.nodeEsm]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "TypeScript",
                question: "Який тип має `err` у `catch (err)` у strict TypeScript?",
                options: [
                    { text: "`Error`", why: "Кинути можна будь-що." },
                    { text: "`any` завжди", why: "У strict — unknown." },
                    { text: "`unknown` — звужувати через `instanceof Error`", why: "Так." },
                    { text: "`string`", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Опція `useUnknownInCatchVariables` входить у `strict`."],
                refs: [R.tsUnknownCatch]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Модулі",
                scenario: "`helpers/a.ts` імпортує з `helpers/b.ts`, а `b.ts` — з `a.ts`. Під час запуску константа з `a.ts` у `b.ts` виявляється неініціалізованою.",
                question: "Що це і як виправити?",
                options: [
                    { text: "Баг Playwright", why: "Ні." },
                    { text: "Треба додати await", why: "Ні." },
                    { text: "Треба перейти на default export", why: "Не допоможе." },
                    { text: "Циклічний імпорт — винести спільний код у третій модуль", why: "Так." }
                ],
                answer: 3,
                explanation: ["Модуль ще не виконався, коли інший його читає."],
                refs: [R.modules]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Модулі",
                question: "Що поверне `import('./heavy.js')`?",
                options: [
                    { text: "Модуль синхронно", why: "Ні." },
                    { text: "Promise з об'єктом модуля", why: "Так." },
                    { text: "Рядок з кодом", why: "Ні." },
                    { text: "undefined", why: "Ні." }
                ],
                answer: 1,
                explanation: ["Тому `await import(...)`."],
                refs: [R.dynamicImport]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Тести",
                question: "Як правильно перевірити, що async-функція відхиляється з помилкою 404?",
                options: [
                    { text: "`expect(api.get('x')).toThrow(/404/)`", why: "Promise не кидає синхронно." },
                    { text: "`expect(api.get('x')).rejects.toThrow(/404/)` без await", why: "Перевірка не дочекається." },
                    { text: "try/catch з порожнім catch", why: "Тест пройде й без помилки." },
                    { text: "`await expect(api.get('x')).rejects.toThrow(/404/)`", why: "Так." }
                ],
                answer: 3,
                explanation: ["`rejects` + `await`."],
                refs: [R.pwAssertions]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Помилки",
                question: "Яку помилку кине `JSON.parse('<html>')`?",
                options: [
                    { text: "`SyntaxError`", why: "Так." },
                    { text: "`TypeError`", why: "Ні." },
                    { text: "`RangeError`", why: "Ні." },
                    { text: "Жодної — поверне null", why: "Кине помилку." }
                ],
                answer: 0,
                explanation: ["Типова ситуація: API повернув HTML-сторінку помилки замість JSON."],
                refs: [R.error]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "Node",
                question: "Як отримати папку поточного файлу в ESM, де немає `__dirname`?",
                options: [
                    { text: "`process.cwd()`", why: "Це робоча папка процесу, не файлу." },
                    { text: "`require.resolve('.')`", why: "require немає в ESM." },
                    { text: "Неможливо", why: "Можна." },
                    { text: "`import.meta.dirname` або `path.dirname(fileURLToPath(import.meta.url))`", why: "Так." }
                ],
                answer: 3,
                explanation: ["Корисно для шляхів до тестових файлів (upload, fixtures)."],
                refs: [R.nodeEsm]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Модулі", lang: "ts",
                context: "Зроби функцію доступною для імпорту з інших файлів.",
                task: "Допиши ключове слово.",
                code: "{{blank}} function createUser(name: string) {\n  return { name };\n}",
                accept: ["export"],
                mistakes: [{ match: "^module", example: "module.exports", say: "Це CommonJS; у TypeScript і ESM пишуть export." }],
                hint: "Експорт.",
                explanation: ["Імпорт: `import { createUser } from './users'`."],
                refs: [R.exportStmt]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Модулі", lang: "ts",
                context: "Імпортуй усі експорти модуля як один об'єкт `data`.",
                task: "Допиши імпорт.",
                code: "import {{blank}} from './test-data';\n\nconst user = data.validUser;",
                accept: ["* as data"],
                hint: "Зірочка.",
                explanation: ["Namespace import."],
                refs: [R.importStmt]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Помилки", lang: "ts",
                context: "Кинь помилку, якщо API відповів не 2xx.",
                task: "Допиши ключове слово.",
                code: "if (!res.ok()) {\n  {{blank}} new Error(`GET /orders failed: ${res.status()}`);\n}",
                accept: ["throw"],
                hint: "Кинути.",
                explanation: ["Об'єкт Error, а не рядок."],
                refs: [R.error]
            },
            {
                id: "w-004", type: "write", level: "advanced", category: "Помилки", lang: "ts",
                context: "Власний клас помилки має правильне ім'я у звіті.",
                task: "Допиши рядок у конструкторі.",
                code: "class ApiError extends Error {\n  constructor(message: string, readonly status: number) {\n    super(message);\n    this.{{blank}} = 'ApiError';\n  }\n}",
                accept: ["name"],
                hint: "Ім'я помилки.",
                explanation: ["Інакше у stack буде просто «Error»."],
                refs: [R.customErrors]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Помилки", lang: "ts",
                context: "Загорни помилку з контекстом, зберігши оригінал.",
                task: "Допиши назву опції.",
                code: "try {\n  await loginViaApi();\n} catch (err) {\n  throw new Error('Login via API failed', { {{blank}}: err });\n}",
                accept: ["cause"],
                hint: "Причина.",
                explanation: ["Доступно як `error.cause`."],
                refs: [R.errorCause]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "Помилки", lang: "ts",
                context: "Перевір тип помилки в catch.",
                task: "Допиши оператор.",
                code: "try {\n  await api.createOrder(order);\n} catch (err) {\n  if (err {{blank}} ApiError && err.status === 409) {\n    console.log('already exists');\n  } else {\n    throw err;\n  }\n}",
                accept: ["instanceof"],
                hint: "instance…",
                explanation: ["Працює й для звуження типу в TypeScript."],
                refs: [R.customErrors]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Помилки", lang: "ts",
                context: "Прибирання тестових даних має виконатися і при успіху, і при помилці.",
                task: "Допиши блок.",
                code: "try {\n  await runScenario();\n} {{blank}} {\n  await deleteTestUser();\n}",
                accept: ["finally"],
                hint: "Нарешті.",
                explanation: ["У Playwright для цього частіше використовують fixtures."],
                refs: [R.tryCatch]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Тести", lang: "ts",
                context: "Перевір, що `parsePrice('abc')` кидає RangeError.",
                task: "Допиши matcher.",
                code: "expect(() => parsePrice('abc')).{{blank}}(RangeError);",
                accept: ["toThrow", "toThrowError"],
                hint: "toThrow…",
                explanation: ["Передається функція, а не результат."],
                refs: [R.pwAssertions]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Тести", lang: "ts",
                context: "Перевір, що async-запит відхиляється з 404.",
                task: "Допиши модифікатор.",
                code: "await expect(api.getOrder('missing')).{{blank}}.toThrow(/404/);",
                accept: ["rejects"],
                mistakes: [{ match: "resolves", example: "resolves", say: "resolves — для успішного результату; відхилення — rejects." }],
                hint: "Відхиляє.",
                explanation: ["Не забувай `await`."],
                refs: [R.pwAssertions]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Node", lang: "text",
                context: "Розширення файлу, що в Node завжди означає CommonJS.",
                task: "Яке?",
                accept: [".cjs", "cjs"],
                mistakes: [{ match: "mjs", example: ".mjs", say: ".mjs — завжди ESM; CommonJS — .cjs." }],
                hint: "Common…",
                explanation: ["`.mjs` — завжди ESM."],
                refs: [R.nodePackages]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Модулі", lang: "ts",
                context: "Barrel-файл `helpers/index.ts` має перенаправити експорт `createUser` з `./users`.",
                task: "Допиши ключове слово.",
                code: "{{blank}} { createUser } from './users';",
                accept: ["export"],
                hint: "Re-export.",
                explanation: ["Тоді тести імпортують з `../helpers`."],
                refs: [R.exportStmt]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Помилки", lang: "text",
                context: "Тип помилки, коли викликають щось, що не є функцією (`undefined is not a function`).",
                task: "Назва?",
                accept: ["typeerror"],
                hint: "…Error",
                explanation: ["ReferenceError — коли змінної немає взагалі."],
                refs: [R.error]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Помилки", lang: "ts",
                context: "Хелпер створення замовлення. Коли API падає з 500, тест далі йде зеленим і перевіряє `undefined`.",
                code: [
                    "export async function createOrder(request: APIRequestContext, body: object) {",
                    "  try {",
                    "    const res = await request.post('/api/orders', { data: body });",
                    "    return await res.json();",
                    "  } catch {}",
                    "}"
                ].join("\n"),
                bug: 5,
                fix: "  } catch (err) { throw new Error('POST /api/orders failed', { cause: err }); }",
                notes: { 1: "Хелпер.", 3: "Запит.", 4: "Тіло відповіді." },
                hint: "Що стається з помилкою?",
                explanation: ["Порожній catch ковтає помилку — функція повертає undefined. Кидати далі з контекстом."],
                refs: [R.tryCatch, R.errorCause]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Тести", lang: "ts",
                context: "Тест перевіряє, що `parsePrice` кидає помилку на невалідному рядку. Сам тест падає з RangeError.",
                code: [
                    "test('parsePrice rejects text', () => {",
                    "  const input = 'abc';",
                    "  expect(parsePrice(input)).toThrow(RangeError);",
                    "  expect(parsePrice('10')).toBe(10);",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  expect(() => parsePrice(input)).toThrow(RangeError);",
                notes: { 1: "Тест.", 2: "Невалідний вхід.", 4: "Валідний вхід." },
                hint: "Хто має викликати функцію?",
                explanation: ["`parsePrice(input)` виконується до expect і кидає помилку в тесті. Потрібна функція-обгортка."],
                refs: [R.pwAssertions]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Помилки", lang: "ts",
                context: "Власна помилка API. У звітах вона показується як просто «Error», а `instanceof ApiError` працює.",
                code: [
                    "export class ApiError extends Error {",
                    "  constructor(message: string, readonly status: number) {",
                    "    super(message);",
                    "    this.message = 'ApiError';",
                    "  }",
                    "}"
                ].join("\n"),
                bug: 4,
                fix: "    this.name = 'ApiError';",
                notes: { 1: "Клас помилки.", 2: "Конструктор зі статусом.", 3: "Повідомлення." },
                hint: "Що перезаписано: ім'я чи повідомлення?",
                explanation: ["Перезаписано message (і втрачено текст помилки), а name лишився «Error»."],
                refs: [R.customErrors]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "Помилки", lang: "ts",
                context: "Хелпер видаляє тестового користувача після сценарію. Падіння сценарію ніколи не потрапляють у звіт.",
                code: [
                    "export async function withTempUser(run: (id: string) => Promise<void>) {",
                    "  const id = await createUser();",
                    "  try {",
                    "    await run(id);",
                    "  } finally {",
                    "    await deleteUser(id);",
                    "    return;",
                    "  }",
                    "}"
                ].join("\n"),
                bug: 7,
                fix: "    // no return here: let errors from try propagate",
                notes: { 2: "Створення.", 4: "Сценарій.", 6: "Прибирання." },
                hint: "Що робить `return` у finally з помилкою з try?",
                explanation: ["return у finally перекриває помилку — вона зникає. Прибрати return."],
                refs: [R.tryCatch]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Помилки", lang: "ts",
                prompt: "Напиши хелпер для логіну через API з обробкою помилок.",
                code: [
                    "export async function apiLogin(request: APIRequestContext, email: string) {",
                    "  try {",
                    "    const res = await request.post('/api/login', { data: { email, password: process.env.PASSWORD } });",
                    "    return (await res.json()).token;",
                    "  } catch (e) {",
                    "    console.log('login failed');",
                    "    return '';",
                    "  }",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Помилку проковтнуто: повертається порожній токен, і тест впаде пізніше з незрозумілою причиною", real: true, why: "Кинути помилку з контекстом і `cause`." },
                    { text: "Не перевіряється статус відповіді — 401 з JSON-тілом дасть `undefined` токен", real: true, why: "`if (!res.ok()) throw new ApiError(...)`." },
                    { text: "У повідомленні немає контексту: статус, email, фрагмент тіла", real: true, why: "Додати в текст помилки." },
                    { text: "Пароль зі змінної середовища — погано", real: false, why: "Це правильний спосіб не тримати секрет у коді." }
                ],
                explanation: ["Хелпер має падати голосно й зрозуміло."],
                refs: [R.tryCatch, R.errorCause]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Модулі", lang: "ts",
                prompt: "Онови імпорти в тестовому проєкті, який перейшов на ESM (`\"type\": \"module\"`, `\"module\": \"nodenext\"`).",
                code: [
                    "const { createUser } = require('../helpers/users');",
                    "import data from '../helpers/test-data';",
                    "const fixturesDir = __dirname + '/fixtures';",
                    "export default { createUser, data, fixturesDir };"
                ].join("\n"),
                issues: [
                    { text: "`require` недоступний в ES modules", real: true, why: "`import { createUser } from '../helpers/users.js'`." },
                    { text: "Відносні імпорти без розширення `.js` у nodenext/ESM", real: true, why: "`'../helpers/test-data.js'`." },
                    { text: "`__dirname` немає в ESM", real: true, why: "`import.meta.dirname` або `fileURLToPath(import.meta.url)`." },
                    { text: "Default export заборонений в ESM", real: false, why: "Дозволений." }
                ],
                explanation: ["Змішування форматів — часта причина «нічого не запускається»."],
                refs: [R.nodeEsm]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Тести", lang: "ts",
                prompt: "Перевір, що видалення неіснуючого замовлення дає помилку.",
                code: [
                    "test('delete missing order', async ({ request }) => {",
                    "  try {",
                    "    await deleteOrder(request, 'missing-id');",
                    "  } catch (e) {",
                    "    expect(e).toBeTruthy();",
                    "  }",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Якщо помилки немає, тест проходить — expect у catch не виконується", real: true, why: "`await expect(deleteOrder(...)).rejects.toThrow(/404/)`." },
                    { text: "`toBeTruthy` не перевіряє, яка саме помилка", real: true, why: "Перевірити тип чи статус (`ApiError`, 404)." },
                    { text: "Будь-яка помилка (навіть опечатка) зарахується як очікувана", real: true, why: "Конкретизувати очікування." },
                    { text: "try/catch не працює з await", real: false, why: "Працює." }
                ],
                explanation: ["Тест, який не може впасти, нічого не перевіряє."],
                refs: [R.pwAssertions]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "TypeScript", lang: "ts",
                prompt: "Обробка помилки в утиліті повторних спроб.",
                code: [
                    "export async function retry<T>(fn: () => Promise<T>, times = 3): Promise<T> {",
                    "  for (let i = 0; i < times; i++) {",
                    "    try {",
                    "      return await fn();",
                    "    } catch (err: any) {",
                    "      console.log(err.mesage);",
                    "    }",
                    "  }",
                    "  throw 'retry failed';",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`err: any` ховає опечатку `mesage` — лог завжди `undefined`", real: true, why: "`unknown` + `err instanceof Error ? err.message : String(err)`." },
                    { text: "Кидається рядок замість Error — без stack і причини", real: true, why: "`throw new Error('retry failed', { cause: lastError })`." },
                    { text: "Повторюються всі помилки, навіть ті, де повтор не допоможе (400, TypeError)", real: true, why: "Повторювати лише тимчасові збої." },
                    { text: "`for` не можна використовувати з `await`", real: false, why: "Можна." }
                ],
                explanation: ["Retry, що губить причину, перетворює баг на «flaky»."],
                refs: [R.tsUnknownCatch, R.errorCause]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Модулі", lang: "ts",
                prompt: "Зроби один файл, звідки тести беруть усі хелпери.",
                code: [
                    "// helpers/index.ts",
                    "export * from './users';",
                    "export * from './orders';",
                    "export * from './users-v2';",
                    "export { default as config } from '../playwright.config';"
                ].join("\n"),
                issues: [
                    { text: "`users` і `users-v2`, ймовірно, експортують однакові імена — конфлікт `export *`", real: true, why: "Явні named re-exports або один модуль." },
                    { text: "Реекспорт Playwright-конфігу в хелпери тягне конфіг у кожен тест і ризикує циклічними імпортами", real: true, why: "Брати налаштування з `testInfo.project.use` чи env." },
                    { text: "`export *` не можна використовувати в TypeScript", real: false, why: "Можна." },
                    { text: "Barrel-файли заборонені в Playwright", real: false, why: "Дозволені." }
                ],
                explanation: ["Barrel зручний, але не повинен змішувати все з усім."],
                refs: [R.exportStmt, R.modules]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Помилки",
                task: "Розстав порядок виконання: `try { A; throw } catch { B } finally { C }`, після блоку — D.",
                steps: [
                    "A — код у try до помилки",
                    "B — обробка в catch",
                    "C — finally",
                    "D — код після блоку"
                ],
                hint: "try → catch → finally → далі.",
                explanation: ["Якщо catch кидає далі, D не виконається, але C — так."],
                refs: [R.tryCatch]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Помилки",
                task: "Розстав кроки створення й використання власної помилки API.",
                steps: [
                    "оголосити `class ApiError extends Error` зі статусом",
                    "викликати `super(message)` і задати `this.name`",
                    "кинути `new ApiError(...)` у хелпері при не-2xx",
                    "у тесті перевірити `rejects.toThrow(ApiError)`"
                ],
                hint: "Клас → конструктор → throw → перевірка.",
                explanation: ["Додаткові поля (status, body) допомагають у звіті."],
                refs: [R.customErrors]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Модулі",
                front: "Named vs default export.",
                back: ["Named: `export const x`, імпорт `{ x }` за ім'ям. Default: один на модуль, імпорт під будь-яким ім'ям. `* as ns` — усе як об'єкт."],
                keyPoints: ["{ x }", "один default", "* as"],
                refs: [R.exportStmt]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Модулі",
                front: "Як виконуються модулі?",
                back: ["Імпорти підіймаються, модуль виконується один раз і кешується, бінди live і read-only, strict mode, `import()` — Promise, top-level await лише в ESM."],
                keyPoints: ["один раз", "live bindings", "import()"],
                refs: [R.modules]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Node",
                front: "ESM vs CommonJS у Node.",
                back: ["CJS: require, module.exports, .cjs. ESM: import/export, \"type\": \"module\" або .mjs, розширення в шляхах, без __dirname (import.meta)."],
                keyPoints: ["type: module", ".mjs/.cjs", "import.meta"],
                refs: [R.nodeEsm]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Модулі",
                front: "Циклічні імпорти.",
                back: ["A → B → A: один модуль читає інший до його виконання — undefined чи ReferenceError. Винести спільне в третій модуль."],
                keyPoints: ["undefined", "третій модуль"],
                refs: [R.modules]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "Помилки",
                front: "Error: поля й типи.",
                back: ["name, message, stack, cause. TypeError, ReferenceError, RangeError, SyntaxError (JSON.parse). Кидати Error, а не рядки."],
                keyPoints: ["stack", "cause", "SyntaxError"],
                refs: [R.error]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Помилки",
                front: "Власний клас помилки.",
                back: ["class ApiError extends Error, super(message), this.name = 'ApiError', додаткові поля (status, body); перевірка instanceof."],
                keyPoints: ["extends Error", "this.name", "instanceof"],
                refs: [R.customErrors]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Помилки",
                front: "try / catch / finally — правила.",
                back: ["finally — завжди, для прибирання; без return у finally; не ковтати помилки; обробити відоме, решту — throw або загорнути з cause."],
                keyPoints: ["finally", "не ковтати", "rethrow"],
                refs: [R.tryCatch]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "TypeScript",
                front: "catch у TypeScript.",
                back: ["У strict err має тип unknown. Звужувати: `err instanceof Error ? err.message : String(err)`. any ховає опечатки."],
                keyPoints: ["unknown", "instanceof Error", "не any"],
                refs: [R.tsUnknownCatch]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Тести",
                front: "Перевірка помилок у тестах.",
                back: ["Sync: `expect(() => fn()).toThrow(Type | 'msg' | /re/)`. Async: `await expect(promise).rejects.toThrow(...)`. Конкретизувати очікувану помилку."],
                keyPoints: ["() =>", "rejects", "await", "конкретна помилка"],
                refs: [R.pwAssertions]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Помилки",
                front: "Хороша помилка в хелпері.",
                back: ["Тип (ApiError), метод і URL, статус, фрагмент тіла, cause. Її видно у звіті — не треба відкривати trace, щоб зрозуміти причину."],
                keyPoints: ["контекст", "статус", "cause"],
                refs: [R.errorCause]
            }
        ]
    });
})();
