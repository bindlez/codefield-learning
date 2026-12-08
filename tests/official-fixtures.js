import {readFileSync} from 'node:fs';

// Fixtures are stored in Git and may check out with CRLF on Windows. The
// official-error parsers normalize newlines, so tests must read the same
// baseline or they compare LF output against CRLF fixture text.
export function readOfficialFixture(name) {
  return readFileSync(new URL(`./fixtures/official-errors/${name}`, import.meta.url), 'utf8')
    .replace(/\r\n?/g, '\n');
}
