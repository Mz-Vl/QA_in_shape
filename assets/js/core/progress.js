/**
 * Learning progress: spaced repetition (Leitner boxes), daily goal, streak,
 * daily-practice queue, running sessions and persistence in localStorage.
 *
 * Split in two parts:
 *   QS.date / QS.srs — pure functions (no DOM, no storage), unit-tested in Node.
 *   QS.progress      — storage-backed API used by the pages.
 *   QS.session       — running practice sessions, kept across page reloads (same day).
 *
 * A "card" is the learning state of one item, keyed as "<topicId>:<itemId>".
 * Every answer has one of three results:
 *   'correct' — the box moves up, the next review is later;
 *   'partial' — a hint was used, a flashcard was "partly known", a self-accepted answer:
 *               the box stays, the item comes back tomorrow;
 *   'wrong'   — back to box 0, the item comes back tomorrow.
 */
(function (QS) {
    'use strict';

    // ---------------------------------------------------------------
    // Dates as local "YYYY-MM-DD" strings (comparable as strings, no UTC shift)
    // ---------------------------------------------------------------
    const pad = n => String(n).padStart(2, '0');

    QS.date = {
        format(d) {
            return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        },
        today() {
            return QS.date.format(new Date());
        },
        addDays(day, n) {
            const [y, m, d] = day.split('-').map(Number);
            return QS.date.format(new Date(y, m - 1, d + n));
        }
    };

    // ---------------------------------------------------------------
    // Spaced repetition
    // ---------------------------------------------------------------
    /** Days until the next review for each box. Box 0 = new or just failed. */
    const INTERVALS = [1, 1, 3, 7, 14, 30];
    const MAX_BOX = INTERVALS.length - 1;
    /** An item counts as mastered once its review interval is a week or more. */
    const MASTERED_BOX = 3;
    const DAILY_GOAL = 10;
    const DAILY_SIZE = 12;
    const RESULTS = ['correct', 'partial', 'wrong'];
    /**
     * How often new items of a topic enter the daily queue, by its job-market demand.
     * Reviews are never weighted: spaced repetition decides when an item comes back.
     */
    const DEMAND_WEIGHT = { high: 2, medium: 1, low: 0.5 };
    /** Variety caps for one daily portion (lifted when there is not enough to fill it). */
    const MAX_PER_KIND = 5;
    const MAX_PER_TOPIC = 4;

    /** Accepts the old boolean form too, so callers can't silently record nonsense. */
    const toResult = r => (r === true ? 'correct' : r === false ? 'wrong' : (RESULTS.includes(r) ? r : 'wrong'));

    QS.srs = {
        INTERVALS, MAX_BOX, MASTERED_BOX, DAILY_GOAL, DAILY_SIZE, DEMAND_WEIGHT, MAX_PER_KIND, MAX_PER_TOPIC,

        key(topicId, itemId) {
            return `${topicId}:${itemId}`;
        },

        /** Returns the updated card after an answer (does not mutate the input). */
        schedule(card, result, today) {
            const r = toResult(result);
            const prev = card || { box: 0, seen: 0, correct: 0, partial: 0, wrong: 0 };
            const box = r === 'correct' ? Math.min(prev.box + 1, MAX_BOX) : r === 'partial' ? prev.box : 0;
            // A partial answer means "not solid yet": review tomorrow whatever the box.
            const interval = r === 'correct' ? INTERVALS[box] : 1;
            return {
                box,
                due: QS.date.addDays(today, interval),
                last: today,
                seen: prev.seen + 1,
                correct: (prev.correct || 0) + (r === 'correct' ? 1 : 0),
                partial: (prev.partial || 0) + (r === 'partial' ? 1 : 0),
                wrong: (prev.wrong || 0) + (r === 'wrong' ? 1 : 0)
            };
        },

        isDue(card, today) {
            return !!card && card.due <= today;
        },

        /** 'new' | 'learning' | 'mastered' */
        status(card) {
            if (!card) return 'new';
            return card.box >= MASTERED_BOX ? 'mastered' : 'learning';
        },

        /**
         * Consecutive days (ending today or yesterday) on which the daily goal was met.
         * Today does not break the streak while the goal is still reachable.
         */
        streak(days, today, goal = DAILY_GOAL) {
            const met = day => ((days[day] && days[day].answered) || 0) >= goal;
            let day = met(today) ? today : QS.date.addDays(today, -1);
            let count = 0;
            while (met(day)) {
                count++;
                day = QS.date.addDays(day, -1);
            }
            return count;
        },

        /**
         * New items in the order they should be introduced.
         * Topics take turns by weighted fair share: the next topic is the one with the lowest
         * (started + picked + 1) / weight. So a high-demand topic gets about twice as many new
         * items as a medium one over time, and a topic you have barely started catches up first.
         * Inside a topic, kinds take turns (mc → write → flash → mc…) so a portion mixes modes.
         */
        orderNew(items, cards) {
            const topics = new Map();
            items.forEach(it => {
                if (!topics.has(it.topicId)) topics.set(it.topicId, { started: 0, fresh: [], demand: it.demand, order: topics.size });
                const t = topics.get(it.topicId);
                if (cards[it.key]) t.started++;
                else t.fresh.push(it);
            });
            topics.forEach(t => { t.fresh = QS.srs.interleaveKinds(t.fresh); t.picked = 0; });

            const weight = t => DEMAND_WEIGHT[t.demand] || DEMAND_WEIGHT.medium;
            const score = t => (t.started + t.picked + 1) / weight(t);
            const out = [];
            for (;;) {
                let best = null;
                topics.forEach(t => {
                    if (t.picked >= t.fresh.length) return;
                    if (!best || score(t) < score(best) || (score(t) === score(best) && t.order < best.order)) best = t;
                });
                if (!best) return out;
                out.push(best.fresh[best.picked++]);
            }
        },

        /** Round-robin over kinds, keeping data order inside each kind. */
        interleaveKinds(list) {
            const byKind = new Map();
            list.forEach(it => {
                if (!byKind.has(it.kind)) byKind.set(it.kind, []);
                byKind.get(it.kind).push(it);
            });
            const lists = [...byKind.values()];
            const out = [];
            for (let i = 0; lists.some(l => i < l.length); i++) lists.forEach(l => { if (i < l.length) out.push(l[i]); });
            return out;
        },

        /**
         * Builds the daily queue.
         * @param items  [{ key, topicId, kind, demand }] — every item of every topic, in data order
         * @param cards  { [key]: card }
         * Priority: due reviews (weakest first) → new items (weighted by demand) → extra practice
         * (items whose review is closest). Variety caps keep one topic or one mode from taking
         * the whole portion; when the caps leave the portion short, it is filled without them.
         */
        buildDailyQueue(items, cards, today, size = DAILY_SIZE) {
            const due = items
                .filter(it => QS.srs.isDue(cards[it.key], today))
                .sort((a, b) => cards[a.key].box - cards[b.key].box || cards[a.key].due.localeCompare(cards[b.key].due));
            const fresh = QS.srs.orderNew(items, cards);
            const extra = items
                .filter(it => cards[it.key] && !QS.srs.isDue(cards[it.key], today))
                .sort((a, b) => cards[a.key].due.localeCompare(cards[b.key].due) || cards[a.key].box - cards[b.key].box);
            const candidates = [...due, ...fresh, ...extra];

            const picked = [];
            const perKind = new Map(), perTopic = new Map();
            const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
            for (const it of candidates) {
                if (picked.length >= size) break;
                if ((perKind.get(it.kind) || 0) >= MAX_PER_KIND || (perTopic.get(it.topicId) || 0) >= MAX_PER_TOPIC) continue;
                picked.push(it);
                bump(perKind, it.kind);
                bump(perTopic, it.topicId);
            }
            // Not enough variety available (e.g. a single topic): fill up in priority order.
            for (const it of candidates) {
                if (picked.length >= size) break;
                if (!picked.includes(it)) picked.push(it);
            }
            // Keep priority order in the final list.
            return candidates.filter(it => picked.includes(it));
        },

        /** Validates an imported progress object. */
        isValidState(state) {
            return !!state && typeof state === 'object' && state.version === 1 &&
                !!state.cards && typeof state.cards === 'object' &&
                !!state.days && typeof state.days === 'object' &&
                (state.overrides === undefined || Array.isArray(state.overrides)) &&
                (state.readings === undefined || (!!state.readings && typeof state.readings === 'object' && !Array.isArray(state.readings)));
        }
    };

    // ---------------------------------------------------------------
    // Reading of the day: a short article and two check questions
    // ---------------------------------------------------------------
    QS.reading = {
        /** A reading counts as read once every question has an answer. */
        isDone(entry, reading) {
            return !!entry && Array.isArray(entry.answers) &&
                reading.questions.every((q, i) => Number.isInteger(entry.answers[i]));
        },

        /**
         * Picks today's reading: the one started today stays (so finishing it doesn't swap it),
         * otherwise the first one not finished yet, in list order; when all are read,
         * the one read longest ago comes back.
         * @param list   readings in display order
         * @param state  { [readingId]: { date, answers } }
         */
        pick(list, state, today) {
            if (!list.length) return null;
            const started = list.find(r => state[r.id] && state[r.id].date === today);
            if (started) return started;
            const unread = list.find(r => !QS.reading.isDone(state[r.id], r));
            if (unread) return unread;
            return list.reduce((oldest, r) => (state[r.id].date < state[oldest.id].date ? r : oldest));
        }
    };

    // ---------------------------------------------------------------
    // Storage-backed progress
    // ---------------------------------------------------------------
    const STORAGE_KEY = 'qs_progress_v1';
    const emptyState = () => ({ version: 1, cards: {}, days: {}, overrides: [], readings: {} });
    const listeners = [];

    function read() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            const state = raw ? JSON.parse(raw) : null;
            if (!QS.srs.isValidState(state)) return emptyState();
            state.overrides = state.overrides || [];
            state.readings = state.readings || {};
            return state;
        } catch (e) {
            return emptyState();
        }
    }

    function write(state) {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) { /* storage full or blocked: progress just isn't saved */ }
        listeners.forEach(fn => fn(state));
    }

    QS.progress = {
        STORAGE_KEY,

        load: read,

        onChange(fn) {
            listeners.push(fn);
        },

        record(topicId, itemId, result) {
            const r = toResult(result);
            const state = read();
            const today = QS.date.today();
            const key = QS.srs.key(topicId, itemId);
            const prev = state.cards[key] || null;
            // `prev` (the card before this answer) lets amend() change today's result once.
            const prevCard = prev ? { ...prev, prev: undefined, result: undefined } : null;
            state.cards[key] = { ...QS.srs.schedule(prev, r, today), result: r, prev: prevCard };
            const day = state.days[today] || { answered: 0, correct: 0 };
            day.answered++;
            if (r === 'correct') day.correct++;
            state.days[today] = day;
            write(state);
        },

        /**
         * Changes the result of today's answer (e.g. "my answer is right too": wrong → partial).
         * Reschedules from the card as it was before that answer; the answer is not counted twice.
         */
        amend(topicId, itemId, result) {
            const r = toResult(result);
            const state = read();
            const today = QS.date.today();
            const key = QS.srs.key(topicId, itemId);
            const card = state.cards[key];
            if (!card || card.last !== today || card.result === r) return;
            const prev = card.prev || null;
            state.cards[key] = { ...QS.srs.schedule(prev, r, today), result: r, prev };
            const day = state.days[today] || { answered: 0, correct: 0 };
            day.correct += (r === 'correct' ? 1 : 0) - (card.result === 'correct' ? 1 : 0);
            state.days[today] = day;
            write(state);
        },

        /**
         * "My answer is right too": an answer the checker did not accept but you believe is valid.
         * Kept so it can be reviewed and added to the item's accepted answers later.
         */
        addOverride(topicId, itemId, input) {
            const state = read();
            state.overrides.push({ key: QS.srs.key(topicId, itemId), input, day: QS.date.today() });
            write(state);
        },

        /**
         * Saves an answer to a reading's check question. Reading again on another day starts
         * from scratch; today's answers stay, so a reload shows them.
         */
        answerReading(readingId, questionIndex, selected) {
            const state = read();
            const today = QS.date.today();
            const prev = state.readings[readingId];
            const entry = prev && prev.date === today ? prev : { date: today, answers: [] };
            entry.answers[questionIndex] = selected;
            state.readings[readingId] = entry;
            write(state);
        },

        /** Summary for the home page and the daily page. */
        summary(items) {
            const state = read();
            const today = QS.date.today();
            const counts = { new: 0, learning: 0, mastered: 0, due: 0 };
            items.forEach(it => {
                const card = state.cards[it.key];
                counts[QS.srs.status(card)]++;
                if (QS.srs.isDue(card, today)) counts.due++;
            });
            const todayLog = state.days[today] || { answered: 0, correct: 0 };
            return {
                ...counts,
                total: items.length,
                todayAnswered: todayLog.answered,
                goal: DAILY_GOAL,
                streak: QS.srs.streak(state.days, today)
            };
        },

        dailyQueue(items) {
            return QS.srs.buildDailyQueue(items, read().cards, QS.date.today());
        },

        exportJson() {
            return JSON.stringify(read(), null, 2);
        },

        /** Replaces progress with an imported state. Returns false for invalid data. */
        importJson(text) {
            let state;
            try { state = JSON.parse(text); } catch (e) { return false; }
            if (!QS.srs.isValidState(state)) return false;
            write(state);
            return true;
        },

        reset() {
            write(emptyState());
            QS.session.clearAll();
        }
    };

    // ---------------------------------------------------------------
    // Helpers shared by pages
    // ---------------------------------------------------------------
    /** Loads data files of all ready topics and returns a flat list of practice items. */
    QS.loadAllItems = async function () {
        const ready = (QS.TOPIC_REGISTRY || []).filter(t => t.status === 'ready' && t.file);
        await Promise.all(ready.filter(t => !QS.topics[t.id]).map(t => QS.util.loadScript(t.file)));
        const items = [];
        ready.forEach(entry => {
            const topic = QS.topics[entry.id];
            if (!topic) return;
            topic.items.forEach(item => items.push({
                key: QS.srs.key(entry.id, item.id),
                topicId: entry.id,
                topicTitle: entry.title,
                demand: entry.demand,
                kind: item.type,
                item
            }));
        });
        return items;
    };

    /**
     * Running practice sessions, so a page reload resumes where you were.
     * A session stores item keys, never item objects: the topic data stays the single
     * source of truth, and a session that refers to a missing item is just dropped.
     * Sessions live for the current day only.
     */
    const SESSION_PREFIX = 'qs_session_v1:';
    QS.session = {
        load(key) {
            try {
                const saved = JSON.parse(window.localStorage.getItem(SESSION_PREFIX + key) || 'null');
                return saved && saved.date === QS.date.today() ? saved : null;
            } catch (e) {
                return null;
            }
        },
        save(key, value) {
            try {
                window.localStorage.setItem(SESSION_PREFIX + key, JSON.stringify({ ...value, date: QS.date.today() }));
            } catch (e) { /* storage is optional: the session simply is not kept */ }
        },
        clear(key) {
            try { window.localStorage.removeItem(SESSION_PREFIX + key); } catch (e) { /* see save() */ }
        },
        clearAll() {
            try {
                const ls = window.localStorage;
                const keys = [];
                for (let i = 0; i < ls.length; i++) {
                    if ((ls.key(i) || '').startsWith(SESSION_PREFIX)) keys.push(ls.key(i));
                }
                keys.forEach(k => ls.removeItem(k));
            } catch (e) { /* see save() */ }
        }
    };
})(window.QS = window.QS || {});
