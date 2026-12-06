/**
 * A small structural check for the YAML snippets in topic content (GitHub Actions workflows, compose files, Maestro flows).
 * Not a full YAML parser: it catches what breaks a snippet in practice — tabs, odd indentation,
 * a line that is neither a mapping key nor a list item, and unbalanced quotes or brackets.
 * Block scalars (`run: |`) are skipped: their lines are free text.
 *
 * @returns problems as "line N: ..." strings; an empty array means the snippet looks valid.
 */
export function yamlProblems(code: string): string[] {
    const problems: string[] = [];
    const lines = code.split('\n');
    let blockIndent = -1; // indentation of the key that opened a block scalar, -1 when not inside one

    lines.forEach((raw, i) => {
        const n = i + 1;
        if (raw.includes('\t')) problems.push(`line ${n}: tab character (YAML indents with spaces only)`);
        const line = raw.replace(/\s+$/, '');
        const body = line.trimStart();
        const indent = line.length - body.length;

        if (blockIndent >= 0) {
            if (body === '' || indent > blockIndent) return; // still inside the block scalar
            blockIndent = -1;
        }
        if (body === '' || body.startsWith('#')) return;
        if (indent === 0 && body === '---') return; // document separator (Maestro flows: config, then commands)
        if (indent % 2 !== 0) problems.push(`line ${n}: indentation of ${indent} spaces is not a multiple of 2`);

        // Strip a leading list marker: "- key: value" and "- value" are both fine.
        const item = body.startsWith('- ') ? body.slice(2).trimStart() : body === '-' ? '' : null;
        const content = item ?? body;
        if (item === null && !/^("[^"]*"|'[^']*'|[^\s:#'"][^:#]*?):(\s|$)/.test(content)) {
            problems.push(`line ${n}: expected "key: value" or "- item", got "${body}"`);
            return;
        }

        const value = content.replace(/\s+#.*$/, '');
        if (/:\s*[|>][-+]?$/.test(value)) blockIndent = indent;

        const unquoted = value.replace(/"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'/g, 'S');
        if (/["']/.test(unquoted)) problems.push(`line ${n}: unbalanced quote`);
        for (const [open, close] of [['[', ']'], ['{', '}']]) {
            if (unquoted.split(open).length !== unquoted.split(close).length) problems.push(`line ${n}: unbalanced ${open}${close}`);
        }
    });
    return problems;
}
