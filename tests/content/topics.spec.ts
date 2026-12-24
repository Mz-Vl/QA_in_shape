/**
 * Content validation: runs in Node, no browser.
 *
 * Topic files are hand-written data, so these tests act as a schema and as a proofreader:
 * they catch what a reviewer misses in a 900-line data file (a duplicate id, an answer index
 * out of range, a "write" task whose own model answer would be rejected, a code snippet that
 * doesn't even parse). Every check runs per topic and per item, so a failure names the exact item.
 */
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import vm from 'vm';
import { registry, groups, topics, readyTopics, plannedTopics, readings, ROOT, plain, type Item, type Block, type Ref, type TableBlock } from '../helpers/data';
import { loadQS } from '../helpers/qs';
import { yamlProblems } from '../helpers/yaml-lint';
import { shellProblems } from '../helpers/shell-lint';
import { sqlProblems } from '../helpers/sql-lint';

const { QS } = loadQS();
const KINDS = ['mc', 'write', 'bug', 'order', 'report', 'review', 'flash'] as const;
/** Every ready topic must have these; other kinds are optional. */
const REQUIRED_KINDS = ['mc', 'write', 'flash'] as const;
const ID_PREFIX: Record<string, string> = { mc: 'mc', write: 'w', bug: 'b', order: 'o', report: 'r', review: 'ai', flash: 'f' };
const REPORT_FIELDS = ['title', 'env', 'steps', 'expected', 'actual', 'severity', 'priority', 'attachments'];
const BUG_LANGS = ['ts', 'js', 'yaml', 'bash', 'sql', 'http', 'text'];
const LANGS = ['ts', 'js', 'sql', 'bash', 'http', 'text', 'list'];
const BLANK = '{{blank}}';

const isText = (v: unknown) => typeof v === 'string' && v.trim().length > 0;

/** A table block: a header, rows of the same width, filled cells (the top-left corner may be empty). */
function expectTable(t: TableBlock, where: string) {
    expect(Array.isArray(t.head) && t.head.length >= 2, `${where}: table needs a header of 2+ columns`).toBe(true);
    expect(Array.isArray(t.rows) && t.rows.length > 0, `${where}: table needs rows`).toBe(true);
    t.head.slice(1).forEach((h, i) => expect(isText(h), `${where}: header cell ${i + 1} is empty`).toBe(true));
    t.rows.forEach((r, i) => {
        expect(r.length, `${where}: row ${i} has ${r.length} cells, header has ${t.head.length}`).toBe(t.head.length);
        r.forEach((c, j) => expect(isText(c), `${where}: row ${i} cell ${j} is empty`).toBe(true));
    });
    if (t.caption !== undefined) expect(isText(t.caption), `${where}: empty table caption`).toBe(true);
}

function expectBlocks(blocks: Block[], where: string) {
    expect(Array.isArray(blocks) && blocks.length > 0, `${where}: needs at least one block`).toBe(true);
    for (const b of blocks) {
        if (typeof b === 'object' && 'diagram' in b) {
            expect(QS.diagrams[b.diagram], `${where}: unknown diagram "${b.diagram}" (see assets/js/core/diagrams.js)`).toBeDefined();
            continue;
        }
        if (typeof b === 'object' && 'table' in b) {
            expectTable(b.table, where);
            continue;
        }
        const ok = isText(b) || (typeof b === 'object' && (isText((b as any).code) || isText((b as any).h) || isText((b as any).simple) ||
            (Array.isArray((b as any).list) && (b as any).list.length > 0 && (b as any).list.every(isText))));
        expect(ok, `${where}: unknown or empty block ${JSON.stringify(b)}`).toBe(true);
    }
}

function expectRefs(refs: Ref[], where: string) {
    expect(Array.isArray(refs) && refs.length > 0, `${where}: needs a link to official documentation`).toBe(true);
    for (const r of refs) {
        expect(isText(r.title), `${where}: ref without a title`).toBe(true);
        expect(r.url, `${where}: ref url must be https`).toMatch(/^https:\/\/[^\s]+$/);
    }
}

