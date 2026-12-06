import { test, expect } from '@playwright/test';
import { shellProblems } from '../helpers/shell-lint';

/** The shell snippet check used by the content tests: real command sequences pass, broken pastes don't. */
test.describe('shellProblems: valid snippets', () => {
    test('a typical git session with quotes, comments and a continued line', () => {
        const session = [
            '# start from fresh main',
            'git switch main && git pull --rebase',
            'git switch -c fix/login-timeout',
            'git commit -m "fix: don\'t retry on 401"',
            "git commit -m 'test: cover the \"remember me\" flag'",
            'git log --oneline --graph   # check history',
            'git push --force-with-lease \\',
            '  origin fix/login-timeout',
            'echo "it\\"s fine"'
        ].join('\n');
        expect(shellProblems(session)).toEqual([]);
    });

    test('a # inside a word or quotes is not a comment', () => {
        expect(shellProblems('git commit -m "fix #42"\necho a#b')).toEqual([]);
    });
});

test.describe('shellProblems: broken snippets', () => {
    test('an unclosed quote', () => {
        expect(shellProblems('git commit -m "fix login')).toEqual(['line 1: unclosed " quote']);
        expect(shellProblems("git stash push -m 'wip")).toEqual(["line 1: unclosed ' quote"]);
    });

    test('typographic quotes from a chat or a doc', () => {
        expect(shellProblems('git commit -m “fix login”')).toEqual(['line 1: typographic quotes (use \' or ")']);
    });

    test('a trailing backslash with nothing after it', () => {
        expect(shellProblems('git push \\')).toEqual(['line 1: trailing \\ continues onto nothing']);
    });

    test('a quote opened inside a trailing comment does not count', () => {
        expect(shellProblems("git status # what's changed")).toEqual([]);
    });
});
