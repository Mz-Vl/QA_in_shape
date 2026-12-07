import { test, expect } from '../fixtures';
import { readyTopics, plannedTopics, topics, plain } from '../helpers/data';

const entry = readyTopics[0];
const data = topics[entry.id];

test.describe('Topic page', () => {
    test('opens on the theory tab with sources', async ({ topic }) => {
        await topic.open(entry.id);
        await expect(topic.section('theory')).toBeVisible();
        await expect(topic.tab('theory')).toHaveAttribute('aria-selected', 'true');
        await expect(topic.theorySources.getByRole('link')).toHaveCount(data.sources.length);
    });

    test('"in plain words" comes first: the analogy is visible without opening a section', async ({ topic }) => {
        await topic.open(entry.id);
        await expect(topic.theorySimple).toBeVisible();
        await expect(topic.theorySimple).toContainText('Простими словами');
        await expect(topic.theorySimpleText).toHaveText(plain(data.simple!.analogy));
        await expect(topic.theorySimpleQa).toHaveText(`🎯 Навіщо це QA: ${plain(data.simple!.qa)}`);
        // Above the sections, so it is read before the reference text.
        const simpleBox = (await topic.theorySimple.boundingBox())!;
        const firstSection = (await topic.theoryToggle(0).boundingBox())!;
        expect(simpleBox.y).toBeLessThan(firstSection.y);
    });

    test('a section opens with its analogy before the precise text', async ({ topic }) => {
        const i = data.intro.findIndex(s => s.blocks.some(b => typeof b === 'object' && 'simple' in b));
        const block = data.intro[i].blocks[0] as { simple: string };
        await topic.open(entry.id);
        await topic.theoryToggle(i).click();
        const panel = topic.theoryPanel(i);
        await expect(panel.getByTestId('simple-block-text')).toHaveText(plain(block.simple));
        // The analogy is the first thing in the panel.
        await expect(panel.locator(':scope > *').first()).toHaveAttribute('data-testid', 'simple-block');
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
