import { test, expect } from '../fixtures';
import { readyTopics, topics, type Block } from '../helpers/data';

/** Where each diagram and table appears: the first ready topic section that uses it. */
function sectionsWith(pred: (b: Block) => boolean) {
    const out: { topicId: string; section: number }[] = [];
    for (const e of readyTopics) {
        (topics[e.id]?.intro || []).forEach((s, i) => { if (s.blocks.some(pred)) out.push({ topicId: e.id, section: i }); });
    }
    return out;
}
const diagramIn = (id: string) => sectionsWith(b => typeof b === 'object' && 'diagram' in b && b.diagram === id)[0];

test.describe('Diagrams', () => {
    test('every diagram is well-formed SVG, has an accessible name and fits its viewBox', async ({ topic, page }) => {
        await topic.open('test-design');
        const report = await page.evaluate(() => {
            const QS = (window as any).QS;
            return Object.keys(QS.diagrams).map((id: string) => {
                const svg = QS.util.diagramSvg(id);
                const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
                const parseError = parsed.getElementsByTagName('parsererror').length > 0;
                // Measure in the real layout: everything drawn must stay inside the viewBox.
                const host = document.createElement('div');
                host.className = 'qs-dg';
                host.style.width = '360px';
                host.innerHTML = svg;
                document.body.appendChild(host);
                const el = host.querySelector('svg') as SVGSVGElement;
                const [vx, vy, vw, vh] = el.getAttribute('viewBox')!.split(' ').map(Number);
                const parts = [...el.children].filter(c => !['title', 'desc'].includes(c.tagName)) as SVGGraphicsElement[];
                const boxes = parts.map(p => p.getBBox());
                const bounds = {
                    x1: Math.min(...boxes.map(b => b.x)), y1: Math.min(...boxes.map(b => b.y)),
                    x2: Math.max(...boxes.map(b => b.x + b.width)), y2: Math.max(...boxes.map(b => b.y + b.height))
                };
                const ids = (el.getAttribute('aria-labelledby') || '').split(' ');
                const name = ids.map(i => document.getElementById(i)?.textContent || '').join(' ').trim();
                host.remove();
                return { id, parseError, role: el.getAttribute('role'), name, view: { vx, vy, vw, vh }, bounds };
            });
        });
        expect(report.length).toBeGreaterThan(0);
        for (const d of report) {
            expect(d.parseError, `${d.id}: SVG does not parse`).toBe(false);
            expect(d.role, d.id).toBe('img');
            expect(d.name.length, `${d.id}: accessible name (title + desc)`).toBeGreaterThan(20);
            const tol = 2;
            expect(d.bounds.x1, `${d.id}: drawn left of the viewBox`).toBeGreaterThanOrEqual(d.view.vx - tol);
            expect(d.bounds.y1, `${d.id}: drawn above the viewBox`).toBeGreaterThanOrEqual(d.view.vy - tol);
            expect(d.bounds.x2, `${d.id}: drawn right of the viewBox`).toBeLessThanOrEqual(d.view.vx + d.view.vw + tol);
            expect(d.bounds.y2, `${d.id}: drawn below the viewBox`).toBeLessThanOrEqual(d.view.vy + d.view.vh + tol);
        }
    });

    test('two copies of a diagram get distinct title ids', async ({ topic, page }) => {
        await topic.open('test-design');
        const ids = await page.evaluate(() => {
            const QS = (window as any).QS;
            const pick = (s: string) => /aria-labelledby="([^"]+)"/.exec(s)![1];
            return [pick(QS.util.diagramSvg('bva-age')), pick(QS.util.diagramSvg('bva-age'))];
        });
        expect(ids[0]).not.toBe(ids[1]);
    });

    test('test design: each technique section shows its picture or table', async ({ topic }) => {
        await topic.open('test-design');
        for (const id of ['ep-age', 'bva-age', 'state-order', 'state-login']) {
            const where = diagramIn(id);
            await topic.theoryToggle(where.section).click();
            const fig = topic.diagram(id);
            await expect(fig).toBeVisible();
            await expect(fig.getByRole('img')).toHaveAccessibleName(/.+/);
            await expect(fig.getByTestId('diagram-caption')).not.toBeEmpty();
        }
        const tableIn = (head: string) => sectionsWith(b => typeof b === 'object' && 'table' in b && b.table.head.includes(head))
            .find(w => w.topicId === 'test-design')!.section;
        const decision = tableIn('Правило');
        await topic.theoryToggle(decision).click();
        // Step 1: all 2³ combinations, each mapped to its rule; step 2: the reduced table.
        const [full, reduced] = [0, 1].map(i => topic.theoryPanel(decision).getByTestId('table-block').nth(i));
        await expect(full.getByRole('columnheader')).toHaveText(['#', 'Промокод', 'VIP', 'Сума ≥ 1000', 'Знижка', 'Правило']);
        await expect(full.getByRole('rowheader')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8']);
        await expect(reduced.getByRole('columnheader')).toHaveText(['Умова / дія', 'R1', 'R2', 'R3', 'R4']);
        await expect(reduced.getByRole('rowheader')).toHaveText(['Є промокод', 'VIP', 'Сума ≥ 1000', '→ Знижка']);
        await expect(reduced.locator('figcaption')).toContainText('4 + 1 + 1 + 2 = 8');

        // State transitions: the state table lists every state × event, the coverage table the test paths.
        const stateTable = tableIn('cancel');
        await topic.theoryToggle(stateTable).click();
        const states = topic.theoryPanel(stateTable).getByTestId('table-block');
        await expect(states.getByRole('columnheader')).toHaveText(['Стан / подія', 'pay', 'ship', 'deliver', 'cancel']);
        await expect(states.getByRole('rowheader')).toHaveText(['created', 'paid', 'shipped', 'delivered', 'cancelled']);
        await expect(states.getByRole('cell', { name: '✕' })).toHaveCount(15);
        const paths = tableIn('Шлях');
        await topic.theoryToggle(paths).click();
        await expect(topic.theoryPanel(paths).getByTestId('table-block').getByRole('rowheader')).toHaveText(['1', '2', '3']);
    });

    test('a wide table scrolls inside its frame instead of widening the page', async ({ topic, page }) => {
        const where = sectionsWith(b => typeof b === 'object' && 'table' in b).find(w => w.topicId === 'bug-reports')!;
        await topic.open(where.topicId);
        await topic.theoryToggle(where.section).click();
        await expect(topic.theoryPanel(where.section).getByTestId('table-block')).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);
    });
});

