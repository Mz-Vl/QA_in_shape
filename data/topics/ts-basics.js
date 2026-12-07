/**
 * Topic: TypeScript basics for test code — annotations and inference, type vs interface, optional
 * and nullable values, union and literal types, narrowing (typeof, in, discriminated unions),
 * any vs unknown, assertions (`as`, `!`) and the nullable values Playwright APIs return.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const TS = "https://www.typescriptlang.org/docs/handbook";
    const R = {
        everyday: { title: "TypeScript Handbook: Everyday Types", url: `${TS}/2/everyday-types.html` },
        narrowing: { title: "TypeScript Handbook: Narrowing", url: `${TS}/2/narrowing.html` },
        objects: { title: "TypeScript Handbook: Object Types", url: `${TS}/2/objects.html` },
        functions: { title: "TypeScript Handbook: More on Functions", url: `${TS}/2/functions.html` },
        unknown: { title: "TypeScript 3.0: the unknown type", url: `${TS}/release-notes/typescript-3-0.html#new-unknown-top-type` },
        pwTs: { title: "Playwright: TypeScript", url: "https://playwright.dev/docs/test-typescript" },
        textContent: { title: "Playwright: locator.textContent()", url: "https://playwright.dev/docs/api/class-locator#locator-text-content" },
        nullish: { title: "MDN: Nullish coalescing operator (??)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing" }
    };

    QS.registerTopic({
        id: "ts-basics",
        sources: [R.everyday, R.narrowing, R.objects, R.pwTs],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "TypeScript — як перевірка орфографії в редакторі: підкреслює помилку, поки ти пишеш, а не коли лист уже відправлено. Типи описують «форму» даних, і редактор ловить опечатки та поля, яких не існує.",
            qa: "опечатку в назві поля чи забутий параметр видно одразу в IDE, а не після десятихвилинного прогону в CI."
        },
        intro: [
            {
                title: "Навіщо TypeScript у тестах",
                blocks: [
                    "TypeScript — це JavaScript з **типами**, які перевіряються до запуску. У тестах він ловить помилки, яких інакше не помітиш до червоного прогону: опечатку в імені поля, `null` замість рядка, пропущений `await`, неправильний аргумент Page Object.",
                    { list: [
                        "**анотація** — тип пишеш сам: `let email: string`;",
                        "**виведення** (inference) — тип визначається зі значення: `let count = 0` → `number`; анотувати очевидне не потрібно;",
                        "типи **зникають під час виконання**: це перевірка коду, а не даних, що прийшли з API;",
                        "автодоповнення в редакторі — теж заслуга типів: `page.` показує всі методи."
                    ] },
                    { code: "let count = 0;      // inferred as number\ncount = '1';        // error: string is not assignable to number\n\nfunction login(email: string, password: string): Promise<void> { /* ... */ }" }
                ]
            },
            {
                title: "Об'єкти: type та interface",
                blocks: [
                    { list: [
                        "`interface User { ... }` і `type User = { ... }` — обидва описують форму об'єкта;",
                        "`interface` можна розширювати (`extends`) і доповнювати повторним оголошенням;",
                        "`type` вміє більше: union, literal, кортежі, комбінації типів;",
                        "**необов'язкове** поле — `nickname?: string` (тип `string | undefined`);",
                        "`readonly id: number` — поле не можна перезаписати;",
                        "масиви — `User[]` або `Array<User>`; кортеж — `[string, number]`."
                    ] },
                    { code: "interface User {\n  readonly id: number;\n  email: string;\n  role: Role;\n  nickname?: string;\n}\n\ntype Role = 'admin' | 'editor' | 'viewer';" }
                ]
            },
            {
                title: "Union і literal types",
                blocks: [
                    { simple: "Literal union — як меню з фіксованим списком: `'small' | 'medium' | 'large'`. Замовити `'huge'` не вийде — офіціант (компілятор) одразу скаже, що такого немає." },
                    { list: [
                        "**union** `A | B` — значення одного з типів: `string | number`;",
                        "**literal type** — конкретне значення як тип: `'chromium' | 'firefox' | 'webkit'`; рядок `'chrome'` уже не підійде;",
                        "з union можна викликати лише те, що є в **усіх** варіантах, — інакше спершу звузити тип;",
                        "`as const` фіксує значення як literal і робить масив чи об'єкт readonly."
                    ] },
                    { code: "type Browser = 'chromium' | 'firefox' | 'webkit';\nconst roles = ['admin', 'user'] as const;   // readonly ['admin', 'user']\ntype AppRole = typeof roles[number];          // 'admin' | 'user'" }
                ]
            },
            {
                title: "Звуження типу (narrowing)",
                blocks: [
                    { simple: "Narrowing — як вахтер, що спершу питає: «співробітник чи гість?» Після відповіді він знає, куди можна пустити. Після `if (typeof x === 'string')` TypeScript теж знає, що `x` — рядок." },
                    "TypeScript стежить за перевірками в коді й **звужує** тип усередині гілки:",
                    { list: [
                        "`typeof value === 'string'` — для примітивів;",
                        "`'error' in res` — чи є властивість;",
                        "`value !== null`, `if (value)` — прибрати `null` і `undefined`;",
                        "`instanceof Error` — для класів;",
                        "**discriminated union** — спільне поле-«мітка» (`ok`, `type`, `status`), за яким TypeScript розрізняє варіанти."
                    ] },
                    { code: "type Result =\n  | { ok: true; data: User }\n  | { ok: false; error: string };\n\nfunction show(res: Result) {\n  if (res.ok) return res.data.email;   // here res is { ok: true; data: User }\n  return res.error;                    // here res is { ok: false; error: string }\n}" }
                ]
            },
            {
                title: "any, unknown, as і !",
                blocks: [
                    { simple: "`as` — як сказати охоронцю «повір, я свій» без перепустки. Компілятор повірить, але якщо ти помилився, падіння станеться вже під час виконання." },
                    { list: [
                        "**`any`** вимикає перевірку: з ним можна все, і помилки знову ловляться лише в рантаймі;",
                        "**`unknown`** — «щось невідоме»: використати можна лише після звуження; безпечний тип для `JSON.parse` чи зовнішніх даних;",
                        "**`as User`** — твердження «повір мені»: нічого не перетворює й не перевіряє під час виконання;",
                        "**`value!`** (non-null assertion) — «тут точно не null»: якщо помилився — падіння з `Cannot read properties of null` далеко від причини;",
                        "краще: перевірка, `??` (значення за замовчуванням), `?.` (optional chaining) чи явна помилка з поясненням."
                    ] },
                    { code: "const raw: unknown = JSON.parse(text);\nif (typeof raw === 'object' && raw !== null && 'email' in raw) { /* narrowed */ }\n\nconst name = user?.nickname ?? 'anonymous';" }
                ]
            },
            {
                title: "TypeScript і API Playwright",
                blocks: [
                    { list: [
                        "`locator.textContent()` повертає `Promise<string | null>`, `getAttribute()` — теж `string | null`;",
                        "асинхронна функція завжди повертає `Promise<T>`: `async function getToken(): Promise<string>`;",
                        "типи Playwright імпортуються з `@playwright/test`: `Page`, `Locator`, `APIRequestContext`, `APIResponse`;",
                        "для перевірок тексту зазвичай краще web-first assertion, ніж читати текст і боротися з `null`."
                    ] },
                    { code: "import { type Page, type Locator, expect } from '@playwright/test';\n\nconst text = (await page.getByTestId('total').textContent()) ?? '';\nawait expect(page.getByTestId('total')).toHaveText('$10');   // usually better" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Виведення типів",
                question: "Що станеться з цим кодом?",
                snippet: "let count = 0;\ncount = '1';",
                snippetLang: "ts",
                options: [
                    { text: "Помилка компіляції: тип `count` виведено як `number`", why: "Так: тип визначився з першого значення." },
                    { text: "Нічого: тип `any`, бо його не вказано", why: "Без анотації тип виводиться зі значення, а не стає `any`." },
                    { text: "Рядок автоматично перетвориться на число", why: "TypeScript нічого не перетворює." },
                    { text: "Помилка під час виконання", why: "Помилку видасть компілятор, до запуску." }
                ],
                answer: 0,
                explanation: ["Анотувати очевидне не треба: виведення працює і так."],
                refs: [R.everyday]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "type та interface",
                question: "Чим відрізняються `type` та `interface`?",
                options: [
                    { text: "`interface` — для класів, `type` — для об'єктів", why: "Обидва описують об'єкти; класи можуть реалізовувати обидва." },
                    { text: "`type` перевіряється лише в рантаймі", why: "Усі типи перевіряються під час компіляції й зникають у рантаймі." },
                    { text: "Обидва описують форму об'єкта; `interface` розширюється й доповнюється, `type` додатково вміє union, literal і кортежі", why: "Так: для об'єктів — справа смаку команди." },
                    { text: "Нічим", why: "Різниця є: union можна описати лише через `type`." }
                ],
                answer: 2,
                explanation: [{ code: "interface Admin extends User { permissions: string[] }\ntype Id = string | number;   // only with type" }],
                refs: [R.objects]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Union",
                question: "Значення має тип `string | number`. Що можна викликати без звуження?",
                options: [
                    { text: "Будь-які методи рядка", why: "Якщо це число — методів рядка немає." },
                    { text: "Лише те, що є в обох типах (наприклад, `toString()`)", why: "Так: решта — після перевірки `typeof`." },
                    { text: "Будь-які методи числа", why: "Так само: це може бути рядок." },
                    { text: "Нічого", why: "Спільні члени доступні." }
                ],
                answer: 1,
                explanation: [{ code: "function format(v: string | number) {\n  return typeof v === 'number' ? v.toFixed(2) : v.trim();\n}" }],
                refs: [R.everyday, R.narrowing]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "Literal types",
                scenario: "`type Browser = 'chromium' | 'firefox' | 'webkit';` Функція приймає `browser: Browser`, а її викликають з `'chrome'`.",
                question: "Що буде?",
                options: [
                    { text: "Запуститься Chromium", why: "TypeScript нічого не зіставляє за схожістю." },
                    { text: "Нічого: рядок є рядок", why: "Literal type обмежує конкретними значеннями." },
                    { text: "Помилка в рантаймі", why: "Помилку видасть компілятор." },
                    { text: "Помилка компіляції: `'chrome'` не входить до union", why: "Так: опечатка ловиться до запуску." }
                ],
                answer: 3,
                explanation: ["Literal union — простий спосіб захистити тест-дані від опечаток: ролі, статуси, середовища."],
                refs: [R.everyday]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "Narrowing",
                question: "Як звузити `string | number` до `string`?",
                options: [
                    { text: "`value as string`", why: "Це твердження без перевірки — не звуження." },
                    { text: "`value instanceof String`", why: "Примітивний рядок не є екземпляром `String`." },
                    { text: "`if (typeof value === 'string') { ... }`", why: "Так: усередині гілки тип — `string`." },
                    { text: "`value!`", why: "`!` прибирає лише `null` і `undefined`." }
                ],
                answer: 2,
                explanation: ["`typeof` — для примітивів, `in` — для властивостей, `instanceof` — для класів."],
                refs: [R.narrowing]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Discriminated union",
                question: "Навіщо поле `ok` у `{ ok: true; data: User } | { ok: false; error: string }`?",
                options: [
                    { text: "Це «мітка»: після `if (res.ok)` TypeScript знає, що є `data`, а в іншій гілці — `error`", why: "Так: це discriminated union." },
                    { text: "Лише для читабельності", why: "TypeScript використовує його для звуження." },
                    { text: "Щоб тип був сумісний з JSON", why: "Не пов'язано." },
                    { text: "Без нього код не скомпілюється", why: "Скомпілюється, але звузити тип буде складніше." }
                ],
                answer: 0,
                explanation: ["Мітка може бути будь-яким literal-полем: `type: 'success' | 'error'`, `status: 200 | 404`."],
                refs: [R.narrowing]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "any та unknown",
                question: "Чим `unknown` безпечніший за `any`?",
                options: [
                    { text: "Нічим, це синоніми", why: "Поведінка протилежна." },
                    { text: "`unknown` перевіряється під час виконання", why: "Жоден тип не перевіряється в рантаймі." },
                    { text: "`unknown` швидший", why: "Типи не впливають на швидкість." },
                    { text: "З `unknown` нічого не можна зробити без звуження, а `any` дозволяє все й вимикає перевірку", why: "Так: `unknown` змушує перевірити дані." }
                ],
                answer: 3,
                explanation: ["Для зовнішніх даних (`JSON.parse`, відповідь API) — `unknown` і перевірка або схема."],
                refs: [R.unknown]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Non-null assertion",
                question: "Чим небезпечний `user!.email`?",
                options: [
                    { text: "Нічим: `!` перевіряє, що `user` не null", why: "`!` нічого не перевіряє: лише каже компілятору мовчати." },
                    { text: "Якщо `user` усе ж `undefined`, тест впаде з `Cannot read properties of undefined` — далеко від справжньої причини", why: "Так: краще явна перевірка з зрозумілим повідомленням." },
                    { text: "`!` перетворює значення на boolean", why: "Це інший `!` — логічне заперечення перед виразом." },
                    { text: "Код не скомпілюється", why: "Скомпілюється — у цьому й небезпека." }
                ],
                answer: 1,
                explanation: [{ code: "const user = users.find(u => u.role === 'admin');\nif (!user) throw new Error('No admin in test data');\nawait page.getByLabel('Email').fill(user.email);   // narrowed, no !" }],
                refs: [R.everyday]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: "Необов'язкові поля",
                question: "Який тип має `user.nickname`, якщо в інтерфейсі `nickname?: string`?",
                options: [
                    { text: "`string | undefined`", why: "Так: поле може бути відсутнім." },
                    { text: "`string`", why: "`?` додає `undefined`." },
                    { text: "`string | null`", why: "`null` треба вказати явно." },
                    { text: "`any`", why: "Тип відомий." }
                ],
                answer: 0,
                explanation: ["Безпечне читання: `user.nickname ?? 'anonymous'`."],
                refs: [R.objects]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "Type assertion",
                question: "Що робить `const user = body as User;`?",
                options: [
                    { text: "Перевіряє, що `body` відповідає `User`", why: "Нічого не перевіряє." },
                    { text: "Перетворює об'єкт до форми `User`", why: "Нічого не перетворює." },
                    { text: "Лише каже компілятору вважати `body` типом `User`; у рантаймі нічого не відбувається", why: "Так: якщо API повернув інше — помилка вилізе пізніше." },
                    { text: "Створює копію об'єкта", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Щоб перевірити дані, потрібна перевірка в коді або схема (наприклад, zod)."],
                refs: [R.everyday]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Async",
                question: "Чому `async function getToken(): string { ... }` — помилка?",
                options: [
                    { text: "Асинхронні функції не можуть мати тип", why: "Можуть." },
                    { text: "Треба `: void`", why: "Функція щось повертає." },
                    { text: "Рядки не можна повертати з async-функцій", why: "Можна — загорнуті в Promise." },
                    { text: "Async-функція завжди повертає Promise — тип має бути `Promise<string>`", why: "Так." }
                ],
                answer: 3,
                explanation: ["Ще й підказка: якщо забув `await`, TypeScript покаже, що маєш `Promise<string>`, а не `string`."],
                refs: [R.functions]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "as const",
                question: "Що дає `as const` у `const roles = ['admin', 'user'] as const;`?",
                options: [
                    { text: "Нічого: `const` уже робить масив незмінним", why: "`const` забороняє перепризначити змінну, але не змінювати масив." },
                    { text: "Тип `readonly ['admin', 'user']` — literal-значення й незмінність", why: "Так: з нього можна отримати union `'admin' | 'user'`." },
                    { text: "Масив копіюється", why: "Ні." },
                    { text: "Тип `string[]`", why: "Це тип без `as const`." }
                ],
                answer: 1,
                explanation: [{ code: "type Role = typeof roles[number];   // 'admin' | 'user'" }],
                refs: [R.everyday]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Масиви",
                question: "Чим `[string, number]` відрізняється від `(string | number)[]`?",
                options: [
                    { text: "Перше — кортеж: рівно два елементи, рядок і число в цьому порядку; друге — масив будь-якої довжини з обох типів", why: "Так." },
                    { text: "Нічим", why: "Кортеж фіксує довжину й позиції." },
                    { text: "Перше — синтаксична помилка", why: "Це валідний тип кортежу." },
                    { text: "Друге може містити лише рядки", why: "І числа теж." }
                ],
                answer: 0,
                explanation: ["Кортежі зручні для пар: `[email, password]`, `[status, body]`."],
                refs: [R.objects]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Playwright",
                question: "Чому `(await locator.textContent()).trim()` дає помилку компіляції?",
                options: [
                    { text: "`trim` не існує", why: "Існує на рядках." },
                    { text: "Бракує `await`", why: "`await` є." },
                    { text: "Треба `innerText`", why: "Не про це помилка." },
                    { text: "`textContent()` повертає `string | null`, а в `null` немає `trim`", why: "Так: потрібна обробка `null` — `?? ''` чи web-first assertion." }
                ],
                answer: 3,
                explanation: ["TypeScript нагадує про випадок, який у JS вилетів би лише в рантаймі."],
                refs: [R.textContent]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Анотації", lang: "ts",
                context: "Параметр — email користувача.",
                task: "Допиши тип.",
                code: "function login(email: {{blank}}) {}",
                accept: ["string"],
                hint: "Текст.",
                explanation: ["Параметри функцій анотують завжди: їх тип не виводиться з виклику."],
                refs: [R.everyday]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "type та interface", lang: "ts",
                context: "Опиши форму об'єкта користувача.",
                task: "Допиши ключове слово (не `type`).",
                code: "{{blank}} User { id: number; email: string }",
                accept: ["interface"],
                hint: "Інтерфейс.",
                explanation: ["`interface` можна розширювати через `extends`."],
                refs: [R.objects]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Необов'язкові поля", lang: "ts",
                context: "Нікнейм у користувача може бути відсутнім.",
                task: "Допиши.",
                code: "interface User { id: number; nickname{{blank}} string }",
                accept: ["?:"],
                hint: "Знак питання.",
                explanation: ["`nickname?: string` — тип `string | undefined`."],
                refs: [R.objects]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Union", lang: "ts",
                context: "Браузер — одне з трьох значень.",
                task: "Допиши оператор.",
                code: "type Browser = 'chromium' {{blank}} 'firefox' | 'webkit';",
                accept: ["|"],
                hint: "Або.",
                explanation: ["Union literal-типів — захист від опечаток."],
                refs: [R.everyday]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Narrowing", lang: "ts",
                context: "Звузь тип до рядка.",
                task: "Допиши оператор.",
                code: "function show(value: string | number) {\n  if ({{blank}} value === 'string') return value.trim();\n  return value.toFixed(2);\n}",
                accept: ["typeof"],
                hint: "Тип значення.",
                explanation: ["У гілці `value` — `string`, після неї — `number`."],
                refs: [R.narrowing]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "any та unknown", lang: "ts",
                context: "Безпечний тип для результату `JSON.parse`: використати можна лише після перевірки.",
                task: "Допиши тип.",
                code: "function parse(raw: string): {{blank}} {\n  return JSON.parse(raw);\n}",
                accept: ["unknown"],
                mistakes: [{ match: "^any$", example: "any", say: "`any` вимикає перевірку. Потрібен тип, що змушує звузити значення." }],
                hint: "Невідомий.",
                explanation: ["`unknown` — безпечна альтернатива `any`."],
                refs: [R.unknown]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Async", lang: "ts",
                context: "Функція асинхронно повертає токен-рядок.",
                task: "Допиши тип результату.",
                code: "async function getToken(): {{blank}} {\n  return 'token';\n}",
                accept: ["Promise<string>"],
                mistakes: [{ match: "^string$", example: "string", say: "Async-функція повертає Promise." }],
                hint: "Promise<…>.",
                explanation: ["Async-функція завжди повертає `Promise<T>`."],
                refs: [R.functions]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Масиви", lang: "ts",
                context: "Порожній масив користувачів.",
                task: "Допиши тип.",
                code: "const users: {{blank}} = [];",
                accept: ["User[]", "Array<User>"],
                hint: "Масив User.",
                explanation: ["Без анотації порожній масив отримав би неточний тип."],
                refs: [R.everyday]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "type та interface", lang: "ts",
                context: "Псевдонім для union статусів.",
                task: "Допиши ключове слово.",
                code: "{{blank}} Status = 'active' | 'blocked';",
                accept: ["type"],
                hint: "Не interface: це union.",
                explanation: ["Union можна описати лише через `type`."],
                refs: [R.everyday]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "as const", lang: "ts",
                context: "Зафіксуй значення як literal-типи й зроби масив readonly.",
                task: "Допиши.",
                code: "const roles = ['admin', 'user'] {{blank}};",
                accept: ["as const"],
                hint: "as …",
                explanation: ["Тип — `readonly ['admin', 'user']`."],
                refs: [R.everyday]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "null", lang: "ts",
                context: "`textContent()` може повернути `null`. Підстав порожній рядок.",
                task: "Допиши оператор.",
                code: "const text = (await page.getByTestId('total').textContent()) {{blank}} '';",
                accept: ["??", "||"],
                hint: "Nullish coalescing.",
                explanation: ["`??` підставляє значення лише для `null` і `undefined`; `||` — ще й для `''`, `0`, `false`. Тут обидва дають той самий результат."],
                refs: [R.nullish, R.textContent]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Narrowing", lang: "ts",
                context: "Перевір, чи є у відповіді властивість `error`.",
                task: "Допиши оператор.",
                code: "function hasError(res: { error: string } | { data: string }) {\n  return 'error' {{blank}} res;\n}",
                accept: ["in"],
                hint: "Дві літери.",
                explanation: ["`'error' in res` звужує тип до варіанта з `error`."],
                refs: [R.narrowing]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "null", lang: "ts",
                context: "TypeScript підкреслює рядок: «Type 'string | null' is not assignable to type 'number'».",
                code: [
                    "test('cart shows one item', async ({ page }) => {",
                    "  await page.goto('/cart');",
                    "  const count: number = await page.getByTestId('count').textContent();",
                    "  expect(count).toBe(1);",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  const count = Number(await page.getByTestId('count').textContent());",
                notes: { 2: "Відносний шлях з `baseURL` — добре.", 4: "Порівняння з числом — правильно, якщо `count` — число." },
                hint: "Що повертає `textContent()`?",
                explanation: ["`textContent()` повертає `string | null`. Перетворити явно — або перевірити web-first assertion `toHaveText('1')`."],
                refs: [R.textContent]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Literal types", lang: "ts",
                context: "Компілятор не пропускає тестові дані.",
                code: [
                    "type Role = 'admin' | 'editor' | 'viewer';",
                    "interface User {",
                    "  email: string;",
                    "  role: Role;",
                    "}",
                    "const admin: User = { email: 'admin@example.com', role: 'Admin' };"
                ].join("\n"),
                bug: 6,
                fix: "const admin: User = { email: 'admin@example.com', role: 'admin' };",
                notes: { 1: "Union ролей — захист від опечаток.", 4: "Поле з типом Role — правильно." },
                hint: "Регістр має значення.",
                explanation: ["`'Admin'` не входить до union — TypeScript зловив опечатку до запуску."],
                refs: [R.everyday]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Discriminated union", lang: "ts",
                context: "TypeScript: «Property 'data' does not exist on type '{ ok: false; error: string }'».",
                code: [
                    "type Result = { ok: true; data: string } | { ok: false; error: string };",
                    "function message(res: Result): string {",
                    "  if (res.ok) {",
                    "    return res.data;",
                    "  }",
                    "  return res.data;",
                    "}"
                ].join("\n"),
                bug: 6,
                fix: "  return res.error;",
                notes: { 1: "Discriminated union з міткою `ok`.", 3: "Перевірка мітки звужує тип.", 4: "Тут `res` має `data`." },
                hint: "Який варіант лишився після `if`?",
                explanation: ["Після гілки `ok: true` лишився лише варіант з `error`."],
                refs: [R.narrowing]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "any", lang: "ts",
                context: "Тест перевіряє поле з опечаткою, а TypeScript мовчить. Який рядок це дозволив?",
                code: [
                    "test('returns the user', async ({ request }) => {",
                    "  const res = await request.get('/api/users/1');",
                    "  const body: any = await res.json();",
                    "  expect(body.emial).toBe('ann@example.com');",
                    "});"
                ].join("\n"),
                bug: 3,
                fix: "  const body: User = await res.json();",
                notes: { 2: "Запит через `request` — добре.", 4: "Опечатка — наслідок; причина в тому, що її ніхто не перевірив." },
                hint: "Який тип вимикає перевірку?",
                explanation: ["З `any` TypeScript дозволяє будь-яке поле. З типом `User` опечатку `emial` підкреслить редактор."],
                refs: [R.everyday]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "any", lang: "ts",
                prompt: "Напиши хелпер для створення користувача через API.",
                code: [
                    "const user: any = { email: 'ann@example.com', role: 'admin' };",
                    "function createUser(request: any, data: any): any {",
                    "  return request.post('/api/users', { data });",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`any` скрізь — TypeScript нічого не перевіряє", real: true, why: "Потрібні `APIRequestContext`, інтерфейс для даних і тип результату." },
                    { text: "Роль — довільний рядок замість union `'admin' | 'editor' | 'viewer'`", real: true, why: "Опечатка в ролі пройде непоміченою." },
                    { text: "Тип результату `any` приховує, що повертається Promise", real: true, why: "Правильно — `Promise<APIResponse>`, тоді пропущений `await` буде помітно." },
                    { text: "Інтерфейси мають бути в окремому файлі, інакше не компілюється", real: false, why: "Можна оголошувати будь-де; окремий файл — питання організації." }
                ],
                explanation: [{ code: "async function createUser(request: APIRequestContext, data: NewUser): Promise<APIResponse> {\n  return request.post('/api/users', { data });\n}" }],
                refs: [R.everyday, R.pwTs]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Narrowing", lang: "ts",
                prompt: "Напиши функцію, що дістає повідомлення з відповіді API (успіх або помилка).",
                code: [
                    "function getMessage(res: SuccessResponse | ErrorResponse): string {",
                    "  if (typeof res === 'object') {",
                    "    return (res as SuccessResponse).data.message;",
                    "  }",
                    "  return 'unknown';",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`typeof res === 'object'` правдиве для обох варіантів — нічого не звужує", real: true, why: "Потрібна мітка (`res.ok`) чи `'data' in res`." },
                    { text: "`as SuccessResponse` ховає помилку: для ErrorResponse буде падіння на `.data`", real: true, why: "Твердження не перевіряє дані." },
                    { text: "Гілка `'unknown'` недосяжна, а повідомлення помилки ніколи не повертається", real: true, why: "Для ErrorResponse треба повернути її `error`." },
                    { text: "`typeof` не можна використовувати в TypeScript", real: false, why: "Можна — це основний спосіб звуження примітивів." }
                ],
                explanation: [{ code: "if ('data' in res) return res.data.message;\nreturn res.error;" }],
                refs: [R.narrowing]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "Page Object", lang: "ts",
                prompt: "Створи Page Object кошика на TypeScript.",
                code: [
                    "export class CartPage {",
                    "  page;",
                    "  constructor(page) {",
                    "    this.page = page;",
                    "  }",
                    "  async getTotal() {",
                    "    return this.page.getByTestId('total').textContent();",
                    "  }",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`page` без типу — неявний `any`; зі `strict` це помилка, і автодоповнення не працює", real: true, why: "`constructor(readonly page: Page) {}`." },
                    { text: "`getTotal` повертає `string | null`, а тести, найімовірніше, порівнюватимуть з числом", real: true, why: "Повертати локатор для web-first assertion або явно перетворювати й обробляти `null`." },
                    { text: "Поля класу в TypeScript мають бути `private`", real: false, why: "Модифікатор — вибір, а не вимога." },
                    { text: "Класи не можна експортувати", real: false, why: "Можна." }
                ],
                explanation: [{ code: "export class CartPage {\n  readonly total: Locator;\n  constructor(readonly page: Page) {\n    this.total = page.getByTestId('total');\n  }\n}" }],
                refs: [R.pwTs, R.textContent]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Типи відповіді", lang: "ts",
                prompt: "Опиши тип відповіді `/api/orders/:id` і використай його в тесті.",
                code: [
                    "interface Order {",
                    "  id: number;",
                    "  total: number;",
                    "  items: object[];",
                    "  createdAt: Date;",
                    "}",
                    "const order: Order = await res.json();"
                ].join("\n"),
                issues: [
                    { text: "`createdAt: Date` — у JSON дата приходить рядком", real: true, why: "Тип має бути `string`; `Date` — лише після явного `new Date(...)`." },
                    { text: "`object[]` втрачає форму позицій замовлення", real: true, why: "Окремий інтерфейс `OrderItem`." },
                    { text: "Анотація не перевіряє, що API справді повернув таку форму", real: true, why: "Типи зникають у рантаймі; перевіряти — схемою або перевірками в тесті." },
                    { text: "Інтерфейс не може містити масиви", real: false, why: "Може." }
                ],
                explanation: ["Тип відповіді — це очікування, а не перевірка. Контракт перевіряють окремо."],
                refs: [R.objects]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Хелпери", lang: "ts",
                prompt: "Напиши хелпери для API-тестів.",
                code: [
                    "function expectStatus(res: APIResponse, status: number) {",
                    "  expect(res.status() == status).toBeTruthy();",
                    "}",
                    "const ids = users.map(u => u.id) as string[];",
                    "let token;"
                ].join("\n"),
                issues: [
                    { text: "`toBeTruthy` на порівнянні дає повідомлення «expected true» без фактичного статусу", real: true, why: "`expect(res.status()).toBe(status)` покаже обидва значення." },
                    { text: "`as string[]` примусово міняє тип, хоча id — числа", real: true, why: "Твердження ховає розбіжність; якщо треба рядки — `map(u => String(u.id))`." },
                    { text: "`let token;` без типу — неявний `any`", real: true, why: "`let token: string | undefined;`." },
                    { text: "Типу `APIResponse` немає в Playwright", real: false, why: "Є: імпортується з `@playwright/test`." }
                ],
                explanation: ["Хелпер-перевірка має давати зрозуміле повідомлення про падіння."],
                refs: [R.pwTs, R.everyday]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Міграція",
                task: "Розстав кроки переходу тестів з JS на TS.",
                steps: [
                    "перейменувати файли `.js` на `.ts`",
                    "запустити `npx tsc --noEmit` і подивитися помилки",
                    "виправити помилки й описати типи тестових даних і відповідей",
                    "увімкнути `strict` і прибрати решту `any`",
                    "додати перевірку типів на CI"
                ],
                hint: "Перейменувати → подивитися → виправити → посилити → закріпити.",
                explanation: ["Поступово: спершу код компілюється, потім посилюємо перевірки."],
                refs: [R.pwTs]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "any та unknown",
                task: "Розстав способи типізувати відповідь API від найменш до найбільш безпечного.",
                steps: [
                    "`any` — перевірка вимкнена",
                    "`as User` — компілятор вірить на слово",
                    "`unknown` і ручні перевірки полів",
                    "валідація схемою, з якої виводиться тип"
                ],
                hint: "Від «вимкнути» до «перевірити в рантаймі».",
                explanation: ["Лише останні два способи справді перевіряють дані, що прийшли з мережі."],
                refs: [R.unknown]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Основи",
                front: "Навіщо TypeScript у тестах?",
                back: ["Ловить до запуску опечатки в полях, `null` замість значення, неправильні аргументи й пропущений `await`; дає автодоповнення. Типи зникають у рантаймі — дані з API не перевіряють."],
                keyPoints: ["помилки до запуску", "автодоповнення", "зникають у рантаймі"],
                refs: [R.everyday]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "type та interface",
                front: "`type` vs `interface`.",
                back: ["Обидва описують об'єкти. `interface` розширюється (`extends`) і доповнюється. `type` — ще union, literal, кортежі."],
                keyPoints: ["обидва — об'єкти", "interface extends", "type — union"],
                refs: [R.objects]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Union",
                front: "Union і literal types.",
                back: ["`A | B` — одне з двох. Literal — конкретне значення як тип: `'admin' | 'viewer'`. Без звуження доступне лише спільне для всіх варіантів."],
                keyPoints: ["A | B", "literal", "спільне без звуження"],
                refs: [R.everyday]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "Narrowing",
                front: "Способи звуження типу.",
                back: ["`typeof` (примітиви), `in` (властивість), `instanceof` (класи), перевірка на `null`, мітка discriminated union (`if (res.ok)`)."],
                keyPoints: ["typeof", "in", "instanceof", "мітка"],
                refs: [R.narrowing]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Discriminated union",
                front: "Що таке discriminated union?",
                back: ["Union об'єктів зі спільним literal-полем (`ok`, `type`, `status`). Перевірка цього поля звужує тип до конкретного варіанта."],
                keyPoints: ["спільне literal-поле", "звуження за міткою"],
                refs: [R.narrowing]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "any та unknown",
                front: "`any` vs `unknown`.",
                back: ["`any` вимикає перевірку. `unknown` дозволяє використати значення лише після звуження — безпечний тип для зовнішніх даних."],
                keyPoints: ["any вимикає", "unknown — після звуження", "зовнішні дані"],
                refs: [R.unknown]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Assertions",
                front: "`as` і `!` — у чому ризик?",
                back: ["Обидва лише змушують компілятор мовчати й нічого не перевіряють у рантаймі. Краще перевірка, `??`, `?.` чи явна помилка з поясненням."],
                keyPoints: ["нічого не перевіряють", "краще перевірка", "?? і ?."],
                refs: [R.everyday]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "null",
                front: "`?`, `?.` і `??`.",
                back: ["`nickname?: string` — необов'язкове поле (`string | undefined`). `user?.email` — не падати, якщо `user` порожній. `value ?? 'default'` — значення за замовчуванням для `null`/`undefined`."],
                keyPoints: ["? — необов'язкове", "?. — безпечний доступ", "?? — за замовчуванням"],
                refs: [R.objects, R.nullish]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Async",
                front: "Тип async-функції.",
                back: ["Завжди `Promise<T>`: `async function getToken(): Promise<string>`. Пропущений `await` видно: замість `string` маєш `Promise<string>`."],
                keyPoints: ["Promise<T>", "пропущений await видно"],
                refs: [R.functions]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Playwright",
                front: "Що з типами в API Playwright варто пам'ятати?",
                back: ["`textContent()` і `getAttribute()` повертають `string | null`. Типи `Page`, `Locator`, `APIRequestContext`, `APIResponse` — з `@playwright/test`. Для тексту краще web-first assertion."],
                keyPoints: ["string | null", "типи з @playwright/test", "web-first assertion"],
                refs: [R.textContent, R.pwTs]
            }
        ]
    });
})();
