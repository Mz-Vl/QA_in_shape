/**
 * Topic: arrays and objects in everyday test code — mutating vs non-mutating methods, map/filter/
 * find/some/every, reduce and sort (with its default string order), Object.keys/entries, optional
 * chaining and JSON quirks, destructuring and spread, and the patterns Playwright tests use on
 * lists (allTextContents, locator.all with for...of, Promise.all, sorted-list checks).
 *
 * "What does it print" questions carry `runnable: true`: content tests execute the snippet
 * in Node and require the correct option to match the real output.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const JS = "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference";
    const ARR = `${JS}/Global_Objects/Array`;
    const R = {
        array: { title: "MDN: Array", url: ARR },
        map: { title: "MDN: Array.prototype.map()", url: `${ARR}/map` },
        filter: { title: "MDN: Array.prototype.filter()", url: `${ARR}/filter` },
        find: { title: "MDN: Array.prototype.find()", url: `${ARR}/find` },
        every: { title: "MDN: Array.prototype.every()", url: `${ARR}/every` },
        reduce: { title: "MDN: Array.prototype.reduce()", url: `${ARR}/reduce` },
        sort: { title: "MDN: Array.prototype.sort()", url: `${ARR}/sort` },
        toSorted: { title: "MDN: Array.prototype.toSorted()", url: `${ARR}/toSorted` },
        includes: { title: "MDN: Array.prototype.includes()", url: `${ARR}/includes` },
        at: { title: "MDN: Array.prototype.at()", url: `${ARR}/at` },
        entries: { title: "MDN: Object.entries()", url: `${JS}/Global_Objects/Object/entries` },
        destructuring: { title: "MDN: Destructuring assignment", url: `${JS}/Operators/Destructuring_assignment` },
        spread: { title: "MDN: Spread syntax", url: `${JS}/Operators/Spread_syntax` },
        optionalChaining: { title: "MDN: Optional chaining (?.)", url: `${JS}/Operators/Optional_chaining` },
        json: { title: "MDN: JSON.stringify()", url: `${JS}/Global_Objects/JSON/stringify` },
        promiseAll: { title: "MDN: Promise.all()", url: `${JS}/Global_Objects/Promise/all` },
        pwAll: { title: "Playwright: locator.all()", url: "https://playwright.dev/docs/api/class-locator#locator-all" },
        pwTexts: { title: "Playwright: locator.allTextContents()", url: "https://playwright.dev/docs/api/class-locator#locator-all-text-contents" },
        pwAssertions: { title: "Playwright: Assertions", url: "https://playwright.dev/docs/test-assertions" }
    };

    QS.registerTopic({
        id: "js-arrays-objects",
        sources: [R.array, R.destructuring, R.entries, R.pwAll],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Масив — як черга людей з номерками, об'єкт — як анкета з полями. Методи масивів — готові інструменти: відібрати (`filter`), перетворити (`map`), знайти (`find`), підсумувати (`reduce`).",
            qa: "у тестах ти постійно обробляєш списки: рядки таблиці, елементи відповіді API. Правильний метод робить перевірку короткою й зрозумілою."
        },
        intro: [
            {
                title: "Масиви: що змінює, а що ні",
                blocks: [
                    { list: [
                        "**змінюють масив**: `push`, `pop`, `shift`, `splice`, `sort`, `reverse`;",
                        "**повертають новий**: `map`, `filter`, `slice`, `concat`, `toSorted`, `toReversed` (Node 20+), spread `[...arr]`;",
                        "`arr.at(-1)` — останній елемент; `includes` знаходить і `NaN`, `indexOf` — ні;",
                        "у тестах змінювати масив, отриманий з UI чи спільних даних, — шлях до перевірки «самого з собою»."
                    ] },
                    { code: "const sorted = [...prices].sort((a, b) => a - b);   // prices untouched\nconst last = rows.at(-1);\n[NaN].includes(NaN);   // true\n[NaN].indexOf(NaN);    // -1" }
                ]
            },
            {
                title: "map, filter, find, some, every",
                blocks: [
                    { simple: "`filter` — сито: проходить лише те, що відповідає умові. `map` — штамп: кожен елемент перетворюється на новий. `find` — шукати в черзі першу людину в червоній куртці." },
                    { list: [
                        "`map` — перетворити кожен елемент (тексти → числа, об'єкти → email);",
                        "`filter` — залишити ті, що підходять (масив, можливо порожній);",
                        "`find` — **перший** відповідний елемент або `undefined`;",
                        "`some` — «хоч один»; `every` — «усі»;",
                        "пастка: `[].every(...)` — **true**; перевірка «усі рядки активні» на порожньому списку пройде — спершу перевір кількість."
                    ] },
                    { code: "const emails = users.map(u => u.email);\nconst admins = users.filter(u => u.role === 'admin');\nconst ann = users.find(u => u.email === 'ann@example.com');   // object | undefined\nconst anyBlocked = users.some(u => u.blocked);\nconst allActive = users.length > 0 && users.every(u => u.active);" }
                ]
            },
            {
                title: "reduce і sort",
                blocks: [
                    { simple: "`reduce` — як рахувати чек на касі: проходиш товари по одному й тримаєш поточну суму. `sort` без функції порівняння — як упорядкувати числа за алфавітом: 10 опиниться перед 9." },
                    { list: [
                        "`reduce((acc, x) => ..., initial)` — звести масив до одного значення: сума, групування, мапа;",
                        "завжди передавай **початкове значення** — інакше на порожньому масиві помилка;",
                        "`sort()` без функції сортує як **рядки**: `[10, 9, 1].sort()` → `[1, 10, 9]`;",
                        "числа — `sort((a, b) => a - b)`, рядки з різними мовами — `a.localeCompare(b)`;",
                        "`sort` змінює масив; копія — `[...arr].sort(...)` або `toSorted`."
                    ] },
                    { code: "const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);\nconst byRole = users.reduce((acc, u) => {\n  (acc[u.role] ??= []).push(u);\n  return acc;\n}, {});\nconst names = [...list].sort((a, b) => a.localeCompare(b, 'uk'));" }
                ]
            },
            {
                title: "Об'єкти",
                blocks: [
                    { list: [
                        "`Object.keys`, `Object.values`, `Object.entries` — ключі, значення, пари; `Object.fromEntries` — назад;",
                        "`user?.address?.city` — не впасти, якщо чогось немає;",
                        "`'key' in obj` враховує й успадковане; `Object.hasOwn(obj, 'key')` — лише власне;",
                        "`JSON.stringify` **викидає** поля зі значенням `undefined` і функції, дати перетворює на рядки;",
                        "`JSON.parse` повертає дати рядками — `new Date(...)` лише явно."
                    ] },
                    { code: "Object.entries({ a: 1, b: 2 });           // [['a', 1], ['b', 2]]\nJSON.stringify({ a: 1, b: undefined });   // '{\"a\":1}'\nconst onlyIds = Object.fromEntries(Object.entries(map).filter(([, v]) => v.active));" }
                ]
            },
            {
                title: "Деструктуризація і spread",
                blocks: [
                    { simple: "Spread — як ксерокопія анкети з виправленням: `{ ...user, name: 'Ann' }` — та сама анкета, але з новим іменем. Копія поверхнева: вкладені «додатки» лишаються спільними." },
                    { list: [
                        "`const { email, role = 'viewer' } = user` — поля в змінні, значення за замовчуванням (лише для `undefined`, не для `null`);",
                        "`const { password, ...safeUser } = user` — прибрати поле, решту зібрати;",
                        "`const [first, second] = rows` — з масиву;",
                        "`{ ...defaults, ...overrides }` — **пізніший** spread перемагає: порядок має значення;",
                        "параметри функції теж деструктуризуються: `({ page }) => ...` у Playwright — саме це."
                    ] },
                    { code: "function buildUser(overrides = {}) {\n  return { role: 'viewer', active: true, ...overrides };\n}\nconst { password, ...publicFields } = await res.json();\nexpect(publicFields).toEqual({ id: 1, email: 'ann@example.com', role: 'viewer' });" }
                ]
            },
            {
                title: "Масиви в тестах Playwright",
                blocks: [
                    { list: [
                        "`allTextContents()` → `map(t => t.trim())` → порівняти `toEqual` з очікуваним;",
                        "краще web-first: `await expect(list).toHaveText(['Mug', 'Pen'])` — з повторами до таймауту;",
                        "`locator.all()` не чекає на елементи: спершу дочекайся списку (`toHaveCount`), потім `for (const row of await list.all())`;",
                        "**не** `forEach(async ...)`: forEach не чекає async-колбеків, перевірки виконаються після кінця тесту або ніколи;",
                        "паралельно незалежні дії — `await Promise.all(items.map(...))`;",
                        "перевірка сортування — порівняти з **копією**, відсортованою правильною функцією."
                    ] },
                    { code: "const list = page.getByTestId('price');\nawait expect(list).toHaveCount(5);\nconst prices = (await list.allTextContents()).map(t => Number(t.replace(/[^\\d.]/g, '')));\nexpect(prices).toEqual([...prices].sort((a, b) => a - b));" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer: what does it print (runnable) + concepts
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "sort",
                question: "Що виведе код?",
                snippet: "console.log([10, 9, 1].sort().join(' '));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "1 9 10", why: "Так було б із `(a, b) => a - b`." },
                    { text: "10 9 1", why: "Сортування відбулося — за зростанням як рядки." },
                    { text: "1 10 9", why: "Так: без функції `sort` порівнює рядки: '10' < '9'." },
                    { text: "9 10 1", why: "Ні." }
                ],
                answer: 2,
                explanation: ["Тест «ціни відсортовані» з `sort()` без функції перевіряє рядковий порядок."],
                refs: [R.sort]
            },
            {
                id: "mc-002", type: "mc", level: "advanced", category: "some та every",
                question: "Що виведе код?",
                snippet: "console.log([].every(x => x > 0), [].some(x => x > 0));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "true false", why: "Так: «усі» для порожньої множини — істина, «хоч один» — ні." },
                    { text: "false false", why: "`every` на порожньому масиві — true." },
                    { text: "true true", why: "`some` на порожньому — false." },
                    { text: "false true", why: "Навпаки." }
                ],
                answer: 0,
                explanation: ["Перевірка «усі рядки активні» на списку, що не завантажився, пройде. Спершу перевір кількість."],
                refs: [R.every]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "map і filter",
                question: "Що виведе код?",
                snippet: "const prices = [5, 10, 15];\nconsole.log(prices.filter(p => p > 7).map(p => p * 2).join(' '));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "10 20 30", why: "Спершу `filter` прибрав 5." },
                    { text: "20 30 0", why: "`filter` не лишає «порожніх» місць." },
                    { text: "true true", why: "`map` повертає результат функції, а не умову." },
                    { text: "20 30", why: "Так: лишилися 10 і 15, потім подвоєні." }
                ],
                answer: 3,
                explanation: ["Ланцюжки `filter` → `map` — звичний спосіб готувати дані для перевірки."],
                refs: [R.filter, R.map]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "find",
                question: "Що виведе код?",
                snippet: "const users = [{ id: 1 }, { id: 2 }];\nconsole.log(users.find(u => u.id === 3));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "null", why: "`find` повертає undefined, а не null." },
                    { text: "undefined", why: "Так: не знайдено — undefined." },
                    { text: "[]", why: "Порожній масив повертає `filter`." },
                    { text: "-1", why: "-1 повертає `findIndex`." }
                ],
                answer: 1,
                explanation: ["Далі `user.email` впаде з TypeError. Перевір результат або кинь зрозумілу помилку."],
                refs: [R.find]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "reduce",
                question: "Що виведе код?",
                snippet: "console.log([1, 2, 3].reduce((sum, n) => sum + n, 0));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "123", why: "Числа додаються, а не склеюються." },
                    { text: "[1, 3, 6]", why: "`reduce` повертає одне значення." },
                    { text: "6", why: "Так: 0 + 1 + 2 + 3." },
                    { text: "0", why: "Початкове значення — лише старт." }
                ],
                answer: 2,
                explanation: ["Якби елементи були рядками з UI ('1', '2'), результат був би '0123'. Спершу `Number`."],
                refs: [R.reduce]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Мутація",
                question: "Що виведе код?",
                snippet: "const a = [3, 1, 2];\nconst b = a.sort();\nconsole.log(a.join(''), b === a);",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "123 true", why: "Так: `sort` змінює масив і повертає його ж." },
                    { text: "312 false", why: "`sort` не створює копію." },
                    { text: "312 true", why: "Масив `a` уже відсортований." },
                    { text: "123 false", why: "`b` — той самий масив." }
                ],
                answer: 0,
                explanation: ["Тому `expect(names).toEqual(names.sort())` порівнює масив сам із собою й завжди проходить."],
                refs: [R.sort, R.toSorted]
            },
            {
                id: "mc-007", type: "mc", level: "basic", category: "Деструктуризація",
                question: "Що виведе код?",
                snippet: "const { role = 'viewer', name } = { name: 'Ann', role: undefined };\nconsole.log(role, name);",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "undefined Ann", why: "Значення за замовчуванням спрацьовує саме для undefined." },
                    { text: "viewer undefined", why: "`name` є в об'єкті." },
                    { text: "null Ann", why: "null тут ніде немає." },
                    { text: "viewer Ann", why: "Так: для undefined підставляється значення за замовчуванням." }
                ],
                answer: 3,
                explanation: ["Для `role: null` результат був би null: значення за замовчуванням не спрацьовує на null."],
                refs: [R.destructuring]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Spread",
                question: "Що виведе код?",
                snippet: "const merged = { retries: 2, ...{ retries: 0 } };\nconsole.log(merged.retries);",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "2", why: "Пізніше значення перезаписує раніше." },
                    { text: "0", why: "Так: пізніший spread перемагає." },
                    { text: "undefined", why: "Поле є." },
                    { text: "[2, 0]", why: "Spread не збирає значення в масив." }
                ],
                answer: 1,
                explanation: ["У фабриках даних: `{ ...defaults, ...overrides }` — саме в такому порядку."],
                refs: [R.spread]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "JSON",
                question: "Що виведе код?",
                snippet: "console.log(JSON.stringify({ a: 1, b: undefined, c: null }));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "{\"a\":1,\"c\":null}", why: "Так: поле з undefined викидається, null лишається." },
                    { text: "{\"a\":1,\"b\":undefined,\"c\":null}", why: "У JSON немає undefined." },
                    { text: "{\"a\":1,\"b\":null,\"c\":null}", why: "undefined не перетворюється на null у об'єктах." },
                    { text: "{\"a\":1}", why: "null — валідне значення JSON." }
                ],
                answer: 0,
                explanation: ["Тест-ідея для API: чи відрізняє сервер «поле не передано» від «поле = null» (PATCH)."],
                refs: [R.json]
            },
            {
                id: "mc-010", type: "mc", level: "basic", category: "Об'єкти",
                question: "Що виведе код?",
                snippet: "console.log(Object.entries({ a: 1, b: 2 }).map(([k, v]) => k + v).join(','));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "a,b", why: "Це `Object.keys`." },
                    { text: "1,2", why: "Це `Object.values`." },
                    { text: "a1,b2", why: "Так: пари [ключ, значення]." },
                    { text: "3", why: "Значення не додаються." }
                ],
                answer: 2,
                explanation: ["`Object.entries` + деструктуризація `[k, v]` — зручний спосіб обійти об'єкт."],
                refs: [R.entries]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Async у циклах",
                question: "Чому `rows.forEach(async row => await expect(row).toBeVisible())` — погана перевірка?",
                options: [
                    { text: "`toBeVisible` не працює в циклі", why: "Працює." },
                    { text: "forEach занадто повільний", why: "Справа не в швидкості." },
                    { text: "Треба `map` замість `forEach`", why: "`map` без `Promise.all` теж нічого не чекає." },
                    { text: "forEach не чекає async-колбеків: тест завершиться раніше, а падіння перевірок загубляться", why: "Так: `for...of` з `await` або `Promise.all`." }
                ],
                answer: 3,
                explanation: [{ code: "for (const row of await list.all()) {\n  await expect(row).toBeVisible();\n}" }],
                refs: [R.pwAll]
            },
            {
                id: "mc-012", type: "mc", level: "advanced", category: "sort",
                question: "Як правильно перевірити, що список назв в UI відсортований за алфавітом?",
                options: [
                    { text: "`expect(names).toEqual(names.sort())`", why: "`sort` змінює `names` — порівняння з самим собою." },
                    { text: "Порівняти з копією, відсортованою `localeCompare`: `[...names].sort((a, b) => a.localeCompare(b, 'uk'))`", why: "Так: копія й правильне порівняння рядків." },
                    { text: "Перевірити лише перший і останній елемент", why: "Середина може бути переплутана." },
                    { text: "`names.sort()` без перевірки", why: "Це не перевірка." }
                ],
                answer: 1,
                explanation: ["`localeCompare` правильно розставляє «Ґ», «Є», «І» і регістр, на відміну від порівняння кодів символів."],
                refs: [R.sort]
            },
            {
                id: "mc-013", type: "mc", level: "advanced", category: "includes",
                question: "Що виведе код?",
                snippet: "console.log([NaN].includes(NaN), [NaN].indexOf(NaN));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "true 0", why: "`indexOf` використовує `===`, а `NaN !== NaN`." },
                    { text: "false -1", why: "`includes` знаходить NaN." },
                    { text: "true -1", why: "Так: `includes` використовує SameValueZero, `indexOf` — `===`." },
                    { text: "false 0", why: "Навпаки." }
                ],
                answer: 2,
                explanation: ["Для перевірки наявності — `includes`: він читабельніший і чесніший з NaN."],
                refs: [R.includes]
            },
            {
                id: "mc-014", type: "mc", level: "basic", category: "Promise.all",
                question: "Тесту потрібні 5 незалежних користувачів через API. Як створити їх швидко?",
                options: [
                    { text: "`await Promise.all(users.map(u => createUser(request, u)))`", why: "Так: запити йдуть паралельно, і ми чекаємо всіх." },
                    { text: "`users.forEach(u => createUser(request, u))`", why: "Ніхто не чекає результатів." },
                    { text: "`users.map(u => createUser(request, u))` без await", why: "Отримаєш масив Promise, а не користувачів." },
                    { text: "П'ять тестів по одному користувачу", why: "Тест потребує всіх одночасно." }
                ],
                answer: 0,
                explanation: ["Якщо кроки залежать один від одного — послідовно через `for...of` з `await`."],
                refs: [R.promiseAll]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "map і filter", lang: "js",
                context: "Масив email з масиву користувачів.",
                task: "Допиши метод.",
                code: "const emails = users.{{blank}}(u => u.email);",
                accept: ["map"],
                hint: "Перетворити кожен.",
                explanation: ["`map` повертає новий масив тієї самої довжини."],
                refs: [R.map]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "map і filter", lang: "js",
                context: "Лише адміни.",
                task: "Допиши метод.",
                code: "const admins = users.{{blank}}(u => u.role === 'admin');",
                accept: ["filter"],
                hint: "Відфільтрувати.",
                explanation: ["`filter` повертає масив, можливо порожній."],
                refs: [R.filter]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "find", lang: "js",
                context: "Один конкретний користувач за email.",
                task: "Допиши метод.",
                code: "const ann = users.{{blank}}(u => u.email === 'ann@example.com');",
                accept: ["find"],
                mistakes: [{ match: "^filter$", example: "filter", say: "`filter` поверне масив, а потрібен один об'єкт." }],
                hint: "Знайти перший.",
                explanation: ["`find` повертає елемент або undefined."],
                refs: [R.find]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "reduce", lang: "js",
                context: "Сума цін позицій.",
                task: "Допиши метод.",
                code: "const total = items.{{blank}}((sum, i) => sum + i.price, 0);",
                accept: ["reduce"],
                hint: "Звести до одного значення.",
                explanation: ["Початкове значення 0 захищає від помилки на порожньому масиві."],
                refs: [R.reduce]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "sort", lang: "js",
                context: "Числа за зростанням, не змінюючи `prices`.",
                task: "Допиши тіло функції порівняння.",
                code: "const sorted = [...prices].sort((a, b) => {{blank}});",
                accept: ["a - b"],
                mistakes: [{ match: "^b\\s*-\\s*a$", example: "b - a", say: "Це спадання." }],
                hint: "Від'ємне — a раніше.",
                explanation: ["Від'ємний результат ставить `a` перед `b`."],
                refs: [R.sort]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "some та every", lang: "js",
                context: "Перевір, що всі статуси — 'visible'.",
                task: "Допиши метод.",
                code: "const allVisible = statuses.length > 0 && statuses.{{blank}}(s => s === 'visible');",
                accept: ["every"],
                mistakes: [{ match: "^some$", example: "some", say: "`some` — «хоч один»." }],
                hint: "Кожен.",
                explanation: ["Перевірка довжини захищає від `[].every(...) === true`."],
                refs: [R.every]
            },
            {
                id: "w-007", type: "write", level: "advanced", category: "Деструктуризація", lang: "js",
                context: "Прибери `password`, решту полів збери в `safeUser`.",
                task: "Допиши.",
                code: "const { password, {{blank}} } = user;",
                accept: ["...safeUser"],
                hint: "Rest-синтаксис.",
                explanation: ["Rest у деструктуризації збирає решту полів у новий об'єкт."],
                refs: [R.destructuring]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Масиви", lang: "js",
                context: "Останній рядок масиву.",
                task: "Допиши метод.",
                code: "const last = rows.{{blank}}(-1);",
                accept: ["at"],
                hint: "Дві літери.",
                explanation: ["`at(-1)` — замість `rows[rows.length - 1]`."],
                refs: [R.at]
            },
            {
                id: "w-009", type: "write", level: "basic", category: "Playwright", lang: "ts",
                context: "Обійди всі рядки таблиці (список уже завантажено).",
                task: "Допиши метод локатора.",
                code: "for (const row of await page.getByRole('row').{{blank}}()) {\n  await expect(row).toBeVisible();\n}",
                accept: ["all"],
                hint: "Усі.",
                explanation: ["`all()` не чекає: спершу `toHaveCount` чи інша перевірка, що список є."],
                refs: [R.pwAll]
            },
            {
                id: "w-010", type: "write", level: "basic", category: "Playwright", lang: "ts",
                context: "Прибери пробіли навколо текстів списку.",
                task: "Допиши метод рядка.",
                code: "const texts = (await page.getByTestId('item').allTextContents()).map(t => t.{{blank}}());",
                accept: ["trim"],
                hint: "Обрізати.",
                explanation: ["`textContent` повертає й пробіли з розмітки."],
                refs: [R.pwTexts]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Об'єкти", lang: "ts",
                context: "Перевір набір полів у відповіді API.",
                task: "Допиши метод Object.",
                code: "expect(Object.{{blank}}(body).sort()).toEqual(['email', 'id', 'role']);",
                accept: ["keys"],
                hint: "Ключі.",
                explanation: ["Сортування робить перевірку незалежною від порядку полів."],
                refs: [R.entries]
            },
            {
                id: "w-012", type: "write", level: "advanced", category: "Promise.all", lang: "ts",
                context: "Створи користувачів паралельно й дочекайся всіх.",
                task: "Допиши метод Promise.",
                code: "const created = await Promise.{{blank}}(users.map(u => createUser(request, u)));",
                accept: ["all"],
                hint: "Усі.",
                explanation: ["`Promise.all` падає на першій помилці; `allSettled` — збирає всі результати."],
                refs: [R.promiseAll]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "sort", lang: "ts",
                context: "Ціни 1, 9, 10 відсортовані правильно, а тест падає.",
                code: [
                    "test('prices are sorted ascending', async ({ page }) => {",
                    "  const texts = await page.getByTestId('price').allTextContents();",
                    "  const prices = texts.map(Number);",
                    "  const expected = [...prices].sort();",
                    "  expect(prices).toEqual(expected);",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  const expected = [...prices].sort((a, b) => a - b);",
                notes: { 2: "Тексти всіх цін.", 3: "Перетворення на числа — правильно (якщо текст без валюти).", 5: "Порівняння з копією — правильно." },
                hint: "Як `sort()` порівнює числа без функції?",
                explanation: ["`sort()` без функції сортує як рядки: [1, 10, 9]. Для чисел — `(a, b) => a - b`."],
                refs: [R.sort]
            },
            {
                id: "b-002", type: "bug", level: "advanced", category: "Async у циклах", lang: "ts",
                context: "Тест «усі користувачі активні» проходить, навіть коли один заблокований.",
                code: [
                    "test('all users are active', async ({ page }) => {",
                    "  await page.goto('/admin/users');",
                    "  const rows = await page.getByRole('row').all();",
                    "  rows.forEach(async row => await expect(row.getByTestId('status')).toHaveText('Активний'));",
                    "});"
                ].join("\n"),
                bug: 4,
                fix: "  for (const row of rows) await expect(row.getByTestId('status')).toHaveText('Активний');",
                notes: { 2: "Перехід на сторінку.", 3: "`all()` — список рядків (краще після перевірки кількості)." },
                hint: "Хто чекає async-колбеки forEach?",
                explanation: ["forEach не чекає Promise: тест завершується, а перевірки — ні. `for...of` з `await` виконує їх по черзі."],
                refs: [R.pwAll]
            },
            {
                id: "b-003", type: "bug", level: "basic", category: "find", lang: "ts",
                context: "У поле Email вводиться «undefined».",
                code: [
                    "const users = await loadUsers();",
                    "const admin = users.filter(u => u.role === 'admin');",
                    "await page.getByLabel('Email').fill(admin.email);",
                    "await page.getByLabel('Пароль').fill(admin.password);"
                ].join("\n"),
                bug: 2,
                fix: "const admin = users.find(u => u.role === 'admin');",
                notes: { 1: "Тестові користувачі.", 3: "Поле за label — добре.", 4: "Пароль з тих самих даних." },
                hint: "Що повертає `filter`?",
                explanation: ["`filter` повертає масив, а в масиву немає `email`. Один елемент — `find` (і перевірити, що знайдено)."],
                refs: [R.find]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "Spread", lang: "js",
                context: "`buildUser({ role: 'admin' })` повертає користувача з роллю viewer.",
                code: [
                    "const defaults = { role: 'viewer', active: true, locale: 'uk' };",
                    "function buildUser(overrides = {}) {",
                    "  return { ...overrides, ...defaults };",
                    "}",
                    "const admin = buildUser({ role: 'admin' });"
                ].join("\n"),
                bug: 3,
                fix: "  return { ...defaults, ...overrides };",
                notes: { 1: "Значення за замовчуванням.", 2: "Параметр за замовчуванням — захист від виклику без аргументів.", 5: "Очікуємо роль admin." },
                hint: "Який spread перемагає?",
                explanation: ["Пізніший spread перезаписує попередній. Перевизначення — останніми."],
                refs: [R.spread]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "sort", lang: "ts",
                prompt: "Напиши перевірку, що список імен в UI відсортований за алфавітом.",
                code: [
                    "const names = await page.getByTestId('name').allTextContents();",
                    "const sorted = names.sort();",
                    "expect(names).toEqual(sorted);"
                ].join("\n"),
                issues: [
                    { text: "`sort` змінює `names` і повертає той самий масив — перевірка завжди зелена", real: true, why: "Сортувати копію: `[...names].sort(...)`." },
                    { text: "`sort()` порівнює коди символів: «Ґ», «Є», «І» і великі літери стануть не на свої місця", real: true, why: "`(a, b) => a.localeCompare(b, 'uk')`." },
                    { text: "`toEqual` не порівнює масиви", real: false, why: "Порівнює поелементно." },
                    { text: "`allTextContents` не можна використовувати з `await`", real: false, why: "Він повертає Promise — `await` потрібен." }
                ],
                explanation: [{ code: "const names = (await page.getByTestId('name').allTextContents()).map(t => t.trim());\nexpect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'uk')));" }],
                refs: [R.sort]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Async у циклах", lang: "ts",
                prompt: "Створи користувачів через API для тесту.",
                code: [
                    "const users = [];",
                    "emails.forEach(async email => {",
                    "  const res = await request.post('/api/users', { data: { email } });",
                    "  users.push(await res.json());",
                    "});",
                    "expect(users).toHaveLength(emails.length);"
                ].join("\n"),
                issues: [
                    { text: "forEach не чекає async-колбеків — на момент перевірки `users` ще порожній", real: true, why: "`await Promise.all(emails.map(...))`." },
                    { text: "Немає перевірки статусу відповідей", real: true, why: "`await expect(res).toBeOK()` у кожному запиті." },
                    { text: "`push` не можна викликати в async-функції", real: false, why: "Можна." },
                    { text: "`const users = []` не можна доповнювати, бо `const`", real: false, why: "`const` забороняє перепризначення, а не зміну масиву." }
                ],
                explanation: [{ code: "const users = await Promise.all(emails.map(async email => {\n  const res = await request.post('/api/users', { data: { email } });\n  await expect(res).toBeOK();\n  return res.json();\n}));" }],
                refs: [R.promiseAll]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Об'єкти", lang: "js",
                prompt: "Напиши функцію, що залишає в об'єкті лише вказані поля.",
                code: [
                    "function pickFields(obj, fields) {",
                    "  const result = {};",
                    "  for (const key in obj) {",
                    "    if (fields.indexOf(key)) result[key] = obj[key];",
                    "  }",
                    "  return result;",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`indexOf` повертає 0 для першого поля (falsy) і -1 для відсутніх (truthy) — логіка навпаки", real: true, why: "`fields.includes(key)`." },
                    { text: "`for...in` обходить і успадковані властивості", real: true, why: "Надійніше `Object.entries(obj)` або `Object.fromEntries(fields.map(f => [f, obj[f]]))`." },
                    { text: "`result` треба оголосити через `let`, бо об'єкт змінюється", real: false, why: "`const` дозволяє змінювати вміст об'єкта." },
                    { text: "Квадратні дужки не можна використовувати для доступу до полів", real: false, why: "Можна — це доступ за динамічним ключем." }
                ],
                explanation: [{ code: "const pickFields = (obj, fields) =>\n  Object.fromEntries(fields.filter(f => Object.hasOwn(obj, f)).map(f => [f, obj[f]]));" }],
                refs: [R.entries, R.includes]
            },
            {
                id: "ai-004", type: "review", level: "basic", category: "JSON", lang: "ts",
                prompt: "Перевір відповідь `/api/users/1`.",
                code: [
                    "const body = await res.json();",
                    "expect(body).toEqual({ id: 1, email: 'ann@example.com', createdAt: new Date('2026-12-01') });",
                    "expect(JSON.stringify(body.tags)).toBe(JSON.stringify(['b', 'a']));"
                ].join("\n"),
                issues: [
                    { text: "У JSON дата — рядок, а очікується об'єкт `Date`: перевірка ніколи не пройде", real: true, why: "Порівнювати рядок або `expect.any(String)` + окрема перевірка формату." },
                    { text: "Порівняння через `JSON.stringify` залежить від порядку й дає нечитабельний diff", real: true, why: "`toEqual`; якщо порядок не важливий — `expect.arrayContaining` чи сортування обох." },
                    { text: "`toEqual` не порівнює вкладені об'єкти", real: false, why: "Порівнює рекурсивно." },
                    { text: "`res.json()` треба викликати без `await`", real: false, why: "Він повертає Promise." }
                ],
                explanation: [{ code: "expect(body).toEqual({ id: 1, email: 'ann@example.com', createdAt: expect.any(String), tags: expect.arrayContaining(['a', 'b']) });" }],
                refs: [R.json, R.pwAssertions]
            },
            {
                id: "ai-005", type: "review", level: "advanced", category: "reduce", lang: "js",
                prompt: "Прибери дублікати email і згрупуй користувачів за роллю.",
                code: [
                    "const unique = emails.filter((e, i) => emails.indexOf(e) === i);",
                    "const byRole = users.reduce((acc, u) => {",
                    "  acc[u.role].push(u);",
                    "  return acc;",
                    "}, {});"
                ].join("\n"),
                issues: [
                    { text: "`acc[u.role]` спершу undefined — `push` впаде з TypeError", real: true, why: "`(acc[u.role] ??= []).push(u)`." },
                    { text: "Дублікати з різним регістром (Ann@ і ann@) лишаться", real: true, why: "Порівнювати `toLowerCase()`; або `new Set(emails.map(e => e.toLowerCase()))`." },
                    { text: "Видалення дублікатів через `filter` + `indexOf` не працює", real: false, why: "Працює (хоч `new Set` коротший і швидший)." },
                    { text: "`reduce` не можна викликати з об'єктом як початковим значенням", real: false, why: "Можна — так і групують." }
                ],
                explanation: ["Групування — класичний приклад `reduce` з об'єктом-акумулятором."],
                refs: [R.reduce]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Playwright",
                task: "Розстав кроки перевірки, що ціни в UI відсортовані за зростанням.",
                steps: [
                    "дочекатися списку (`toHaveCount`)",
                    "отримати тексти (`allTextContents`)",
                    "прибрати валюту й пробіли",
                    "перетворити на числа (`Number`)",
                    "порівняти з копією, відсортованою `(a, b) => a - b`"
                ],
                hint: "Дочекатися → прочитати → почистити → числа → порівняти.",
                explanation: ["Кожен крок закриває окрему пастку: незавантажений список, рядки замість чисел, рядкове сортування."],
                refs: [R.sort, R.pwTexts]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "Об'єкти",
                task: "Розстав кроки порівняння відповіді API з очікуваним об'єктом.",
                steps: [
                    "розібрати тіло (`await res.json()`)",
                    "відкинути поля, що змінюються (id, дати) через деструктуризацію з rest",
                    "нормалізувати решту (порядок масивів, регістр)",
                    "порівняти `toEqual` з очікуваним"
                ],
                hint: "Розібрати → відкинути змінне → нормалізувати → порівняти.",
                explanation: ["Змінні поля перевіряють окремо: формат дати, тип id."],
                refs: [R.destructuring, R.pwAssertions]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "Мутація",
                front: "Які методи масиву змінюють його?",
                back: ["`push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`. Нові масиви повертають `map`, `filter`, `slice`, `concat`, `toSorted`, spread."],
                keyPoints: ["sort і reverse змінюють", "map/filter — нові", "копія перед sort"],
                refs: [R.array]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "map і filter",
                front: "map, filter, find — що повертають?",
                back: ["`map` — новий масив тієї ж довжини. `filter` — масив відповідних (можливо порожній). `find` — перший елемент або undefined."],
                keyPoints: ["map — та сама довжина", "filter — масив", "find — елемент або undefined"],
                refs: [R.map, R.filter, R.find]
            },
            {
                id: "f-003", type: "flash", level: "advanced", category: "some та every",
                front: "Пастка every.",
                back: ["`[].every(...)` — true. Перевірка «усі рядки X» на порожньому списку пройде — спершу перевір кількість (`toHaveCount`, `length > 0`)."],
                keyPoints: ["[].every — true", "спершу кількість"],
                refs: [R.every]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "sort",
                front: "Як правильно сортувати?",
                back: ["Без функції `sort` порівнює рядки: [10, 9, 1] → [1, 10, 9]. Числа — `(a, b) => a - b`, тексти — `a.localeCompare(b, 'uk')`. Копію — `[...arr].sort(...)`."],
                keyPoints: ["рядкове за замовчуванням", "a - b", "localeCompare", "копія"],
                refs: [R.sort]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "reduce",
                front: "reduce: правила.",
                back: ["`arr.reduce((acc, x) => ..., initial)` — завжди з початковим значенням. Сума — `0`, групування — `{}` з `(acc[k] ??= []).push(x)`."],
                keyPoints: ["початкове значення", "сума", "групування"],
                refs: [R.reduce]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Деструктуризація",
                front: "Деструктуризація: що варто знати.",
                back: ["`const { a, b = 1 } = obj` — значення за замовчуванням лише для undefined. `const { password, ...rest } = user` — прибрати поле. `({ page }) =>` у Playwright — теж деструктуризація."],
                keyPoints: ["default — для undefined", "rest", "({ page })"],
                refs: [R.destructuring]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: "Spread",
                front: "Spread і порядок.",
                back: ["`{ ...a, ...b }` — поля з `b` перемагають. Фабрики: `{ ...defaults, ...overrides }`. Копія неглибока."],
                keyPoints: ["пізніший перемагає", "defaults → overrides", "неглибока"],
                refs: [R.spread]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "JSON",
                front: "Що губить JSON?",
                back: ["`JSON.stringify` викидає undefined і функції, дати перетворює на рядки. `JSON.parse` дає дати рядками. null зберігається."],
                keyPoints: ["undefined викидається", "дати — рядки", "null лишається"],
                refs: [R.json]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Async у циклах",
                front: "Async у циклах.",
                back: ["`forEach(async ...)` не чекає. Послідовно — `for (const x of xs) await ...`. Паралельно — `await Promise.all(xs.map(async x => ...))`."],
                keyPoints: ["не forEach", "for...of + await", "Promise.all + map"],
                refs: [R.promiseAll]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Playwright",
                front: "Списки в Playwright.",
                back: ["Web-first: `await expect(list).toHaveText([...])`. `allTextContents()` → `map(trim)` → `toEqual`. `all()` не чекає — спершу `toHaveCount`, потім `for...of`."],
                keyPoints: ["toHaveText([...])", "allTextContents + trim", "all() після toHaveCount"],
                refs: [R.pwAll, R.pwTexts]
            }
        ]
    });
})();
