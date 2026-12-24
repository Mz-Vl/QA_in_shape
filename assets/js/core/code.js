/**
 * Checking typed code: forgiving about form, strict about substance.
 *
 * Form that does NOT matter:
 *   - whitespace (indentation, spaces around punctuation, line breaks);
 *   - quote style: 'x', "x" and `x` are the same string;
 *   - a trailing semicolon, trailing commas before ) ] };
 *   - in SQL: letter case of keywords and identifiers;
 *   - in HTTP header lines and short text answers: letter case (header names are case-insensitive).
 * Substance that DOES matter: names, arguments, string contents, `await`, operators.
 *
 * Pure functions (no DOM), unit-tested in Node: tests/unit/code.spec.ts.
 *
 * Languages: 'ts' | 'js' | 'sql' | 'bash' | 'http' | 'text' | 'list'.
 *   list — a set of values (test data, boundary values): items are separated by commas, semicolons
 *   or line breaks; order, letter case and spacing do not matter, but every value does.
 *   Typed with spaces only ("999.99 1000"), the values are split at spaces too — unless the answer
 *   has values of several words ("llm judge"), where a space can't tell where one value ends.
 *   ts/js/sql split code at punctuation, http at ':', ';' and ','; bash/text only at whitespace
 *   (in a shell, "-X POST" and "-XPOST" are different words).
 */
