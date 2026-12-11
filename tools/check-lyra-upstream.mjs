/**
 * Upstream release wrapper.
 *
 * Windows npm scripts cannot set an environment variable inline. This wrapper
 * fails fast when the Lyra tree is missing, then runs the comparison test.
 */
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';

if (!process.env.LYRA_SDK_ROOT) {
  console.error('FAIL set LYRA_SDK_ROOT to the Lyra repository before checking the vendored provider');
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  ['--test', 'tests/lyra-upstream.test.js'],
  {
    cwd: resolve(import.meta.dirname, '..'),
    stdio: 'inherit',
  },
);

process.exit(result.status ?? 1);
