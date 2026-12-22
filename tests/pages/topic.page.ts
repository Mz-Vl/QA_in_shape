import { type Page, type Locator } from '@playwright/test';
import { PracticeCard } from './practice.component';

export type TabId = 'theory' | 'mc' | 'write' | 'bug' | 'order' | 'report' | 'review' | 'flash';

const TAB_NAMES: Record<TabId, RegExp> = {
    theory: /Теорія/,
    mc: /Тренажер/,
    write: /Напиши сам/,
    bug: /Знайди баг/,
    order: /По порядку/,
    report: /Баг-репорт/,
    review: /Рев'ю AI/,
    flash: /Картки/
};

/** Page Object: topic page (topic.html?id=...#tab). Works on desktop and mobile layouts. */
export class TopicPage {
    readonly error: Locator;
    readonly homeLink: Locator;
    readonly theorySources: Locator;
    /** "In plain words": the topic's analogy and why it matters to QA, shown above the sections. */
    readonly theorySimple: Locator;
    readonly theorySimpleText: Locator;
    readonly theorySimpleQa: Locator;

    constructor(readonly page: Page) {
        this.error = page.getByTestId('topic-error');
        this.homeLink = page.getByTestId('home-link');
        this.theorySources = page.getByTestId('theory-sources');
        this.theorySimple = page.getByTestId('theory-simple');
        this.theorySimpleText = page.getByTestId('theory-simple-text');
        this.theorySimpleQa = page.getByTestId('theory-simple-qa');
    }

    async open(topicId: string, tab?: TabId) {
        await this.page.goto(`topic.html?id=${encodeURIComponent(topicId)}${tab ? `#${tab}` : ''}`);
    }

    /**
     * Desktop and mobile have separate tab bars; only one is visible.
     * getByRole skips hidden elements, so the same locator works on both layouts.
     */
    tab(id: TabId) {
        return this.page.getByRole('tab', { name: TAB_NAMES[id] });
    }

    section(id: TabId) {
        return this.page.getByTestId(`section-${id}`);
    }

    /** The practice session of a tab (mc, write, flash). */
    practice(id: Exclude<TabId, 'theory'>) {
        return new PracticeCard(this.section(id));
    }

    theoryToggle(i: number) {
        return this.page.getByTestId(`theory-toggle-${i}`);
    }

    theoryPanel(i: number) {
        return this.page.getByTestId(`theory-panel-${i}`);
    }

    /** A diagram figure inside the theory, by its id in QS.diagrams. */
    diagram(id: string) {
        return this.section('theory').locator(`[data-testid="diagram"][data-diagram="${id}"]`);
    }
}

/**
 * Starts a tab's session with a known item order, through the same storage the app uses to
 * resume a session after a reload. Lets a test pick the exact item it needs (e.g. one with a
 * specific mistake pattern) although the app shuffles items.
 */
export async function openWithQueue(topic: TopicPage, topicId: string, tab: Exclude<TabId, 'theory'>, itemIds: string[]) {
    await topic.open(topicId, tab);
    await topic.page.evaluate(({ key, queue }) => {
        const QS = (window as any).QS;
        QS.session.save(key, { filter: 'all', queue, idx: 0, streak: 0, counts: { correct: 0, partial: 0, wrong: 0 }, mistakes: [], answer: null, result: null, draft: null, finished: false });
    }, { key: `${topicId}:${tab}`, queue: itemIds.map(id => `${topicId}:${id}`) });
    await topic.page.reload();
}
