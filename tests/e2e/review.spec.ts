import { test, expect } from '../fixtures';
import { topicWith, topics, plain, type ReviewItem } from '../helpers/data';
import { openWithQueue } from '../pages/topic.page';

/**
 * "AI review": the prompt, the generated code and a checklist of possible problems.
 * The checklist engine is shared with "Bug report" (covered in depth by report.spec.ts),
 * so this spec checks what is specific to the kind and that results are wired the same way.
 */
const TOPIC = topicWith('review');
const item = topics[TOPIC].items.find((i): i is ReviewItem => i.type === 'review')!;

test.beforeEach(async ({ topic }) => {
    await openWithQueue(topic, TOPIC, 'review', [item.id]);
});

test('shows what the AI was asked and the code it produced', async ({ topic }) => {
    const practice = topic.practice('review');
    await expect(practice.root.getByTestId('review-prompt')).toHaveText(plain(item.prompt));
    await expect(practice.root.getByTestId('review-code')).toHaveText(item.code);
    await expect(practice.root.getByTestId('review-feedback')).toBeHidden();
});

for (const [result, box] of [['correct', 1], ['partial', 0], ['wrong', 0]] as const) {
    test(`ticking gives "${result}" and every option explains itself`, async ({ topic, storedProgress }) => {
        const practice = topic.practice('review');
        await practice.answerReview(result);
        await expect(practice.root.getByTestId('review-feedback')).toHaveAttribute('data-result', result);
        for (const [i, iss] of item.issues.entries()) await expect(practice.issueWhy(i)).toContainText(plain(iss.why));
        expect((await storedProgress()).cards[`${TOPIC}:${item.id}`]).toMatchObject({ box, result });
    });
}

test('the answer survives a reload', async ({ topic, page }) => {
    const practice = topic.practice('review');
    await practice.answerReview('correct');
    await page.reload();
    await expect(practice.root.getByTestId('review-feedback')).toHaveAttribute('data-result', 'correct');
    await expect(practice.root.getByTestId('review-check')).toBeHidden();
});
