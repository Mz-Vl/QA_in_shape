import { test, expect } from '../fixtures';
import { topicWith, topics, type BugItem } from '../helpers/data';
import { openWithQueue } from '../pages/topic.page';

/** "Find the bug": tap the buggy line; the answer, the fix and the reason appear right away. */
const TOPIC = topicWith('bug');
const bugs = topics[TOPIC].items.filter((i): i is BugItem => i.type === 'bug');
/** A task with a note for a line that is fine: the richest wrong-answer feedback. */
const NOTED_TOPIC = topicWith('bug', b => Object.keys(b.notes || {}).length > 0);
const noted = topics[NOTED_TOPIC].items.find((i): i is BugItem => i.type === 'bug' && Object.keys(i.notes || {}).length > 0)!;

test('every line is a button, empty lines are not', async ({ topic }) => {
    const item = bugs.find(b => b.code.split('\n').some(l => !l.trim())) || bugs[0];
    await openWithQueue(topic, TOPIC, 'bug', [item.id]);
    const practice = topic.practice('bug');
    const lines = item.code.split('\n');
    await expect(practice.bugCode.getByRole('button')).toHaveCount(lines.length);
    for (const [i, line] of lines.entries()) {
        if (line.trim()) await expect(practice.bugLine(i + 1)).toBeEnabled();
        else await expect(practice.bugLine(i + 1)).toBeDisabled();
    }
    // No result before the tap: the fix would give the answer away.
    await expect(practice.bugFeedback).toBeHidden();
    await expect(practice.next).toBeHidden();
});

test('the right line counts as correct and shows the fix', async ({ topic, storedProgress }) => {
    const practice = topic.practice('bug');
    await topic.open(TOPIC, 'bug');
    const { item } = await practice.answerBug(true);

    await expect(practice.bugFeedback).toHaveAttribute('data-result', 'correct');
    await expect(practice.bugFix).toHaveText(item.fix);
    await expect(practice.bugWhere).toBeHidden();
    await expect(practice.bugLine(item.bug)).toBeDisabled();
    expect((await storedProgress()).cards[`${TOPIC}:${item.id}`]).toMatchObject({ box: 1, result: 'correct' });
});

test('a wrong line is marked, the real one is shown, and a note explains the tapped line', async ({ topic, storedProgress }) => {
    await openWithQueue(topic, NOTED_TOPIC, 'bug', [noted.id]);
    const practice = topic.practice('bug');
    const [line, note] = Object.entries(noted.notes!)[0];
    await practice.bugLine(Number(line)).click();

    await expect(practice.bugFeedback).toHaveAttribute('data-result', 'wrong');
    await expect(practice.bugWhere).toContainText(`рядку ${noted.bug}`);
    await expect(practice.bugNote).toContainText(note.replace(/`|\*\*/g, ''));
    await expect(practice.bugLine(noted.bug)).toHaveAttribute('aria-label', new RegExp('тут помилка'));
    expect((await storedProgress()).cards[`${NOTED_TOPIC}:${noted.id}`]).toMatchObject({ box: 0, result: 'wrong' });
});

test('with the hint, the right line counts only as partial', async ({ topic, storedProgress }) => {
    await topic.open(TOPIC, 'bug');
    const practice = topic.practice('bug');
    const { item } = await practice.answerBug(true, { hint: true });

    await expect(practice.bugHint).toContainText(item.hint.replace(/`|\*\*/g, ''));
    await expect(practice.bugFeedback).toHaveAttribute('data-result', 'partial');
    expect((await storedProgress()).cards[`${TOPIC}:${item.id}`]).toMatchObject({ result: 'partial' });
});

test('the answer survives a reload and is not counted twice', async ({ topic, page, storedProgress }) => {
    await openWithQueue(topic, TOPIC, 'bug', [bugs[0].id]);
    const practice = topic.practice('bug');
    await practice.answerBug(false);
    await page.reload();

    await expect(practice.bugFeedback).toHaveAttribute('data-result', 'wrong');
    await expect(practice.bugLine(bugs[0].bug)).toBeDisabled();
    const state = await storedProgress();
    expect(Object.values(state.days as Record<string, { answered: number }>)[0].answered).toBe(1);
});

test.describe('layout', () => {
    /** The longest line of a task, to make overflow likely on a phone. */
    const longest = (where: (b: BugItem) => boolean) => {
        const all = Object.entries(topics).flatMap(([id, t]) => t.items.filter((i): i is BugItem => i.type === 'bug' && where(i)).map(b => ({ id, b })));
        return all.sort((x, y) => Math.max(...y.b.code.split('\n').map(l => l.length)) - Math.max(...x.b.code.split('\n').map(l => l.length)))[0];
    };

    test('prose lines (lang "text") wrap instead of running off the screen', async ({ topic }) => {
        const { id, b } = longest(i => i.lang === 'text');
        await openWithQueue(topic, id, 'bug', [b.id]);
        const practice = topic.practice('bug');
        const overflow = await practice.bugCode.evaluate(el => el.scrollWidth - el.clientWidth);
        expect(overflow, 'the text block must not need sideways scrolling').toBeLessThanOrEqual(1);
    });

    test('code lines keep their shape and scroll sideways when long', async ({ topic, page }) => {
        test.skip((page.viewportSize()?.width ?? 1280) > 600, 'long code lines fit on a desktop screen');
        const { id, b } = longest(i => i.lang !== 'text');
        await openWithQueue(topic, id, 'bug', [b.id]);
        const practice = topic.practice('bug');
        const overflow = await practice.bugCode.evaluate(el => el.scrollWidth - el.clientWidth);
        expect(overflow, 'a long code line scrolls rather than wraps').toBeGreaterThan(0);
    });
});
