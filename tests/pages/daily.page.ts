import { type Page, type Locator } from '@playwright/test';
import { PracticeCard } from './practice.component';

/** Component object: the reading of the day — a collapsed article with two check questions. */
export class ReadingCard {
    readonly summary: Locator;
    readonly title: Locator;
    readonly minutes: Locator;
    readonly status: Locator;
    readonly body: Locator;
    readonly result: Locator;
    readonly topicLink: Locator;

    constructor(readonly root: Locator) {
        this.summary = root.getByTestId('reading-summary');
        this.title = root.getByTestId('reading-title');
        this.minutes = root.getByTestId('reading-minutes');
        this.status = root.getByTestId('reading-status');
        this.body = root.getByTestId('reading-body');
        this.result = root.getByTestId('reading-result');
        this.topicLink = root.getByTestId('reading-topic');
    }

    question(i: number) {
        return this.root.getByTestId(`reading-q-${i}`);
    }

    option(question: number, option: number) {
        return this.question(question).getByTestId(`option-${option}`);
    }
}

/** Page Object: daily practice (daily.html) — stats, reading of the day, mixed session and progress backup. */
export class DailyPage {
    readonly today: Locator;
    readonly streak: Locator;
    readonly due: Locator;
    readonly mastered: Locator;
    readonly learning: Locator;
    readonly reading: ReadingCard;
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
        this.reading = new ReadingCard(page.getByTestId('reading'));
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
