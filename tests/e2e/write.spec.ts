import { test, expect } from '../fixtures';
import { topicWith, topics, plain, type WriteItem } from '../helpers/data';
import { openWithQueue } from '../pages/topic.page';

/** "Write it yourself": typed answers, forgiving about form and strict about substance. */
/** A TS task with a task-specific mistake pattern: the richest feedback to test. */
const isRichTs = (w: WriteItem) => w.lang === 'ts' && !!w.code && (w.mistakes || []).length > 0;
const TOPIC = topicWith('write', isRichTs);
const writes = topics[TOPIC].items.filter((i): i is WriteItem => i.type === 'write');
const withMistake = writes.find(isRichTs)!;

test('the model answer is accepted and fills the blank in the code', async ({ topic }) => {
    await topic.open(TOPIC, 'write');
    const practice = topic.practice('write');
    const w = await practice.answerWrite(true);

    await expect(practice.writeFeedback).toHaveAttribute('data-result', 'correct');
    await expect(practice.writeAnswer).toHaveText(w.accept[0]);
    if (w.code) await expect(practice.writeFilled).toHaveText(w.accept[0]);
    await expect(practice.writeInput).toBeDisabled();
    await expect(practice.category).toHaveText(w.category);
});

test('form differences are forgiven: other quotes, extra spaces, a trailing semicolon', async ({ topic }) => {
    await openWithQueue(topic, TOPIC, 'write', [withMistake.id]);
    const practice = topic.practice('write');
    const reformatted = `  ${withMistake.accept[0].replace(/'/g, '"').replace(/,/g, ' ,  ')} ;`;
    await practice.answerWrite(reformatted);
    await expect(practice.writeFeedback).toHaveAttribute('data-result', 'correct');
});

test('a wrong answer says what exactly is wrong and shows the model answer', async ({ topic }) => {
    await openWithQueue(topic, TOPIC, 'write', [withMistake.id]);
    const practice = topic.practice('write');
    const mistake = withMistake.mistakes![0];
    // Every mistake pattern carries an example answer that trips it (enforced by content tests).
    await practice.answerWrite(mistake.example);

    await expect(practice.writeFeedback).toHaveAttribute('data-result', 'wrong');
    await expect(practice.writeAnswer).toHaveText(withMistake.accept[0]);
    await expect(practice.writeNotes).toContainText(plain(mistake.say));
});

test('a missing await is pointed out', async ({ topic }) => {
    // Its own topic lookup: the first topic with a rich TS task need not have an awaited answer.
    const startsWithAwait = (w: WriteItem) => w.accept[0].startsWith('await ');
    const awaitTopic = topicWith('write', startsWithAwait);
    const awaited = topics[awaitTopic].items.find((i): i is WriteItem => i.type === 'write' && startsWithAwait(i))!;
    await openWithQueue(topic, awaitTopic, 'write', [awaited.id]);
    const practice = topic.practice('write');
    await practice.answerWrite(awaited.accept[0].replace(/^await\s+/, ''));
    await expect(practice.writeNotes).toContainText('Пропущено await');
});

test('using the hint downgrades a correct answer to "partial"', async ({ topic, storedProgress }) => {
    await topic.open(TOPIC, 'write');
    const practice = topic.practice('write');
    const w = await practice.answerWrite(true, { hint: true });

    await expect(practice.writeHint).toContainText(plain(w.hint));
    await expect(practice.writeFeedback).toHaveAttribute('data-result', 'partial');
    expect((await storedProgress()).cards[`${TOPIC}:${w.id}`]).toMatchObject({ box: 0, result: 'partial' });
});

test('"my answer is right too" turns a wrong answer into partial and keeps the variant', async ({ topic, daily, storedProgress }) => {
    await topic.open(TOPIC, 'write');
    const practice = topic.practice('write');
    const w = await practice.answerWrite('my creative variant');
    await practice.writeOverride.click();

    await expect(practice.writeFeedback).toHaveAttribute('data-result', 'partial');
    await expect(practice.writeOverride).toHaveCount(0);
    const progress = await storedProgress();
    expect(progress.cards[`${TOPIC}:${w.id}`]).toMatchObject({ result: 'partial', wrong: 0, partial: 1 });
    expect(progress.days[Object.keys(progress.days)[0]].answered).toBe(1);

    // The variant waits for review in the backup section of the daily page.
    await daily.open();
    await daily.backup.locator('summary').click();
    await expect(daily.overrides).toHaveValue(`${TOPIC}:${w.id}: my creative variant`);
});

test.describe('list answers (test data, boundary values)', () => {
    const LIST_TOPIC = topicWith('write', w => w.lang === 'list' && w.accept[0].split(',').length >= 3);
    const listTask = topics[LIST_TOPIC].items.find((i): i is WriteItem => i.type === 'write' && i.lang === 'list' && i.accept[0].split(',').length >= 3)!;
    const values = listTask.accept[0].split(',').map(v => v.trim());

    test('the order and separators of values do not matter', async ({ topic }) => {
        await openWithQueue(topic, LIST_TOPIC, 'write', [listTask.id]);
        const practice = topic.practice('write');
        await practice.answerWrite([...values].reverse().join(' ; '));
        await expect(practice.writeFeedback).toHaveAttribute('data-result', 'correct');
    });

    test('an extra value is named, a missing one is only counted', async ({ topic }) => {
        await openWithQueue(topic, LIST_TOPIC, 'write', [listTask.id]);
        const practice = topic.practice('write');
        // Drop the last value and add one that can't be in any boundary set.
        await practice.answerWrite([...values.slice(0, -1), '12345'].join(', '));
        await expect(practice.writeFeedback).toHaveAttribute('data-result', 'wrong');
        await expect(practice.writeNotes).toContainText('Зайве: 12345.');
        await expect(practice.writeNotes).toContainText('Бракує значень: 1.');
        // The missing value itself must not leak through the notes (the model answer is shown separately).
        await expect(practice.writeNotes).not.toContainText(values[values.length - 1]);
    });
});

test('a list answer says its format and accepts values separated by spaces', async ({ topic }) => {
    // The exact case a user hit: "999.99 1000" without a comma was marked wrong.
    await openWithQueue(topic, 'test-design', 'write', ['w-004']);
    const practice = topic.practice('write');
    await expect(practice.writeInput).toHaveAttribute('placeholder', /через кому/);
    await practice.answerWrite('999.99 1000');
    await expect(practice.writeFeedback).toHaveAttribute('data-result', 'correct');
});
