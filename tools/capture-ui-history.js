import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {uiCaptures} from './route-catalog.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const appDirectory = join(root, 'app');
const ledgerPath = join(root, 'docs', 'ui-history.json');
const base = (process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const browserCandidates = [
  process.env.CODECHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

function findBrowser() {
  return browserCandidates.find(candidate => existsSync(candidate)) || null;
}

async function reachable() {
  try {
    const response = await fetch(`${base}/app/ui-history.html`, {signal: AbortSignal.timeout(4000)});
    return response.ok;
  } catch {
    return false;
  }
}

async function assertRoute(url, label) {
  let response;
  try {
    response = await fetch(url, {signal: AbortSignal.timeout(5000)});
  } catch {
    throw new Error(`${label} could not be reached at ${url}.`);
  }
  if (!response.ok) throw new Error(`${label} responded with HTTP ${response.status}.`);
  const html = await response.text();
  if (!/<html[\s>]/i.test(html) || /<title>\s*(?:404|not found|error)/i.test(html)) {
    throw new Error(`${label} did not return a Codefield page.`);
  }
}

function run(browser, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(browser, args, {stdio: 'ignore'});
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('Headless browser timed out.'));
    }, 30000);
    child.on('error', error => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('exit', code => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`Headless browser exited with code ${code}.`));
    });
  });
}

async function main() {
  if (!(await reachable())) throw new Error(`Codefield is not answering at ${base}. Start it with: node server.js`);
  const browser = findBrowser();
  if (!browser) throw new Error('Could not find Chrome or Edge. Set CODECHROME_PATH to the executable.');
  const ledger = JSON.parse(await readFile(ledgerPath, 'utf8'));
  const snapshot = ledger.snapshots?.at(-1);
  if (!snapshot) throw new Error('Run npm run build first so the UI ledger has a snapshot.');
  const directory = join(appDirectory, 'ui-history', snapshot.capturedAt);
  await mkdir(directory, {recursive: true});
  const profile = await mkdtemp(join(tmpdir(), 'codefield-ui-capture-'));
  const images = [];
  try {
    for (const {id, label, route, alt} of uiCaptures) {
      const target = join(directory, `${id}.png`);
      const url = `${base}/app/${route}`;
      await assertRoute(url, label);
      await run(browser, [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--force-device-scale-factor=1',
        `--user-data-dir=${profile}`,
        '--window-size=1440,900',
        '--virtual-time-budget=6000',
        '--run-all-compositor-stages-before-draw',
        `--screenshot=${target}`,
        url
      ]);
      const size = (await stat(target)).size;
      if (size < 1000) throw new Error(`${label} screenshot was empty (${size} bytes).`);
      images.push({
        id,
        label,
        src: `./ui-history/${snapshot.capturedAt}/${id}.png`,
        alt,
        bytes: size
      });
    }
  } finally {
    await rm(profile, {recursive: true, force: true});
  }
  snapshot.images = images;
  snapshot.visualFingerprint = snapshot.fingerprint;
  await writeFile(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
  console.log(`Captured ${images.length} UI frames for ${snapshot.capturedAt}. Run npm run build to bundle the gallery.`);
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 1;
});
