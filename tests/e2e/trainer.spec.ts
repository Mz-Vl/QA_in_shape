import { test, expect } from '../fixtures';
import { topicWith, topics, plain } from '../helpers/data';

/** Trainer (multiple choice): recognition with an explanation for EVERY option. */
const TOPIC = topicWith('mc');
const mcs = topics[TOPIC].items.filter(i => i.type === 'mc');

test.beforeEach(async ({ topic }) => {
    await topic.open(TOPIC, 'mc');
});

test('the category stays hidden until the answer (it can give the answer away)', async ({ topic }) => {
    const practice = topic.practice('mc');
    await expect(practice.category).toHaveText('');
    const q = await practice.answerMc(true);
    await expect(practice.category).toHaveText(q.category);
});

test('a correct answer locks the options and explains each of them in place', async ({ topic }) => {
    const practice = topic.practice('mc');
    const q = await practice.answerMc(true);

    await expect(practice.mcFeedback).toHaveAttribute('data-result', 'correct');
    for (let i = 0; i < q.options.length; i++) {
        await expect(practice.option(i)).toBeDisabled();
        // The reason sits under its own option, not in a box at the bottom.
        await expect(practice.optionWhy(i)).toBeVisible();
        await expect(practice.optionWhy(i)).toContainText(plain(q.options[i].why));
    }
    await expect(practice.mcFeedback.getByTestId('refs').getByRole('link')).toHaveCount(q.refs.length);
    await expect(practice.streak).toHaveText('1');
    await expect(practice.accuracy).toHaveText('100%');
});

test('a wrong answer resets the streak and lowers accuracy', async ({ topic }) => {
    const practice = topic.practice('mc');
    await practice.answerMc(true);
    await practice.next.click();
    await practice.answerMc(false);

    await expect(practice.mcFeedback).toHaveAttribute('data-result', 'wrong');
    await expect(practice.streak).toHaveText('0');
    await expect(practice.accuracy).toHaveText('50%');
});

test('level filters narrow the session', async ({ topic }) => {
    const practice = topic.practice('mc');
    const basic = mcs.filter(q => q.level === 'basic').length;
    await practice.filter('basic').click();
    await expect(practice.filter('basic')).toHaveAttribute('aria-pressed', 'true');
    await expect(practice.progress).toHaveText(`1 з ${basic}`);
    expect((await practice.current()).item.level).toBe('basic');
});

test('a full session ends with a summary, and "retry mistakes" replays only the mistakes', async ({ topic, storedProgress }) => {
    const practice = topic.practice('mc');
    await practice.filter('advanced').click();
    const { total } = await practice.position();
    const wrongKeys: string[] = [];
    for (let i = 0; i < total; i++) {
        const wrong = i % 3 === 0;
        const { key } = await practice.answer(wrong ? 'wrong' : 'correct');
        if (wrong) wrongKeys.push(key);
        await practice.next.click();
    }

    await expect(practice.summary).toBeVisible();
    await expect(practice.sumWrong).toHaveText(String(wrongKeys.length));
    await expect(practice.sumCorrect).toHaveText(String(total - wrongKeys.length));

    const progress = await storedProgress();
    for (const key of wrongKeys) expect(progress.cards[key]).toMatchObject({ box: 0, result: 'wrong' });

    await practice.retryMistakes.click();
    await expect(practice.progress).toHaveText(`1 з ${wrongKeys.length}`);
    expect(wrongKeys).toContain((await practice.current()).key);
});
