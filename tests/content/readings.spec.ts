/**
 * Content validation for the reading of the day (data/readings.js): runs in Node, no browser.
 * Same idea as topics.spec.ts — a schema plus a proofreader, so every failure names the reading.
 */
import { test, expect } from '@playwright/test';
import { readings, readyTopics, type Block } from '../helpers/data';
import { loadQS } from '../helpers/qs';

const { QS } = loadQS();

const isText = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
const ready = new Set(readyTopics.map(t => t.id));

/** Every string a reading shows: used for markup and length checks. */
function texts(blocks: Block[]): string[] {
    return blocks.flatMap(b => typeof b === 'string' ? [b] : 'list' in b ? b.list : 'h' in b ? [b.h] : []);
}

test('there is at least two weeks of readings, with unique ids and titles', () => {
    expect(readings.length).toBeGreaterThanOrEqual(14);
    expect(new Set(readings.map(r => r.id)).size, 'duplicate id').toBe(readings.length);
    expect(new Set(readings.map(r => r.title)).size, 'duplicate title').toBe(readings.length);
});

test('answer positions are balanced across all check questions', () => {
    // If one letter wins most of the time, guessing it beats reading.
    const answers = readings.flatMap(r => r.questions.map(q => q.answer));
    for (let pos = 0; pos < 4; pos++) {
        const share = answers.filter(a => a === pos).length / answers.length;
        expect(share, `answer ${pos} is correct in ${Math.round(share * 100)}% of questions`).toBeLessThanOrEqual(0.4);
    }
});

for (const r of readings) {
    test.describe(`reading ${r.id}`, () => {
        test('fields', () => {
            expect(r.id).toMatch(/^r-\d{3}$/);
            expect(ready.has(r.topic), `${r.id}: topic "${r.topic}" is not a ready topic`).toBe(true);
            expect(isText(r.title)).toBe(true);
            expect([2, 3], `${r.id}: minutes`).toContain(r.minutes);
        });

        test('article: valid blocks, one short read', () => {
            expect(r.blocks.length).toBeGreaterThan(0);
            for (const b of r.blocks) {
                if (typeof b === 'object' && 'diagram' in b) {
                    expect(QS.diagrams[b.diagram], `${r.id}: unknown diagram "${b.diagram}"`).toBeDefined();
                    continue;
                }
                const ok = isText(b) || (typeof b === 'object' && (isText((b as any).code) || isText((b as any).h) ||
                    (Array.isArray((b as any).list) && (b as any).list.length > 0 && (b as any).list.every(isText))));
                expect(ok, `${r.id}: unknown or empty block ${JSON.stringify(b)}`).toBe(true);
            }
            // The shown minutes must be honest: ~90 words a minute for technical text in a second
            // language, and a line of code reads like ~4 words. At least two minutes of substance.
            const words = texts(r.blocks).join(' ').split(/\s+/).filter(Boolean).length;
            const codeLines = r.blocks.reduce((n, b) => n + (typeof b === 'object' && 'code' in b ? b.code.split('\n').length : 0), 0);
            const estimate = Math.max(2, Math.ceil((words + 4 * codeLines) / 90));
            expect(words, `${r.id}: ${words} words`).toBeGreaterThanOrEqual(100);
            expect(r.minutes, `${r.id}: ${words} words and ${codeLines} code lines`).toBe(estimate);
        });

        test('markup is balanced', () => {
            const all = [r.title, ...texts(r.blocks), ...r.questions.flatMap(q => [q.question, ...q.options.flatMap(o => [o.text, o.why])])];
            for (const s of all) {
                expect((s.match(/`/g) || []).length % 2, `${r.id}: unpaired \` in "${s}"`).toBe(0);
                // `**/api/orders` is code, not bold.
                expect((s.replace(/`[^`]*`/g, '').match(/\*\*/g) || []).length % 2, `${r.id}: unpaired ** in "${s}"`).toBe(0);
            }
        });

        test('two check questions with four distinct options', () => {
            expect(r.questions).toHaveLength(2);
            r.questions.forEach((q, i) => {
                expect(isText(q.question), `${r.id} q${i}: question`).toBe(true);
                expect(q.options, `${r.id} q${i}: options`).toHaveLength(4);
                q.options.forEach((o, j) => expect(isText(o.text) && isText(o.why), `${r.id} q${i} option ${j}: text and why`).toBe(true));
                expect(new Set(q.options.map(o => o.text)).size, `${r.id} q${i}: duplicate options`).toBe(4);
                expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `${r.id} q${i}: answer index`).toBe(true);
            });
        });

        test('links to official documentation', () => {
            expect(r.refs.length).toBeGreaterThan(0);
            for (const ref of r.refs) {
                expect(isText(ref.title)).toBe(true);
                expect(ref.url).toMatch(/^https:\/\/[^\s]+$/);
            }
        });
    });
}
