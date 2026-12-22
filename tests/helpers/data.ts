/**
 * Topic registry and topic data, loaded in Node the same way the browser loads them.
 * Tests are driven by the data instead of hard-coded lists: a new topic or item
 * is validated and exercised automatically.
 */
import fs from 'fs';
import path from 'path';
import { loadQS, ROOT } from './qs';

export { ROOT };

export type Demand = 'high' | 'medium' | 'low';
export type RegistryEntry = { id: string; group: string; file: string; icon: string; title: string; description: string; demand: Demand; status: 'ready' | 'planned' };
export type TopicGroup = { id: string; title: string; icon: string; description: string };
export type Ref = { title: string; url: string };
export type Option = { text: string; why: string };
export type TableBlock = { head: string[]; rows: string[][]; caption?: string };
export type Block = string | { code: string } | { list: string[] } | { h: string } | { simple: string; qa?: string } | { diagram: string } | { table: TableBlock };

type Base = { id: string; level: 'basic' | 'advanced'; category: string; refs: Ref[] };
export type McItem = Base & { type: 'mc'; scenario?: string; question: string; snippet?: string; snippetLang?: string; runnable?: boolean; codeOptions?: boolean; codeLang?: string; options: Option[]; answer: number; explanation: Block[] };
export type WriteItem = Base & { type: 'write'; lang: string; context?: string; task: string; code?: string; accept: string[]; mistakes?: { match: string; example: string; say: string }[]; hint: string; explanation: Block[] };
export type FlashItem = Base & { type: 'flash'; front: string; back: Block[]; keyPoints: string[] };
export type BugItem = Base & { type: 'bug'; lang: string; context?: string; task?: string; code: string; bug: number; fix: string; notes?: Record<string, string>; hint: string; explanation: Block[] };
export type OrderItem = Base & { type: 'order'; context?: string; task: string; snippet?: string; runnable?: boolean; code?: boolean; steps: string[]; hint: string; explanation: Block[] };
export type ReportIssue = { text: string; real: boolean; why: string };
export type ReportItem = Base & { type: 'report'; context?: string; task?: string; report: Record<string, string | string[] | undefined> & { title: string }; issues: ReportIssue[]; explanation: Block[] };
export type ReviewItem = Base & { type: 'review'; context?: string; task?: string; lang: string; prompt: string; code: string; issues: ReportIssue[]; explanation: Block[] };
export type Item = McItem | WriteItem | BugItem | OrderItem | ReportItem | ReviewItem | FlashItem;
export type Question = { question: string; options: Option[]; answer: number };
export type Reading = { id: string; topic: string; title: string; minutes: number; blocks: Block[]; questions: Question[]; refs: Ref[] };
export type Topic = { id: string; sources: Ref[]; simple?: { analogy: string; qa: string }; intro: { title: string; blocks: Block[] }[]; items: Item[] };

function load() {
    const { QS } = loadQS({ extra: ['data/topics.js'] });
    const registry: RegistryEntry[] = QS.TOPIC_REGISTRY;
    const ready = registry.filter(e => e.status === 'ready');
    const { QS: withTopics } = loadQS({ extra: ['data/topics.js', ...ready.filter(e => fs.existsSync(path.join(ROOT, e.file))).map(e => e.file)] });
    return { registry, groups: QS.TOPIC_GROUPS as TopicGroup[], topics: withTopics.topics as Record<string, Topic> };
}

export const { registry, groups, topics } = load();
export const readyTopics = registry.filter(t => t.status === 'ready');

/** Readings of the day (data/readings.js), in display order. */
export const readings: Reading[] = loadQS({ extra: ['data/readings.js'] }).QS.READINGS;
export const plannedTopics = registry.filter(t => t.status === 'planned');

/** Every item of every ready topic, with its topic id. */
export const allItems = readyTopics.flatMap(t => (topics[t.id]?.items || []).map(item => ({ topicId: t.id, item })));

export function findItem(topicId: string, itemId: string): Item {
    const item = topics[topicId]?.items.find(i => i.id === itemId);
    if (!item) throw new Error(`No item ${topicId}:${itemId} in the topic data`);
    return item;
}

/** First topic that has items of the given kind (e2e tests pick their topic from the data). */
/**
 * The first ready topic with an item of this kind (optionally: one that matches `where`).
 * Specs pick topics by what they need, not by id, so they keep working as topics are added and reordered.
 */
export function topicWith<K extends Item['type']>(kind: K, where: (item: Extract<Item, { type: K }>) => boolean = () => true): string {
    const t = readyTopics.find(e => topics[e.id]?.items.some(i => i.type === kind && where(i as Extract<Item, { type: K }>)));
    if (!t) throw new Error(`No ready topic has a matching "${kind}" item`);
    return t.id;
}

/** Text as the page shows it: the `code` and **bold** markers of topic data are rendered, not shown. */
export const plain = (text: string) => text.replace(/`/g, '').replace(/\*\*/g, '');
