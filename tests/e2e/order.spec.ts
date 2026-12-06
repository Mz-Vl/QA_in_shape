import { test, expect } from '../fixtures';
import { topicWith, topics, plain, type OrderItem } from '../helpers/data';
import { openWithQueue } from '../pages/topic.page';

/** "Put in order": tap steps one by one; a placed step can be taken back until "check". */
const TOPIC = topicWith('order');
const item = topics[TOPIC].items.find((i): i is OrderItem => i.type === 'order')!;

test.beforeEach(async ({ topic }) => {
    await openWithQueue(topic, TOPIC, 'order', [item.id]);
});

test('steps start shuffled, never already in the right order', async ({ topic }) => {
    const practice = topic.practice('order');
    const shown = await practice.orderPool.getByRole('button').allInnerTexts();
    expect(shown).toHaveLength(item.steps.length);
    // Data order is the answer: showing it unshuffled would give the answer away.
    expect(shown.map(t => t.replace(/^·\s*/, '').trim())).not.toEqual(item.steps.map(plain));
    await expect(practice.orderCheck).toBeDisabled();
});

test('a placed step can be taken back; "check" waits for every step', async ({ topic }) => {
    const practice = topic.practice('order');
    await practice.orderStep(2).click();
    await practice.orderStep(0).click();
    await expect(practice.orderPlaced(0)).toContainText(plain(item.steps[2]));
    await expect(practice.orderPlaced(1)).toContainText(plain(item.steps[0]));

    await practice.orderPlaced(0).click();
    await expect(practice.orderPlaced(0)).toContainText(plain(item.steps[0]));
    await expect(practice.orderStep(2)).toBeVisible();
    await expect(practice.orderCheck).toBeDisabled();
});

test('the right order counts as correct', async ({ topic, storedProgress }) => {
    const practice = topic.practice('order');
    await practice.answerOrder(true);
    await expect(practice.orderFeedback).toHaveAttribute('data-result', 'correct');
    for (let pos = 0; pos < item.steps.length; pos++) await expect(practice.orderResult(pos)).toHaveAttribute('data-ok', 'true');
    await expect(practice.orderAnswer).toBeHidden();
    // Answered: no controls left that could change the result.
    await expect(practice.orderCheck).toBeHidden();
    expect((await storedProgress()).cards[`${TOPIC}:${item.id}`]).toMatchObject({ box: 1, result: 'correct' });
});

test('a wrong order marks the misplaced steps and shows the right order', async ({ topic }) => {
    const practice = topic.practice('order');
    await practice.answerOrder(false);
    await expect(practice.orderFeedback).toHaveAttribute('data-result', 'wrong');
    // The first two were swapped: exactly those two are marked, the rest stay right.
    await expect(practice.orderResult(0)).toHaveAttribute('data-ok', 'false');
    await expect(practice.orderResult(1)).toHaveAttribute('data-ok', 'false');
    await expect(practice.orderResult(2)).toHaveAttribute('data-ok', 'true');
    await expect(practice.orderAnswer.getByRole('listitem')).toHaveText(item.steps.map(plain));
});

test('with the hint, the right order counts only as partial', async ({ topic, storedProgress }) => {
    const practice = topic.practice('order');
    await practice.answerOrder(true, { hint: true });
    await expect(practice.orderHint).toContainText(plain(item.hint));
    await expect(practice.orderFeedback).toHaveAttribute('data-result', 'partial');
    expect((await storedProgress()).cards[`${TOPIC}:${item.id}`]).toMatchObject({ result: 'partial' });
});

test('half-done ordering and the shuffle survive a reload', async ({ topic, page }) => {
    const practice = topic.practice('order');
    const before = await practice.orderPool.getByRole('button').allInnerTexts();
    await practice.orderStep(0).click();
    await page.reload();

    await expect(practice.orderPlaced(0)).toContainText(plain(item.steps[0]));
    const after = await practice.orderPool.getByRole('button').allInnerTexts();
    // The same shuffle, minus the placed step: a reload must not reshuffle under your thumb.
    expect(after).toEqual(before.filter(t => !t.includes(plain(item.steps[0]))));
});
