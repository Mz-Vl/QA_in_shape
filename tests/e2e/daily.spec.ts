import { test, expect } from '../fixtures';
import { readings, readyTopics } from '../helpers/data';

/**
 * Daily practice: a fixed-size portion across topics and modes, then goal and streak.
 * The clock is fixed so "today" never flips in the middle of a test run.
 */
const NOW = new Date('2026-12-06T10:00:00');

test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(NOW);
});

test('a portion mixes modes and shows where each task comes from', async ({ daily }) => {
    await daily.open();
    const { total } = await daily.practice.position();
    expect(total).toBe(12);

    const kinds = new Set<string>();
    for (let i = 0; i < total; i++) {
        const { item } = await daily.practice.current();
        kinds.add(item.type);
        // Topic and mode are shown up front in a mixed session (they don't give the answer away).
        await expect(daily.practice.source).not.toHaveText('');
        await daily.practice.answer('correct');
        await daily.practice.next.click();
    }
    expect(kinds.size, `kinds seen: ${[...kinds]}`).toBeGreaterThanOrEqual(2);

    await expect(daily.practice.summary).toBeVisible();
    await expect(daily.practice.sumCorrect).toHaveText('12');
    await expect(daily.today).toHaveText('12 / 10');
    await expect(daily.streak).toHaveText('1 день');
});

test('every answer updates the goal right away', async ({ daily }) => {
    await daily.open();
    await expect(daily.today).toHaveText('0 / 10');
    await daily.practice.answer('wrong');
    await expect(daily.today).toHaveText('1 / 10');
    await expect(daily.learning).toContainText('1');
});

test('"new portion" builds the next round, with yesterday\'s mistakes due tomorrow', async ({ daily, page }) => {
    await daily.open();
    const { key } = await daily.practice.answer('wrong');
    const { total } = await daily.practice.position();
    for (let i = 1; i < total; i++) {
        await daily.practice.next.click();
        await daily.practice.answer('correct');
    }
    await daily.practice.next.click();
    await expect(daily.practice.summary).toBeVisible();

    // Tomorrow the mistake is due, so it opens the next portion.
    await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
    await daily.open();
    await expect(daily.due).toHaveText('12');
    expect((await daily.practice.current()).key).toBe(key);
});

test.describe('Progress backup', () => {
    test('export gives a JSON file, import restores it, reset clears everything', async ({ daily, page }, testInfo) => {
        await daily.open();
        await daily.practice.answer('correct');
        await daily.backup.locator('summary').click();

        const downloadPromise = page.waitForEvent('download');
        await daily.exportButton.click();
        const download = await downloadPromise;
        expect(download.suggestedFilename()).toBe('qa-in-shape-progress-2026-12-06.json');
        const file = testInfo.outputPath('progress.json');
        await download.saveAs(file);

        page.once('dialog', d => d.accept());
        await daily.resetButton.click();
        await expect(daily.message).toHaveText('Прогрес скинуто.');
        await expect(daily.today).toHaveText('0 / 10');

        await daily.importInput.setInputFiles(file);
        await expect(daily.message).toHaveText('Прогрес імпортовано.');
        await expect(daily.today).toHaveText('1 / 10');
    });

    test('a broken file is rejected without touching progress', async ({ daily }) => {
        await daily.open();
        await daily.practice.answer('correct');
        await daily.backup.locator('summary').click();
        await daily.importInput.setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{"version": 99}') });
        await expect(daily.message).toContainText('Не вдалося імпортувати');
        await expect(daily.today).toHaveText('1 / 10');
    });
});

test.describe('reading of the day', () => {
    const first = readings[0];
    const wrong = (answer: number) => (answer + 1) % 4;

    test('starts collapsed, opens to the article, and two answers mark it as read', async ({ daily, page }) => {
        await daily.open();
        const { reading } = daily;
        await expect(reading.title).toHaveText(first.title);
        await expect(reading.minutes).toHaveText(`${first.minutes} хв`);
        // Collapsed: the practice stays above the fold on a phone.
        await expect(reading.body).toBeHidden();
        await expect(daily.practice.card).toBeInViewport();

        await reading.summary.click();
        await expect(reading.body).toBeVisible();
        await expect(reading.topicLink).toHaveAttribute('href', `topic.html?id=${first.topic}`);
        await expect(reading.topicLink).toContainText(readyTopics.find(t => t.id === first.topic)!.title);

        await reading.option(0, first.questions[0].answer).click();
        await expect(reading.status).toHaveText('');
        await reading.option(1, first.questions[1].answer).click();
        await expect(reading.status).toHaveText('✓ Прочитано');
        await expect(reading.result).toContainText('Результат: 2 з 2');

        // Answers are kept: after a reload the card is open with the same answers shown.
        await page.reload();
        await expect(reading.body).toBeVisible();
        await expect(reading.status).toHaveText('✓ Прочитано');
        await expect(reading.option(0, first.questions[0].answer)).toBeDisabled();
    });

    test('a wrong answer counts, and the next day brings the next reading', async ({ daily, page, storedProgress }) => {
        await daily.open();
        const { reading } = daily;
        await reading.summary.click();
        await reading.option(0, wrong(first.questions[0].answer)).click();
        await reading.option(1, first.questions[1].answer).click();
        await expect(reading.result).toContainText('Результат: 1 з 2');
        // A reading is not a practice answer: the daily goal does not move.
        await expect(daily.today).toHaveText('0 / 10');
        expect((await storedProgress()).readings[first.id].date).toBe('2026-12-06');

        await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
        await page.reload();
        await expect(reading.title).toHaveText(readings[1].title);
        await expect(reading.status).toHaveText('');
        await expect(reading.body).toBeHidden();
    });
});
