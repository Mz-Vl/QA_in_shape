/**
 * A small check for shell snippets in topic content (git, npm, npx commands).
 * Not a shell parser: it catches what breaks a pasted command in practice — unbalanced quotes,
 * typographic quotes (“ ” ‘ ’) that a shell does not understand, and a trailing backslash
 * with nothing to continue. Comment lines (#) are skipped.
 *
 * @returns problems as "line N: ..." strings; an empty array means the snippet looks valid.
 */
export function shellProblems(code: string): string[] {
    const problems: string[] = [];
    const lines = code.split('\n');
    lines.forEach((raw, i) => {
        const n = i + 1;
        const line = raw.trim();
        if (line === '' || line.startsWith('#')) return;
        if (/[“”‘’]/.test(line)) problems.push(`line ${n}: typographic quotes (use ' or ")`);
        let quote = '';
        for (let k = 0; k < line.length; k++) {
            const c = line[k];
            if (quote) {
                if (c === '\\' && quote === '"') k++;
                else if (c === quote) quote = '';
            } else if (c === '\\') k++;
            else if (c === '#' && (k === 0 || /\s/.test(line[k - 1]))) break; // trailing comment
            else if (c === '"' || c === "'") quote = c;
        }
        if (quote) problems.push(`line ${n}: unclosed ${quote} quote`);
        if (line.endsWith('\\') && (n === lines.length || !lines[n].trim())) problems.push(`line ${n}: trailing \\ continues onto nothing`);
    });
    return problems;
}
