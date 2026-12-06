import { test, expect } from '../fixtures';
import { topicWith, plain, type FlashItem } from '../helpers/data';

/** Flashcards: recall first, then reveal, then an honest self-rating that drives repetition. */
const TOPIC = topicWith('flash');

test.beforeEach(async ({ topic }) => {
    await topic.open(TOPIC, 'flash');
});

test('the answer stays hidden until "show answer"', async ({ topic }) => {
    const practice = topic.practice('flash');
    const { item } = await practice.current();
    await expect(practice.flashFront).toHaveText(plain((item as FlashItem).front));
    await expect(practice.flashBack).toBeHidden();
    await expect(practice.next).toBeHidden();

    await practice.flashReveal.click();
    await expect(practice.flashBack).toBeVisible();
    await expect(practice.flashBack.getByTestId('flash-keypoints').getByRole('listitem')).toHaveCount((item as FlashItem).keyPoints.length);
    // Rating is required: there is no "next" before it.
    await expect(practice.next).toBeHidden();
});

for (const [result, box] of [['correct', 1], ['partial', 0], ['wrong', 0]] as const) {
    test(`rating "${result}" is stored as ${result}`, async ({ topic, storedProgress }) => {
        const practice = topic.practice('flash');
        const item = await practice.rateFlash(result);
        await expect(practice.next).toBeVisible();
        await expect(practice.rate(result)).toHaveAttribute('aria-pressed', 'true');
        expect((await storedProgress()).cards[`${TOPIC}:${item.id}`]).toMatchObject({ box, result });
    });
}
