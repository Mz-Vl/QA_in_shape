/**
 * Unit tests for checking typed code (assets/js/core/code.js).
 * The rule under test: forgiving about form, strict about substance.
 * Each "form" case has a twin "substance" case, so a too-lenient normaliser can't pass.
 */
import { test, expect } from '@playwright/test';
import { loadQS } from '../helpers/qs';

const { QS } = loadQS();
const { normalize, check } = QS.code;

const same = (a: string, b: string, lang: string) => expect(normalize(a, lang), `"${a}" vs "${b}"`).toBe(normalize(b, lang));
const differ = (a: string, b: string, lang: string) => expect(normalize(a, lang), `"${a}" vs "${b}"`).not.toBe(normalize(b, lang));

test.describe('normalize: form does not matter', () => {
    test('quote style', () => {
        same(`page.getByRole('button', { name: "Save" })`, 'page.getByRole("button", { name: `Save` })', 'ts');
    });

    test('whitespace around punctuation and line breaks', () => {
        same("getByRole('button',{name:'Save'})", "getByRole( 'button', {\n  name: 'Save'\n} )", 'ts');
    });

    test('a trailing semicolon and trailing commas', () => {
        same("expect(a).toBe(1);", 'expect(a).toBe(1)', 'ts');
        same("f({ a: 1, }, [1, 2,],)", 'f({ a: 1 }, [1, 2])', 'ts');
    });

    test('escaped quotes inside a string equal the plain character', () => {
        same(`"it\\'s"`, `'it\\'s'`, 'js');
    });

    test('SQL keywords and identifiers ignore case', () => {
        same('SELECT id FROM users WHERE active = 1;', 'select ID from Users where Active=1', 'sql');
    });

    test('HTTP header lines ignore case and spacing after the colon', () => {
        same('Content-Type: application/json', 'content-type:application/json', 'http');
    });
});

test.describe('normalize: substance matters', () => {
    test('string contents are case-sensitive', () => {
        differ("getByText('Save')", "getByText('save')", 'ts');
    });

    test('await is not optional', () => {
        differ('await page.goto(url)', 'page.goto(url)', 'ts');
    });

    test('method names and arguments', () => {
        differ('toBe(201)', 'toEqual(201)', 'ts');
        differ('toBe(201)', 'toBe(200)', 'ts');
    });

    test('SQL string literals keep their case', () => {
        differ("WHERE status = 'PAID'", "WHERE status = 'paid'", 'sql');
    });

    test('shell words: "-X POST" is not "-XPOST", and spaces between words matter', () => {
        differ('-X POST', '-XPOST', 'bash');
        differ('curl -i', 'curl-i', 'bash');
    });

    test('list: order, spacing and separators do not matter, but every value does', () => {
        same('17, 18, 65, 66', '66;65\n18 ,17', 'list');
        differ('17, 18, 65, 66', '17, 18, 65', 'list');
        // A repeated value is not the same answer as a single one.
        differ('17, 18', '17, 17, 18', 'list');
    });

    test('a semicolon in the middle of code is kept', () => {
        differ('a(); b()', 'a() b()', 'js');
    });
});

test.describe('check', () => {
    const task = {
        lang: 'ts',
        accept: ["await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()"],
        mistakes: [{ match: 'waitForTimeout', say: 'No fixed sleeps' }]
    };

    test('accepts an answer that differs only in form', () => {
        const res = check('await expect(page.getByRole("button",{name:"Save"})).toBeVisible();', task);
        expect(res.ok).toBe(true);
        expect(res.notes).toEqual([]);
    });

    test('points at a missing await', () => {
        const res = check("expect(page.getByRole('button', { name: 'Save' })).toBeVisible()", task);
        expect(res.ok).toBe(false);
        expect(res.notes.join(' ')).toContain('await');
    });

    test('names the string that differs when the shape is the same', () => {
        const res = check("await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible()", task);
        expect(res.ok).toBe(false);
        expect(res.notes.join(' ')).toContain("'Save'");
        expect(res.notes.join(' ')).toContain("'Submit'");
    });

    test('reports unbalanced brackets and unclosed quotes', () => {
        expect(check("await expect(page.getByRole('button'", task).notes).toEqual(
            expect.arrayContaining(['Дужки не збалансовані.']));
        expect(check("await page.getByText('Save", task).notes).toEqual(
            expect.arrayContaining(['Лапки не закриті.']));
    });

    test('task-specific mistakes come first', () => {
        const res = check('await page.waitForTimeout(1000)', task);
        expect(res.notes[0]).toBe('No fixed sleeps');
    });

    test('marks typed tokens against the closest accepted answer', () => {
        const res = check("await expect(page.getByRole('link', { name: 'Save' })).toBeVisible()", task);
        const bad = res.marks.filter((m: { ok: boolean }) => !m.ok).map((m: { text: string }) => m.text);
        expect(bad).toEqual(["'link'"]);
    });

    test('picks the closest of several accepted answers as the model answer', () => {
        const multi = { lang: 'bash', accept: ['-X DELETE', '--request DELETE'] };
        expect(check('--request DELET', multi).closest).toBe('--request DELETE');
        expect(check('-X DELET', multi).closest).toBe('-X DELETE');
    });

    test('mistake patterns ignore case for HTTP, but not for TypeScript', () => {
        const http = { lang: 'http', accept: ['Accept: application/json'], mistakes: [{ match: '^content-type', say: 'wrong header' }] };
        expect(check('Content-Type: application/json', http).notes).toContain('wrong header');
        const tsTask = { lang: 'ts', accept: ['a()'], mistakes: [{ match: 'foo', say: 'foo!' }] };
        expect(check('FOO()', tsTask).notes).not.toContain('foo!');
    });

    test('list: marks each value by itself, names extras and only counts the missing', () => {
        const task = { lang: 'list', accept: ['17, 18, 65, 66'] };
        const res = check('66, 18, 64', task);
        expect(res.ok).toBe(false);
        expect(res.marks.map((m: { ok: boolean }) => m.ok)).toEqual([true, true, false]);
        // Naming the missing values would hand over the answer, so only their count is shown.
        expect(res.notes).toEqual(['Зайве: 64.', 'Бракує значень: 2.']);
    });

    test('list: values typed with spaces only are split at spaces', () => {
        const task = { lang: 'list', accept: ['999.99, 1000', '999.99, 1000.00'] };
        expect(check('999.99 1000', task).ok).toBe(true);
        expect(check('  1000   999.99 ', task).ok).toBe(true);
        // Still every value counts, and a wrong one is named on its own.
        const res = check('999 1000', task);
        expect(res.ok).toBe(false);
        expect(res.notes).toEqual(['Зайве: 999.', 'Бракує значень: 1.']);
    });

    test('list: with multi-word values a space is part of a value, so commas are still needed', () => {
        const task = { lang: 'list', accept: ['code, rubric, llm judge, human'] };
        expect(check('code, rubric, llm judge, human', task).ok).toBe(true);
        expect(check('code rubric llm judge human', task).ok).toBe(false);
        // Mixed separators: once there is a comma, spaces stay inside values.
        expect(check('17 18, 65 66', { lang: 'list', accept: ['17, 18, 65, 66'] }).ok).toBe(false);
    });
});
