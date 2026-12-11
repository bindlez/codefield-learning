import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import vm from 'node:vm';

export const appRoot = fileURLToPath(new URL('../app/', import.meta.url));
export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export const lyraRoot = join(appRoot, 'lyra');
export const loaderPath = join(appRoot, 'lyra-canary.js');
export const statusPath = join(projectRoot, 'docs/lyra-status.json');
export const artifactFile = 'lyra-codefield.js';

export async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export async function readArtifact(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`Invalid Lyra version: ${version}`);
  const versionRoot = join(lyraRoot, version);
  const bundlePath = join(versionRoot, artifactFile);
  const [manifest, checksum, bytes] = await Promise.all([
    readJson(join(versionRoot, 'manifest.json')),
    readFile(join(versionRoot, `${artifactFile}.sha256`), 'utf8'),
    readFile(bundlePath),
  ]);
  return {
    version,
    manifest,
    checksum,
    bytes,
    source: bytes.toString('utf8'),
    digest: createHash('sha256').update(bytes).digest('hex'),
    bundleUrl: pathToFileURL(bundlePath),
  };
}

/**
 * Run the real loader in a small browser-shaped context. Using the loader
 * itself as the source of the active version keeps the fixture from carrying a
 * second copy of its path format.
 */
export async function runCanary({search = '', choice = 'auto'} = {}) {
  const store = new Map();
  if (choice) store.set('codefield.voice.provider', choice);
  const reloads = [];
  const warnings = [];
  const location = {
    search,
    href: 'https://codefield.test/app/voice.html',
    reload: () => reloads.push(true),
  };
  const document = {baseURI: 'https://codefield.test/app/voice.html'};
  const localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
  const window = {location, document, localStorage};
  const context = vm.createContext({
    window,
    URL,
    URLSearchParams,
    location,
    document,
    localStorage,
    console: {...console, warn: (...args) => warnings.push(args)},
  });
  const source = await readFile(loaderPath, 'utf8');
  vm.runInContext(source, context, {filename: 'lyra-canary.js'});
  return {window, store, reloads, warnings, source};
}

let active;
export function activeArtifact() {
  active ??= (async () => {
    const state = await runCanary({choice: 'browser'});
    const canary = state.window.CodefieldLyraCanary;
    if (!canary) throw new Error('The Lyra loader did not install CodefieldLyraCanary');
    const artifact = await readArtifact(canary.version);
    const expected = `lyra/${canary.version}/${artifactFile}`;
    if (canary.path !== expected) {
      throw new Error(`The loader path ${canary.path} does not match ${expected}`);
    }
    return {loader: state.source, version: canary.version, providerPath: canary.path, ...artifact};
  })();
  return active;
}