/** Shared rules of the "tick every real problem" kinds (report, review). */
function expectIssues(r: { id: string; issues: { text: string; real: boolean; why: string }[]; explanation: Block[] }) {
    expect(r.issues.length, `${r.id}: number of issues`).toBeGreaterThanOrEqual(4);
    expect(r.issues.length, `${r.id}: number of issues`).toBeLessThanOrEqual(6);
    // All real or none real would make "tick everything" or "tick nothing" a winning strategy.
    expect(r.issues.some(i => i.real), `${r.id}: needs at least one real issue`).toBe(true);
    expect(r.issues.some(i => !i.real), `${r.id}: needs at least one issue that is not a problem`).toBe(true);
    r.issues.forEach((iss, i) => {
        expect(isText(iss.text) && isText(iss.why), `${r.id}: issue ${i} text and why`).toBe(true);
        expect(typeof iss.real, `${r.id}: issue ${i} real`).toBe('boolean');
    });
    expect(new Set(r.issues.map(i => i.text)).size, `${r.id}: duplicate issues`).toBe(r.issues.length);
    expectBlocks(r.explanation, `${r.id} explanation`);
}

/**
 * Syntax check of a TS/JS fragment with the TypeScript parser.
 * Only syntax: `page`, `request` and `expect` are not declared here, and that is fine.
 * Wrapped in an async function so `await` in a fragment is valid.
 */
function syntaxErrors(code: string): string[] {
    const wrapped = `async function __snippet() {\n${code}\n}`;
    const out = ts.transpileModule(wrapped, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2022 } });
    return (out.diagnostics || []).map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
}

/** Syntax checks per snippet language for code in "Find the bug" and "AI review". */
const CODE_CHECKS: Record<string, (code: string) => string[]> = { ts: syntaxErrors, js: syntaxErrors, yaml: yamlProblems, bash: shellProblems, sql: sqlProblems };

/**
 * Runs a "what does it print" snippet in a fresh vm context and collects console.log lines.
 * Real timers and promises are used, so the event-loop order is exactly what Node produces.
 * A rejection the snippet leaves unhandled would surface as a test error, which is what we want.
 */
async function runSnippet(code: string): Promise<string> {
    const lines: string[] = [];
    const context = vm.createContext({
        console: { log: (...args: unknown[]) => lines.push(args.map(String).join(' ')) },
        // Promise and Error are NOT passed in: the context has its own, and `async` functions return
        // the context's Promise, so a host Promise would break `instanceof Promise` in snippets.
        setTimeout, clearTimeout, queueMicrotask
    });
    vm.runInContext(code, context, { timeout: 1000 });
    // Snippets use timers of at most a few dozen milliseconds.
    await new Promise(resolve => setTimeout(resolve, 100));
    return lines.join(', ');
}

// ---------------------------------------------------------------
// Registry
// ---------------------------------------------------------------
test.describe('Registry', () => {
    test('topic ids are unique', () => {
        const ids = registry.map(t => t.id);
        expect(ids.length).toBe(new Set(ids).size);
    });

    test('every topic belongs to a known group, and every group has topics', () => {
        const groupIds = new Set(groups.map(g => g.id));
        for (const t of registry) expect(groupIds.has(t.group), `${t.id}: unknown group "${t.group}"`).toBe(true);
        for (const g of groups) expect(registry.some(t => t.group === g.id), `group ${g.id} has no topics`).toBe(true);
    });

    test('every entry has a title, description, icon, valid demand and status', () => {
        for (const t of registry) {
            expect(isText(t.title) && isText(t.description) && isText(t.icon), `${t.id}: missing text`).toBe(true);
            expect(['high', 'medium', 'low'], `${t.id}: demand`).toContain(t.demand);
            expect(['ready', 'planned'], `${t.id}: status`).toContain(t.status);
            expect(t.file).toBe(`data/topics/${t.id}.js`);
        }
    });

    test('every ready topic has a data file that registers the same id', () => {
        expect(readyTopics.length).toBeGreaterThan(0);
        for (const t of readyTopics) {
            expect(fs.existsSync(path.join(ROOT, t.file)), `${t.file} is missing`).toBe(true);
            expect(topics[t.id], `${t.file} did not register topic "${t.id}"`).toBeTruthy();
        }
    });

    test('planned topics have no data file yet (otherwise mark them ready)', () => {
        for (const t of plannedTopics) expect(fs.existsSync(path.join(ROOT, t.file)), `${t.file} exists but the topic is "planned"`).toBe(false);
    });
});

