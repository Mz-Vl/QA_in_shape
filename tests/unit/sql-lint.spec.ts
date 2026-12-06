import { test, expect } from '@playwright/test';
import { sqlProblems } from '../helpers/sql-lint';

/** The SQL snippet check used by the content tests: real queries pass, broken ones don't. */
test.describe('sqlProblems: valid snippets', () => {
    test('a join with grouping, comments, strings and several statements', () => {
        const sql = [
            '-- orders per customer',
            'SELECT c.email, COUNT(o.id) AS orders',
            'FROM customers c',
            "LEFT JOIN orders o ON o.customer_id = c.id AND o.status <> 'cancelled'",
            'GROUP BY c.email',
            'HAVING COUNT(o.id) > 1; /* duplicates */',
            "UPDATE users SET name = 'O''Brien' WHERE id = 7;"
        ].join('\n');
        expect(sqlProblems(sql)).toEqual([]);
    });

    test('a CTE and a subquery', () => {
        expect(sqlProblems('WITH paid AS (SELECT * FROM orders WHERE status = \'paid\')\nSELECT id FROM paid WHERE total > (SELECT AVG(total) FROM paid)')).toEqual([]);
    });

    test('a ; or -- inside a string is not structure', () => {
        expect(sqlProblems("SELECT 'a; b -- c' AS text")).toEqual([]);
    });
});

test.describe('sqlProblems: broken snippets', () => {
    test('an unclosed quote', () => {
        expect(sqlProblems("SELECT * FROM users WHERE email = 'ann@example.com")).toEqual(["unclosed ' quote"]);
    });

    test('unbalanced parentheses', () => {
        expect(sqlProblems('SELECT COUNT(id FROM users')).toEqual(['1 unclosed (']);
        expect(sqlProblems('SELECT id) FROM users')).toEqual(['a ) without a matching (']);
    });

    test('a trailing comma before FROM', () => {
        expect(sqlProblems('SELECT id, email,\nFROM users')).toEqual(['statement 1: a comma right before FROM, WHERE, GROUP BY, ORDER BY or )']);
    });

    test('a statement that is not SQL', () => {
        expect(sqlProblems('SELEC id FROM users')).toEqual(['statement 1: starts with "selec", not a SQL keyword']);
    });

    test('typographic quotes', () => {
        expect(sqlProblems('SELECT * FROM users WHERE role = ‘admin’')).toEqual(["line 1: typographic quotes (use ' or \")"]);
    });

    test('an unclosed block comment', () => {
        expect(sqlProblems('SELECT 1 /* note')).toEqual(['unclosed /* comment']);
    });
});
