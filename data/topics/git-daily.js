/**
 * Topic: Git for everyday QA Automation work — branches, commits, fetch vs pull, merge vs rebase,
 * conflicts, stash, undoing (restore / reset / revert / reflog), cherry-pick, bisect,
 * .gitignore and secrets, force-with-lease, pull requests and review.
 *
 * CONTENT ONLY. Rendering lives in assets/js/modules/* and assets/js/core/runner.js.
 * Item ids are stored in progress: never change or reuse an id; add new items with new ids.
 * Text fields are plain text with two markers: `code` and **bold** (see QS.util.rich).
 * Shell snippets (bug, review) are checked by tests/helpers/shell-lint.ts.
 */
(function () {
    const GIT = "https://git-scm.com";
    const R = {
        book: { title: "Pro Git book", url: `${GIT}/book/en/v2` },
        branching: { title: "Pro Git: Basic Branching and Merging", url: `${GIT}/book/en/v2/Git-Branching-Basic-Branching-and-Merging` },
        rebasing: { title: "Pro Git: Rebasing (the perils of rebasing)", url: `${GIT}/book/en/v2/Git-Branching-Rebasing` },
        undoing: { title: "Pro Git: Undoing Things", url: `${GIT}/book/en/v2/Git-Basics-Undoing-Things` },
        stash: { title: "Pro Git: Stashing and Cleaning", url: `${GIT}/book/en/v2/Git-Tools-Stashing-and-Cleaning` },
        reset: { title: "Pro Git: Reset Demystified", url: `${GIT}/book/en/v2/Git-Tools-Reset-Demystified` },
        merging: { title: "Pro Git: Advanced Merging", url: `${GIT}/book/en/v2/Git-Tools-Advanced-Merging` },
        bisect: { title: "git-bisect documentation", url: `${GIT}/docs/git-bisect` },
        push: { title: "git-push documentation (--force-with-lease)", url: `${GIT}/docs/git-push` },
        reflog: { title: "git-reflog documentation", url: `${GIT}/docs/git-reflog` },
        gitignore: { title: "gitignore documentation", url: `${GIT}/docs/gitignore` },
        conventional: { title: "Conventional Commits", url: "https://www.conventionalcommits.org/en/v1.0.0/" },
        ghSecrets: { title: "GitHub Docs: Removing sensitive data from a repository", url: "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository" },
        ghReview: { title: "GitHub Docs: About pull request reviews", url: "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews" }
    };

    QS.registerTopic({
        id: "git-daily",
        sources: [R.book, R.rebasing, R.undoing, R.bisect],

        // -------------------------------------------------------------
        // Theory
        // -------------------------------------------------------------
        simple: {
            analogy: "Git — як збереження в грі: кожен коміт — точка, до якої можна повернутися, а гілка — паралельне проходження, де можна експериментувати без ризику для основного.",
            qa: "тести — такий самий код, як і продукт: QA Automation щодня працює з гілками й PR, і рев'ю, історія та відкат тут так само важливі."
        },
        intro: [
            {
                title: "Щоденний цикл",
                blocks: [
                    { code: "git switch main && git pull           # fresh main\ngit switch -c test/checkout-coupons   # a branch for the task\n# ... write tests ...\ngit status                            # what changed\ngit add -p                            # stage hunk by hunk, not everything\ngit commit -m \"test: cover expired coupons\"\ngit push -u origin test/checkout-coupons\n# open a PR, CI runs, review, merge" },
                    { list: [
                        "одна гілка — одна задача; назва каже, що в ній: `test/…`, `fix/…`;",
                        "`git add -p` замість `git add .` — бачиш, що потрапляє в коміт (і не закомітиш `.env` чи `debug.png`);",
                        "повідомлення коміту — що й навіщо: `test: cover expired coupons`, а не `fix` чи `changes`."
                    ] }
                ]
            },
            {
                title: "fetch, pull, merge, rebase",
                blocks: [
                    { simple: "Merge — зшити дві гілки історії вузлом: видно, де вони зійшлися. Rebase — переписати свою історію так, ніби ти почав пізніше, з найсвіжішого стану: рівно, але це вже нові коміти." },
                    { list: [
                        "`git fetch` — завантажити нове з remote, нічого не змінюючи у твоїх гілках;",
                        "`git pull` = `fetch` + `merge` (або `rebase` з `--rebase`) у поточну гілку;",
                        "**merge** — об'єднує гілки комітом злиття; історія зберігається як була;",
                        "**rebase** — переносить твої коміти поверх нової бази; історія лінійна, але коміти **переписуються** (нові хеші)."
                    ] },
                    { diagram: "git-merge-rebase" },
                    "Золоте правило: **не роби rebase гілок, з якими працюють інші** (і вже запушених спільних). Свою локальну гілку перед PR — можна.",
                    "Після rebase запушеної **своєї** гілки потрібен force push — тоді `--force-with-lease`, а не `--force`: він відмовить, якщо на remote з'явилися чужі коміти."
                ]
            },
            {
                title: "Конфлікти",
                blocks: [
                    { code: "<<<<<<< HEAD\n  await expect(page.getByRole('button', { name: 'Оплатити' })).toBeEnabled();\n=======\n  await expect(page.getByTestId('pay')).toBeEnabled();\n>>>>>>> test/payments" },
                    { list: [
                        "між `<<<<<<<` і `=======` — поточна гілка (HEAD), між `=======` і `>>>>>>>` — та, що вливається;",
                        "виправ файл (часто потрібне поєднання обох змін), прибери маркери, `git add`;",
                        "далі `git commit` (merge) або `git rebase --continue` (rebase);",
                        "передумав — `git merge --abort` / `git rebase --abort`, усе повернеться як було."
                    ] },
                    "Підступ: під час rebase `--ours` і `--theirs` міняються місцями — «ours» означає гілку, **на яку** переносимо, а твої коміти — «theirs»."
                ]
            },
            {
                title: "stash і скасування змін",
                blocks: [
                    { simple: "`stash` — як відкласти недописаний лист у шухляду: стіл чистий для термінової справи, а лист потім можна дістати й дописати." },
                    { list: [
                        "`git stash push -m \"wip: login tests\"` — сховати незакомічене; `-u` — разом з новими файлами; `git stash pop` — повернути;",
                        "`git restore file.ts` — відкинути зміни у файлі; `git restore --staged file.ts` — прибрати зі staging;",
                        "`git commit --amend` — виправити останній коміт (лише якщо ще не запушений у спільну гілку);",
                        "`git reset --soft HEAD~1` — скасувати коміт, зміни лишаються в staging; `--mixed` (за замовчуванням) — зміни в робочій теці; `--hard` — **видалити** зміни;",
                        "`git revert <sha>` — новий коміт, що скасовує старий: безпечно для спільних гілок;",
                        "`git reflog` — журнал, куди вказував HEAD: рятує «втрачені» після reset чи rebase коміти."
                    ] }
                ]
            },
            {
                title: "Інструменти QA: bisect, cherry-pick, blame",
                blocks: [
                    { simple: "`git bisect` — як шукати перегорілу лампочку в гірлянді, ділячи її навпіл: перевіряєш середину, відкидаєш половину — і за кілька кроків знаходиш коміт, що все зламав." },
                    "**git bisect** — бінарний пошук коміту, що приніс баг. Позначаєш поганий і хороший коміти, Git пропонує середину — і за ~log₂(N) кроків знаходить винуватця.",
                    { code: "git bisect start\ngit bisect bad                 # current commit has the bug\ngit bisect good v2.3.0         # this release was fine\ngit bisect run npx playwright test tests/checkout.spec.ts\ngit bisect reset" },
                    { list: [
                        "`git bisect run <команда>` — Git сам запускає тест на кожному кроці: код виходу 0 — good, інший — bad;",
                        "`git cherry-pick <sha>` — перенести конкретний коміт в іншу гілку (фікс у release-гілку);",
                        "`git blame file` — хто й коли змінив рядок (щоб знати, кого спитати, а не кого звинуватити);",
                        "`git log --oneline --graph` — побачити історію гілок."
                    ] },
                    "Знайдений через bisect коміт — сильний аргумент у баг-репорті: «зламалося в abc1234»."
                ]
            },
            {
                title: ".gitignore, секрети, PR",
                blocks: [
                    { code: "node_modules/\ntest-results/\nplaywright-report/\nblob-report/\nplaywright/.auth/\n.env" },
                    "`.gitignore` не впливає на вже закомічені файли: їх треба прибрати з індексу `git rm --cached .env`. Але секрет **лишається в історії** — його треба змінити (rotate), а історію чистять спеціальними інструментами.",
                    { list: [
                        "PR — маленький і про одне: його легше рев'юїти й безпечніше мерджити;",
                        "опис: що й навіщо, як перевірити, скріншоти чи посилання на звіт;",
                        "на рев'ю тестів дивись: чи тест перевіряє те, що заявлено в назві; чи стабільний (очікування, дані); чи не дублює наявний; чи не лишилось `test.only`, `page.pause()`, секретів."
                    ] }
                ]
            }
        ],

        items: [
            // =========================================================
            // Trainer
            // =========================================================
            {
                id: "mc-001", type: "mc", level: "basic", category: "fetch vs pull",
                question: "Чим `git fetch` відрізняється від `git pull`?",
                options: [
                    { text: "`fetch` завантажує й одразу зливає зміни, `pull` — лише завантажує", why: "Навпаки." },
                    { text: "Нічим: це синоніми", why: "`pull` робить більше: він ще й інтегрує зміни у твою гілку." },
                    { text: "`fetch` лише завантажує нове з remote; `pull` = `fetch` + `merge` (або `rebase`) у поточну гілку", why: "Так: `fetch` безпечний — можна спершу подивитися, що прийшло." },
                    { text: "`fetch` працює лише з тегами", why: "`fetch` завантажує гілки й теги." }
                ],
                answer: 2,
                explanation: ["Безпечний шлях: `git fetch`, потім `git log HEAD..origin/main` — що нового, і лише тоді merge чи rebase."],
                refs: [R.book]
            },
            {
                id: "mc-002", type: "mc", level: "basic", category: "merge vs rebase",
                question: "Яка головна різниця між merge і rebase?",
                options: [
                    { text: "Merge зберігає історію як є й додає коміт злиття; rebase переписує твої коміти поверх нової бази, і історія стає лінійною", why: "Так: тому rebase не роблять зі спільними гілками — у колег історія розійдеться." },
                    { text: "Rebase видаляє коміти колег", why: "Не видаляє; він переносить твої коміти поверх їхніх." },
                    { text: "Merge працює лише з main", why: "Зливати можна будь-які гілки." },
                    { text: "Rebase не може мати конфліктів", why: "Може — і вирішувати їх доведеться для кожного коміту, що переноситься." }
                ],
                answer: 0,
                explanation: ["Обидва способи нормальні; важливо, щоб команда домовилася, що використовує, і не переписувала спільну історію."],
                refs: [R.rebasing, R.branching]
            },
            {
                id: "mc-003", type: "mc", level: "basic", category: "Конфлікти",
                scenario: "Під час `git merge main` у файлі з'явилися маркери `<<<<<<<`, `=======`, `>>>>>>>`.",
                question: "Що робити далі?",
                options: [
                    { text: "Видалити файл і закомітити", why: "Втратиш обидві версії." },
                    { text: "Відредагувати файл до потрібного вигляду, прибрати маркери, `git add` і `git commit`", why: "Так: `git add` позначає конфлікт вирішеним." },
                    { text: "Запушити як є — CI покаже, що не так", why: "Маркери конфлікту в коді зламають збірку." },
                    { text: "`git reset --hard` і писати все наново", why: "Надто радикально: `git merge --abort` поверне стан до злиття без втрат." }
                ],
                answer: 1,
                explanation: ["Часто правильний результат — поєднання обох змін, а не вибір однієї. Після вирішення — запусти тести."],
                refs: [R.branching]
            },
            {
                id: "mc-004", type: "mc", level: "basic", category: "stash",
                scenario: "Ти пишеш тести, і тут просять терміново перевірити гарячий фікс в іншій гілці. Комітити незакінчене не хочеться.",
                question: "Що зробити?",
                options: [
                    { text: "`git reset --hard`, а потім написати все заново", why: "Втратиш роботу." },
                    { text: "Скопіювати теку проєкту поруч", why: "Працює, але Git для цього має вбудований інструмент." },
                    { text: "Перемкнутися на іншу гілку з незакоміченими змінами", why: "Зміни або підуть з тобою в іншу гілку, або Git відмовить через конфлікт." },
                    { text: "`git stash push -m \"wip: login tests\"`, перемкнутися, а потім повернутися й `git stash pop`", why: "Так: незакомічене відкладається й повертається пізніше." }
                ],
                answer: 3,
                explanation: ["Нові (untracked) файли stash за замовчуванням не бере — для них `git stash -u`."],
                refs: [R.stash]
            },
            {
                id: "mc-005", type: "mc", level: "advanced", category: "Скасування",
                scenario: "Коміт зі зламаним тестом уже в `main`, і колеги його стягнули.",
                question: "Як безпечно скасувати цей коміт?",
                options: [
                    { text: "`git revert <sha>` — новий коміт, що скасовує зміни, без переписування історії", why: "Так: у колег нічого не зламається, а в історії видно, що й чому скасовано." },
                    { text: "`git reset --hard HEAD~1` і `git push --force`", why: "Переписує спільну історію: у колег вона розійдеться з remote." },
                    { text: "`git commit --amend`", why: "Amend змінює останній коміт — теж переписування, і лише якщо він останній." },
                    { text: "Видалити гілку main і створити наново", why: "Руйнівно й незворотно для всіх." }
                ],
                answer: 0,
                explanation: ["Правило: усе, що вже в спільній гілці, скасовують через revert, а не через reset."],
                refs: [R.undoing]
            },
            {
                id: "mc-006", type: "mc", level: "advanced", category: "reset",
                question: "Ти закомітив не те повідомлення, але зміни правильні. Коміт ще не запушений. Що з цього скасує коміт, **залишивши зміни в staging**?",
                options: [
                    { text: "`git reset --hard HEAD~1`", why: "`--hard` видалить і зміни." },
                    { text: "`git revert HEAD`", why: "Revert створить новий коміт, що скасує зміни, а не поверне їх у staging." },
                    { text: "`git restore .`", why: "Restore працює з робочою текою, а не з комітами." },
                    { text: "`git reset --soft HEAD~1`", why: "Так: коміт зникає, зміни лишаються підготовленими до нового коміту." }
                ],
                answer: 3,
                explanation: ["Для зміни лише повідомлення ще простіше: `git commit --amend -m \"...\"`."],
                refs: [R.reset]
            },
            {
                id: "mc-007", type: "mc", level: "advanced", category: "force push",
                scenario: "Ти зробив rebase своєї гілки PR на свіжий main. `git push` відхилено.",
                question: "Як запушити найбезпечніше?",
                options: [
                    { text: "`git push --force`", why: "Перезапише remote, навіть якщо колега встиг додати туди коміт — і він зникне." },
                    { text: "`git push --force-with-lease`", why: "Так: перезапише лише якщо remote там, де ти бачив його востаннє; чужі нові коміти не зітре." },
                    { text: "`git pull` і знову `git push`", why: "Після rebase pull зіллє стару версію твоїх комітів з новою — історія задвоїться." },
                    { text: "Видалити гілку на remote і запушити заново", why: "Закриє PR і втратить коментарі рев'ю." }
                ],
                answer: 1,
                explanation: ["Force push — лише у свої гілки. У `main` і спільні — ніколи."],
                refs: [R.push]
            },
            {
                id: "mc-008", type: "mc", level: "advanced", category: "bisect",
                scenario: "Тест оформлення замовлення пройшов на релізі v2.3.0, а на поточному main падає. Між ними 400 комітів.",
                question: "Як найшвидше знайти коміт, що зламав?",
                options: [
                    { text: "Переглянути всі 400 комітів вручну", why: "Довго, і легко пропустити неочевидну зміну." },
                    { text: "Спитати в чаті, хто що мерджив", why: "Може допомогти, але не гарантує відповіді." },
                    { text: "`git bisect` з good = v2.3.0, bad = HEAD, і `git bisect run` з цим тестом", why: "Так: бінарний пошук — близько 9 кроків для 400 комітів, і Git сам запускає тест." },
                    { text: "`git blame` по файлу тесту", why: "Покаже зміни тесту, а зламатися міг код продукту." }
                ],
                answer: 2,
                explanation: ["`git bisect run` вважає код виходу 0 — good, інші — bad (крім 125 — «пропустити коміт»)."],
                refs: [R.bisect]
            },
            {
                id: "mc-009", type: "mc", level: "basic", category: ".gitignore",
                scenario: "`.env` з паролем уже закомічений. Колега додав `.env` у `.gitignore`.",
                question: "Чи вирішено проблему?",
                options: [
                    { text: "Ні: файл досі відстежується, а пароль лишається в історії — треба `git rm --cached .env` і змінити пароль", why: "Так: `.gitignore` діє лише на невідстежувані файли, а історія зберігає старі версії." },
                    { text: "Так: Git перестане бачити файл і видалить його з історії", why: "`.gitignore` не змінює історію і не діє на вже відстежувані файли." },
                    { text: "Так, після `git push`", why: "Push лише відправить ті самі коміти." },
                    { text: "Ні, треба перейменувати файл на `.env.local`", why: "Перейменування не прибирає старий файл з історії." }
                ],
                answer: 0,
                explanation: ["Засвічений секрет вважається скомпрометованим: спершу ротація, потім чистка історії (git filter-repo чи інструменти GitHub)."],
                refs: [R.gitignore, R.ghSecrets]
            },
            {
                id: "mc-010", type: "mc", level: "advanced", category: "reflog",
                scenario: "Після невдалого `git reset --hard HEAD~3` зникли три коміти з тестами, які ще не були запушені.",
                question: "Як їх повернути?",
                options: [
                    { text: "Ніяк: `--hard` видаляє назавжди", why: "Коміти ще існують в об'єктах Git якийсь час — їх можна знайти." },
                    { text: "`git revert HEAD~3`", why: "Revert скасовує зміни, а не повертає втрачені коміти." },
                    { text: "`git reflog`, знайти хеш до reset і `git reset --hard <sha>` (або гілка на нього)", why: "Так: reflog пам'ятає, куди вказував HEAD, зокрема до reset." },
                    { text: "`git stash pop`", why: "Коміти не потрапляли в stash." }
                ],
                answer: 2,
                explanation: ["Reflog — локальний: незапушені коміти з іншої машини він не поверне."],
                refs: [R.reflog]
            },
            {
                id: "mc-011", type: "mc", level: "advanced", category: "ours / theirs",
                scenario: "Під час `git rebase main` конфлікт. Ти хочеш залишити **свою** версію файлу (з гілки, яку переносиш).",
                question: "Яку опцію `git checkout` використати?",
                options: [
                    { text: "`--ours`", why: "Під час rebase «ours» — це гілка, на яку переносимо (main)." },
                    { text: "`--theirs`", why: "Так: під час rebase твої коміти накладаються «ззовні», тому вони — «theirs»." },
                    { text: "`--mine`", why: "Такої опції немає." },
                    { text: "`--head`", why: "Такої опції немає." }
                ],
                answer: 1,
                explanation: ["Під час merge — навпаки: «ours» — поточна гілка. Зручніше вирішувати конфлікт вручну і не гадати."],
                refs: [R.merging, R.rebasing]
            },
            {
                id: "mc-012", type: "mc", level: "basic", category: "Коміти",
                question: "Яке повідомлення коміту найкраще?",
                options: [
                    { text: "`fix`", why: "Не каже ні що, ні навіщо." },
                    { text: "`changes in tests`", why: "Розмито: які тести, які зміни?" },
                    { text: "`WIP`", why: "Нормально локально, але не в історії main." },
                    { text: "`test: cover expired coupon in checkout`", why: "Так: тип зміни і що саме зроблено — зрозуміло через рік." }
                ],
                answer: 3,
                explanation: ["Conventional Commits: `feat:`, `fix:`, `test:`, `refactor:`, `chore:` — з них можна будувати changelog."],
                refs: [R.conventional]
            },
            {
                id: "mc-013", type: "mc", level: "basic", category: "PR",
                question: "Що з цього найважливіше перевірити на рев'ю нового автотесту?",
                options: [
                    { text: "Чи тест справді перевіряє те, що заявлено в назві, і чи стабільний (очікування, незалежні дані)", why: "Так: зелений тест, що нічого не перевіряє, гірший за відсутність тесту." },
                    { text: "Чи використано табуляцію, а не пробіли", why: "Форматування перевіряє лінтер, а не людина." },
                    { text: "Чи автор — senior", why: "Рев'ю — про код, а не про автора." },
                    { text: "Чи тест довший за 50 рядків", why: "Довжина сама по собі не критерій." }
                ],
                explanation: ["Ще чекліст: залишки дебагу (`test.only`, `page.pause()`), секрети, дублювання наявних тестів, рівень (може, це має бути API-тест)."],
                answer: 0,
                refs: [R.ghReview]
            },
            {
                id: "mc-014", type: "mc", level: "advanced", category: "cherry-pick",
                scenario: "Фікс стабільності тесту змерджено в `main`. Його треба й у гілку `release/2.4`, де йде регрес, але без решти змін з main.",
                question: "Що зробити?",
                options: [
                    { text: "Злити main у release/2.4", why: "Потягне в реліз усі зміни з main, а не лише фікс." },
                    { text: "`git cherry-pick <sha>` у гілці release/2.4", why: "Так: переноситься лише цей коміт." },
                    { text: "Rebase release/2.4 на main", why: "Те саме, що злиття: реліз отримає все з main." },
                    { text: "Скопіювати файл вручну", why: "Працює, але губиться зв'язок з оригінальним комітом." }
                ],
                answer: 1,
                explanation: ["`git cherry-pick -x <sha>` додасть у повідомлення посилання на оригінальний коміт."],
                refs: [R.book]
            },

            // =========================================================
            // Write it yourself
            // =========================================================
            {
                id: "w-001", type: "write", level: "basic", category: "Гілки", lang: "bash",
                context: "Створи й одразу перейди в нову гілку `test/login`.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["switch -c test/login", "checkout -b test/login"],
                hint: "`switch` з прапорцем створення.",
                explanation: ["`git switch -c test/login` (сучасний) або `git checkout -b test/login`."],
                refs: [R.branching]
            },
            {
                id: "w-002", type: "write", level: "basic", category: "Коміти", lang: "bash",
                context: "Додавай у staging зміни по шматках, переглядаючи кожен.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["add -p", "add --patch"],
                mistakes: [{ match: "^add \\.$", example: "add .", say: "`git add .` додасть усе одразу — разом з випадковими файлами. Потрібен інтерактивний режим." }],
                hint: "`git add` з прапорцем patch.",
                explanation: ["`git add -p` показує кожен шматок змін і питає, чи додавати."],
                refs: [R.book]
            },
            {
                id: "w-003", type: "write", level: "basic", category: "pull --rebase", lang: "bash",
                context: "Онови свою гілку зі свіжими змінами remote так, щоб твої локальні коміти лягли поверх, без коміту злиття.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["pull --rebase"],
                hint: "`pull` з rebase замість merge.",
                explanation: ["`git pull --rebase` = fetch + rebase. Можна зробити за замовчуванням: `git config pull.rebase true`."],
                refs: [R.rebasing]
            },
            {
                id: "w-004", type: "write", level: "basic", category: "Конфлікти", lang: "bash",
                context: "Під час merge виник конфлікт, і ти вирішив скасувати злиття й повернутися до стану до нього.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["merge --abort"],
                mistakes: [{ match: "reset --hard", example: "reset --hard", say: "Працює, але видалить і незакомічені зміни. Для скасування злиття є безпечна команда." }],
                hint: "`merge` + скасувати.",
                explanation: ["`git merge --abort`; для rebase — `git rebase --abort`."],
                refs: [R.branching]
            },
            {
                id: "w-005", type: "write", level: "basic", category: "Конфлікти", lang: "bash",
                context: "Під час rebase ти вирішив конфлікт і зробив `git add`.",
                task: "Допиши команду, що продовжує rebase.",
                code: "git {{blank}}",
                accept: ["rebase --continue"],
                mistakes: [{ match: "^commit", example: "commit", say: "Під час rebase коміт створить сам rebase. Треба продовжити його." }],
                hint: "rebase --…",
                explanation: ["`git rebase --continue` — до наступного коміту або кінця rebase."],
                refs: [R.rebasing]
            },
            {
                id: "w-006", type: "write", level: "basic", category: "stash", lang: "bash",
                context: "Сховай незакомічені зміни разом з новими файлами й підписом `wip: login`.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["stash push -u -m \"wip: login\"", "stash push -m \"wip: login\" -u", "stash -u -m \"wip: login\"", "stash push --include-untracked -m \"wip: login\""],
                hint: "`stash push`, прапорець untracked і повідомлення.",
                explanation: ["`git stash push -u -m \"wip: login\"`; повернути — `git stash pop`, переглянути — `git stash list`."],
                refs: [R.stash]
            },
            {
                id: "w-007", type: "write", level: "basic", category: "Скасування", lang: "bash",
                context: "Ти випадково додав `debug.png` у staging. Прибери його звідти, не видаляючи файл.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["restore --staged debug.png", "reset debug.png", "reset HEAD debug.png"],
                mistakes: [{ match: "^rm ", example: "rm debug.png", say: "`git rm` видалить файл. Потрібно лише прибрати його зі staging." }],
                hint: "`restore` з прапорцем staged.",
                explanation: ["`git restore --staged debug.png` — файл лишається в теці, але не в наступному коміті. І варто додати його в `.gitignore`."],
                refs: [R.undoing]
            },
            {
                id: "w-008", type: "write", level: "advanced", category: "reset", lang: "bash",
                context: "Скасуй останній коміт (ще не запушений), залишивши зміни підготовленими до нового коміту.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["reset --soft HEAD~1", "reset --soft HEAD^"],
                mistakes: [{ match: "--hard", example: "reset --hard HEAD~1", say: "`--hard` видалить і зміни. Тут їх треба зберегти в staging." }],
                hint: "reset з найм'якшим режимом.",
                explanation: ["`git reset --soft HEAD~1`. `--mixed` — зміни в робочій теці без staging; `--hard` — без змін."],
                refs: [R.reset]
            },
            {
                id: "w-009", type: "write", level: "advanced", category: "revert", lang: "bash",
                context: "Коміт `a1b2c3d` у спільній гілці зламав тести. Скасуй його, не переписуючи історію.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["revert a1b2c3d"],
                mistakes: [{ match: "^reset", example: "reset --hard a1b2c3d", say: "Reset переписує історію спільної гілки. Безпечний спосіб — новий коміт, що скасовує старий." }],
                hint: "Новий коміт, що скасовує старий.",
                explanation: ["`git revert a1b2c3d` — і в історії видно, що й навіщо скасовано."],
                refs: [R.undoing]
            },
            {
                id: "w-010", type: "write", level: "advanced", category: "force push", lang: "bash",
                context: "Після rebase своєї гілки PR запуш її безпечним примусовим push.",
                task: "Допиши прапорець.",
                code: "git push {{blank}}",
                accept: ["--force-with-lease"],
                mistakes: [{ match: "^(--force|-f)$", example: "--force", say: "`--force` зітре й чужі коміти, якщо вони з'явилися на remote. Є безпечніший варіант." }],
                hint: "--force-with-…",
                explanation: ["`--force-with-lease` відмовить, якщо remote змінився відтоді, як ти його бачив."],
                refs: [R.push]
            },
            {
                id: "w-011", type: "write", level: "advanced", category: "bisect", lang: "bash",
                context: "Bisect запущено, good і bad позначено. Нехай Git сам перевіряє кожен коміт тестом `tests/checkout.spec.ts`.",
                task: "Допиши команду.",
                code: "git bisect {{blank}}",
                accept: ["run npx playwright test tests/checkout.spec.ts"],
                hint: "`run` + команда тесту.",
                explanation: ["`git bisect run npx playwright test tests/checkout.spec.ts` — 0 означає good, інший код — bad. Наприкінці — `git bisect reset`."],
                refs: [R.bisect]
            },
            {
                id: "w-012", type: "write", level: "basic", category: ".gitignore", lang: "bash",
                context: "Файл `.env` уже закомічений. Перестань його відстежувати, але залиш на диску.",
                task: "Допиши команду.",
                code: "git {{blank}}",
                accept: ["rm --cached .env"],
                mistakes: [{ match: "^rm \\.env$", example: "rm .env", say: "Без `--cached` файл видалиться і з диска." }],
                hint: "`git rm` лише з індексу.",
                explanation: ["`git rm --cached .env`, плюс `.env` у `.gitignore`. Пароль з історії так не зникне — його треба змінити."],
                refs: [R.gitignore, R.ghSecrets]
            },

            // =========================================================
            // Find the bug
            // =========================================================
            {
                id: "b-001", type: "bug", level: "basic", category: "Спільна гілка", lang: "bash",
                context: "Після цих команд у колег «зникли» коміти з main, а CI почав падати.",
                code: [
                    "git switch main",
                    "git pull",
                    "git rebase -i HEAD~5      # squash a few commits",
                    "git push --force",
                    "git switch test/payments"
                ].join("\n"),
                bug: 4,
                fix: "# never rewrite main: make changes in a branch and merge through a PR",
                notes: { 2: "Оновити main перед роботою — правильно.", 3: "Сам по собі rebase -i на локальних комітах — нормально; проблема в тому, що це спільна гілка." },
                hint: "Яка команда перезаписує спільну історію для всіх?",
                explanation: ["Rebase спільної гілки + force push переписує історію в усіх. У main — лише через PR, без force push (і branch protection це забороняє)."],
                refs: [R.rebasing, R.push]
            },
            {
                id: "b-002", type: "bug", level: "basic", category: "Секрети", lang: "bash",
                context: "Через тиждень security-сканер знайшов пароль тестового адміна в репозиторії.",
                code: [
                    "git switch -c test/admin-panel",
                    "echo \"ADMIN_PASSWORD=Adm1n-2026\" > .env",
                    "git add .",
                    "git commit -m \"test: admin panel smoke\"",
                    "git push -u origin test/admin-panel"
                ].join("\n"),
                bug: 3,
                fix: "git add tests/admin-panel.spec.ts   # .env is in .gitignore",
                notes: { 2: "Тримати пароль у локальному `.env` — нормально, якщо файл не потрапляє в git.", 4: "Повідомлення коміту — хороше." },
                hint: "Який крок забрав у коміт усе підряд?",
                explanation: ["`git add .` додав і `.env`. Потрібні `.env` у `.gitignore` і `git add` конкретних файлів (або `-p`). Пароль тепер треба змінити."],
                refs: [R.gitignore, R.ghSecrets]
            },
            {
                id: "b-003", type: "bug", level: "advanced", category: "Втрата змін", lang: "bash",
                context: "Хотів оновити гілку перед PR — і втратив два години незакомічених тестів.",
                code: [
                    "git status                # 3 modified test files",
                    "git fetch origin",
                    "git reset --hard origin/main",
                    "git switch -c test/new-checkout",
                    "git log --oneline -3"
                ].join("\n"),
                bug: 3,
                fix: "git stash push -u -m \"wip\" && git rebase origin/main && git stash pop",
                notes: { 1: "`git status` перед змінами — хороша звичка, і він якраз показав незакомічене.", 2: "`fetch` безпечний." },
                hint: "Яка команда видаляє незакомічені зміни?",
                explanation: ["`reset --hard` знищує незакомічене безповоротно (reflog його не поверне — воно не було в коміті). Спершу stash або коміт, потім оновлення."],
                refs: [R.reset, R.stash]
            },
            {
                id: "b-004", type: "bug", level: "advanced", category: "bisect", lang: "bash",
                context: "Bisect «знайшов» коміт, який точно не стосується бага: там лише зміна README.",
                code: [
                    "git bisect start",
                    "git bisect good HEAD",
                    "git bisect bad v2.3.0",
                    "git bisect run npx playwright test tests/checkout.spec.ts",
                    "git bisect reset"
                ].join("\n"),
                bug: 2,
                fix: "git bisect bad HEAD",
                notes: { 4: "Автоматичний запуск тесту — правильно.", 5: "Повернутися в початковий стан наприкінці — правильно." },
                hint: "Де баг є, а де його немає?",
                explanation: ["Баг є на HEAD і його не було у v2.3.0 — отже HEAD bad, v2.3.0 good. Тут позначки переплутані (рядки 2 і 3), і бінарний пошук іде в хибному напрямку."],
                refs: [R.bisect]
            },

            // =========================================================
            // AI review
            // =========================================================
            {
                id: "ai-001", type: "review", level: "basic", category: "Push відхилено", lang: "bash",
                prompt: "git push відхилено: «Updates were rejected because the remote contains work that you do not have locally». Що робити?",
                code: [
                    "# Just force it, your version is the right one:",
                    "git push --force origin main"
                ].join("\n"),
                issues: [
                    { text: "Force push у main зітре чужі коміти, через які push і відхилено", real: true, why: "Відхилення означає, що на remote є робота, якої в тебе немає. Force її знищить." },
                    { text: "Правильний шлях — `git pull --rebase` (або merge), вирішити конфлікти, потім звичайний push", real: true, why: "Спершу інтегрувати чужі зміни, потім пушити свої." },
                    { text: "Робота напряму в main — краще гілка і PR", real: true, why: "У main зазвичай пушать лише через PR (і branch protection забороняє force)." },
                    { text: "`origin main` у команді зайве", real: false, why: "Не зайве: явно вказує remote і гілку. Помилка не в цьому." }
                ],
                explanation: ["AI часто пропонує найкоротший шлях до «зеленого», ігноруючи, чому Git відмовив. Відмова push — захист, а не перешкода."],
                refs: [R.push]
            },
            {
                id: "ai-002", type: "review", level: "basic", category: "Конфлікт", lang: "bash",
                prompt: "Під час rebase конфлікт у tests/checkout.spec.ts. Як швидко вирішити?",
                code: [
                    "git checkout --ours tests/checkout.spec.ts",
                    "git add .",
                    "git rebase --continue"
                ].join("\n"),
                issues: [
                    { text: "Під час rebase `--ours` — це main, а не твої зміни: твоя версія тесту загубиться", real: true, why: "При rebase ролі міняються: твої коміти — «theirs»." },
                    { text: "Вибір однієї сторони цілком часто губить потрібні зміни іншої", real: true, why: "Конфлікт найчастіше вирішується поєднанням обох змін — вручну." },
                    { text: "`git add .` додасть і інші незакомічені файли", real: true, why: "Краще `git add tests/checkout.spec.ts` — лише вирішений файл." },
                    { text: "`git rebase --continue` треба замінити на `git commit`", real: false, why: "Під час rebase — саме `--continue`." }
                ],
                explanation: ["Після вирішення конфлікту в тестах — запусти їх: конфлікт міг зламати логіку, навіть якщо маркерів уже немає."],
                refs: [R.merging, R.rebasing]
            },
            {
                id: "ai-003", type: "review", level: "advanced", category: "Секрети", lang: "bash",
                prompt: "Я закомітив .env з паролем і запушив. Як прибрати?",
                code: [
                    "echo \".env\" >> .gitignore",
                    "git rm --cached .env",
                    "git commit -m \"remove .env\"",
                    "git push"
                ].join("\n"),
                issues: [
                    { text: "Пароль лишився в історії: будь-хто може відкрити попередній коміт", real: true, why: "Видалення в новому коміті не змінює старі коміти." },
                    { text: "Головне не сказано: пароль треба змінити (rotate) одразу", real: true, why: "Запушений секрет вважається скомпрометованим, навіть якщо історію потім почистили." },
                    { text: "`git rm --cached` видалить файл з диска", real: false, why: "З `--cached` файл лишається на диску, зникає лише з індексу." },
                    { text: "`.gitignore` треба редагувати лише вручну, не через echo", real: false, why: "Спосіб редагування не має значення." }
                ],
                explanation: ["Порядок: 1) змінити пароль; 2) прибрати файл і додати в `.gitignore`; 3) за потреби почистити історію (git filter-repo, інструкція GitHub) і попередити команду."],
                refs: [R.ghSecrets, R.gitignore]
            },
            {
                id: "ai-004", type: "review", level: "advanced", category: "Скасування", lang: "bash",
                prompt: "Останній коміт у main (вже запушений) зламав тести. Як відкотити?",
                code: [
                    "git switch main",
                    "git reset --hard HEAD~1",
                    "git push --force",
                    "# done, the bad commit is gone"
                ].join("\n"),
                issues: [
                    { text: "Reset + force push переписує спільну історію: у колег, що стягнули коміт, вона розійдеться", real: true, why: "Для спільних гілок — `git revert <sha>`." },
                    { text: "Якщо після «поганого» коміту хтось уже запушив свій, force push зітре і його", real: true, why: "`HEAD~1` на твоїй машині може не відповідати remote." },
                    { text: "Пропущено розбір: що саме зламалось і чи фікс простіший за відкат", real: true, why: "Іноді правильніше швидкий фікс з тестом, ніж відкат цілої фічі." },
                    { text: "`git switch` не працює в старих версіях Git, треба `checkout`", real: false, why: "`switch` є з Git 2.23 (2019); для сучасних версій це нормальна команда." }
                ],
                explanation: [{ code: "git switch main && git pull\ngit revert <bad-sha>\ngit push" }],
                refs: [R.undoing]
            },
            {
                id: "ai-005", type: "review", level: "basic", category: "Робочий процес", lang: "bash",
                prompt: "Напиши команди, щоб почати роботу над новими тестами кошика і відкрити PR.",
                code: [
                    "git switch -c tests",
                    "git add .",
                    "git commit -m \"update\"",
                    "git push origin tests"
                ].join("\n"),
                issues: [
                    { text: "Гілка створена без оновлення main — PR одразу може мати конфлікти й старий код", real: true, why: "Спершу `git switch main && git pull`, потім нова гілка." },
                    { text: "Назва гілки `tests` нічого не каже", real: true, why: "Краще `test/cart-coupons` — видно задачу." },
                    { text: "`git add .` і повідомлення «update»", real: true, why: "Перевір, що потрапляє в коміт (`git add -p`), і опиши зміну: `test: cover cart coupons`." },
                    { text: "Без `-u` у `git push` PR не можна відкрити", real: false, why: "PR відкривається й так; `-u` лише налаштовує upstream для наступних push і pull." }
                ],
                explanation: ["Команди «працюють», але кожна дрібниця потім коштує часу на рев'ю й розбір історії."],
                refs: [R.branching, R.conventional]
            },

            // =========================================================
            // Put in order
            // =========================================================
            {
                id: "o-001", type: "order", level: "basic", category: "Від задачі до PR",
                task: "Розстав кроки: від нової задачі до відкритого PR.",
                steps: [
                    "git switch main && git pull",
                    "git switch -c test/cart-coupons",
                    "написати тести й запустити локально",
                    "git add -p",
                    "git commit -m \"test: cover cart coupons\"",
                    "git push -u origin test/cart-coupons"
                ],
                code: true,
                hint: "Свіжа база → гілка → робота → коміт → push.",
                explanation: ["Далі — PR з описом, CI, рев'ю, мердж."],
                refs: [R.branching]
            },
            {
                id: "o-002", type: "order", level: "advanced", category: "bisect",
                task: "Розстав кроки пошуку коміту, що зламав тест.",
                steps: [
                    "git bisect start",
                    "git bisect bad HEAD",
                    "git bisect good v2.3.0",
                    "git bisect run npx playwright test tests/checkout.spec.ts",
                    "записати знайдений коміт у баг-репорт",
                    "git bisect reset"
                ],
                code: true,
                hint: "Старт → межі → автоматичний пошук → результат → повернення.",
                explanation: ["`git bisect reset` повертає туди, де ти був до старту."],
                refs: [R.bisect]
            },

            // =========================================================
            // Flashcards
            // =========================================================
            {
                id: "f-001", type: "flash", level: "basic", category: "merge vs rebase",
                front: "Merge vs rebase: різниця і коли що.",
                back: [
                    "Merge — коміт злиття, історія як була; безпечний для спільних гілок. Rebase — переносить твої коміти на нову базу, лінійна історія, але коміти переписуються.",
                    "Золоте правило: не rebase спільних гілок. Після rebase своєї запушеної гілки — `push --force-with-lease`."
                ],
                keyPoints: ["merge — коміт злиття", "rebase — переписує", "не rebase спільних", "--force-with-lease"],
                refs: [R.rebasing]
            },
            {
                id: "f-002", type: "flash", level: "basic", category: "Конфлікти",
                front: "Як вирішити конфлікт?",
                back: [
                    "Знайти маркери `<<<<<<<` / `=======` / `>>>>>>>`, зробити правильну версію (часто — поєднання), прибрати маркери, `git add`, далі `git commit` (merge) або `git rebase --continue`.",
                    "Передумав — `--abort`. Після вирішення — запустити тести."
                ],
                keyPoints: ["маркери", "поєднати зміни", "git add", "--continue / commit", "--abort"],
                refs: [R.branching]
            },
            {
                id: "f-003", type: "flash", level: "basic", category: "stash",
                front: "Що вміє git stash?",
                back: [
                    "`git stash push -m \"…\"` — сховати незакомічене; `-u` — з новими файлами; `git stash list` — список; `git stash pop` — повернути й видалити зі stash; `git stash apply` — повернути, залишивши в stash."
                ],
                keyPoints: ["push -m", "-u для нових файлів", "pop vs apply", "list"],
                refs: [R.stash]
            },
            {
                id: "f-004", type: "flash", level: "advanced", category: "Скасування",
                front: "restore, reset (soft/mixed/hard), revert, amend — що для чого?",
                back: [
                    { list: [
                        "`restore file` — відкинути зміни у файлі; `--staged` — прибрати зі staging;",
                        "`reset --soft` — скасувати коміт, зміни в staging; `--mixed` — у робочій теці; `--hard` — видалити;",
                        "`revert <sha>` — новий коміт-скасування, безпечний для спільних гілок;",
                        "`commit --amend` — виправити останній незапушений коміт."
                    ] }
                ],
                keyPoints: ["restore", "reset soft/mixed/hard", "revert для спільних", "amend лише локально"],
                refs: [R.undoing, R.reset]
            },
            {
                id: "f-005", type: "flash", level: "advanced", category: "reflog",
                front: "Що таке reflog і коли він рятує?",
                back: [
                    "Локальний журнал того, куди вказував HEAD. Повертає коміти після невдалого `reset --hard`, rebase чи видаленої гілки: знайти хеш і `git reset --hard <sha>` або `git branch rescue <sha>`.",
                    "Не повертає незакомічені зміни — їх у Git ніколи не було."
                ],
                keyPoints: ["журнал HEAD", "повертає коміти", "не незакомічене", "локальний"],
                refs: [R.reflog]
            },
            {
                id: "f-006", type: "flash", level: "advanced", category: "bisect",
                front: "Як git bisect допомагає QA?",
                back: [
                    "Бінарний пошук коміту, що приніс баг: `start`, `bad` (де баг є), `good` (де не було), `run <тест>` — Git сам перевіряє коміти, ~log₂(N) кроків. Наприкінці `reset`.",
                    "Знайдений коміт — сильний аргумент у баг-репорті."
                ],
                keyPoints: ["бінарний пошук", "bad / good", "bisect run", "коміт у баг-репорт"],
                refs: [R.bisect]
            },
            {
                id: "f-007", type: "flash", level: "basic", category: ".gitignore",
                front: "Що має бути в .gitignore проєкту з Playwright і чому?",
                back: [
                    "`node_modules/`, `test-results/`, `playwright-report/`, `blob-report/`, `playwright/.auth/` (сесії), `.env` (секрети).",
                    "`.gitignore` не діє на вже закомічені файли: `git rm --cached`. Секрет в історії — змінити."
                ],
                keyPoints: ["артефакти", "playwright/.auth", ".env", "rm --cached", "rotate"],
                refs: [R.gitignore]
            },
            {
                id: "f-008", type: "flash", level: "advanced", category: "force push",
                front: "--force vs --force-with-lease.",
                back: [
                    "`--force` перезаписує remote безумовно — і стирає чужі коміти, що з'явилися. `--force-with-lease` перезаписує, лише якщо remote там, де ти бачив його востаннє.",
                    "Будь-який force — лише у свої гілки, ніколи в main."
                ],
                keyPoints: ["force — безумовно", "with-lease — перевірка", "лише свої гілки"],
                refs: [R.push]
            },
            {
                id: "f-009", type: "flash", level: "basic", category: "PR",
                front: "Що робить PR хорошим і що дивитися на рев'ю тестів?",
                back: [
                    "Маленький і про одне, з описом «що, навіщо, як перевірити», зелений CI.",
                    "На рев'ю тестів: чи перевіряє заявлене, стабільність (очікування, незалежні дані), рівень (може, API), дублювання, залишки дебагу, секрети."
                ],
                keyPoints: ["маленький", "опис", "перевіряє заявлене", "стабільність", "без дебагу й секретів"],
                refs: [R.ghReview]
            },
            {
                id: "f-010", type: "flash", level: "advanced", category: "Рев'ю AI",
                front: "Які git-поради від AI найнебезпечніші?",
                back: [
                    { list: [
                        "`push --force` (особливо в main) на будь-яку відмову push;",
                        "`reset --hard` без stash чи коміту;",
                        "`checkout --ours/--theirs` без розуміння, що вони міняються при rebase;",
                        "«видали .env і закоміть» без зміни пароля;",
                        "`git add .` у всіх прикладах."
                    ] },
                    "Перед виконанням: що ця команда зробить зі спільною історією і з незакоміченими змінами?"
                ],
                keyPoints: ["force", "reset --hard", "ours/theirs", "секрети", "add ."],
                refs: [R.push, R.reset]
            }
        ]
    });
})();
