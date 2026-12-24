/**
 * Topic: how JavaScript actually runs your code — types and typeof quirks, number precision,
 * equality and coercion, truthy/falsy and `||` vs `??`, var/let/const with scope, hoisting and the
 * TDZ, closures, `this` (lost in callbacks, arrows, bind), and values vs references.
 *
 * "What does it print" questions carry `runnable: true`: content tests execute the snippet
 * in Node and require the correct option to match the real output.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 */
(function () {
    const MDN = "https://developer.mozilla.org/en-US/docs";
    const JS = `${MDN}/Web/JavaScript`;
    const R = {
        dataStructures: { title: "MDN: JavaScript data types and data structures", url: `${JS}/Guide/Data_structures` },
        typeofOp: { title: "MDN: typeof", url: `${JS}/Reference/Operators/typeof` },
        equality: { title: "MDN: Equality comparisons and sameness", url: `${JS}/Equality_comparisons_and_sameness` },
        truthy: { title: "MDN: Truthy", url: `${MDN}/Glossary/Truthy` },
        falsy: { title: "MDN: Falsy", url: `${MDN}/Glossary/Falsy` },
        nullish: { title: "MDN: Nullish coalescing operator (??)", url: `${JS}/Reference/Operators/Nullish_coalescing` },
        letStmt: { title: "MDN: let (temporal dead zone)", url: `${JS}/Reference/Statements/let` },
        hoisting: { title: "MDN: Hoisting", url: `${MDN}/Glossary/Hoisting` },
        closures: { title: "MDN: Closures", url: `${JS}/Closures` },
        thisOp: { title: "MDN: this", url: `${JS}/Reference/Operators/this` },
        bind: { title: "MDN: Function.prototype.bind()", url: `${JS}/Reference/Global_Objects/Function/bind` },
        arrows: { title: "MDN: Arrow function expressions", url: `${JS}/Reference/Functions/Arrow_functions` },
        spread: { title: "MDN: Spread syntax", url: `${JS}/Reference/Operators/Spread_syntax` },
        structuredClone: { title: "MDN: structuredClone()", url: `${MDN}/Web/API/Window/structuredClone` },
        freeze: { title: "MDN: Object.freeze()", url: `${JS}/Reference/Global_Objects/Object/freeze` },
        closeTo: { title: "Playwright: toBeCloseTo", url: "https://playwright.dev/docs/api/class-genericassertions#generic-assertions-to-be-close-to" }
    };

    QS.registerTopic({
        id: "js-core",
        sources: [R.dataStructures, R.equality, R.closures, R.thisOp],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Змінні — як підписані коробки: `const` — коробку не можна замінити іншою (хоча вміст об'єкта в ній змінювати можна), `let` — можна, а `var` — стара коробка з дивними правилами, якої краще уникати.",
            qa: "більшість «дивних» багів у тестах — це `==` замість `===`, неочікуваний `this` або спільна змінна, яку змінив інший код."
        },
        intro: [
            {
                title: "Типи й typeof",
                blocks: [
                    { list: [
                        "**примітиви**: `string`, `number`, `boolean`, `undefined`, `null`, `bigint`, `symbol` — копіюються за значенням;",
                        "**об'єкти**: усе інше — об'єкти, масиви, функції, дати — передаються за посиланням;",
                        "`typeof null === 'object'` — історична помилка мови; `typeof []` теж `'object'` — масив перевіряють `Array.isArray`;",
                        "`NaN` — «не число» типу number; `NaN === NaN` — false, перевірка — `Number.isNaN`;",
                        "числа — з плаваючою комою: `0.1 + 0.2 !== 0.3` (насправді виходить `0.30000000000000004`); гроші рахують у копійках, а в тестах — `toBeCloseTo`."
                    ] },
                    { code: "typeof 'a'        // 'string'\ntypeof undefined  // 'undefined'\ntypeof null       // 'object'  (!)\nArray.isArray([]) // true\nNumber.isNaN(Number('abc'))  // true" }
                ]
            },
            {
                title: "Порівняння й приведення типів",
                blocks: [
                    { simple: "`==` — як вахтер, що пускає за схожим обличчям: `'1' == 1` — «та це ж він». `===` перевіряє ще й паспорт: тип теж має збігатися." },
                    { list: [
                        "`===` порівнює без приведення типів — використовуй його завжди;",
                        "`==` спершу приводить типи: `0 == ''`, `'1' == 1` — true; виняток, який знають усі: `x == null` ловить і `null`, і `undefined`;",
                        "`+` з рядком — склеювання: `'5' + 3 === '53'`, а `-`, `*` приводять до числа: `'5' - 3 === 2`;",
                        "**falsy**: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`; усе інше — truthy, зокрема `'0'`, `[]`, `{}`;",
                        "`a || b` підставляє `b` для **будь-якого** falsy (і для `0`, `''`); `a ?? b` — лише для `null` і `undefined`."
                    ] },
                    { code: "const retries = config.retries || 2;   // 0 becomes 2 (!)\nconst retries2 = config.retries ?? 2;  // 0 stays 0" }
                ]
            },
            {
                title: "var, let, const і область видимості",
                blocks: [
                    { list: [
                        "`let` і `const` — **блочні** (видимі в `{ }`), `var` — функціональний і «просочується» з блоків;",
                        "**hoisting**: оголошення піднімаються вгору області; `var` до присвоєння — `undefined`, `let`/`const` — `ReferenceError` (temporal dead zone);",
                        "`const` забороняє **перепризначити** змінну, але не змінювати об'єкт: `const user = {}; user.name = 'Ann'` працює; заморозити — `Object.freeze` (неглибоко);",
                        "правило: `const` за замовчуванням, `let` — коли значення змінюється, `var` — не використовувати."
                    ] },
                    { code: "if (true) {\n  var a = 1;\n  let b = 2;\n}\nconsole.log(a);  // 1\nconsole.log(b);  // ReferenceError: b is not defined" }
                ]
            },
            {
                title: "Замикання (closures)",
                blocks: [
                    { simple: "Closure — як рюкзак, який функція бере з собою: усе, що лежало поруч, коли її створили, вона несе далі й може використати навіть пізніше, в іншому місці." },
                    "Функція **пам'ятає змінні** області, де її створено, навіть після того, як та область завершилася. На цьому побудовані лічильники, фабрики, кеші й fixtures.",
                    { list: [
                        "кожен виклик фабрики створює **свою** копію змінних;",
                        "пастка `var` у циклі: усі функції бачать одну змінну `i` з фінальним значенням; з `let` кожна ітерація має свою `i`;",
                        "у тестах: генератор унікальних даних, лічильник викликів у моку."
                    ] },
                    { code: "function makeEmailFactory(prefix) {\n  let n = 0;\n  return () => `${prefix}+${++n}@example.com`;\n}\nconst nextEmail = makeEmailFactory('qa');\nnextEmail();  // 'qa+1@example.com'\nnextEmail();  // 'qa+2@example.com'" }
                ]
            },
            {
                title: "this",
                blocks: [
                    { list: [
                        "`this` визначається **способом виклику**, а не місцем оголошення;",
                        "`obj.method()` — `this` = `obj`; той самий метод, переданий як колбек (`arr.forEach(obj.method)`), втрачає `this`;",
                        "**стрілкова функція** не має власного `this` — бере його з оточення; тому стрілки зручні всередині методів;",
                        "`fn.bind(obj)` — нова функція з закріпленим `this`;",
                        "у класах (Page Object) метод, переданий кудись окремо, — типова причина `Cannot read properties of undefined (reading 'page')`."
                    ] },
                    { code: "class CartPage {\n  constructor(page) { this.page = page; }\n  async remove(name) { /* uses this.page */ }\n}\nconst cart = new CartPage(page);\n\nnames.forEach(cart.remove);              // this is lost\nnames.forEach(name => cart.remove(name)); // ok\nnames.forEach(cart.remove.bind(cart));    // ok" }
                ]
            },
            {
                title: "Значення й посилання",
                blocks: [
                    { simple: "Об'єкт у змінній — не сам будинок, а його адреса. Скопіювати змінну — дати другу адресу того самого будинку: пофарбує він стіну — пофарбована вона й для тебе." },
                    { list: [
                        "змінна з об'єктом зберігає **посилання**: дві змінні можуть вказувати на той самий об'єкт;",
                        "`{ ...obj }` і `[...arr]` — **неглибока** копія: вкладені об'єкти й масиви лишаються спільними;",
                        "глибока копія — `structuredClone(obj)`;",
                        "`===` для об'єктів порівнює посилання: `{ a: 1 } === { a: 1 }` — false; у тестах вміст порівнює `toEqual`, а не `toBe`;",
                        "мутація спільних тестових даних — джерело залежних і flaky тестів: один тест змінив «шаблон», інший отримав зіпсований."
                    ] },
                    { code: "const base = { role: 'viewer', tags: ['a'] };\nconst copy = { ...base };\ncopy.role = 'admin';   // base.role is still 'viewer'\ncopy.tags.push('b');   // base.tags is ['a', 'b'] too (!)" }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer: what does it print (runnable) + concepts
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "typeof",
                question: "Що виведе код?",
                snippet: "console.log(typeof null, typeof [], typeof undefined);",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "object object undefined", why: "Так: `typeof null` — історична помилка, а масив — об'єкт." },
                    { text: "null array undefined", why: "`typeof` не повертає ні «null», ні «array»." },
                    { text: "null object undefined", why: "`typeof null` — «object»." },
                    { text: "object array undefined", why: "Масив — це «object»; перевірка — `Array.isArray`." }
                ],
                answer: 0,
                explanation: ["Для масивів — `Array.isArray(x)`, для null — `x === null`."],
                refs: [R.typeofOp]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "Числа",
                question: "Що виведе код?",
                snippet: "console.log(0.1 + 0.2 === 0.3);\nconsole.log((0.1 + 0.2).toFixed(2) === '0.30');",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "true, true", why: "`0.1 + 0.2` — це 0.30000000000000004." },
                    { text: "false, false", why: "Після `toFixed(2)` рядок дорівнює «0.30»." },
                    { text: "false, true", why: "Так: двійкові дроби неточні; округлення рятує." },
                    { text: "true, false", why: "Навпаки." }
                ],
                answer: 2,
                explanation: ["У тестах сум: `expect(total).toBeCloseTo(0.3)` або рахувати в копійках цілими числами."],
                refs: [R.dataStructures, R.closeTo]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Приведення типів",
                question: "Що виведе код?",
                snippet: "console.log('5' + 3, '5' - 3);",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "8 2", why: "`+` з рядком склеює, а не додає." },
                    { text: "53 2", why: "Так: `+` склеює рядки, `-` приводить до числа." },
                    { text: "53 53", why: "Для рядків немає «віднімання», тож `-` перетворює на числа." },
                    { text: "8 8", why: "Перший вираз — склеювання." }
                ],
                answer: 1,
                explanation: ["Типовий баг тестів: сума цін з `textContent` (рядки) замість чисел. Спершу `Number(...)`."],
                refs: [R.equality]
            },
            {
                id: "mc-004", type: "mc", level: "advanced", category: "Порівняння",
                question: "Що виведе код?",
                snippet: "console.log(0 == '', null == undefined, null === undefined);",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "false true false", why: "`0 == ''`: порожній рядок приводиться до 0." },
                    { text: "true false false", why: "`null == undefined` — спеціальне правило: true." },
                    { text: "false false false", why: "`==` приводить типи." },
                    { text: "true true false", why: "Так: `==` приводить типи, `===` — ні." }
                ],
                answer: 3,
                explanation: ["Використовуй `===`. Єдиний поширений `==` — `x == null` як перевірка на обидва «порожні» значення."],
                refs: [R.equality]
            },
            {
                id: "mc-005", type: "mc", level: "basic", category: "|| та ??",
                question: "Що виведе код?",
                snippet: "const qty = 0;\nconsole.log(qty || 10, qty ?? 10);",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "10 0", why: "Так: `||` замінює будь-який falsy, `??` — лише null і undefined." },
                    { text: "0 0", why: "`0` — falsy, тож `||` підставить 10." },
                    { text: "10 10", why: "`??` не чіпає 0." },
                    { text: "0 10", why: "Навпаки." }
                ],
                answer: 0,
                explanation: ["Для налаштувань, де 0 — валідне значення (retries, timeout, кількість), — тільки `??`."],
                refs: [R.nullish]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "Hoisting",
                question: "Що виведе код?",
                snippet: "console.log(typeof a);\nvar a = 1;",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "number", why: "Присвоєння ще не виконалося." },
                    { text: "ReferenceError", why: "Так було б з `let`; `var` піднімається зі значенням undefined." },
                    { text: "undefined", why: "Так: оголошення `var` піднімається, присвоєння — ні." },
                    { text: "object", why: "Ні." }
                ],
                answer: 2,
                explanation: ["З `let a = 1` той самий код дав би ReferenceError: змінна в temporal dead zone."],
                refs: [R.hoisting, R.letStmt]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "Замикання",
                question: "Що виведе код?",
                snippet: "const fns = [];\nfor (var i = 0; i < 3; i++) fns.push(() => i);\nconsole.log(fns.map(f => f()).join(' '));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "0 1 2", why: "Так було б з `let`." },
                    { text: "undefined undefined undefined", why: "Змінна існує й має значення." },
                    { text: "2 2 2", why: "Цикл завершується, коли `i` стає 3." },
                    { text: "3 3 3", why: "Так: одна спільна `var i`, і на момент виклику вона вже 3." }
                ],
                answer: 3,
                explanation: ["`let` у заголовку циклу створює нову змінну на кожну ітерацію."],
                refs: [R.closures]
            },
            {
                id: "mc-008", type: "mc", level: "basic", category: "Замикання",
                question: "Що виведе код?",
                snippet: "function makeCounter() {\n  let n = 0;\n  return () => ++n;\n}\nconst a = makeCounter();\nconst b = makeCounter();\na();\na();\nconsole.log(a(), b());",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "3 3", why: "Лічильники незалежні." },
                    { text: "3 1", why: "Так: кожен виклик фабрики має свою `n`." },
                    { text: "1 1", why: "`a` вже викликали двічі." },
                    { text: "2 1", why: "Третій виклик `a()` повертає 3." }
                ],
                answer: 1,
                explanation: ["Так працюють генератори унікальних тестових даних: кожна фабрика — свій стан."],
                refs: [R.closures]
            },
            {
                id: "mc-009", type: "mc", level: "advanced", category: "this",
                question: "Що виведе код?",
                snippet: "const page = {\n  name: 'Cart',\n  title() { return this && this.name; }\n};\nconst fn = page.title;\nconsole.log(page.title(), fn());",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "Cart undefined", why: "Так: окремо викликана функція втратила `this`." },
                    { text: "Cart Cart", why: "`this` визначається способом виклику, а не місцем оголошення." },
                    { text: "undefined undefined", why: "Виклик через `page.` має правильний `this`." },
                    { text: "undefined Cart", why: "Навпаки." }
                ],
                answer: 0,
                explanation: ["У strict-режимі (модулі, класи) `fn()` взагалі впаде: `this` буде undefined."],
                refs: [R.thisOp]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "this",
                question: "Що виведе код?",
                snippet: "const counter = {\n  count: 0,\n  start() {\n    [1, 2, 3].forEach(() => this.count++);\n    return this.count;\n  }\n};\nconsole.log(counter.start());",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "0", why: "Стрілка бере `this` методу — лічильник змінюється." },
                    { text: "NaN", why: "`this.count` — число на об'єкті." },
                    { text: "TypeError", why: "Стрілкова функція не втрачає `this`." },
                    { text: "3", why: "Так: стрілкова функція бере `this` з методу `start`." }
                ],
                answer: 3,
                explanation: ["Зі звичайною `function () { this.count++ }` усередині forEach `this` був би іншим."],
                refs: [R.arrows]
            },
            {
                id: "mc-011", type: "mc", level: "basic", category: "Посилання",
                question: "Що виведе код?",
                snippet: "const base = { role: 'viewer', tags: ['a'] };\nconst copy = { ...base };\ncopy.role = 'admin';\ncopy.tags.push('b');\nconsole.log(base.role, base.tags.length);",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "admin 2", why: "Поле верхнього рівня скопійоване — `base.role` не змінився." },
                    { text: "viewer 1", why: "Масив спільний: push змінив і `base.tags`." },
                    { text: "viewer 2", why: "Так: spread — неглибока копія." },
                    { text: "admin 1", why: "Навпаки." }
                ],
                answer: 2,
                explanation: ["Глибока копія — `structuredClone(base)`."],
                refs: [R.spread, R.structuredClone]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Truthy й falsy",
                question: "Що виведе код?",
                snippet: "console.log(Boolean('0'), Boolean(0), Boolean([]), Boolean(''));",
                snippetLang: "js", runnable: true,
                options: [
                    { text: "false false false false", why: "Непорожній рядок і масив — truthy." },
                    { text: "true false true false", why: "Так: '0' і [] — truthy, 0 і '' — falsy." },
                    { text: "false false true false", why: "Рядок '0' непорожній — truthy." },
                    { text: "true true true false", why: "Число 0 — falsy." }
                ],
                answer: 1,
                explanation: ["Пастка: `if (items)` для порожнього масиву — true. Перевіряй `items.length`."],
                refs: [R.truthy, R.falsy]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "Посилання",
                question: "Чому `expect({ id: 1 }).toBe({ id: 1 })` падає?",
                options: [
                    { text: "`toBe` для об'єктів порівнює посилання; це два різні об'єкти — для вмісту потрібен `toEqual`", why: "Так." },
                    { text: "Числа треба порівнювати через `toBeCloseTo`", why: "Тут ціле число; справа в об'єктах." },
                    { text: "Бракує `await`", why: "Синхронна перевірка." },
                    { text: "У об'єктів різний порядок ключів", why: "Ключ один, і справа в посиланнях." }
                ],
                answer: 0,
                explanation: ["`toBe` — `Object.is`, як `===`. `toEqual` рекурсивно порівнює вміст."],
                refs: [R.equality]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "TDZ",
                question: "Що станеться в `console.log(x); let x = 1;`?",
                options: [
                    { text: "Виведе undefined", why: "Так було б з `var`." },
                    { text: "Виведе 1", why: "Присвоєння ще не виконалося." },
                    { text: "Нічого: рядок пропуститься", why: "Код виконується по черзі." },
                    { text: "ReferenceError: змінна в temporal dead zone до свого оголошення", why: "Так: `let`/`const` недоступні до рядка оголошення." }
                ],
                answer: 3,
                explanation: ["TDZ ловить використання змінної раніше, ніж вона готова, — це корисна помилка."],
                refs: [R.letStmt]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Порівняння", lang: "js",
                context: "Порівняй статус без приведення типів.",
                task: "Допиши оператор.",
                code: "if (status {{blank}} 200) {}",
                accept: ["==="],
                mistakes: [{ match: "^==$", example: "==", say: "`==` приводить типи: '200' == 200 — true." }],
                hint: "Строга рівність.",
                explanation: ["`===` — порівняння без приведення типів."],
                refs: [R.equality]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "|| та ??", lang: "js",
                context: "`retries: 0` — валідне значення; за замовчуванням — 2.",
                task: "Допиши оператор.",
                code: "const retries = config.retries {{blank}} 2;",
                accept: ["??"],
                mistakes: [{ match: "^\\|\\|$", example: "||", say: "`||` замінить і 0 на 2." }],
                hint: "Nullish coalescing.",
                explanation: ["`??` підставляє значення лише для null і undefined."],
                refs: [R.nullish]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "Числа", lang: "js",
                context: "Ціна з UI не перетворилася на число. Перевір на NaN.",
                task: "Допиши метод.",
                code: "if (Number.{{blank}}(price)) throw new Error('Price is not a number');",
                accept: ["isNaN"],
                hint: "is…",
                explanation: ["`NaN === NaN` — false, тому лише `Number.isNaN`."],
                refs: [R.dataStructures]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "var, let, const", lang: "js",
                context: "Адреса середовища не змінюється.",
                task: "Допиши ключове слово.",
                code: "{{blank}} baseURL = 'https://staging.example.com';",
                accept: ["const"],
                hint: "Константа.",
                explanation: ["`const` за замовчуванням, `let` — коли значення змінюється."],
                refs: [R.letStmt]
            },
            {
                id: "w-005", type: "write", level: "advanced", category: "Замикання", lang: "js",
                context: "Код має вивести 0, 1, 2.",
                task: "Допиши ключове слово.",
                code: "for ({{blank}} i = 0; i < 3; i++) setTimeout(() => console.log(i));",
                accept: ["let"],
                mistakes: [{ match: "^var$", example: "var", say: "З `var` усі колбеки побачать фінальне значення 3." }],
                hint: "Блочна змінна.",
                explanation: ["`let` створює нову змінну на кожній ітерації."],
                refs: [R.closures]
            },
            {
                id: "w-006", type: "write", level: "advanced", category: "this", lang: "js",
                context: "Метод передається колбеком; закріпи `this`.",
                task: "Допиши метод.",
                code: "const remove = cart.remove.{{blank}}(cart);",
                accept: ["bind"],
                hint: "Прив'язати.",
                explanation: ["`bind` повертає нову функцію з фіксованим `this`."],
                refs: [R.bind]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "this", lang: "text",
                context: "Функції, що не мають власного `this` і беруть його з оточення.",
                task: "Як вони називаються?",
                accept: ["arrow functions", "arrow function", "стрілкові функції", "стрілочні функції"],
                hint: "=>",
                explanation: ["Стрілкові функції зручні як колбеки всередині методів."],
                refs: [R.arrows]
            },
            {
                id: "w-008", type: "write", level: "basic", category: "Посилання", lang: "js",
                context: "Неглибока копія об'єкта.",
                task: "Допиши оператор.",
                code: "const copy = { {{blank}}user };",
                accept: ["..."],
                hint: "Три крапки.",
                explanation: ["Spread копіює верхній рівень; вкладені об'єкти лишаються спільними."],
                refs: [R.spread]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "Посилання", lang: "js",
                context: "Глибока копія тестових даних з вкладеними масивами.",
                task: "Допиши вбудовану функцію.",
                code: "const copy = {{blank}}(template);",
                accept: ["structuredClone"],
                hint: "structured…",
                explanation: ["`structuredClone` є в браузерах і в Node 17+."],
                refs: [R.structuredClone]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "var, let, const", lang: "js",
                context: "Заборони змінювати об'єкт ролей (неглибоко).",
                task: "Допиши метод.",
                code: "const ROLES = Object.{{blank}}({ admin: 'admin', viewer: 'viewer' });",
                accept: ["freeze"],
                hint: "Заморозити.",
                explanation: ["`const` не робить об'єкт незмінним; `Object.freeze` — робить (лише верхній рівень)."],
                refs: [R.freeze]
            },
            {
                id: "w-011", type: "write", level: "basic", category: "Замикання", lang: "text",
                context: "Функція, що пам'ятає змінні області, де її створено.",
                task: "Як це називається?",
                accept: ["closure", "замикання"],
                hint: "Англійською — closure.",
                explanation: ["Closure — основа фабрик, лічильників і кешів."],
                refs: [R.closures]
            },
            {
                id: "w-012", type: "write", level: "basic", category: "Числа", lang: "js",
                context: "Перевір суму з урахуванням неточності дробів.",
                task: "Допиши matcher.",
                code: "expect(0.1 + 0.2).{{blank}}(0.3);",
                accept: ["toBeCloseTo"],
                mistakes: [{ match: "^toBe$", example: "toBe", say: "`0.1 + 0.2` — це 0.30000000000000004; точна рівність не пройде." }],
                hint: "Близько до.",
                explanation: ["`toBeCloseTo(value, digits)` порівнює з точністю до знаків після коми."],
                refs: [R.closeTo]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "advanced", category: "this", lang: "js",
                context: "Код падає з «Cannot read properties of undefined (reading 'items')».",
                code: [
                    "const cart = {",
                    "  items: [],",
                    "  add(item) { this.items.push(item); },",
                    "};",
                    "['Mug', 'Pen'].forEach(cart.add);",
                    "console.log(cart.items.length);"
                ].join("\n"),
                bug: 5,
                fix: "['Mug', 'Pen'].forEach(item => cart.add(item));",
                notes: { 2: "Масив позицій — нормально.", 3: "Метод з `this` — правильно, якщо викликати як `cart.add()`.", 6: "Очікуємо 2." },
                hint: "Як викликається `add` усередині forEach?",
                explanation: ["Метод, переданий як колбек, втрачає `this`. Обгорни у стрілку або `cart.add.bind(cart)`."],
                refs: [R.thisOp, R.bind]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "|| та ??", lang: "js",
                context: "`buildOrder({ quantity: 0 })` для тесту валідації створює замовлення з 1 одиницею.",
                code: [
                    "function buildOrder(options = {}) {",
                    "  return {",
                    "    quantity: options.quantity || 1,",
                    "    discount: options.discount ?? 0,",
                    "  };",
                    "}"
                ].join("\n"),
                bug: 3,
                fix: "    quantity: options.quantity ?? 1,",
                notes: { 1: "Параметр за замовчуванням — захист від виклику без аргументів.", 4: "`??` — правильно: 0 лишиться 0." },
                hint: "Що `||` робить з нулем?",
                explanation: ["`||` замінює будь-який falsy, зокрема 0. Для значень за замовчуванням — `??`."],
                refs: [R.nullish]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Посилання", lang: "js",
                context: "Після виклику `makeAdmin()` у всіх наступних тестах звичайний користувач отримує право write.",
                code: [
                    "const defaultUser = { role: 'viewer', permissions: ['read'] };",
                    "function makeAdmin() {",
                    "  const user = { ...defaultUser };",
                    "  user.role = 'admin';",
                    "  user.permissions.push('write');",
                    "  return user;",
                    "}"
                ].join("\n"),
                bug: 5,
                fix: "  user.permissions = [...user.permissions, 'write'];",
                notes: { 3: "Копія верхнього рівня — `role` змінюється безпечно.", 4: "Не зачіпає `defaultUser`.", 6: "Повертаємо нового користувача." },
                hint: "Чий масив змінює `push`?",
                explanation: ["Spread — неглибока копія: `permissions` — той самий масив, що в `defaultUser`. Потрібен новий масив."],
                refs: [R.spread]
            },
            {
                id: "b-004", type: "bug", level: "basic", category: "Замикання", lang: "js",
                context: "Код виводить undefined замість «Save».",
                code: [
                    "const buttons = ['Save', 'Cancel', 'Delete'];",
                    "const handlers = [];",
                    "for (var i = 0; i < buttons.length; i++) {",
                    "  handlers.push(() => buttons[i]);",
                    "}",
                    "console.log(handlers[0]());"
                ].join("\n"),
                bug: 3,
                fix: "for (let i = 0; i < buttons.length; i++) {",
                notes: { 1: "Масив назв.", 4: "Замикання на `i` — нормально з `let`.", 6: "Очікуємо «Save»." },
                hint: "Скільки змінних `i` існує?",
                explanation: ["З `var` одна спільна `i`, і після циклу вона 3 — `buttons[3]` не існує. `let` дає кожній ітерації свою `i`."],
                refs: [R.closures]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Порівняння", lang: "js",
                prompt: "Напиши хелпери порівняння користувачів для тестів.",
                code: [
                    "function isSameUser(a, b) {",
                    "  return a == b;",
                    "}",
                    "function isAdmin(user) {",
                    "  return user.role == 'admin' || user.isAdmin == 'true';",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`a == b` для об'єктів порівнює посилання — два однакові користувачі з API будуть «різними»", real: true, why: "Порівнювати за id або вміст (`toEqual` у тестах)." },
                    { text: "`==` замість `===` — приведення типів", real: true, why: "`===` завжди." },
                    { text: "`user.isAdmin == 'true'` хибне для булевого `true`", real: true, why: "`true == 'true'` — false: рядок приводиться до NaN." },
                    { text: "Функції мають бути стрілковими, інакше не працюють", real: false, why: "Звичайні функції працюють так само." }
                ],
                explanation: [{ code: "const isSameUser = (a, b) => a.id === b.id;\nconst isAdmin = user => user.role === 'admin' || user.isAdmin === true;" }],
                refs: [R.equality]
            },
            {
                id: "ai-002", type: "review", level: "advanced", category: "Посилання", lang: "js",
                prompt: "Зроби фабрику тестових користувачів з перевизначенням полів.",
                code: [
                    "const baseUser = { email: 'ann@example.com', roles: ['viewer'] };",
                    "export function userWith(overrides) {",
                    "  return Object.assign(baseUser, overrides);",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`Object.assign(baseUser, ...)` змінює сам шаблон — кожен виклик псує дані для наступних", real: true, why: "`{ ...baseUser, ...overrides }` або `Object.assign({}, baseUser, overrides)`." },
                    { text: "Фіксований email — колізії при паралельних тестах", real: true, why: "Унікальний email на кожен виклик." },
                    { text: "Масив `roles` спільний для всіх створених користувачів", real: true, why: "Копіювати вкладене: `roles: [...baseUser.roles]` або `structuredClone`." },
                    { text: "`Object.assign` не існує в сучасному JS", real: false, why: "Існує." }
                ],
                explanation: [{ code: "let n = 0;\nexport function userWith(overrides = {}) {\n  return { email: `qa+${Date.now()}-${++n}@example.com`, roles: ['viewer'], ...overrides };\n}" }],
                refs: [R.spread]
            },
            {
                id: "ai-003", type: "review", level: "basic", category: "this", lang: "js",
                prompt: "Напиши Page Object логіну й прогони кроки з масиву.",
                code: [
                    "class LoginPage {",
                    "  constructor(page) {",
                    "    this.page = page;",
                    "  }",
                    "  async submit() {",
                    "    await this.page.getByRole('button', { name: 'Увійти' }).click();",
                    "  }",
                    "}",
                    "async function run(page) {",
                    "  const login = new LoginPage(page);",
                    "  const steps = [login.submit];",
                    "  for (const step of steps) await step();",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "Метод у масиві відірваний від об'єкта — `step()` викликається без `this` і впаде на `this.page`", real: true, why: "`() => login.submit()` або `login.submit.bind(login)`." },
                    { text: "Async-методи в класах заборонені", real: false, why: "Дозволені." },
                    { text: "Поля класу треба оголошувати над конструктором, інакше `this.page` не працює", real: false, why: "Присвоєння в конструкторі працює." },
                    { text: "`for...of` не можна використовувати з `await`", real: false, why: "Можна — так кроки виконуються послідовно." }
                ],
                explanation: ["У класах діє strict-режим: відірваний метод отримує `this === undefined`."],
                refs: [R.thisOp]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "|| та ??", lang: "js",
                prompt: "Зроби функцію, що зливає налаштування тестів зі значеннями за замовчуванням.",
                code: [
                    "const defaults = { retries: 2, timeout: 30000, headless: true };",
                    "function makeConfig(opts) {",
                    "  return {",
                    "    retries: opts.retries || defaults.retries,",
                    "    timeout: opts.timeout || defaults.timeout,",
                    "    headless: opts.headless || defaults.headless,",
                    "  };",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`retries: 0` перетвориться на 2", real: true, why: "`??` замість `||`." },
                    { text: "`headless: false` перетвориться на true — неможливо запустити з видимим браузером", real: true, why: "`??` або spread: `{ ...defaults, ...opts }`." },
                    { text: "Виклик без аргументів впаде: `opts` — undefined", real: true, why: "`function makeConfig(opts = {})`." },
                    { text: "Кома після останньої властивості — синтаксична помилка", real: false, why: "Trailing comma в об'єктах дозволена." }
                ],
                explanation: [{ code: "const makeConfig = (opts = {}) => ({ ...defaults, ...opts });" }],
                refs: [R.nullish, R.spread]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "typeof", lang: "js",
                prompt: "Напиши функцію, що описує тип значення з відповіді API.",
                code: [
                    "function kindOf(value) {",
                    "  if (typeof value === 'array') return 'list';",
                    "  if (typeof value === 'object') return 'object';",
                    "  if (value === NaN) return 'not a number';",
                    "  return typeof value;",
                    "}"
                ].join("\n"),
                issues: [
                    { text: "`typeof` ніколи не повертає 'array'", real: true, why: "`Array.isArray(value)`." },
                    { text: "`null` піде в гілку 'object'", real: true, why: "Спершу `value === null`." },
                    { text: "`value === NaN` завжди false", real: true, why: "`Number.isNaN(value)`." },
                    { text: "`typeof` повертає назви з великої літери ('Object')", real: false, why: "Малими літерами." }
                ],
                explanation: [{ code: "if (value === null) return 'null';\nif (Array.isArray(value)) return 'list';\nif (Number.isNaN(value)) return 'not a number';\nreturn typeof value;" }],
                refs: [R.typeofOp]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Область видимості",
                task: "Розстав, де JavaScript шукає змінну, яку використовує функція.",
                steps: [
                    "у поточному блоці чи функції",
                    "у зовнішній функції (замикання)",
                    "у модулі чи глобальній області",
                    "не знайшов — ReferenceError"
                ],
                hint: "Від найближчої області — назовні.",
                explanation: ["Це ланцюжок областей видимості (scope chain); на ньому й працюють замикання."],
                refs: [R.closures]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "this",
                task: "Розстав правила визначення `this` для звичайної функції від найсильнішого до найслабшого.",
                steps: [
                    "виклик з `new` — новий об'єкт",
                    "`bind`, `call`, `apply` — явно вказаний об'єкт",
                    "виклик як метод `obj.fn()` — `obj`",
                    "звичайний виклик `fn()` — undefined у strict-режимі"
                ],
                hint: "new → явно → метод → просто виклик.",
                explanation: ["Стрілкові функції — поза цим списком: вони беруть `this` з оточення."],
                refs: [R.thisOp]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "typeof",
                front: "Пастки typeof.",
                back: ["`typeof null === 'object'`, `typeof [] === 'object'`. Масив — `Array.isArray`, null — `=== null`, NaN — `Number.isNaN`."],
                keyPoints: ["null — object", "Array.isArray", "Number.isNaN"],
                refs: [R.typeofOp]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Порівняння",
                front: "`==` vs `===`.",
                back: ["`===` без приведення типів — завжди. `==` приводить: `0 == ''`, `'1' == 1`. Виняток-ідіома: `x == null` — і null, і undefined."],
                keyPoints: ["=== завжди", "== приводить", "x == null"],
                refs: [R.equality]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "Truthy й falsy",
                front: "Які значення falsy?",
                back: ["`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Усе інше truthy — і `'0'`, і `[]`, і `{}`."],
                keyPoints: ["8 значень", "'0' truthy", "[] truthy"],
                refs: [R.falsy]
            },
            {
                id: "f-004", type: "flash", level: "basic", category: "|| та ??",
                front: "`||` vs `??`.",
                back: ["`a || b` — b для будь-якого falsy (0, '', false). `a ?? b` — лише для null/undefined. Для налаштувань і кількостей — `??`."],
                keyPoints: ["|| — будь-який falsy", "?? — null/undefined", "0 лишається з ??"],
                refs: [R.nullish]
            },
            {
                id: "f-005", type: "flash", level: "basic", category: "var, let, const",
                front: "var, let, const.",
                back: ["let/const — блочні, у TDZ до оголошення. var — функціональний, піднімається як undefined. const забороняє перепризначення, але не мутацію об'єкта."],
                keyPoints: ["блочні", "TDZ", "var — undefined", "const ≠ незмінність"],
                refs: [R.letStmt, R.hoisting]
            },
            {
                id: "f-006", type: "flash", level: "basic", category: "Замикання",
                front: "Що таке замикання?",
                back: ["Функція пам'ятає змінні області, де її створено. Кожен виклик фабрики — свій стан. Пастка: `var` у циклі — одна спільна змінна."],
                keyPoints: ["пам'ятає змінні", "свій стан", "var у циклі"],
                refs: [R.closures]
            },
            {
                id: "f-007", type: "flash", level: "advanced", category: "this",
                front: "Коли губиться this і як виправити?",
                back: ["Метод, переданий як колбек чи збережений у змінну, викликається без об'єкта. Виправлення: стрілка `x => obj.m(x)`, `obj.m.bind(obj)`, стрілкові функції всередині методів."],
                keyPoints: ["колбек без об'єкта", "стрілка-обгортка", "bind"],
                refs: [R.thisOp, R.bind]
            },
            {
                id: "f-008", type: "flash", level: "basic", category: "Посилання",
                front: "Неглибока й глибока копія.",
                back: ["`{ ...obj }`, `[...arr]`, `Object.assign({}, obj)` — неглибокі: вкладене спільне. Глибока — `structuredClone(obj)`."],
                keyPoints: ["spread — неглибока", "вкладене спільне", "structuredClone"],
                refs: [R.spread, R.structuredClone]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "Посилання",
                front: "`toBe` vs `toEqual` для об'єктів.",
                back: ["`toBe` — `Object.is`: те саме посилання. `toEqual` — рекурсивно порівнює вміст. Для об'єктів і масивів з API — `toEqual`."],
                keyPoints: ["toBe — посилання", "toEqual — вміст"],
                refs: [R.equality]
            },
            {
                id: "f-010", type: "flash", level: "basic", category: "Числа",
                front: "Числа в тестах: що пам'ятати?",
                back: ["`0.1 + 0.2 !== 0.3` — `toBeCloseTo`. Текст з UI — рядок: `'5' + 3 === '53'`, спершу `Number()`. `NaN` перевіряти `Number.isNaN`."],
                keyPoints: ["toBeCloseTo", "Number()", "Number.isNaN"],
                refs: [R.closeTo, R.dataStructures]
            }
        ]
    });
})();
