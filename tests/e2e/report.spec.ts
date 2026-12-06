import { test, expect } from '../fixtures';
import { topicWith, topics, plain, type ReportItem } from '../helpers/data';
import { openWithQueue } from '../pages/topic.page';

/** "Bug report review": tick every real problem; one slip is partial, two or more are wrong. */
const TOPIC = topicWith('report');
const reports = topics[TOPIC].items.filter((i): i is ReportItem => i.type === 'report');
const item = reports[0];
/** A report with an empty field: it must render as "—", not as "undefined". */
const withGap = reports.find(r => ['env', 'steps', 'expected', 'actual', 'severity', 'priority', 'attachments'].some(k => !r.report[k]));

test.beforeEach(async ({ topic }) => {
    await openWithQueue(topic, TOPIC, 'report', [item.id]);
});

test('the report is shown field by field, and reasons stay hidden until "check"', async ({ topic }) => {
    const practice = topic.practice('report');
    await expect(practice.root.getByTestId('report-title')).toHaveText(plain(item.report.title));
    for (let i = 0; i < item.issues.length; i++) {
        await expect(practice.issue(i)).toHaveAttribute('aria-pressed', 'false');
        await expect(practice.issueWhy(i)).toBeHidden();
    }
    await expect(practice.reportFeedback).toBeHidden();
});

test('an empty field is shown as a dash', async ({ topic }) => {
    test.skip(!withGap, 'no report with an empty field in this topic');
    await openWithQueue(topic, TOPIC, 'report', [withGap!.id]);
    const practice = topic.practice('report');
    const key = ['env', 'steps', 'expected', 'actual', 'severity', 'priority', 'attachments'].find(k => !withGap!.report[k])!;
    await expect(practice.root.getByTestId(`report-${key}`)).toHaveText('—');
});

test('ticking toggles, and the choice survives a reload', async ({ topic, page }) => {
    const practice = topic.practice('report');
    await practice.issue(0).click();
    await practice.issue(1).click();
    await practice.issue(1).click();
    await page.reload();
    await expect(practice.issue(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(practice.issue(1)).toHaveAttribute('aria-pressed', 'false');
});

for (const [result, box] of [['correct', 1], ['partial', 0], ['wrong', 0]] as const) {
    test(`the result is "${result}" and every option explains itself`, async ({ topic, storedProgress }) => {
        const practice = topic.practice('report');
        const { ticks } = await practice.answerReport(result);
        await expect(practice.reportFeedback).toHaveAttribute('data-result', result);
        for (const [i, iss] of item.issues.entries()) {
            await expect(practice.issueWhy(i)).toContainText(plain(iss.why));
            const verdict = iss.real ? (ticks[i] ? 'found' : 'missed') : ticks[i] ? 'extra' : 'ok';
            await expect(practice.issue(i)).toHaveAttribute('data-verdict', verdict);
        }
        await expect(practice.reportCheck).toBeHidden();
        expect((await storedProgress()).cards[`${TOPIC}:${item.id}`]).toMatchObject({ box, result });
    });
}
