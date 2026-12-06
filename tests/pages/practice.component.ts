import { type Locator, expect } from '@playwright/test';
import { findItem, type BugItem, type Item, type McItem, type OrderItem, type ReportItem, type ReviewItem, type WriteItem } from '../helpers/data';

export type Result = 'correct' | 'partial' | 'wrong';

/**
 * Component object: one practice session (assets/js/core/runner.js).
 * The same runner is used by every topic tab and by the daily page, so one component object
 * serves both. It is rooted at a container locator: two sessions on a page never mix.
 *
 * Items are shuffled, so the component reads which item is shown (data-topic / data-qid)
 * and looks the right answer up in the topic data — tests never hard-code answers.
 */
export class PracticeCard {
    readonly card: Locator;
    readonly progress: Locator;
    readonly category: Locator;
    readonly source: Locator;
    readonly next: Locator;
    readonly summary: Locator;
    readonly sumCorrect: Locator;
    readonly sumPartial: Locator;
    readonly sumWrong: Locator;
    readonly retryMistakes: Locator;
    readonly restart: Locator;
    readonly streak: Locator;
    readonly accuracy: Locator;

    // mc
    readonly mcQuestion: Locator;
    readonly mcFeedback: Locator;
    // write
    readonly writeInput: Locator;
    readonly writeCheck: Locator;
    readonly writeHintButton: Locator;
    readonly writeHint: Locator;
    readonly writeFeedback: Locator;
    readonly writeAnswer: Locator;
    readonly writeNotes: Locator;
    readonly writeFilled: Locator;
    readonly writeOverride: Locator;
    // bug
    readonly bugCode: Locator;
    readonly bugHintButton: Locator;
    readonly bugHint: Locator;
    readonly bugFeedback: Locator;
    readonly bugWhere: Locator;
    readonly bugNote: Locator;
    readonly bugFix: Locator;
    // order
    readonly orderPicked: Locator;
    readonly orderPool: Locator;
    readonly orderCheck: Locator;
    readonly orderHintButton: Locator;
    readonly orderHint: Locator;
    readonly orderFeedback: Locator;
    readonly orderAnswer: Locator;
    // report
    readonly reportCard: Locator;
    readonly reportCheck: Locator;
    readonly reportFeedback: Locator;
    readonly reportScore: Locator;
    // flash
    readonly flashFront: Locator;
    readonly flashReveal: Locator;
    readonly flashBack: Locator;

    constructor(readonly root: Locator) {
        const id = (testId: string) => root.getByTestId(testId);
        this.card = id('practice-card');
        this.progress = id('practice-progress');
        this.category = id('practice-category');
        this.source = id('practice-source');
        this.next = id('practice-next');
        this.summary = id('practice-summary');
        this.sumCorrect = id('sum-correct');
        this.sumPartial = id('sum-partial');
        this.sumWrong = id('sum-wrong');
        this.retryMistakes = id('retry-mistakes');
        this.restart = id('restart');
        this.streak = id('stat-streak');
        this.accuracy = id('stat-accuracy');

        this.mcQuestion = id('mc-question');
        this.mcFeedback = id('mc-feedback');

        this.writeInput = id('write-input');
        this.writeCheck = id('write-check');
        this.writeHintButton = id('write-hint-btn');
        this.writeHint = id('write-hint');
        this.writeFeedback = id('write-feedback');
        this.writeAnswer = id('write-answer');
        this.writeNotes = id('write-notes');
        this.writeFilled = id('write-filled');
        this.writeOverride = id('write-override');

        this.bugCode = id('bug-code');
        this.bugHintButton = id('bug-hint-btn');
        this.bugHint = id('bug-hint');
        this.bugFeedback = id('bug-feedback');
        this.bugWhere = id('bug-where');
        this.bugNote = id('bug-note');
        this.bugFix = id('bug-fix');

        this.orderPicked = id('order-picked');
        this.orderPool = id('order-pool');
        this.orderCheck = id('order-check');
        this.orderHintButton = id('order-hint-btn');
        this.orderHint = id('order-hint');
        this.orderFeedback = id('order-feedback');
        this.orderAnswer = id('order-answer');

        this.reportCard = id('report-card');
        this.reportCheck = id('report-check');
        this.reportFeedback = id('report-feedback');
        this.reportScore = id('report-score');

        this.flashFront = id('flash-front');
        this.flashReveal = id('flash-reveal');
        this.flashBack = id('flash-back');
    }

    option(i: number) {
        return this.root.getByTestId(`option-${i}`);
    }

    optionWhy(i: number) {
        return this.root.getByTestId(`option-why-${i}`);
    }

    filter(id: string) {
        return this.root.getByTestId(`filter-${id}`);
    }

    bugLine(n: number) {
        return this.root.getByTestId(`bug-line-${n}`);
    }

    /** A step still in the pool, by its index in the right order. */
    orderStep(i: number) {
        return this.root.getByTestId(`order-step-${i}`);
    }