/** Words in a text, for "keep it short" checks. */
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
const balancedMarkup = (text: string) => (text.match(/`/g) || []).length % 2 === 0 &&
    (text.replace(/`[^`]*`/g, '').match(/\*\*/g) || []).length % 2 === 0;

/** Every "in plain words" analogy of every ready topic: they must not repeat across topics. */
const allAnalogies = readyTopics.flatMap(e => {
    const t = topics[e.id];
    if (!t) return [];
    const sections = t.intro.flatMap(s => s.blocks.filter((b): b is { simple: string } => typeof b === 'object' && 'simple' in b).map(b => b.simple));
    return [t.simple?.analogy, ...sections].filter(isText).map(text => ({ topic: e.id, text: text as string }));
});

test('test design: the full decision table maps every combination to the rule that covers it', () => {
    // The theory shows both tables so a reader can check the reduction; they must not drift apart.
    const tables = topics['test-design'].intro.flatMap(s => s.blocks)
        .filter((b): b is { table: TableBlock } => typeof b === 'object' && 'table' in b).map(b => b.table);
    const full = tables.find(t => t.head.includes('Правило'))!;
    const reduced = tables.find(t => t.head[0] === 'Умова / дія')!;
    expect(full.rows.length, '2³ combinations').toBe(8);
    const rule = (name: string) => reduced.rows.map(r => r[reduced.head.indexOf(name)]);
    for (const [, promo, vip, sum, result, name] of full.rows) {
        const [rPromo, rVip, rSum, rResult] = rule(name);
        [[promo, rPromo], [vip, rVip], [sum, rSum]].forEach(([v, r]) =>
            expect(r === '–' || r === v, `combination ${promo}/${vip}/${sum} does not fit ${name}`).toBe(true));
        expect(result, `${name} result`).toBe(rResult);
    }
});

test('test design: the coverage paths walk only allowed transitions and cover all of them', () => {
    // The state table is the source of truth; the path table must not claim a transition it does not have.
    const tables = topics['test-design'].intro.flatMap(s => s.blocks)
        .filter((b): b is { table: TableBlock } => typeof b === 'object' && 'table' in b).map(b => b.table);
    const states = tables.find(t => t.head[0] === 'Стан / подія')!;
    const paths = tables.find(t => t.head.includes('Шлях'))!;
    const allowed = new Map<string, string>(); // "from>to" -> event
    for (const [from, ...cells] of states.rows) {
        cells.forEach((c, i) => { if (c !== '✕') allowed.set(`${from}>${c.replace('→', '').trim()}`, states.head[i + 1]); });
    }
    expect(allowed.size, 'allowed transitions').toBe(5);
    const walked = new Set<string>();
    for (const [n, path] of paths.rows) {
        const steps = path.split('→').map(x => x.trim());
        expect(steps[0], `path ${n} starts in created`).toBe('created');
        for (let i = 1; i < steps.length; i++) {
            const key = `${steps[i - 1]}>${steps[i]}`;
            expect(allowed.has(key), `path ${n}: ${key} is not an allowed transition`).toBe(true);
            walked.add(key);
        }
    }
    expect([...allowed.keys()].filter(k => !walked.has(k)), 'transitions no path covers').toEqual([]);
});

test('test design: every pairwise table really covers every pair of values', () => {
    // The theory invites the reader to check the pairs by eye, so the tables must be right.
    const tables = topics['test-design'].intro.flatMap(s => s.blocks)
        .filter((b): b is { table: TableBlock } => typeof b === 'object' && 'table' in b).map(b => b.table)
        .filter(t => t.head[0] === 'Тест' && t.head.includes('Браузер'));
    expect(tables.length, 'pairwise tables').toBe(2);
    for (const t of tables) {
        const params = t.head.slice(1).map((_, c) => [...new Set(t.rows.map(r => r[c + 1]))]);
        for (let a = 0; a < params.length; a++) for (let b = a + 1; b < params.length; b++) {
            for (const va of params[a]) for (const vb of params[b]) {
                const n = t.rows.filter(r => r[a + 1] === va && r[b + 1] === vb).length;
                expect(n, `${t.head[a + 1]} = ${va} with ${t.head[b + 1]} = ${vb}`).toBeGreaterThanOrEqual(1);
            }
        }
        // Minimal: as many tests as value pairs of the two largest parameters.
        const sizes = params.map(p => p.length).sort((x, y) => y - x);
        expect(t.rows.length, 'a minimal set').toBe(sizes[0] * sizes[1]);
    }
});

test('every diagram is used by some theory section or reading', () => {
    // An unused picture is dead code that nobody looks at or keeps correct.
    const blocks = [...readyTopics.flatMap(e => (topics[e.id]?.intro || []).flatMap(s => s.blocks)), ...readings.flatMap(r => r.blocks)];
    const used = new Set(blocks.filter((b): b is { diagram: string } => typeof b === 'object' && 'diagram' in b).map(b => b.diagram));
    expect(Object.keys(QS.diagrams).filter(id => !used.has(id)), 'diagrams nobody uses').toEqual([]);
});

test('"in plain words" analogies are not copied between topics', () => {
    const seen = new Map<string, string>();
    for (const a of allAnalogies) {
        expect(seen.get(a.text), `${a.topic}: the same analogy is already used in ${seen.get(a.text)}`).toBeUndefined();
        seen.set(a.text, a.topic);
    }
});

// ---------------------------------------------------------------
// Every ready topic
// ---------------------------------------------------------------
for (const entry of readyTopics) {
    test.describe(`Topic ${entry.id}`, () => {
        const topic = topics[entry.id];

        test('has theory sections and official sources', () => {
            expect(topic.intro.length).toBeGreaterThan(0);
            topic.intro.forEach((s, i) => {
                expect(isText(s.title), `intro[${i}] title`).toBe(true);
                expectBlocks(s.blocks, `intro[${i}]`);
            });
            expectRefs(topic.sources, 'sources');
        });

        test('explains the idea in plain words: an analogy and why it matters to QA', () => {
            // The topic-level analogy is shown first on the theory tab; section ones sit next to
            // the hardest ideas. Short, so they stay a bridge to the precise text, not a second copy of it.
            expect(topic.simple, 'topic.simple { analogy, qa }').toBeDefined();
            const { analogy, qa } = topic.simple!;
            expect(isText(analogy) && isText(qa), 'analogy and qa are filled in').toBe(true);
            expect(wordCount(analogy), `analogy: ${wordCount(analogy)} words`).toBeLessThanOrEqual(60);
            expect(wordCount(qa), `qa: ${wordCount(qa)} words`).toBeLessThanOrEqual(35);
            // Rendered after "Навіщо це QA:", so it continues the sentence (an acronym like API may lead).
            expect(qa, 'qa continues "Навіщо це QA:" in lower case').toMatch(/^([a-zа-яіїєґ]|[A-Z]{2,}\b)/);

            const sections = allAnalogies.filter(a => a.topic === entry.id).slice(1);
            expect(sections.length, 'analogies inside theory sections').toBeGreaterThanOrEqual(2);
            for (const a of [analogy, qa, ...sections.map(x => x.text)]) {
                expect(balancedMarkup(a), `unpaired markup in "${a}"`).toBe(true);
            }
            for (const a of sections) {
                expect(wordCount(a.text), `section analogy: ${wordCount(a.text)} words — "${a.text}"`).toBeLessThanOrEqual(60);
            }
            // An analogy opens its section: plain words first, then the precise text.
            topic.intro.forEach((s, i) => s.blocks.forEach((b, j) => {
                if (typeof b === 'object' && 'simple' in b) expect(j, `intro[${i}]: the analogy is block ${j}, not the first one`).toBe(0);
            }));
        });

        test('item ids are unique, stable-looking and match their kind', () => {
            const ids = topic.items.map(i => i.id);
            expect(ids.length).toBe(new Set(ids).size);
            for (const item of topic.items) {
                expect(KINDS as readonly string[], `${item.id}: unknown type "${item.type}"`).toContain(item.type);
                // The prefix keeps ids readable and prevents clashes between kinds in the progress store.
                expect(item.id, `${item.id}: id must look like ${ID_PREFIX[item.type]}-001`).toMatch(new RegExp(`^${ID_PREFIX[item.type]}-\\d{3}$`));
            }
        });

        test('every item has a level, a category and documentation links', () => {
            for (const item of topic.items) {
                expect(['basic', 'advanced'], `${item.id}: level`).toContain(item.level);
                expect(isText(item.category), `${item.id}: category`).toBe(true);
                expectRefs(item.refs, item.id);
            }
        });

        test('has every MVP practice mode', () => {
            for (const kind of REQUIRED_KINDS) expect(topic.items.some(i => i.type === kind), `no "${kind}" items`).toBe(true);
        });

        // ---------- mc ----------
        const mcs = topic.items.filter((i): i is Extract<Item, { type: 'mc' }> => i.type === 'mc');

        test('mc: four options, each with a reason, and a valid answer index', () => {
            for (const q of mcs) {
                expect(isText(q.question), `${q.id}: question`).toBe(true);
                expect(q.options, `${q.id}: needs 4 options`).toHaveLength(4);
                q.options.forEach((o, i) => {
                    expect(isText(o.text), `${q.id}: option ${i} text`).toBe(true);
                    // Explaining why the wrong options are wrong is half of the learning.
                    expect(isText(o.why), `${q.id}: option ${i} needs a "why"`).toBe(true);
                });
                expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${q.id}: answer index`).toBe(true);
                expect(new Set(q.options.map(o => o.text)).size, `${q.id}: duplicate options`).toBe(4);
                expectBlocks(q.explanation, `${q.id} explanation`);
            }
        });

        test('mc: the right answer is not always in the same position', () => {
            // With a favourite position you learn the layout instead of the topic.
            if (mcs.length < 8) return;
            const counts = [0, 0, 0, 0];
            mcs.forEach(q => counts[q.answer]++);
            for (let i = 0; i < 4; i++) {
                expect(counts[i], `answer position ${i} is never used`).toBeGreaterThan(0);
                expect(counts[i] / mcs.length, `answer position ${i} is used too often (${counts[i]} of ${mcs.length})`).toBeLessThanOrEqual(0.4);
            }
        });

        test('mc: code options are what they claim to be', () => {
            for (const q of mcs.filter(m => m.codeLang)) {
                if (q.codeLang === 'json') {
                    // Exactly the right option must be valid JSON: the question is about JSON syntax.
                    q.options.forEach((o, i) => {
                        let valid = true;
                        try { JSON.parse(o.text); } catch { valid = false; }
                        expect(valid, `${q.id}: option ${i} JSON validity`).toBe(i === q.answer);
                    });
                } else if (q.codeLang === 'ts' || q.codeLang === 'js') {
                    q.options.forEach((o, i) => expect(syntaxErrors(o.text), `${q.id}: option ${i} must parse`).toEqual([]));
                }
            }
        });

        test('mc: snippets parse', () => {
            for (const q of mcs.filter(m => m.snippet && (m.snippetLang === 'ts' || m.snippetLang === 'js'))) {
                expect(syntaxErrors(q.snippet!), `${q.id}: snippet`).toEqual([]);
            }
        });

        test('mc: "what does it print" answers match the real output', async () => {
            // An event-loop question with a wrong "right" answer would teach the bug itself,
            // so the snippet is executed and the correct option must equal what Node prints.
            for (const q of mcs.filter(m => m.runnable)) {
                expect(q.snippetLang, `${q.id}: runnable needs snippetLang js`).toBe('js');
                const out = await runSnippet(q.snippet!);
                expect(plain(q.options[q.answer].text), `${q.id}: correct option vs real output`).toBe(out);
                q.options.forEach((o, i) => {
                    if (i !== q.answer) expect(plain(o.text), `${q.id}: option ${i} equals the real output too`).not.toBe(out);
                });
            }
        });

        // ---------- write ----------
        const writes = topic.items.filter((i): i is Extract<Item, { type: 'write' }> => i.type === 'write');

        test('write: complete task data', () => {
            for (const w of writes) {
                expect(LANGS, `${w.id}: lang`).toContain(w.lang);
                expect(isText(w.task) && isText(w.hint), `${w.id}: task and hint`).toBe(true);
                expect(w.accept.length, `${w.id}: needs accepted answers`).toBeGreaterThan(0);
                w.accept.forEach(a => expect(isText(a), `${w.id}: empty accepted answer`).toBe(true));
                if (w.code !== undefined) expect(w.code.split(BLANK).length - 1, `${w.id}: code needs exactly one ${BLANK}`).toBe(1);
                expectBlocks(w.explanation, `${w.id} explanation`);
            }
        });

        test('write: every accepted answer passes its own check', () => {
            for (const w of writes) {
                for (const a of w.accept) {
                    expect(QS.code.check(a, w).ok, `${w.id}: "${a}" must be accepted`).toBe(true);
                }
            }
        });

        test('write: accepted answers are not duplicates after normalisation', () => {
            // A duplicate is dead data: the checker already treats both forms as one.
            for (const w of writes) {
                const forms = w.accept.map(a => QS.code.normalize(a, w.lang));
                expect(forms.length, `${w.id}: ${JSON.stringify(forms)}`).toBe(new Set(forms).size);
            }
        });

        test('write: mistake patterns are valid, fire on their example and never on a correct answer', () => {
            const flags = (lang: string) => (['text', 'http', 'sql', 'list'].includes(lang) ? 'i' : '');
            for (const w of writes) {
                for (const m of w.mistakes || []) {
                    expect(isText(m.say), `${w.id}: mistake without a message`).toBe(true);
                    let re: RegExp;
                    expect(() => { re = new RegExp(m.match, flags(w.lang)); }, `${w.id}: bad regex ${m.match}`).not.toThrow();
                    for (const a of w.accept) expect(re!.test(a), `${w.id}: mistake /${m.match}/ matches the correct answer "${a}"`).toBe(false);
                    // The example documents the mistake and proves the message really shows up.
                    expect(isText(m.example), `${w.id}: mistake /${m.match}/ needs an example wrong answer`).toBe(true);
                    const res = QS.code.check(m.example, w);
                    expect(res.ok, `${w.id}: example "${m.example}" must be rejected`).toBe(false);
                    expect(res.notes, `${w.id}: example "${m.example}" must trigger its message`).toContain(m.say);
                }
            }
        });

        test('write: TS/JS code with each accepted answer is syntactically valid', () => {
            for (const w of writes.filter(x => x.lang === 'ts' || x.lang === 'js')) {
                for (const a of w.accept) {
                    const code = w.code ? w.code.replace(BLANK, a) : a;
                    expect(syntaxErrors(code), `${w.id} with "${a}"`).toEqual([]);
                }
            }
        });

        // ---------- bug ----------
        const bugs = topic.items.filter((i): i is Extract<Item, { type: 'bug' }> => i.type === 'bug');

        test('bug: complete data, the bug line exists and the fix changes it', () => {
            for (const b of bugs) {
                expect(BUG_LANGS, `${b.id}: lang`).toContain(b.lang);
                expect(isText(b.code) && isText(b.fix) && isText(b.hint), `${b.id}: code, fix and hint`).toBe(true);
                const lines = b.code.split('\n');
                // Too short and the answer is a coin flip.
                expect(lines.filter(l => l.trim()).length, `${b.id}: needs at least 4 non-empty lines`).toBeGreaterThanOrEqual(4);
                expect(Number.isInteger(b.bug) && b.bug >= 1 && b.bug <= lines.length, `${b.id}: bug line out of range`).toBe(true);
                expect(lines[b.bug - 1].trim(), `${b.id}: the bug line is empty (empty lines can't be tapped)`).not.toBe('');
                expect(b.fix.trim(), `${b.id}: the fix must change the bug line`).not.toBe(lines[b.bug - 1].trim());
                for (const n of Object.keys(b.notes || {})) {
                    const line = Number(n);
                    expect(Number.isInteger(line) && line >= 1 && line <= lines.length && line !== b.bug, `${b.id}: note for line ${n}`).toBe(true);
                    expect(lines[line - 1].trim(), `${b.id}: note for an empty line ${n}`).not.toBe('');
                }
                expectBlocks(b.explanation, `${b.id} explanation`);
            }
        });

        test('bug: TS/JS/YAML/shell/SQL code parses before and after the fix', () => {
            // The bug must be about meaning: a syntax error is found by the editor, not by reading.
            for (const b of bugs.filter(x => x.lang in CODE_CHECKS)) {
                const check = CODE_CHECKS[b.lang];
                expect(check(b.code), `${b.id}: code`).toEqual([]);
                const fixed = b.code.split('\n').map((l, i) => (i === b.bug - 1 ? b.fix : l)).join('\n');
                expect(check(fixed), `${b.id}: code with the fix`).toEqual([]);
            }
        });

        test('bug: the bug is not always in the same place', () => {
            // If the bug were usually the last line, you'd learn to tap the last line.
            if (bugs.length < 4) return;
            const last = bugs.filter(b => b.bug === b.code.split('\n').length).length;
            const first = bugs.filter(b => b.bug === 1).length;
            expect(last / bugs.length, `bug on the last line in ${last} of ${bugs.length}`).toBeLessThanOrEqual(0.4);
            expect(first / bugs.length, `bug on the first line in ${first} of ${bugs.length}`).toBeLessThanOrEqual(0.4);
        });

        // ---------- order ----------
        const orders = topic.items.filter((i): i is Extract<Item, { type: 'order' }> => i.type === 'order');

        test('order: 4–8 distinct steps, a task and a hint', () => {
            for (const o of orders) {
                expect(isText(o.task) && isText(o.hint), `${o.id}: task and hint`).toBe(true);
                // Fewer than 4 is guessable; more than 8 is a chore on a phone.
                expect(o.steps.length, `${o.id}: number of steps`).toBeGreaterThanOrEqual(4);
                expect(o.steps.length, `${o.id}: number of steps`).toBeLessThanOrEqual(8);
                o.steps.forEach((st, i) => expect(isText(st), `${o.id}: step ${i}`).toBe(true));
                // Two equal steps would make two orders "right" while only one is accepted.
                expect(new Set(o.steps.map(plain)).size, `${o.id}: duplicate steps`).toBe(o.steps.length);
                expectBlocks(o.explanation, `${o.id} explanation`);
            }
        });

        test('order: "in what order is this printed" matches the real output', async () => {
            for (const o of orders.filter(x => x.runnable)) {
                expect(isText(o.snippet), `${o.id}: runnable needs a snippet`).toBe(true);
                expect(await runSnippet(o.snippet!), `${o.id}: steps vs real output`).toBe(o.steps.join(', '));
            }
        });

        // ---------- report ----------
        const reports = topic.items.filter((i): i is Extract<Item, { type: 'report' }> => i.type === 'report');

        test('report: known fields, 4–6 candidate issues, real and not real ones, each with a reason', () => {
            for (const r of reports) {
                expect(isText(r.report.title), `${r.id}: report title`).toBe(true);
                for (const key of Object.keys(r.report)) expect(REPORT_FIELDS, `${r.id}: unknown report field "${key}"`).toContain(key);
                if (r.report.steps !== undefined) expect(Array.isArray(r.report.steps), `${r.id}: steps must be a list`).toBe(true);
                expectIssues(r);
            }
        });

        // ---------- review (AI) ----------
        const reviews = topic.items.filter((i): i is Extract<Item, { type: 'review' }> => i.type === 'review');

        test('review: a prompt, code that parses (TS/JS/YAML/shell/SQL), and a valid issue list', () => {
            for (const r of reviews) {
                expect(isText(r.prompt), `${r.id}: prompt`).toBe(true);
                expect(Object.keys(CODE_CHECKS), `${r.id}: lang`).toContain(r.lang);
                // Generated code that doesn't compile is caught by the editor; the training is about code that looks fine.
                expect(CODE_CHECKS[r.lang](r.code), `${r.id}: code`).toEqual([]);
                expectIssues(r);
            }
        });

        // ---------- flash ----------
        test('flash: front, answer and key points', () => {
            for (const f of topic.items.filter((i): i is Extract<Item, { type: 'flash' }> => i.type === 'flash')) {
                expect(isText(f.front), `${f.id}: front`).toBe(true);
                expectBlocks(f.back, `${f.id} back`);
                expect(f.keyPoints.length, `${f.id}: key points`).toBeGreaterThan(0);
                f.keyPoints.forEach(k => expect(isText(k), `${f.id}: empty key point`).toBe(true));
            }
        });
    });
}
