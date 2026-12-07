/**
 * Unit tests for spaced repetition, the daily queue and stored progress (assets/js/core/progress.js).
 * The script runs in a Node vm with an in-memory localStorage and a fixed "today".
 */
import { test, expect } from '@playwright/test';
import { loadQS } from '../helpers/qs';

const TODAY = '2026-12-06';
const { QS } = loadQS({ now: new Date(`${TODAY}T10:00:00`) });
const { srs, date } = QS;

type Entry = { key: string; topicId: string; kind: string; demand: string };
const entry = (topicId: string, id: string, kind = 'mc', demand = 'medium'): Entry => ({ key: `${topicId}:${id}`, topicId, kind, demand });
const card = (box: number, due: string) => ({ box, due, last: '2026-12-01', seen: 1, correct: 1, partial: 0, wrong: 0 });
/** n entries of one topic: mc-001, mc-002, ... */
const many = (topicId: string, n: number, kind = 'mc', demand = 'medium') =>
    Array.from({ length: n }, (_, i) => entry(topicId, `${kind}-${String(i + 1).padStart(3, '0')}`, kind, demand));

test.describe('Dates', () => {
    test('addDays crosses month, year and leap-day boundaries', () => {
        expect(date.addDays('2026-01-31', 1)).toBe('2026-02-01');
        expect(date.addDays('2026-12-31', 1)).toBe('2027-01-01');
        expect(date.addDays('2028-02-28', 1)).toBe('2028-02-29');
        expect(date.addDays('2026-03-01', -1)).toBe('2026-02-28');
    });

    test('today() uses the injected clock', () => {
        expect(date.today()).toBe(TODAY);
    });
});

test.describe('schedule: three results', () => {
    test('correct moves the box up and the review further away', () => {
        let c = srs.schedule(null, 'correct', TODAY);
        expect(c).toMatchObject({ box: 1, due: '2026-12-07', seen: 1, correct: 1 });
        c = srs.schedule(c, 'correct', TODAY);
        c = srs.schedule(c, 'correct', TODAY);
        expect(c).toMatchObject({ box: 3, due: '2026-12-13' });
        expect(srs.status(c)).toBe('mastered');
    });

    test('the box never goes above the last one', () => {
        let c: any = null;
        for (let i = 0; i < 10; i++) c = srs.schedule(c, 'correct', TODAY);
        expect(c.box).toBe(srs.MAX_BOX);
        expect(c.due).toBe(date.addDays(TODAY, srs.INTERVALS[srs.MAX_BOX]));
    });

    test('partial keeps the box but brings the item back tomorrow', () => {
        // A hint or "partly knew" is not mastery: no promotion, and no long gap either.
        const c = srs.schedule(card(3, '2026-12-06'), 'partial', TODAY);
        expect(c).toMatchObject({ box: 3, due: '2026-12-07', partial: 1 });
    });

    test('wrong sends the item back to box 0 for tomorrow', () => {
        const c = srs.schedule(card(4, '2026-12-06'), 'wrong', TODAY);
        expect(c).toMatchObject({ box: 0, due: '2026-12-07', wrong: 1 });
        expect(srs.status(c)).toBe('learning');
    });

    test('does not mutate the previous card', () => {
        const prev = card(2, '2026-12-06');
        srs.schedule(prev, 'correct', TODAY);
        expect(prev.box).toBe(2);
    });
});

test.describe('streak', () => {
    const met = { answered: srs.DAILY_GOAL, correct: 5 };

    test('counts consecutive days with the goal met', () => {
        expect(srs.streak({ '2026-12-04': met, '2026-12-05': met, '2026-12-06': met }, TODAY)).toBe(3);
    });

    test('an unfinished today does not break the streak yet', () => {
        expect(srs.streak({ '2026-12-04': met, '2026-12-05': met, '2026-12-06': { answered: 2, correct: 1 } }, TODAY)).toBe(2);
    });

    test('a missed day resets it', () => {
        expect(srs.streak({ '2026-12-03': met, '2026-12-05': { answered: 3, correct: 3 } }, TODAY)).toBe(0);
    });
});

