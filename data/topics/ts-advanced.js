/**
 * Topic: TypeScript beyond the basics for test code — generics and constraints, keyof/typeof,
 * utility types for test data (Partial, Pick, Omit, Record, ReturnType, Awaited), type guards and
 * assertion functions, satisfies, runtime validation vs compile-time types, and tsconfig plus type
 * checking around Playwright (which transpiles tests without checking types).
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const TS = "https://www.typescriptlang.org/docs/handbook";
    const R = {
        generics: { title: "TypeScript Handbook: Generics", url: `${TS}/2/generics.html` },
        utility: { title: "TypeScript Handbook: Utility Types", url: `${TS}/utility-types.html` },
        keyof: { title: "TypeScript Handbook: Keyof Type Operator", url: `${TS}/2/keyof-types.html` },
        typeofTypes: { title: "TypeScript Handbook: Typeof Type Operator", url: `${TS}/2/typeof-types.html` },
        predicates: { title: "TypeScript Handbook: Using type predicates", url: `${TS}/2/narrowing.html#using-type-predicates` },
        asserts: { title: "TypeScript 3.7: Assertion Functions", url: `${TS}/release-notes/typescript-3-7.html#assertion-functions` },
        satisfies: { title: "TypeScript 4.9: The satisfies Operator", url: `${TS}/release-notes/typescript-4-9.html#the-satisfies-operator` },
        strict: { title: "TSConfig Reference: strict", url: "https://www.typescriptlang.org/tsconfig/#strict" },
        paths: { title: "TSConfig Reference: paths", url: "https://www.typescriptlang.org/tsconfig/#paths" },
        noEmit: { title: "TSConfig Reference: noEmit", url: "https://www.typescriptlang.org/tsconfig/#noEmit" },
        pwTs: { title: "Playwright: TypeScript", url: "https://playwright.dev/docs/test-typescript" },
        pwFixtures: { title: "Playwright: Fixtures", url: "https://playwright.dev/docs/test-fixtures" },
        zod: { title: "Zod: TypeScript-first schema validation", url: "https://zod.dev/" }
    };

    QS.registerTopic({
        id: "ts-advanced",
        sources: [R.generics, R.utility, R.pwTs, R.strict],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Generics — як розсувна форма для випікання: та сама форма підходить для різних тортів. `function first<T>(list: T[]): T` працює з масивом будь-чого й пам'ятає, що саме повертає.",
            qa: "generics і utility types дають описати тестові дані й відповіді API один раз і отримати підказки та перевірки скрізь, де вони використовуються."
        },
        intro: [
            {
                title: "Generics",
                blocks: [
                    "**Generic** — тип-параметр: функція чи тип працює з будь-яким типом і **зберігає зв'язок** між входом і виходом.",
                    { list: [
                        "`function first<T>(items: T[]): T | undefined` — для `User[]` повертає `User | undefined`;",
                        "тип зазвичай виводиться з аргументів; явно — `getJson<User>(...)`;",
                        "**обмеження** — `<T extends { id: number }>`: приймає лише об'єкти з `id`;",
                        "у Playwright generics скрізь: `test.extend<{ cartPage: CartPage }>`, `Promise<T>`, `Locator[]`."
                    ] },
                    { code: "function byId<T extends { id: number }>(items: T[], id: number): T | undefined {\n  return items.find(item => item.id === id);\n}\n\nconst admin = byId(users, 1);   // User | undefined" }
                ]
            },
            {
                title: "keyof, typeof і доступ за ключем",
                blocks: [
                    { list: [
                        "`keyof User` — union ключів: `'id' | 'email' | 'role'`;",
                        "`typeof config` (у позиції типу) — тип існуючого значення;",
                        "`User['role']` — тип окремого поля;",
                        "`typeof roles[number]` — union елементів масиву `as const`."
                    ] },
                    { code: "function sortBy(users: User[], field: keyof User) { /* ... */ }\nsortBy(users, 'emial');   // error: not a key of User\n\nconst envs = { staging: 'https://staging.example.com', prod: 'https://example.com' };\ntype Env = keyof typeof envs;   // 'staging' | 'prod'" }
                ]
            },
            {
                title: "Utility types для тестових даних",
                blocks: [
                    { simple: "`Partial<User>` — як анкета, де всі поля стали необов'язковими: зручно для фабрики тестових даних, куди передаєш лише те, що відрізняється від стандартного." },
                    { list: [
                        "`Partial<User>` — усі поля необов'язкові: патчі, overrides у фабриках;",
                        "`Required<User>` — навпаки, усі обов'язкові;",
                        "`Pick<User, 'email' | 'password'>` — лише вибрані поля;",
                        "`Omit<User, 'id' | 'createdAt'>` — усе, крім вибраних: тіло запиту на створення;",
                        "`Record<Role, string>` — об'єкт з ключами-ролями й значеннями-рядками;",
                        "`ReturnType<typeof fn>` і `Awaited<...>` — тип результату функції, у тому числі async."
                    ] },
                    { code: "type NewUser = Omit<User, 'id' | 'createdAt'>;\n\nfunction buildUser(overrides: Partial<User> = {}): User {\n  return { id: Date.now(), email: `u${Date.now()}@example.com`, role: 'viewer', createdAt: '', ...overrides };\n}\n\nconst homeByRole: Record<Role, string> = { admin: '/admin', editor: '/posts', viewer: '/' };" }
                ]
            },
            {
                title: "Type guards, asserts і satisfies",
                blocks: [
                    { list: [
                        "**type guard** — функція з результатом `value is User`: після `if (isUser(x))` тип звужено;",
                        "guard «бреше», якщо перевіряє менше, ніж обіцяє тип, — компілятор цього не помітить;",
                        "**assertion function** — `asserts value is NonNullable<T>`: після виклику тип звужено, інакше — виняток;",
                        "**`satisfies`** — перевіряє, що значення відповідає типу, але зберігає точний виведений тип; `as` перевірку вимикає."
                    ] },
                    { code: "function assertDefined<T>(value: T, name: string): asserts value is NonNullable<T> {\n  if (value === undefined || value === null) throw new Error(`${name} is missing`);\n}\n\nconst user = users.find(u => u.role === 'admin');\nassertDefined(user, 'admin user');\nawait page.getByLabel('Email').fill(user.email);   // narrowed" }
                ]
            },
            {
                title: "Типи vs дані з мережі",
                blocks: [
                    { simple: "Тип відповіді API — як опис посилки в накладній: він не гарантує, що всередині справді те, що написано. Гарантує лише перевірка (схема) під час розпакування." },
                    "Типи зникають під час виконання. `const user: User = await res.json()` — це **обіцянка**, а не перевірка: якщо API повернув інше, тест упаде пізніше й незрозуміло.",
                    { list: [
                        "для перевірки контракту — **схема** (zod, ajv): вона перевіряє дані в рантаймі;",
                        "з zod-схеми тип виводиться: `type User = z.infer<typeof UserSchema>` — одне джерело правди;",
                        "у тесті: статус → `Schema.parse(body)` → далі працюєш з типізованими даними."
                    ] },
                    { code: "import { z } from 'zod';\n\nconst UserSchema = z.object({ id: z.number(), email: z.string().email(), role: z.enum(['admin', 'editor', 'viewer']) });\ntype User = z.infer<typeof UserSchema>;\n\nawait expect(res).toBeOK();\nconst user = UserSchema.parse(await res.json());   // throws with a clear diff if the shape is wrong" }
                ]
            },
            {
                title: "tsconfig і перевірка типів у Playwright",
                blocks: [
                    { list: [
                        "Playwright **транспілює** TypeScript без перевірки типів: тест з помилкою типів запуститься;",
                        "тому окремий крок: `npx tsc --noEmit` — локально й на CI, перед тестами;",
                        "`\"strict\": true` — вмикає `strictNullChecks`, `noImplicitAny` та інші перевірки;",
                        "`\"noEmit\": true` — tsc лише перевіряє й не створює `.js`-файлів поруч;",
                        "`paths` — короткі імпорти (`@pages/LoginPage`); Playwright їх підтримує;",
                        "окремий tsconfig для тестів, якщо налаштування застосунку відрізняються."
                    ] },
                    { code: "{\n  \"compilerOptions\": {\n    \"target\": \"ES2022\",\n    \"module\": \"commonjs\",\n    \"strict\": true,\n    \"noEmit\": true,\n    \"baseUrl\": \".\",\n    \"paths\": { \"@pages/*\": [\"pages/*\"] }\n  }\n}" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "Generics",
                question: "Навіщо generic у `function first<T>(items: T[]): T | undefined`?",
                options: [
                    { text: "Щоб функція приймала лише рядки", why: "Навпаки: будь-який тип." },
                    { text: "Щоб пришвидшити виконання", why: "Типи не впливають на швидкість." },
                    { text: "Це те саме, що `any`", why: "З `any` зв'язок між входом і виходом губиться." },
                    { text: "Щоб функція працювала з будь-яким типом і повертала той самий тип: для `User[]` — `User | undefined`", why: "Так: тип зберігається." }
                ],
                answer: 3,
                explanation: ["Generic «протягує» тип через функцію; `any` його стирає."],
                refs: [R.generics]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Utility types",
                question: "Що робить `Partial<User>`?",
                options: [
                    { text: "Видаляє частину полів", why: "Це `Omit`." },
                    { text: "Робить усі поля необов'язковими", why: "Так: зручно для патчів і overrides." },
                    { text: "Робить усі поля readonly", why: "Це `Readonly`." },
                    { text: "Вибирає частину полів", why: "Це `Pick`." }
                ],
                answer: 1,
                explanation: [{ code: "function updateUser(id: number, patch: Partial<User>) { /* PATCH /api/users/:id */ }" }],
                refs: [R.utility]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Utility types",
                question: "Тіло запиту на створення користувача — усі поля `User`, крім `id` і `createdAt`. Який тип?",
                options: [
                    { text: "`Omit<User, 'id' | 'createdAt'>`", why: "Так: усе, крім вказаних." },
                    { text: "`Pick<User, 'id' | 'createdAt'>`", why: "Це лише ці два поля — навпаки." },
                    { text: "`Partial<User>`", why: "Усі поля стануть необов'язковими, включно з email." },
                    { text: "`Required<User>`", why: "Усі поля обов'язкові, включно з `id`." }
                ],
                answer: 0,
                explanation: ["Якщо в `User` з'явиться нове поле, `NewUser` оновиться автоматично."],
                refs: [R.utility]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Playwright",
                question: "Чи запустить Playwright тест з помилкою типів?",
                options: [
                    { text: "Ні: Playwright спершу перевіряє типи", why: "Не перевіряє." },
                    { text: "Ні: такий файл не завантажиться", why: "Завантажиться, якщо синтаксис правильний." },
                    { text: "Так: Playwright транспілює TS без перевірки типів, тому потрібен окремий `npx tsc --noEmit`", why: "Так: це прямо сказано в документації." },
                    { text: "Так, але лише в headed-режимі", why: "Режим браузера не пов'язаний." }
                ],
                answer: 2,
                explanation: ["Додай `tsc --noEmit` у CI перед тестами — інакше помилки типів «проживуть» до падіння в рантаймі."],
                refs: [R.pwTs]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "keyof",
                question: "Що таке `keyof User`, якщо `interface User { id: number; email: string; role: Role }`?",
                options: [
                    { text: "Масив ключів у рантаймі", why: "Типи в рантаймі не існують; масив дає `Object.keys`." },
                    { text: "`string`", why: "Точніше: конкретні ключі." },
                    { text: "`number | string | Role`", why: "Це типи значень, а не ключів." },
                    { text: "`'id' | 'email' | 'role'`", why: "Так: union ключів." }
                ],
                answer: 3,
                explanation: ["Захищає параметри на кшталт `field: keyof User` від опечаток."],
                refs: [R.keyof]
            },
            {
                id: "mc-006", type: "mc", level: "basic", category: "Utility types",
                question: "Що описує `Record<Role, string>`?",
                options: [
                    { text: "Об'єкт, де кожна роль — ключ, а значення — рядок; пропущена роль — помилка", why: "Так: зручно для мап «роль → сторінка»." },
                    { text: "Масив ролей", why: "Це `Role[]`." },
                    { text: "Рядок з назвою ролі", why: "Це просто `Role`." },
                    { text: "Запис у базі даних", why: "Назва збігається, але це тип об'єкта." }
                ],
                answer: 0,
                explanation: ["Додав нову роль в union — компілятор покаже всі мапи, де її бракує."],
                refs: [R.utility]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "satisfies",
                question: "Чим `const config = {...} satisfies Settings` відрізняється від `const config: Settings = {...}`?",
                options: [
                    { text: "Нічим", why: "Різниця у виведеному типі." },
                    { text: "`satisfies` вимикає перевірку", why: "Навпаки: перевіряє." },
                    { text: "Обидва перевіряють відповідність `Settings`, але `satisfies` зберігає точний тип значення (наприклад, literal-значення)", why: "Так: перевірка без «розширення» типу." },
                    { text: "`satisfies` працює лише з класами", why: "Працює з будь-якими значеннями." }
                ],
                answer: 2,
                explanation: ["`as Settings` нічого не перевіряє — не плутай із `satisfies`."],
                refs: [R.satisfies]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "Type guards",
                question: "Що означає результат `value is User` у `function isUser(value: unknown): value is User`?",
                options: [
                    { text: "Функція повертає об'єкт User", why: "Повертає boolean." },
                    { text: "Якщо функція повернула `true`, TypeScript звужує тип `value` до `User`", why: "Так: це type predicate." },
                    { text: "Функція перетворює значення на User", why: "Нічого не перетворює." },
                    { text: "TypeScript перевірить, що функція справді перевіряє всі поля", why: "Не перевірить: за коректність guard відповідаєш ти." }
                ],
                answer: 1,
                explanation: ["Guard, що перевіряє менше, ніж обіцяє, — та сама проблема, що й `as`."],
                refs: [R.predicates]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "Рантайм",
                question: "Як перевірити, що API справді повернув об'єкт форми `User`?",
                options: [
                    { text: "`const user: User = await res.json()`", why: "Анотація нічого не перевіряє." },
                    { text: "`await res.json() as User`", why: "Твердження теж не перевіряє." },
                    { text: "Увімкнути `strict` у tsconfig", why: "Strict — про код, а не про дані з мережі." },
                    { text: "Валідувати тіло схемою (zod, ajv) — вона працює в рантаймі й дає зрозумілу помилку", why: "Так: і тип можна вивести з тієї ж схеми." }
                ],
                answer: 3,
                explanation: [{ code: "const user = UserSchema.parse(await res.json());" }],
                refs: [R.zod]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "Fixtures",
                question: "Навіщо generic у `base.extend<{ cartPage: CartPage }>({ ... })`?",
                options: [
                    { text: "Описує типи нових fixtures: у тестах `cartPage` має тип `CartPage`, а реалізація перевіряється", why: "Так: і автодоповнення в тестах." },
                    { text: "Без нього fixture не запуститься", why: "Запуститься; але типи будуть гірші." },
                    { text: "Задає порядок fixtures", why: "Порядок визначають залежності." },
                    { text: "Робить fixture worker-scoped", why: "Scope задається опцією `{ scope: 'worker' }`." }
                ],
                answer: 0,
                explanation: ["Worker-fixtures описуються другим параметром: `base.extend<TestFixtures, WorkerFixtures>`."],
                refs: [R.pwFixtures]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "tsconfig",
                question: "Що вмикає `\"strict\": true`?",
                options: [
                    { text: "Перевірку типів у рантаймі", why: "Типи в рантаймі не перевіряються." },
                    { text: "Набір суворіших перевірок: `strictNullChecks`, `noImplicitAny` та інші", why: "Так: рекомендовано для нових проєктів." },
                    { text: "Заборону `console.log`", why: "Це правило лінтера." },
                    { text: "Режим `'use strict'` лише в браузері", why: "Не лише про це: strict — набір перевірок компілятора." }
                ],
                answer: 1,
                explanation: ["Без `strictNullChecks` TypeScript не попередить про `string | null` з `textContent()`."],
                refs: [R.strict]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "Utility types",
                question: "Що дає `Awaited<ReturnType<typeof createUser>>`, якщо `createUser` — async-функція, що повертає `User`?",
                options: [
                    { text: "`Promise<User>`", why: "Це `ReturnType` без `Awaited`." },
                    { text: "Тип функції", why: "Це `typeof createUser`." },
                    { text: "`User`", why: "Так: `Awaited` «розгортає» Promise." },
                    { text: "`unknown`", why: "Тип відомий." }
                ],
                answer: 2,
                explanation: ["Корисно, коли тип результату не оголошено окремо, а дублювати його не хочеться."],
                refs: [R.utility]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "Generics",
                question: "Що означає `<T extends { id: number }>`?",
                options: [
                    { text: "T — будь-який тип, у якого є числове поле `id`", why: "Так: обмеження generic." },
                    { text: "T успадковує клас з полем id", why: "`extends` тут — обмеження, а не успадкування класу." },
                    { text: "T — рівно `{ id: number }`", why: "Можуть бути й інші поля." },
                    { text: "T — число", why: "T — об'єкт з `id`." }
                ],
                answer: 0,
                explanation: ["Усередині функції можна звертатися до `item.id`, а результат зберігає повний тип."],
                refs: [R.generics]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "tsconfig",
                question: "Навіщо `paths` у tsconfig тестового проєкту?",
                options: [
                    { text: "Задає, де шукати тести", why: "Це `testDir` у config Playwright." },
                    { text: "Задає шлях до браузерів", why: "Не пов'язано." },
                    { text: "Задає URL застосунку", why: "Це `baseURL`." },
                    { text: "Короткі імпорти замість `../../../pages/LoginPage`, наприклад `@pages/LoginPage`", why: "Так: Playwright підтримує `paths`." }
                ],
                answer: 3,
                explanation: ["Імпорти не ламаються, коли переносиш тест в іншу папку."],
                refs: [R.paths, R.pwTs]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Generics", lang: "ts",
                context: "Функція повертає перший елемент масиву того самого типу, або нічого.",
                task: "Допиши тип результату.",
                code: "function first<T>(items: T[]): {{blank}} {\n  return items[0];\n}",
                accept: ["T | undefined", "T"],
                hint: "Тип-параметр.",
                explanation: ["`T | undefined` чесніший: масив може бути порожнім (з `noUncheckedIndexedAccess` інакше не скомпілюється)."],
                refs: [R.generics]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Utility types", lang: "ts",
                context: "Патч: будь-яка підмножина полів користувача.",
                task: "Допиши utility type.",
                code: "function updateUser(id: number, patch: {{blank}}<User>) {}",
                accept: ["Partial"],
                hint: "Частковий.",
                explanation: ["`Partial<User>` — усі поля необов'язкові."],
                refs: [R.utility]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Utility types", lang: "ts",
                context: "Усі поля користувача, крім тих, що генерує сервер.",
                task: "Допиши utility type.",
                code: "type NewUser = {{blank}}<User, 'id' | 'createdAt'>;",
                accept: ["Omit"],
                mistakes: [{ match: "^Pick$", example: "Pick", say: "`Pick` залишить лише ці поля. Потрібно навпаки." }],
                hint: "Пропустити.",
                explanation: ["`Omit` — усе, крім вказаних ключів."],
                refs: [R.utility]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Utility types", lang: "ts",
                context: "Лише email і пароль з `User` — для логіну.",
                task: "Допиши utility type.",
                code: "type Credentials = {{blank}}<User, 'email' | 'password'>;",
                accept: ["Pick"],
                hint: "Вибрати.",
                explanation: ["`Pick` — лише вказані ключі."],
                refs: [R.utility]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Utility types", lang: "ts",
                context: "Мапа «роль → стартова сторінка»: кожна роль обов'язкова.",
                task: "Допиши utility type.",
                code: "const homeByRole: {{blank}}<Role, string> = { admin: '/admin', editor: '/posts', viewer: '/' };",
                accept: ["Record"],
                hint: "Запис.",
                explanation: ["Пропущена роль — помилка компіляції."],
                refs: [R.utility]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "keyof", lang: "ts",
                context: "Параметр — лише назва існуючого поля `User`.",
                task: "Допиши оператор.",
                code: "function sortBy(users: User[], field: {{blank}} User) {}",
                accept: ["keyof"],
                hint: "Ключі типу.",
                explanation: ["`keyof User` — union ключів."],
                refs: [R.keyof]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "Type guards", lang: "ts",
                context: "Type guard: після `true` тип `value` — `User`.",
                task: "Допиши ключове слово.",
                code: "function isUser(value: unknown): value {{blank}} User {\n  return typeof value === 'object' && value !== null && 'email' in value;\n}",
                accept: ["is"],
                hint: "Дві літери.",
                explanation: ["Type predicate `value is User`."],
                refs: [R.predicates]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "Generics", lang: "ts",
                context: "Generic приймає лише об'єкти з числовим `id`.",
                task: "Допиши ключове слово.",
                code: "function byId<T {{blank}} { id: number }>(items: T[], id: number) {\n  return items.find(item => item.id === id);\n}",
                accept: ["extends"],
                hint: "Розширює.",
                explanation: ["Обмеження generic: `T extends { id: number }`."],
                refs: [R.generics]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "satisfies", lang: "ts",
                context: "Перевір, що конфіг відповідає `Settings`, не втрачаючи точного типу.",
                task: "Допиши оператор.",
                code: "const config = { baseURL: 'https://staging.example.com', retries: 2 } {{blank}} Settings;",
                accept: ["satisfies"],
                mistakes: [{ match: "^as$", example: "as", say: "`as` нічого не перевіряє. Потрібен оператор, що перевіряє відповідність." }],
                hint: "Задовольняє.",
                explanation: ["`satisfies` перевіряє й зберігає виведений тип."],
                refs: [R.satisfies]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Перевірка типів", lang: "bash",
                context: "Перевір типи проєкту, не створюючи `.js`-файлів.",
                task: "Допиши прапорець.",
                code: "npx tsc {{blank}}",
                accept: ["--noEmit"],
                hint: "Без виводу.",
                explanation: ["Цей крок потрібен на CI: Playwright сам типи не перевіряє."],
                refs: [R.noEmit, R.pwTs]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "Utility types", lang: "ts",
                context: "Тип результату async-функції `createUser` без Promise.",
                task: "Допиши utility type.",
                code: "type Created = {{blank}}<ReturnType<typeof createUser>>;",
                accept: ["Awaited"],
                hint: "Дочекатися.",
                explanation: ["`Awaited` розгортає Promise."],
                refs: [R.utility]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "tsconfig", lang: "text",
                context: "Опція tsconfig, що вмикає `strictNullChecks`, `noImplicitAny` та інші суворі перевірки.",
                task: "Назви її.",
                accept: ["strict", "strict: true"],
                hint: "Суворий.",
                explanation: ["`\"strict\": true` — рекомендовано для тестового проєкту."],
                refs: [R.strict]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Utility types", lang: "ts",
                context: "Тіло запиту на створення має містити всі поля, крім генерованих сервером. Компілятор вимагає `id`, а `email` не дозволяє.",
                code: [
                    "interface User { id: number; email: string; role: Role; createdAt: string }",
                    "type NewUser = Pick<User, 'id' | 'createdAt'>;",
                    "async function createUser(request: APIRequestContext, data: NewUser) {",
                    "  return request.post('/api/users', { data });",
                    "}"
                ].join("\n"),
                bug: 2,
                fix: "type NewUser = Omit<User, 'id' | 'createdAt'>;",
                notes: { 1: "Інтерфейс — джерело правди для полів.", 3: "Типізований `request` — добре." },
                hint: "Pick чи Omit?",
                explanation: ["`Pick` залишає лише вказані поля, `Omit` — усе, крім них."],
                refs: [R.utility]
            },
            {
                id: "b-002", type: "bug", level: "advanced", category: "Type guards", lang: "ts",
                context: "Type guard пропускає `{}` як User, і тест падає з незрозумілою помилкою на перевірці `body.email`.",
                code: [
                    "function isUser(value: unknown): value is User {",
                    "  return typeof value === 'object' && value !== null;",
                    "}",
                    "const body: unknown = await res.json();",
                    "if (isUser(body)) expect(body.email).toContain('@');"
                ].join("\n"),
                bug: 2,
                fix: "  return typeof value === 'object' && value !== null && 'email' in value && typeof value.email === 'string';",
                notes: { 1: "Сигнатура type guard — правильна.", 4: "`unknown` для зовнішніх даних — правильно." },
                hint: "Що саме перевіряє guard?",
                explanation: ["Guard обіцяє `User`, а перевіряє лише «це об'єкт». Компілятор вірить guard на слово."],
                refs: [R.predicates]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "CI", lang: "yaml",
                context: "PR з помилками типів пройшов CI.",
                code: [
                    "name: tests",
                    "on: [pull_request]",
                    "jobs:",
                    "  test:",
                    "    runs-on: ubuntu-latest",
                    "    steps:",
                    "      - uses: actions/checkout@v4",
                    "      - run: npm ci",
                    "      - run: npx tsc --noEmit || true",
                    "      - run: npx playwright install --with-deps",
                    "      - run: npx playwright test"
                ].join("\n"),
                bug: 9,
                fix: "      - run: npx tsc --noEmit",
                notes: { 8: "Чисте встановлення залежностей — добре.", 10: "Браузери з системними залежностями — правильно.", 11: "Запуск тестів." },
                hint: "Що робить `|| true`?",
                explanation: ["`|| true` перетворює будь-яке падіння на успіх — перевірка типів є, але нічого не блокує."],
                refs: [R.pwTs]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "tsconfig", lang: "text",
                context: "Команда хоче, щоб TypeScript попереджав про `string | null` і неявний `any`. Не попереджає.",
                code: [
                    "tsconfig.json тестового проєкту:",
                    "\"target\": \"ES2022\",",
                    "\"module\": \"commonjs\",",
                    "\"strict\": false,",
                    "\"types\": [\"node\"],",
                    "\"noEmit\": true"
                ].join("\n"),
                bug: 4,
                fix: "\"strict\": true,",
                notes: { 2: "Сучасний target — добре.", 5: "Типи Node — для `process.env`.", 6: "Лише перевірка, без `.js`-файлів — правильно." },
                hint: "Яка опція вмикає `strictNullChecks` і `noImplicitAny`?",
                explanation: ["Обидві перевірки входять у `strict`."],
                refs: [R.strict]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "advanced", category: "Generics", lang: "ts",
                prompt: "Напиши generic-хелпер для GET-запитів з типізованою відповіддю.",
                code: [
                    "async function getJson<T>(request: APIRequestContext, url: string): Promise<T> {",
                    "  const res = await request.get(url);",
                    "  return (await res.json()) as T;",
                    "}",
                    "const user = await getJson<User>(request, '/api/users/1');"
                ].join("\n"),
                issues: [
                    { text: "Немає перевірки статусу: на 404 чи 500 тіло помилки стане «User»", real: true, why: "`await expect(res).toBeOK()` перед розбором." },
                    { text: "`as T` лише обіцяє тип — даних ніхто не перевіряє", real: true, why: "Передавати схему й повертати `schema.parse(body)`." },
                    { text: "Generics не можна використовувати з async-функціями", real: false, why: "Можна: `Promise<T>` — звичайний generic." },
                    { text: "Тип `APIRequestContext` треба писати як `any`", real: false, why: "Тип є в `@playwright/test`." }
                ],
                explanation: [{ code: "async function getJson<T>(request: APIRequestContext, url: string, schema: z.ZodType<T>): Promise<T> {\n  const res = await request.get(url);\n  await expect(res).toBeOK();\n  return schema.parse(await res.json());\n}" }],
                refs: [R.generics, R.zod]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "Фабрики даних", lang: "ts",
                prompt: "Зроби фабрику тестових користувачів з можливістю перевизначити поля.",
                code: [
                    "function buildUser(overrides: any = {}): User {",
                    "  return { id: 1, email: 'ann@example.com', role: 'admin', ...overrides };",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`overrides: any` пропускає будь-які поля й типи", real: true, why: "`overrides: Partial<User> = {}`." },
                    { text: "Фіксовані `id` і email — колізії при паралельному запуску", real: true, why: "Унікальні значення: лічильник, `Date.now()`, `crypto.randomUUID()`." },
                    { text: "Spread не можна використовувати в `return`", real: false, why: "Можна." },
                    { text: "Значення параметрів за замовчуванням не підтримуються в TypeScript", real: false, why: "Підтримуються." }
                ],
                explanation: [{ code: "function buildUser(overrides: Partial<User> = {}): User {\n  const n = crypto.randomUUID();\n  return { id: Date.now(), email: `u-${n}@example.com`, role: 'viewer', ...overrides };\n}" }],
                refs: [R.utility]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Fixtures", lang: "ts",
                prompt: "Додай типізовані fixtures `loginPage` і `adminUser`.",
                code: [
                    "type MyFixtures = { loginPage: LoginPage; adminUser: User };",
                    "export const test = base.extend<MyFixtures>({",
                    "  loginPage: async ({ page }, use) => {",
                    "    await use(new LoginPage(page));",
                    "  },",
                    "});"
                ].join("\n"),
                issues: [
                    { text: "Fixture `adminUser` оголошено в типі, але не реалізовано — компілятор це підсвітить", real: true, why: "Додати реалізацію або прибрати з типу." },
                    { text: "`base.extend` не приймає generic-параметр", real: false, why: "Приймає: так описують типи fixtures." },
                    { text: "Тип fixtures має бути `interface`, а не `type`", real: false, why: "Підходять обидва." },
                    { text: "`page` у fixture треба явно типізувати як `Page`", real: false, why: "Тип виводиться з `base`." }
                ],
                explanation: ["Generic у `extend` — це контракт: усе оголошене має бути реалізоване."],
                refs: [R.pwFixtures]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Assertion functions", lang: "ts",
                prompt: "Напиши хелпер, що падає з зрозумілою помилкою, якщо значення немає, і звужує тип.",
                code: [
                    "function assertDefined<T>(value: T, name: string) {",
                    "  if (value === undefined) throw new Error(`${name} is undefined`);",
                    "}",
                    "const user = users.find(u => u.role === 'admin');",
                    "assertDefined(user, 'admin user');",
                    "await page.getByLabel('Email').fill(user.email);"
                ].join("\n"),
                issues: [
                    { text: "Бракує `asserts value is NonNullable<T>` — тип не звужується, і останній рядок не скомпілюється", real: true, why: "Без assertion signature TypeScript не знає, що функція перевіряє значення." },
                    { text: "Перевіряється лише `undefined`, а `null` проходить", real: true, why: "`value === undefined || value === null`." },
                    { text: "`throw` у функції заборонений", real: false, why: "Дозволений." },
                    { text: "Шаблонні рядки не можна використовувати в повідомленнях помилок", real: false, why: "Можна." }
                ],
                explanation: [{ code: "function assertDefined<T>(value: T, name: string): asserts value is NonNullable<T> {\n  if (value === undefined || value === null) throw new Error(`${name} is missing`);\n}" }],
                refs: [R.asserts]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Перевірка типів", lang: "bash",
                prompt: "Як додати перевірку типів у тестовий проєкт на Playwright?",
                code: [
                    "npm install typescript",
                    "npx tsc",
                    "npx playwright test --type-check"
                ].join("\n"),
                issues: [
                    { text: "`npx tsc` без `--noEmit` (і без `noEmit` у tsconfig) створить `.js`-файли поруч з тестами", real: true, why: "Потрібен лише аналіз: `npx tsc --noEmit`." },
                    { text: "У Playwright немає прапорця `--type-check` — вигаданий API", real: true, why: "Перевірку типів запускають окремо через tsc." },
                    { text: "TypeScript варто ставити як devDependency (`-D`)", real: true, why: "Це інструмент розробки, а не залежність застосунку." },
                    { text: "`npx` не вміє запускати `tsc`", real: false, why: "Вміє: запускає локально встановлений компілятор." }
                ],
                explanation: [{ code: "npm install -D typescript\nnpx tsc --noEmit\nnpx playwright test" }],
                refs: [R.pwTs, R.noEmit]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "advanced", category: "Playwright",
                task: "Розстав, що відбувається з TypeScript-тестом у Playwright.",
                steps: [
                    "пишеш тест у файлі `.ts`",
                    "Playwright транспілює його: прибирає типи без перевірки",
                    "тест виконується як JavaScript",
                    "помилка типів не зупиняє прогін і може проявитися як падіння в рантаймі",
                    "тому окремий крок `npx tsc --noEmit` на CI ловить її до тестів"
                ],
                hint: "Написати → транспілювати → виконати → наслідок → захист.",
                explanation: ["Документація Playwright прямо радить запускати tsc поруч із тестами."],
                refs: [R.pwTs]
            },
            {
                id: "o-002", type: "order", level: "basic", category: "Рантайм",
                task: "Розстав кроки безпечної роботи з відповіддю API в тесті.",
                steps: [
                    "надіслати запит",
                    "перевірити статус (`toBeOK`)",
                    "розібрати тіло схемою (`Schema.parse`)",
                    "працювати з типізованими даними"
                ],
                hint: "Запит → статус → схема → дані.",
                explanation: ["Тип із `z.infer` і перевірка схемою — одне джерело правди."],
                refs: [R.zod]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Generics",
                front: "Що таке generic і навіщо обмеження?",
                back: ["Тип-параметр `<T>`: функція працює з будь-яким типом і зберігає зв'язок входу й виходу. Обмеження `<T extends { id: number }>` дозволяє використовувати `id` всередині."],
                keyPoints: ["тип-параметр", "зберігає тип", "extends — обмеження"],
                refs: [R.generics]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Utility types",
                front: "Partial, Required, Pick, Omit.",
                back: ["`Partial` — усі поля необов'язкові (патчі, overrides). `Required` — усі обов'язкові. `Pick<T, K>` — лише K. `Omit<T, K>` — усе, крім K (тіло створення)."],
                keyPoints: ["Partial — overrides", "Pick — лише", "Omit — крім"],
                refs: [R.utility]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Utility types",
                front: "Record, ReturnType, Awaited.",
                back: ["`Record<K, V>` — об'єкт з усіма ключами K. `ReturnType<typeof fn>` — тип результату. `Awaited<...>` — розгорнути Promise."],
                keyPoints: ["Record — усі ключі", "ReturnType", "Awaited"],
                refs: [R.utility]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "keyof",
                front: "`keyof`, `typeof` (у типах), `T['field']`.",
                back: ["`keyof User` — union ключів. `typeof config` — тип існуючого значення. `User['role']` — тип поля. Разом: `keyof typeof envs`."],
                keyPoints: ["keyof — ключі", "typeof — тип значення", "індексний доступ"],
                refs: [R.keyof, R.typeofTypes]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "Type guards",
                front: "Type guard і assertion function.",
                back: ["`value is User` — після `true` тип звужено. `asserts value is NonNullable<T>` — після виклику звужено, інакше виняток. Компілятор вірить їм на слово — перевірка має бути повною."],
                keyPoints: ["value is T", "asserts", "вірить на слово"],
                refs: [R.predicates, R.asserts]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "satisfies",
                front: "`satisfies` vs анотація vs `as`.",
                back: ["Анотація — перевіряє й «розширює» тип до оголошеного. `satisfies` — перевіряє й зберігає точний виведений тип. `as` — не перевіряє."],
                keyPoints: ["анотація розширює", "satisfies зберігає", "as не перевіряє"],
                refs: [R.satisfies]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "Рантайм",
                front: "Чому `const user: User = await res.json()` — не перевірка?",
                back: ["Типи зникають у рантаймі: це обіцянка. Перевіряє схема (zod, ajv); тип можна вивести з неї: `z.infer<typeof UserSchema>`."],
                keyPoints: ["обіцянка", "схема в рантаймі", "z.infer"],
                refs: [R.zod]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Playwright",
                front: "Чи перевіряє Playwright типи?",
                back: ["Ні: транспілює TS без перевірки, тест з помилкою типів запуститься. Потрібен окремий `npx tsc --noEmit` локально й на CI."],
                keyPoints: ["лише транспіляція", "tsc --noEmit", "на CI"],
                refs: [R.pwTs]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "tsconfig",
                front: "Ключові опції tsconfig для тестів.",
                back: ["`strict: true` (strictNullChecks, noImplicitAny…), `noEmit: true` (лише перевірка), `paths` (короткі імпорти), `types` (наприклад, `node` для `process.env`), сучасний `target`."],
                keyPoints: ["strict", "noEmit", "paths", "types"],
                refs: [R.strict, R.paths, R.noEmit]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Fixtures",
                front: "Як типізувати fixtures?",
                back: ["`base.extend<{ cartPage: CartPage }>({ ... })` — тип описує нові fixtures; реалізація перевіряється, у тестах є автодоповнення. Worker-fixtures — другим generic-параметром."],
                keyPoints: ["extend<T>", "реалізація перевіряється", "worker — другий параметр"],
                refs: [R.pwFixtures]
            }
        ]
    });
})();
