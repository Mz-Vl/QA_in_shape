import { test, expect } from '../fixtures';
import { topicWith, topics, plain, type WriteItem } from '../helpers/data';
import { openWithQueue } from '../pages/topic.page';

/** "Write it yourself": typed answers, forgiving about form and strict about substance. */
const TOPIC = topicWith('write');
const writes = topics[TOPIC].items.filter((i): i is WriteItem => i.type === 'write');
/** A TS task with a task-specific mistake pattern: the richest feedback to test. */
const withMistake = writes.find(w => w.lang === 'ts' && w.code && (w.mistakes || []).length)!;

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
    const awaited = writes.find(w => w.accept[0].startsWith('await '))!;
    await openWithQueue(topic, TOPIC, 'write', [awaited.id]);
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