test.describe('orderNew: weighted by demand, mixed by kind', () => {
    test('a high-demand topic gets about twice as many new items as a medium one', () => {
        const items = [...many('hot', 30, 'mc', 'high'), ...many('mid', 30, 'mc', 'medium')];
        const first = srs.orderNew(items, {}).slice(0, 12);
        const hot = first.filter((e: Entry) => e.topicId === 'hot').length;
        expect(hot).toBe(8);
    });

    test('a topic you have barely started catches up first', () => {
        const items = [...many('a', 10), ...many('b', 10)];
        const cards = Object.fromEntries(items.filter(e => e.topicId === 'a').slice(0, 5).map(e => [e.key, card(1, '2026-12-20')]));
        const first = srs.orderNew(items, cards).slice(0, 4);
        expect(first.every((e: Entry) => e.topicId === 'b')).toBe(true);
    });

    test('kinds take turns inside a topic', () => {
        const items = [...many('t', 3, 'mc'), ...many('t', 3, 'write'), ...many('t', 3, 'flash')];
        const kinds = srs.orderNew(items, {}).map((e: Entry) => e.kind);
        expect(kinds.slice(0, 6)).toEqual(['mc', 'write', 'flash', 'mc', 'write', 'flash']);
    });

    test('already started items are not "new"', () => {
        const items = many('t', 3);
        const out = srs.orderNew(items, { [items[0].key]: card(1, '2026-12-10') });
        expect(out.map((e: Entry) => e.key)).toEqual([items[1].key, items[2].key]);
    });
});

test.describe('buildDailyQueue', () => {
    test('due reviews come first, weakest box first', () => {
        const items = [...many('a', 3), ...many('b', 10)];
        const cards = {
            [items[0].key]: card(2, '2026-12-05'),
            [items[1].key]: card(0, '2026-12-06'),
            [items[2].key]: card(1, '2026-12-30') // not due
        };
        const q = srs.buildDailyQueue(items, cards, TODAY);
        expect(q.slice(0, 2).map((e: Entry) => e.key)).toEqual([items[1].key, items[0].key]);
        expect(q).toHaveLength(srs.DAILY_SIZE);
    });

    test('variety caps limit one topic and one kind per portion', () => {
        const items = [
            ...many('a', 20, 'mc'), ...many('b', 20, 'mc'), ...many('c', 20, 'mc'),
            ...many('d', 20, 'write'), ...many('e', 20, 'flash')
        ];
        const q = srs.buildDailyQueue(items, {}, TODAY);
        const count = (f: (e: Entry) => string) => q.reduce((m: Record<string, number>, e: Entry) => ({ ...m, [f(e)]: (m[f(e)] || 0) + 1 }), {});
        Object.values(count(e => e.topicId)).forEach(n => expect(n).toBeLessThanOrEqual(srs.MAX_PER_TOPIC));
        Object.values(count(e => e.kind)).forEach(n => expect(n).toBeLessThanOrEqual(srs.MAX_PER_KIND));
        expect(q).toHaveLength(srs.DAILY_SIZE);
    });

    test('a single topic still fills the whole portion (caps are lifted)', () => {
        const q = srs.buildDailyQueue(many('only', 30), {}, TODAY);
        expect(q).toHaveLength(srs.DAILY_SIZE);
    });

    test('when everything is learnt, the closest reviews are offered as extra practice', () => {
        const items = many('a', 3);
        const cards = {
            [items[0].key]: card(4, '2026-12-30'),
            [items[1].key]: card(4, '2026-12-10'),
            [items[2].key]: card(4, '2026-12-20')
        };
        expect(srs.buildDailyQueue(items, cards, TODAY).map((e: Entry) => e.key)).toEqual([items[1].key, items[2].key, items[0].key]);
    });
});

test.describe('stored progress', () => {
    test('record counts the day and schedules the card', () => {
        const { QS: fresh } = loadQS({ now: new Date(`${TODAY}T10:00:00`) });
        fresh.progress.record('http-api', 'mc-001', 'correct');
        fresh.progress.record('http-api', 'mc-002', 'partial');
        const state = fresh.progress.load();
        expect(state.days[TODAY]).toEqual({ answered: 2, correct: 1 });
        expect(state.cards['http-api:mc-001']).toMatchObject({ box: 1, result: 'correct' });
        expect(state.cards['http-api:mc-002']).toMatchObject({ box: 0, result: 'partial' });
    });

    test('amend changes today\'s result once, from the card as it was before the answer', () => {
        const { QS: fresh } = loadQS({ now: new Date(`${TODAY}T10:00:00`) });
        fresh.progress.record('t', 'w-001', 'correct');
        fresh.progress.record('t', 'w-001', 'wrong'); // second answer today: box 1 → 0
        fresh.progress.amend('t', 'w-001', 'partial'); // "my answer is right too"
        const state = fresh.progress.load();
        // Rescheduled from box 1 (before the wrong answer): partial keeps box 1.
        expect(state.cards['t:w-001']).toMatchObject({ box: 1, result: 'partial', seen: 2, wrong: 0, partial: 1 });
        // The answer is not counted twice.
        expect(state.days[TODAY].answered).toBe(2);
    });

    test('export → import round-trips, and invalid data is rejected', () => {
        const { QS: a } = loadQS({ now: new Date(`${TODAY}T10:00:00`) });
        a.progress.record('t', 'f-001', 'correct');
        a.progress.addOverride('t', 'w-002', 'my variant');
        const { QS: b } = loadQS({ now: new Date(`${TODAY}T10:00:00`) });
        expect(b.progress.importJson(a.progress.exportJson())).toBe(true);
        expect(b.progress.load().cards['t:f-001'].box).toBe(1);
        expect(b.progress.load().overrides).toEqual([{ key: 't:w-002', input: 'my variant', day: TODAY }]);
        expect(b.progress.importJson('{"version": 2}')).toBe(false);
        expect(b.progress.importJson('not json')).toBe(false);
    });

    test('summary counts new, learning, mastered and due', () => {
        const { QS: fresh } = loadQS({ now: new Date(`${TODAY}T10:00:00`) });
        const items = many('t', 3);
        fresh.progress.record('t', 'mc-001', 'correct');
        const s = fresh.progress.summary(items);
        expect(s).toMatchObject({ new: 2, learning: 1, mastered: 0, due: 0, total: 3, todayAnswered: 1, goal: srs.DAILY_GOAL });
    });
});