(function (QS) {
    'use strict';

    const PUNCT = {
        ts: '()[]{},;:.=<>+-*/!?&|%^~@',
        js: '()[]{},;:.=<>+-*/!?&|%^~@',
        sql: '(),;=<>*+-/.',
        // Header lines: "Content-Type:application/json" = "content-type: application/json".
        http: ':;,'
    };
    const QUOTES = '\'"`';
    const OPEN = { '(': ')', '[': ']', '{': '}' };

    /**
     * Splits code into tokens: { type: 'word' | 'punct' | 'str', value, space }
     * `space` — whether whitespace preceded the token in the input.
     * Returns { tokens, unterminated } — unterminated is true for a string with no closing quote.
     */
    function tokenize(code, lang) {
        const punct = PUNCT[lang] || '';
        const src = String(code ?? '');
        const tokens = [];
        let i = 0, space = false, unterminated = false;
        while (i < src.length) {
            const ch = src[i];
            if (/\s/.test(ch)) { space = true; i++; continue; }
            if (QUOTES.includes(ch)) {
                let j = i + 1, value = '';
                while (j < src.length && src[j] !== ch) {
                    // An escaped quote is just that quote character.
                    if (src[j] === '\\' && j + 1 < src.length && QUOTES.includes(src[j + 1])) { value += src[j + 1]; j += 2; continue; }
                    value += src[j++];
                }
                if (j >= src.length) unterminated = true;
                tokens.push({ type: 'str', value, space });
                i = j + 1;
            } else if (punct.includes(ch)) {
                tokens.push({ type: 'punct', value: ch, space });
                i++;
            } else {
                let j = i;
                while (j < src.length && !/\s/.test(src[j]) && !punct.includes(src[j]) && !QUOTES.includes(src[j])) j++;
                tokens.push({ type: 'word', value: src.slice(i, j), space });
                i = j;
            }
            space = false;
        }
        return { tokens, unterminated };
    }

    /** Applies the "form does not matter" rules to a token list. */
    function canonicalTokens(code, lang) {
        let { tokens } = tokenize(code, lang);
        if (lang === 'sql') tokens = tokens.map(t => (t.type === 'word' ? { ...t, value: t.value.toLowerCase() } : t));
        if (lang === 'text' || lang === 'http') tokens = tokens.map(t => ({ ...t, value: t.value.toLowerCase() }));
        if (PUNCT[lang] && lang !== 'http') {
            // Trailing commas: `{ a: 1, }` → `{ a: 1 }`.
            tokens = tokens.filter((t, i) => !(t.type === 'punct' && t.value === ',' && tokens[i + 1] && ')]}'.includes(tokens[i + 1].value) && tokens[i + 1].type === 'punct'));
            // Trailing semicolons.
            while (tokens.length && tokens[tokens.length - 1].type === 'punct' && tokens[tokens.length - 1].value === ';') tokens.pop();
        }
        return tokens;
    }

    /** One token as text: every string is shown with single quotes. */
    const tokenText = t => (t.type === 'str' ? `'${t.value}'` : t.value);

    /**
     * Canonical string form of code. Two answers are "the same" when their normal forms are equal.
     * A space is kept only between two words (or a word and a string) that had one: `-X POST`.
     */
    function normalize(code, lang = 'text') {
        if (lang === 'list') return listItems(code).sort().join(', ');
        const tokens = canonicalTokens(code, lang);
        return tokens.map((t, i) => {
            const prev = tokens[i - 1];
            const needSpace = i > 0 && t.space && prev.type !== 'punct' && t.type !== 'punct';
            return (needSpace ? ' ' : '') + tokenText(t);
        }).join('');
    }

    /** Items of a 'list' answer, each trimmed, lowercased and with inner spacing collapsed. */
    function listItems(code) {
        return String(code ?? '').split(/[,;\n]/).map(s => s.trim().replace(/\s+/g, ' ').toLowerCase()).filter(Boolean);
    }

    /**
     * Items of a typed 'list' answer, read against one accepted answer: with no separator at all
     * ("999.99 1000"), spaces separate the values, if every accepted value is a single word.
     */
    function typedItems(input, accepted) {
        const text = String(input ?? '');
        const singleWords = listItems(accepted).every(v => !v.includes(' '));
        if (singleWords && !/[,;\n]/.test(text)) return text.trim().split(/\s+/).map(v => v.toLowerCase()).filter(Boolean);
        return listItems(text);
    }
    const sameItems = (a, b) => a.length === b.length && [...a].sort().join('\u0000') === [...b].sort().join('\u0000');

    /** How many items of `a` are also in `b`, counting repeats (multiset intersection). */
    function overlap(a, b) {
        const left = [...b];
        return a.filter(x => { const i = left.indexOf(x); if (i < 0) return false; left.splice(i, 1); return true; }).length;
    }

    /**
     * 'list' answers: a value is right or wrong by itself, so marks are per value (not by position),
     * and the notes name the extra values but only count the missing ones (naming them gives the answer away).
     */
    function checkList(input, task, specific) {
        let closest = task.accept[0], best = -1;
        task.accept.forEach(a => {
            const got = typedItems(input, a);
            const score = overlap(got, listItems(a)) - Math.abs(listItems(a).length - got.length) / 100;
            if (score > best) { closest = a; best = score; }
        });
        const got = typedItems(input, closest);
        const left = listItems(closest);
        const marks = got.map((value, i) => {
            const at = left.indexOf(value);
            if (at >= 0) left.splice(at, 1);
            return { text: value + (i < got.length - 1 ? ',' : ''), ok: at >= 0, space: i > 0 };
        });
        const extra = marks.filter(m => !m.ok).map(m => m.text.replace(/,$/, ''));
        const notes = [...specific];
        if (extra.length) notes.push(`Зайве: ${extra.join(', ')}.`);
        if (left.length) notes.push(`Бракує значень: ${left.length}.`);
        return { ok: false, closest, marks, notes };
    }

    /** Longest common subsequence of two string lists: indexes in `a` that are part of it. */
    function lcs(a, b) {
        const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
        for (let i = a.length - 1; i >= 0; i--) {
            for (let j = b.length - 1; j >= 0; j--) {
                dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
            }
        }
        const keep = [];
        for (let i = 0, j = 0; i < a.length && j < b.length;) {
            if (a[i] === b[j]) { keep.push(i); i++; j++; }
            else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
            else j++;
        }
        return keep;
    }

    /** Generic diagnostics that need no per-task data. Messages are in Ukrainian (shown to the learner). */
    function genericNotes(input, closest, lang) {
        const notes = [];
        const { tokens, unterminated } = tokenize(input, lang);
        if (unterminated) notes.push('Лапки не закриті.');

        if (PUNCT[lang]) {
            const stack = [];
            let broken = false;
            tokens.filter(t => t.type === 'punct').forEach(t => {
                if (OPEN[t.value]) stack.push(OPEN[t.value]);
                else if (')]}'.includes(t.value) && stack.pop() !== t.value) broken = true;
            });
            if (broken || stack.length) notes.push('Дужки не збалансовані.');
        }

        const want = canonicalTokens(closest, lang);
        const got = canonicalTokens(input, lang);
        if ((lang === 'ts' || lang === 'js') && want[0] && want[0].value === 'await' && !(got[0] && got[0].value === 'await')) {
            notes.push('Пропущено `await`: без нього дія чи перевірка не дочекається результату, а тест піде далі.');
        }
        // Same shape, only the text inside quotes differs: say which string.
        if (want.length === got.length && want.every((t, i) => t.type === got[i].type && (t.type === 'str' || t.value === got[i].value))) {
            want.forEach((t, i) => {
                if (t.type === 'str' && t.value !== got[i].value) {
                    notes.push(`Текст у лапках відрізняється: очікувалось ${tokenText(t)}, а в тебе ${tokenText(got[i])}.`);
                }
            });
        }
        return notes;
    }

    /**
     * Checks an answer.
     * @param input   what was typed
     * @param task    { accept: string[], lang, mistakes?: [{ match: regex source, say }] }
     * @returns {{ ok: boolean, closest: string, marks: {text, ok, space}[], notes: string[] }}
     *   closest — the accepted answer most similar to the input (shown as the model answer);
     *   marks   — typed tokens, each marked as matching the model answer or not;
     *   notes   — what exactly is wrong: task-specific mistakes first, then generic diagnostics.
     */
    function check(input, task) {
        const lang = task.lang || 'text';
        const given = normalize(input, lang);
        const exact = lang === 'list'
            ? task.accept.find(a => sameItems(typedItems(input, a), listItems(a)))
            : task.accept.find(a => normalize(a, lang) === given);
        if (exact !== undefined) return { ok: true, closest: exact, marks: [], notes: [] };

        const typed = String(input).trim();
        // Mistake patterns ignore case where the language does (HTTP header names, SQL, short answers).
        const flags = ['text', 'http', 'sql', 'list'].includes(lang) ? 'i' : '';
        const specific = (task.mistakes || []).filter(m => new RegExp(m.match, flags).test(typed)).map(m => m.say);
        if (lang === 'list') return checkList(input, task, specific);

        const got = canonicalTokens(input, lang);
        const gotText = got.map(tokenText);
        let closest = task.accept[0], best = -1;
        task.accept.forEach(a => {
            const score = lcs(gotText, canonicalTokens(a, lang).map(tokenText)).length;
            if (score > best) { closest = a; best = score; }
        });
        const keep = new Set(lcs(gotText, canonicalTokens(closest, lang).map(tokenText)));
        const marks = got.map((t, i) => ({ text: tokenText(t), ok: keep.has(i), space: i > 0 && t.space && got[i - 1].type !== 'punct' && t.type !== 'punct' }));

        return { ok: false, closest, marks, notes: [...specific, ...genericNotes(typed, closest, lang)] };
    }

    QS.code = { tokenize, normalize, check, lcs };
})(window.QS = window.QS || {});
