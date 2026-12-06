import { type Page, type Locator } from '@playwright/test';
import { PracticeCard } from './practice.component';

/** Page Object: daily practice (daily.html) — stats, mixed session and progress backup. */
export class DailyPage {
    readonly today: Locator;
    readonly streak: Locator;
    readonly due: Locator;
    readonly mastered: Locator;
    readonly learning: Locator;
    readonly practice: PracticeCard;
    readonly backup: Locator;
    readonly exportButton: Locator;
    readonly importInput: Locator;
    readonly resetButton: Locator;
    readonly message: Locator;
    readonly overrides: Locator;

    constructor(readonly page: Page) {
        this.today = page.getByTestId('daily-today');
        this.streak = page.getByTestId('daily-streak');
        this.due = page.getByTestId('daily-due');
        this.mastered = page.getByTestId('daily-mastered');
        this.learning = page.getByTestId('daily-learning');
        this.practice = new PracticeCard(page.getByTestId('daily-practice'));
        this.backup = page.getByTestId('daily-backup');
        this.exportButton = page.getByTestId('progress-export');
        this.importInput = page.getByTestId('progress-import');
        this.resetButton = page.getByTestId('progress-reset');
        this.message = page.getByTestId('progress-message');
        this.overrides = page.getByTestId('overrides-text');
    }

    async open() {
        await this.page.goto('daily.html');
    }
}
