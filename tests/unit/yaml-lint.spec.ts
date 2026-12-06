import { test, expect } from '@playwright/test';
import { yamlProblems } from '../helpers/yaml-lint';

/** The YAML snippet check used by the content tests: it must accept real workflows and reject broken ones. */
test.describe('yamlProblems: valid snippets', () => {
    test('a typical GitHub Actions workflow', () => {
        const wf = [
            'name: e2e',
            'on:',
            '  pull_request:',
            '  schedule:',
            "    - cron: '0 3 * * 1-5'",
            'jobs:',
            '  test:',
            '    runs-on: ubuntu-latest',
            '    strategy:',
            '      fail-fast: false',
            '      matrix:',
            '        shardIndex: [1, 2, 3, 4]',
            '    steps:',
            '      - uses: actions/checkout@v4',
            '      - uses: actions/setup-node@v4',
            '        with:',
            "          node-version: 22",
            '          cache: npm',
            '      - run: npx playwright test --shard=${{ matrix.shardIndex }}/4',
            '      - name: Long script',
            '        run: |',
            '          echo "a: b"',
            '            npm ci   # indented free text inside a block scalar',
            '      - if: ${{ !cancelled() }}',
            '        run: echo done # a trailing comment'
        ].join('\n');
        expect(yamlProblems(wf)).toEqual([]);
    });

    test('blank lines and comments', () => {
        expect(yamlProblems('# comment\n\nkey: value\n  # indented comment\nother: 1')).toEqual([]);
    });
});

test.describe('yamlProblems: broken snippets', () => {
    test('a tab in the indentation', () => {
        expect(yamlProblems('jobs:\n\ttest: 1')).toEqual(expect.arrayContaining([expect.stringContaining('line 2: tab')]));
    });

    test('odd indentation', () => {
        expect(yamlProblems('jobs:\n   test: 1')).toEqual(['line 2: indentation of 3 spaces is not a multiple of 2']);
    });

    test('a line that is neither a key nor a list item', () => {
        expect(yamlProblems('steps:\n  npm ci')).toEqual(['line 2: expected "key: value" or "- item", got "npm ci"']);
    });

    test('a missing space after the colon is not a key', () => {
        expect(yamlProblems('runs-on:ubuntu-latest')).toHaveLength(1);
    });

    test('unbalanced quotes and brackets', () => {
        expect(yamlProblems("name: 'e2e")).toEqual(['line 1: unbalanced quote']);
        expect(yamlProblems('matrix: [1, 2')).toEqual(['line 1: unbalanced []']);
    });

    test('a document separator is only valid at the top level', () => {
        expect(yamlProblems('appId: com.shop.app\n---\n- launchApp\n- tapOn: "Email"')).toEqual([]);
        expect(yamlProblems('steps:\n  ---')).toEqual(['line 2: expected "key: value" or "- item", got "---"']);
    });

    test('a block scalar ends where the indentation returns', () => {
        expect(yamlProblems('run: |\n  free text: ok\nnot a key')).toEqual(['line 3: expected "key: value" or "- item", got "not a key"']);
    });
});