test.describe('reading of the day', () => {
    const q = { question: 'q', options: [], answer: 0 };
    const list = ['r-001', 'r-002', 'r-003'].map(id => ({ id, questions: [q, q] }));
    const done = (date: string) => ({ date, answers: [0, 1] });

    test('starts with the first reading and goes in list order', () => {
        expect(QS.reading.pick(list, {}, TODAY).id).toBe('r-001');
        expect(QS.reading.pick(list, { 'r-001': done('2026-12-05') }, TODAY).id).toBe('r-002');
    });

    test('the reading started today stays, so finishing it does not swap it', () => {
        expect(QS.reading.pick(list, { 'r-001': done(TODAY) }, TODAY).id).toBe('r-001');
        expect(QS.reading.pick(list, { 'r-001': done('2026-12-01'), 'r-002': { date: TODAY, answers: [2] } }, TODAY).id).toBe('r-002');
    });

    test('a reading left half-answered on another day counts as unread', () => {
        const state = { 'r-001': { date: '2026-12-05', answers: [1] }, 'r-002': done('2026-12-04') };
        expect(QS.reading.isDone(state['r-001'], list[0])).toBe(false);
        expect(QS.reading.pick(list, state, TODAY).id).toBe('r-001');
    });

    test('when every reading is read, the one read longest ago comes back', () => {
        const state = { 'r-001': done('2026-12-03'), 'r-002': done('2026-12-01'), 'r-003': done('2026-12-05') };
        expect(QS.reading.pick(list, state, TODAY).id).toBe('r-002');
    });

    test('no readings, no pick', () => {
        expect(QS.reading.pick([], {}, TODAY)).toBeNull();
    });

    test('answers are stored per day: a new day starts the reading from scratch', () => {
        const { QS: day1 } = loadQS({ now: new Date('2026-12-06T10:00:00') });
        day1.progress.answerReading('r-001', 0, 2);
        day1.progress.answerReading('r-001', 1, 3);
        expect(day1.progress.load().readings['r-001']).toEqual({ date: '2026-12-06', answers: [2, 3] });

        const { QS: day2, storage } = loadQS({ now: new Date('2026-12-07T10:00:00') });
        storage.setItem(day2.progress.STORAGE_KEY, day1.progress.exportJson());
        day2.progress.answerReading('r-001', 1, 0);
        expect(day2.progress.load().readings['r-001']).toEqual({ date: '2026-12-07', answers: [null, 0] }); // JSON keeps the unanswered slot as null
    });

    test('read state travels with export and import; old backups without it still import', () => {
        const { QS: a } = loadQS({ now: new Date(`${TODAY}T10:00:00`) });
        a.progress.answerReading('r-004', 0, 1);
        const { QS: b } = loadQS({ now: new Date(`${TODAY}T10:00:00`) });
        expect(b.progress.importJson(a.progress.exportJson())).toBe(true);
        expect(b.progress.load().readings['r-004']).toEqual({ date: TODAY, answers: [1] });

        expect(b.progress.importJson(JSON.stringify({ version: 1, cards: {}, days: {}, overrides: [] }))).toBe(true);
        expect(b.progress.load().readings).toEqual({});
        expect(b.progress.importJson(JSON.stringify({ version: 1, cards: {}, days: {}, readings: [] }))).toBe(false);
    });
});
