import { test, expect } from '../fixtures';
import { topicWith } from '../helpers/data';

/**
 * A running session survives a page reload on the same day: position, stats, an answer already
 * given, a hint already opened, a card already flipped. Restoring never records an answer twice.
 */
const NOW = new Date('2026-12-06T10:00:00');

test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(NOW);
});

test('trainer: reload keeps the position and stats without re-counting answers', async ({ topic, page, storedProgress }) => {
    const TOPIC = topicWith('mc');
    await topic.open(TOPIC, 'mc');
    const practice = topic.practice('mc');
    const answered: string[] = [];
    for (let i = 0; i < 2; i++) {
        answered.push((await practice.answer('correct')).key);
        await practice.next.click();
    }
    const current = (await practice.current()).key;

    await page.reload();

    await expect(practice.progress).toHaveText(/^3 з /);
    await expect(practice.streak).toHaveText('2');
    expect((await practice.current()).key).toBe(current);
    const progress = await storedProgress();
    for (const key of answered) expect(progress.cards[key].seen).toBe(1);
});

test('trainer: reload right after answering shows that answer, still locked', async ({ topic, page, storedProgress }) => {
    const TOPIC = topicWith('mc');
    await topic.open(TOPIC, 'mc');
    const practice = topic.practice('mc');
    const { key } = await practice.answer('wrong');

    await page.reload();

    await expect(practice.mcFeedback).toHaveAttribute('data-result', 'wrong');
    await expect(practice.option(0)).toBeDisabled();
    await expect(practice.next).toBeVisible();
    await expect(practice.category).not.toHaveText('');
    expect((await storedProgress()).cards[key].seen).toBe(1);
});

test('write: an opened hint survives a reload, so a reload can\'t erase it', async ({ topic, page }) => {
    const TOPIC = topicWith('write');
    await topic.open(TOPIC, 'write');
    const practice = topic.practice('write');
    await practice.writeHintButton.click();
    const { key } = await practice.current();

    await page.reload();

    expect((await practice.current()).key).toBe(key);
    await expect(practice.writeHint).toBeVisible();
    await practice.answerWrite(true);
    await expect(practice.writeFeedback).toHaveAttribute('data-result', 'partial');
});

test('flash: a flipped card stays flipped after a reload', async ({ topic, page }) => {
    const TOPIC = topicWith('flash');
    await topic.open(TOPIC, 'flash');
    const practice = topic.practice('flash');
    await practice.flashReveal.click();

    await page.reload();

    await expect(practice.flashBack).toBeVisible();
    await expect(practice.flashReveal).toBeHidden();
});

test('daily: reload in the middle of a round resumes it', async ({ daily, page, storedProgress }) => {
    await daily.open();
    const first = await daily.practice.answer('correct');
    await daily.practice.next.click();
    const second = (await daily.practice.current()).key;

    await page.reload();

    await expect(daily.practice.progress).toHaveText('2 з 12');
    expect((await daily.practice.current()).key).toBe(second);
    expect((await storedProgress()).cards[first.key].seen).toBe(1);
    await expect(daily.today).toHaveText('1 / 10');
});

test('a session from yesterday is not resumed', async ({ topic, page }) => {
    const TOPIC = topicWith('mc');
    await topic.open(TOPIC, 'mc');
    const practice = topic.practice('mc');
    await practice.answer('correct');
    await practice.next.click();
    await expect(practice.progress).toHaveText(/^2 з /);

    await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
    await page.reload();

    await expect(practice.progress).toHaveText(/^1 з /);
});
