import { test, expect } from '../fixtures';
import { readyTopics, plannedTopics, topics } from '../helpers/data';

const entry = readyTopics[0];
const data = topics[entry.id];

test.describe('Topic page', () => {
    test('opens on the theory tab with sources', async ({ topic }) => {
        await topic.open(entry.id);
        await expect(topic.section('theory')).toBeVisible();
        await expect(topic.tab('theory')).toHaveAttribute('aria-selected', 'true');
        await expect(topic.theorySources.getByRole('link')).toHaveCount(data.sources.length);
    });

    test('theory sections open right under their title, one by one', async ({ topic }) => {
        await topic.open(entry.id);
        await expect(topic.theoryPanel(0)).toBeHidden();
        await topic.theoryToggle(0).click();
        await expect(topic.theoryPanel(0)).toBeVisible();
        await expect(topic.theoryToggle(0)).toHaveAttribute('aria-expanded', 'true');

        // The panel is the next thing after its button: details open where you tapped.
        const toggleBox = (await topic.theoryToggle(0).boundingBox())!;
        const panelBox = (await topic.theoryPanel(0).boundingBox())!;
        expect(panelBox.y).toBeGreaterThanOrEqual(toggleBox.y + toggleBox.height - 1);
        expect(panelBox.y - (toggleBox.y + toggleBox.height)).toBeLessThan(40);

        await topic.theoryToggle(0).click();
        await expect(topic.theoryPanel(0)).toBeHidden();
    });

    test('tabs switch sections and are linkable through the hash', async ({ topic, page }) => {
        await topic.open(entry.id);
        await topic.tab('write').click();
        await expect(topic.section('write')).toBeVisible();
        await expect(topic.section('theory')).toBeHidden();
        await expect(page).toHaveURL(/#write$/);

        await topic.open(entry.id, 'flash');
        await expect(topic.section('flash')).toBeVisible();
        await expect(topic.tab('flash')).toHaveAttribute('aria-selected', 'true');
    });

    test('the logo leads back to the topic\'s group on the home page', async ({ topic, page }) => {
        await topic.open(entry.id);
        await topic.homeLink.click();
        await expect(page).toHaveURL(new RegExp(`index\\.html#group=${entry.group}$`));
        await expect(page.getByTestId(`group-panel-${entry.group}`)).toBeVisible();
    });

    test('an unknown or planned topic shows a friendly error', async ({ topic }) => {
        await topic.open('no-such-topic');
        await expect(topic.error).toContainText('no-such-topic');
        if (plannedTopics.length) {
            await topic.open(plannedTopics[0].id);
            await expect(topic.error).toContainText('в розробці');
        }
    });
});