    /** A placed step, by its position in the learner's order. */
    orderPlaced(pos: number) {
        return this.root.getByTestId(`order-picked-${pos}`);
    }

    orderResult(pos: number) {
        return this.root.getByTestId(`order-result-${pos}`);
    }

    issue(i: number) {
        return this.root.getByTestId(`issue-${i}`);
    }

    issueWhy(i: number) {
        return this.root.getByTestId(`issue-why-${i}`);
    }

    rate(result: Result) {
        return this.root.getByTestId(`flash-rate-${result}`);
    }

    /** The item currently shown, looked up in the topic data. */
    async current(): Promise<{ topicId: string; key: string; item: Item }> {
        await expect(this.card).toBeVisible();
        const topicId = (await this.card.getAttribute('data-topic'))!;
        const qid = (await this.card.getAttribute('data-qid'))!;
        return { topicId, key: `${topicId}:${qid}`, item: findItem(topicId, qid) };
    }

    /** "1 з 12" → { index: 1, total: 12 } */
    async position() {
        const [index, total] = (await this.progress.innerText()).split(' з ').map(Number);
        return { index, total };
    }

    async answerMc(correct: boolean) {
        const { item } = await this.current();
        const q = item as McItem;
        await this.option(correct ? q.answer : (q.answer + 1) % q.options.length).click();
        return q;
    }

    /** Types an answer: the model answer, a wrong one, or any given text. */
    async answerWrite(answer: boolean | string, { hint = false } = {}) {
        const { item } = await this.current();
        const w = item as WriteItem;
        if (hint) await this.writeHintButton.click();
        const text = answer === true ? w.accept[0] : answer === false ? 'definitely not it' : answer;
        await this.writeInput.fill(text);
        // Enter, like on a phone keyboard: also covers the form submit path.
        await this.writeInput.press('Enter');
        return w;
    }

    /** Taps the bug line, or (wrong) the first other non-empty line. */
    async answerBug(correct: boolean, { hint = false } = {}) {
        const { item } = await this.current();
        const b = item as BugItem;
        if (hint) await this.bugHintButton.click();
        const lines = b.code.split('\n');
        const wrongLine = lines.findIndex((l, i) => i + 1 !== b.bug && l.trim()) + 1;
        await this.bugLine(correct ? b.bug : wrongLine).click();
        return { item: b, wrongLine };
    }

    /** Taps the steps in the right order, or with the first two swapped (wrong), then checks. */
    async answerOrder(correct: boolean, { hint = false } = {}) {
        const { item } = await this.current();
        const o = item as OrderItem;
        if (hint) await this.orderHintButton.click();
        const order = [...o.steps.keys()];
        if (!correct) [order[0], order[1]] = [order[1], order[0]];
        for (const i of order) await this.orderStep(i).click();
        await this.orderCheck.click();
        return { item: o, order };
    }

    /**
     * Ticks issues and checks. correct: exactly the real ones; partial: one slip (the first
     * non-problem ticked too); wrong: everything flipped, which is at least two slips (an item
     * always has a real issue and one that is not).
     */
    async answerReport(result: Result) {
        return this.answerIssues(result, this.reportCheck);
    }

    /** The same for the AI review kind (same checklist engine, own testids). */
    async answerReview(result: Result) {
        return this.answerIssues(result, this.root.getByTestId('review-check'));
    }

    private async answerIssues(result: Result, check: Locator) {
        const { item } = await this.current();
        const r = item as ReportItem | ReviewItem;
        const extra = r.issues.findIndex(i => !i.real);
        const ticks = r.issues.map((iss, i) => (result === 'wrong' ? !iss.real : iss.real || (result === 'partial' && i === extra)));
        for (const [i, on] of ticks.entries()) if (on) await this.issue(i).click();
        await check.click();
        return { item: r, ticks };
    }

    async rateFlash(result: Result) {
        await this.flashReveal.click();
        await this.rate(result).click();
        return (await this.current()).item;
    }

    /** Answers the current item of any kind with the wanted result (daily practice mixes kinds). */
    async answer(result: Result): Promise<{ key: string; item: Item }> {
        const { key, item } = await this.current();
        switch (item.type) {
            case 'mc':
                if (result === 'partial') throw new Error('mc has no partial result');
                await this.answerMc(result === 'correct');
                break;
            case 'write':
                await this.answerWrite(result !== 'wrong', { hint: result === 'partial' });
                break;
            case 'bug':
                await this.answerBug(result !== 'wrong', { hint: result === 'partial' });
                break;
            case 'order':
                await this.answerOrder(result !== 'wrong', { hint: result === 'partial' });
                break;
            case 'report':
                await this.answerReport(result);
                break;
            case 'review':
                await this.answerReview(result);
                break;
            case 'flash':
                await this.rateFlash(result);
                break;
        }
        await expect(this.next).toBeVisible();
        return { key, item };
    }
}
