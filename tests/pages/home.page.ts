import { type Page, type Locator } from '@playwright/test';

/** Page Object: home page (index.html) — daily card and the accordion menu of groups. */
export class HomePage {
    readonly dailyLink: Locator;
    readonly dailyToday: Locator;
    readonly dailyStreak: Locator;
    readonly dailyAction: Locator;
    readonly topicList: Locator;

    constructor(readonly page: Page) {
        this.dailyLink = page.getByTestId('daily-link');
        this.dailyToday = page.getByTestId('daily-card-today');
        this.dailyStreak = page.getByTestId('daily-card-streak');
        this.dailyAction = page.getByTestId('daily-card-action');
        this.topicList = page.getByTestId('topic-list');
    }

    async open(hash = '') {
        await this.page.goto(`index.html${hash}`);
    }

    group(id: string) {
        return this.page.getByTestId(`topic-group-${id}`);
    }

    groupToggle(id: string) {
        return this.page.getByTestId(`group-toggle-${id}`);
    }

    groupPanel(id: string) {
        return this.page.getByTestId(`group-panel-${id}`);
    }

    groupProgress(id: string) {
        return this.page.getByTestId(`group-progress-${id}`);
    }

    topicCard(id: string) {
        return this.page.getByTestId(`topic-card-${id}`);
    }

    topicProgress(id: string) {
        return this.page.getByTestId(`topic-progress-${id}`);
    }
}
