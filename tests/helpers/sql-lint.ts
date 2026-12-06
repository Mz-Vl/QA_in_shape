/**
 * A small check for the SQL snippets in topic content (queries a QA engineer reads and writes).
 * Not a SQL parser: it catches what breaks a query in practice — unclosed quotes, unbalanced
 * parentheses, typographic quotes, a comma right before FROM / WHERE / a closing parenthesis,
 * and a statement that doesn't start with a known keyword. `--` and block comments are skipped.
 *
 * @returns problems as "statement N: ..." / "line N: ..." strings; an empty array means the snippet looks valid.
 */
const STARTS = ['select', 'with', 'insert', 'update', 'delete', 'create', 'alter', 'drop', 'truncate', 'begin', 'commit', 'rollback', 'explain'];

export function sqlProblems(code: string): string[] {
    const problems: string[] = [];
    code.split('\n').forEach((line, i) => {
        if (/[“”‘’]/.test(line)) problems.push(`line ${i + 1}: typographic quotes (use ' or ")`);
    });

    // Strip comments and string/identifier contents, keeping the structure.
    let plainCode = '';
    let quote = '';
    for (let k = 0; k < code.length; k++) {
        const c = code[k];
        if (quote) {
            if (c === quote && code[k + 1] === quote) k++; // '' or "" escape
            else if (c === quote) { quote = ''; plainCode += c; }
            continue;
        }
        if (c === '-' && code[k + 1] === '-') { while (k < code.length && code[k] !== '\n') k++; plainCode += '\n'; continue; }
        if (c === '/' && code[k + 1] === '*') {
            const end = code.indexOf('*/', k + 2);
            if (end === -1) { problems.push('unclosed /* comment'); break; }
            k = end + 1;
            plainCode += ' ';
            continue;
        }
        if (c === "'" || c === '"') { quote = c; plainCode += c; continue; }
        plainCode += c;
    }
    if (quote) problems.push(`unclosed ${quote} quote`);

    let depth = 0;
    for (const c of plainCode) {
        if (c === '(') depth++;
        if (c === ')' && --depth < 0) { problems.push('a ) without a matching ('); depth = 0; }
    }
    if (depth > 0) problems.push(`${depth} unclosed (`);

    plainCode.split(';').map(s => s.trim()).filter(Boolean).forEach((stmt, i) => {
        const first = stmt.split(/\s+/)[0].toLowerCase();
        if (!STARTS.includes(first)) problems.push(`statement ${i + 1}: starts with "${first}", not a SQL keyword`);
        if (/,\s*(from|where|group\s+by|order\s+by|\))/i.test(stmt)) problems.push(`statement ${i + 1}: a comma right before FROM, WHERE, GROUP BY, ORDER BY or )`);
    });
    return problems;
}
