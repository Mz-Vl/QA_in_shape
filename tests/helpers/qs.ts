/**
 * Runs the app's own scripts in a Node vm, exactly as the browser loads them (plain scripts
 * that attach to window.QS). Unit and content tests then exercise the real code and data,
 * not a copy of it, and need no browser.
 */
import fs from 'fs';
import path from 'path';
import vm from 'vm';

export const ROOT = path.resolve(__dirname, '../..');

/** Core scripts with pure logic, in page load order. */
const CORE = ['assets/js/core/app.js', 'assets/js/core/diagrams.js', 'assets/js/core/progress.js', 'assets/js/core/code.js'];

/** An in-memory localStorage, so storage-backed code runs unchanged. */
export function memoryStorage() {
    const store = new Map<string, string>();
    return {
        store,
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => { store.set(k, String(v)); },
        removeItem: (k: string) => { store.delete(k); },
        key: (i: number) => [...store.keys()][i] ?? null,
        get length() { return store.size; }
    };
}

/**
 * @param extra  more scripts (relative to the repo root) to run after the core ones
 * @param now    fixes "today" for date-dependent code
 */
export function loadQS({ extra = [] as string[], now }: { extra?: string[]; now?: Date } = {}) {
    const localStorage = memoryStorage();
    const RealDate = Date;
    // A Date whose "now" is fixed: progress.js asks `new Date()` for today.
    const fixed = now?.getTime();
    const FixedDate = fixed === undefined
        ? RealDate
        : class extends RealDate {
            constructor(...args: any[]) {
                if (args.length === 0) super(fixed!);
                else super(...(args as [any]));
            }
            static now() { return fixed!; }
        };
    const ctx: any = vm.createContext({ localStorage, console, Date: FixedDate });
    ctx.window = ctx;
    for (const file of [...CORE, ...extra]) {
        vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
    }
    return { QS: ctx.QS, storage: localStorage };
}
