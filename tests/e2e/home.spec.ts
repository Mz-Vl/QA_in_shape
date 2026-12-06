import { test, expect } from '../fixtures';
import { groups, registry, readyTopics } from '../helpers/data';

/**
 * Home page: an accordion menu of groups (not a wall of cards), demand badges and progress.
 * Expectations come from data/topics.js, so adding a topic needs no test changes.
 */
test.describe('Home menu', () => {
    test('lists every group in order, all closed', async ({ home, page }) => {
        await home.open();
        const sections = page.locator('section[data-group]');
        await expect(sections).toHaveCount(groups.length);
        for (const [i, g] of groups.entries()) {
            await expect(sections.nth(i)).toHaveAttribute('data-group', g.id);
            await expect(home.groupToggle(g.id)).toHaveAttribute('aria-expanded', 'false');
            await expect(home.groupPanel(g.id)).toBeHidden();
        }
    });

    test('opens one group at a time and remembers it in the URL', async ({ home, page }) => {
        const [first, second] = groups;
        await home.open();
        await home.groupToggle(first.id).click();
        await expect(home.groupPanel(first.id)).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`#group=${first.id}$`));

        await home.groupToggle(second.id).click();
        await expect(home.groupPanel(second.id)).toBeVisible();
        // Accordion: opening one closes the other, so the menu stays short on a phone.
        await expect(home.groupPanel(first.id)).toBeHidden();

        await home.groupToggle(second.id).click();
        await expect(home.groupPanel(second.id)).toBeHidden();
        await expect(page).not.toHaveURL(/#group=/);
    });

    test('opens the group from the URL hash (the way back from a topic)', async ({ home }) => {
        const g = groups[1];
        await home.open(`#group=${g.id}`);
        await expect(home.groupPanel(g.id)).toBeVisible();
        await expect(home.groupToggle(g.id)).toHaveAttribute('aria-expanded', 'true');
    });

    test('ready topics are links, planned ones are marked "coming soon"', async ({ home }) => {
        for (const g of groups) {
            await home.open(`#group=${g.id}`);
            for (const t of registry.filter(r => r.group === g.id)) {
                const card = home.topicCard(t.id);
                if (t.status === 'ready') {
                    await expect(card).toHaveAttribute('href', `topic.html?id=${t.id}`);
                } else {
                    await expect(card).toHaveAttribute('aria-disabled', 'true');
                    await expect(card).toContainText('Скоро');
                }
            }
        }
    });

    test('high-demand topics carry the "often in vacancies" badge, others do not', async ({ home }) => {
        for (const g of groups) {
            await home.open(`#group=${g.id}`);
            for (const t of registry.filter(r => r.group === g.id)) {
                await expect(home.topicCard(t.id).getByTestId('hot-badge')).toHaveCount(t.demand === 'high' ? 1 : 0);
            }
        }
    });
});

test.describe('Home progress', () => {
    test('a fresh start shows zero progress and an invitation to start', async ({ home }) => {
        await home.open();
        await expect(home.dailyToday).toHaveText(/^0 \/ \d+$/);
        await expect(home.dailyStreak).toHaveText('0');
        await expect(home.dailyAction).toContainText('попереду');
    });

    test('answers show up in the topic and group progress', async ({ home, topic }) => {
        const t = readyTopics[0];
        await topic.open(t.id, 'mc');
        const practice = topic.practice('mc');
        await practice.answer('correct');

        await home.open(`#group=${t.group}`);
        await expect(home.topicProgress(t.id).getByTestId('progress-learning')).toHaveText('📚 вчу 1');
        await expect(home.groupProgress(t.group)).toContainText('🏆 засвоєно 0 з');
        await expect(home.dailyToday).toHaveText(/^1 \/ \d+$/);
    });
});