test.describe('Animated diagrams', () => {
    test.use({ reducedMotion: 'no-preference' });

    test('the event loop plays step by step and can be paused', async ({ topic }) => {
        const where = diagramIn('event-loop');
        await topic.open(where.topicId);
        await topic.theoryToggle(where.section).click();
        const fig = topic.diagram('event-loop');
        const toggle = fig.getByTestId('diagram-toggle');
        await expect(toggle).toHaveText('⏸ Пауза');
        await toggle.click();
        await expect(toggle).toHaveText('▶ Відтворити');
        await expect(fig).toHaveClass(/dg-paused/);
        const states = await fig.evaluate(f => f.getAnimations({ subtree: true }).map(a => a.playState));
        expect(new Set(states)).toEqual(new Set(['paused']));
        await toggle.click();
        await expect(toggle).toHaveText('⏸ Пауза');

        // Freeze at the middle of the microtask step (45% of the 8 s cycle) and check what is shown.
        // Last on purpose: once a script pauses an animation, the CSS play state no longer drives it.
        await fig.evaluate(f => f.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = 3600; }));
        const opacity = (sel: string) => fig.locator(sel).evaluate(e => Number(getComputedStyle(e).opacity));
        expect(await opacity('.a-hl1')).toBe(0);   // the stack is done
        expect(await opacity('.a-hl2')).toBe(1);   // microtasks are running
        expect(await opacity('.a-o3')).toBe(1);    // C is printed
        expect(await opacity('.a-o4')).toBe(0);    // B is not yet
    });

    test('when it finishes, it rests on the full picture and offers a replay', async ({ topic }) => {
        const where = diagramIn('git-merge-rebase');
        await topic.open(where.topicId);
        await topic.theoryToggle(where.section).click();
        const fig = topic.diagram('git-merge-rebase');
        await fig.evaluate(f => f.getAnimations({ subtree: true }).forEach(a => a.finish()));
        await expect(fig.getByTestId('diagram-toggle')).toHaveText('↻ Ще раз');
        expect(await fig.locator('.a-move').evaluate(e => getComputedStyle(e).transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
        await fig.getByTestId('diagram-toggle').click();
        await expect(fig.getByTestId('diagram-toggle')).toHaveText('⏸ Пауза');
        expect(await fig.evaluate(f => f.getAnimations({ subtree: true }).length)).toBeGreaterThan(0);
    });
});

test.describe('Reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('shows the final frame with no animation and no pause button', async ({ topic }) => {
        const where = diagramIn('state-order');
        await topic.open(where.topicId);
        await topic.theoryToggle(where.section).click();
        const fig = topic.diagram('state-order');
        await expect(fig).toBeVisible();
        await expect(fig.getByTestId('diagram-toggle')).toBeHidden();
        expect(await fig.evaluate(f => f.getAnimations({ subtree: true }).length)).toBe(0);
        expect(await fig.locator('.a-inv').evaluate(e => getComputedStyle(e).opacity)).toBe('1');
    });
});
