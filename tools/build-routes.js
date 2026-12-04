import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const appDirectory = join(root, 'app');

// Keep one entry per HTML route, in the order the page used to load its
// modules. The bundle is written beside the source modules so page-relative
// worker and document URLs keep the same meaning after bundling.
const routes = {
  algorithm: ['unified-nav.js', 'algorithm.js', 'section-coach.js'],
  'bug-hunt': ['unified-nav.js', 'bug-hunt.js'],
  'content-pack-maker': ['unified-nav.js', 'content-pack-maker.js'],
  demo: ['demo.js','brain.js'],
  'documentation-lab': ['unified-nav.js', 'documentation-lab.js'],
  floating: ['floating.js','brain.js'],
  index: ['unified-nav.js', 'app.js', 'resume.js', 'appearance.js'],
  'language-reference': ['unified-nav.js', 'language-reference.js'],
  learn: ['unified-nav.js', 'learn.js', 'appearance.js'],
  'learning-paths': ['unified-nav.js', 'learning-paths.js'],
  'original-track': ['unified-nav.js', 'original-track.js'],
  'problem-maker': ['unified-nav.js', 'problem-maker.js'],
  'problem-trails': ['unified-nav.js', 'problem-trails.js'],
  'problems-v2': ['unified-nav.js', 'practice.js', 'appearance.js'],
  projects: ['unified-nav.js', 'projects.js', 'section-coach.js'],
  'ruby-trail': ['unified-nav.js', 'ruby-trail.js', 'section-coach.js'],
  'script-board': ['unified-nav.js', 'script-board.js'],
  'skill-explorer': ['unified-nav.js', 'skill-explorer.js'],
  visualization: ['unified-nav.js', 'visualization.js', 'section-coach.js'],
  voice: ['unified-nav.js', 'voice.js', 'section-coach.js'],
  'web-lab': ['unified-nav.js', 'web-lab.js', 'appearance.js']
};

const moduleScriptPattern = () => /<script\b[^>]*\btype\s*=\s*["']module["'][^>]*>[\s\S]*?<\/script>/gi;
const sourcePattern = /\bsrc\s*=\s*["']([^"']+)["']/i;
const stylePattern = /<link\b[^>]*\brel\s*=\s*["']stylesheet["'][^>]*>/gi;
const hrefPattern = /\bhref\s*=\s*["']([^"']+)["']/i;
const sourceStylesPattern = /\bdata-sources\s*=\s*["']([^"']*)["']/i;
const dataModulesPattern = /\bdata-modules\s*=\s*["']([^"']*)["']/i;
const palettePattern = /<script\b[^>]*\bsrc\s*=\s*["'](?:\.\/)?workspace-palette\.js["'][^>]*><\/script>|<script\b[^>]*\bdata-source\s*=\s*["']workspace-palette\.js["'][^>]*><\/script>/gi;

function sourceOf(tag) {
  return tag.match(sourcePattern)?.[1]?.replace(/^\.\//, '') || null;
}

async function syncStyles(route) {
  const htmlPath = join(appDirectory, route + '.html');
  const markup = await readFile(htmlPath, 'utf8');
  const tags = [...markup.matchAll(stylePattern)].map(match => match[0]);
  if (!tags.length) return { changed: false, name: null, bytes: 0 };

  // A bundled link records the original files in data-sources, so later
  // builds still read the real stylesheets instead of recursively minifying
  // their own output. New links added beside it are picked up too.
  const sources = [];
  for (const tag of tags) {
    const recorded = tag.match(sourceStylesPattern)?.[1];
    if (recorded) sources.push(...recorded.split(',').map(value => value.trim()).filter(Boolean));
    else {
      const href = tag.match(hrefPattern)?.[1];
      if (href) sources.push(href);
    }
  }
  if (!sources.length) return { changed: false, name: null, bytes: 0 };

  const sheets = [];
  for (const href of sources) {
    if (/^(?:[a-z]+:)?\/\//i.test(href)) throw new Error(`${route}.html links a remote stylesheet: ${href}`);
    const sourcePath = resolve(appDirectory, href);
    if (!sourcePath.startsWith(root + sep)) throw new Error(`${route}.html stylesheet escapes the project: ${href}`);
    sheets.push(await readFile(sourcePath, 'utf8'));
  }
  const output = await transform(sheets.join('\n'), { loader: 'css', minify: true });
  const digest = createHash('sha256').update(output.code).digest('hex').slice(0, 10).toUpperCase();
  const name = `route-${route}.${digest}.css`;
  await writeFile(join(appDirectory, name), output.code);

  const bundled = `<link rel="stylesheet" href="./${name}" data-sources="${sources.join(',')}">`;
  let inserted = false;
  const next = markup.replace(stylePattern, () => {
    if (inserted) return '';
    inserted = true;
    return bundled;
  });
  if (next !== markup) await writeFile(htmlPath, next);
  return { changed: next !== markup, name, bytes: output.code.length };
}

async function syncPalette(route, name) {
  const htmlPath = join(appDirectory, route + '.html');
  const markup = await readFile(htmlPath, 'utf8');
  const next = markup.replace(palettePattern, tag => {
    let rewritten = tag.replace(/\bsrc\s*=\s*["'][^"']*["']/i, `src="./${name}"`);
    rewritten = /\bdata-source\s*=/i.test(rewritten)
      ? rewritten.replace(/\bdata-source\s*=\s*["'][^"']*["']/i, 'data-source="workspace-palette.js"')
      : rewritten.replace(/^<script/i, '<script data-source="workspace-palette.js"');
    return rewritten;
  });
  if (next === markup) return false;
  await writeFile(htmlPath, next);
  return true;
}

async function syncMarkup(route, modules, bundle) {
  const htmlPath = join(appDirectory, route + '.html');
  const markup = await readFile(htmlPath, 'utf8');
  const tags = [...markup.matchAll(moduleScriptPattern())].map(match => match[0]);

  if (tags.length === 1 && sourceOf(tags[0]) === bundle) return false;

  const recorded = tags.length === 1 ? tags[0].match(dataModulesPattern)?.[1] : null;
  const found = tags.map(sourceOf);
  const previousBundle = tags.length === 1 && /^route-[\w.-]+\.bundle\.js$/.test(found[0] || '');
  if (!recorded && !previousBundle && (found.length !== modules.length || found.some((source, index) => source !== modules[index]))) {
    throw new Error(
      `${route}.html module scripts do not match tools/build-routes.js.\n` +
      `Expected: ${modules.join(', ')}\n` +
      `Found:    ${found.map(source => source || '[inline module]').join(', ')}`
    );
  }

  let inserted = false;
  const next = markup.replace(moduleScriptPattern(), () => {
    if (inserted) return '';
    inserted = true;
    return `<script type="module" src="./${bundle}" data-modules="${modules.join(',')}"></script>`;
  });
  if (!inserted) throw new Error(`Could not insert the bundle script into ${route}.html`);
  await writeFile(htmlPath, next);
  return true;
}

async function main() {
  const temporaryDirectory = await mkdtemp(join(root, 'tools', '.route-build-'));
  let outputs;
  const bundleByRoute = new Map();
  try {
    await Promise.all(Object.entries(routes).map(([route, modules]) =>
      writeFile(
        join(temporaryDirectory, route + '.js'),
        modules.map(module => `import ${JSON.stringify('../../app/' + module)};`).join('\n') + '\n'
      )
    ));

    // Build every page together so esbuild can hoist code shared by several
    // routes into content-hashed chunks. Building each page in isolation
    // duplicated the whole shared graph into every bundle: the same languages
    // and curriculum code was shipped once per route.
    const result = await build({
      absWorkingDir: root,
      entryPoints: Object.fromEntries(Object.keys(routes).map(route => [
        route,
        join(temporaryDirectory, route + '.js')
      ])),
      outdir: appDirectory,
      entryNames: 'route-[name].bundle',
      chunkNames: 'route-chunk-[hash]',
      assetNames: 'route-asset-[hash]',
      bundle: true,
      splitting: true,
      format: 'esm',
      platform: 'browser',
      target: ['es2022'],
      minify: true,
      sourcemap: false,
      legalComments: 'none',
      write: false,
      logLevel: 'warning',
      metafile: true
    });
    outputs = [...result.outputFiles];
    // esbuild's [hash] includes the temporary entry path, so an unchanged
    // build would still invalidate every browser cache. Hash the finished
    // bytes ourselves: the entry is not imported by anything, so renaming it
    // is safe, while shared chunks keep their content hash.
    for (const output of outputs) {
      const entry = basename(output.path).match(/^route-(.+)\.bundle\.js$/);
      if (!entry) continue;
      const digest = createHash('sha256').update(output.contents).digest('hex').slice(0, 10).toUpperCase();
      const name = `route-${entry[1]}.${digest}.bundle.js`;
      bundleByRoute.set(entry[1], name);
      output.path = join(appDirectory, name);
    }
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }

  outputs = [...new Map(outputs.map(output => [output.path, output])).values()];
  for (const output of outputs) {
    if (dirname(output.path) !== appDirectory) {
      throw new Error(`Refusing to write a route bundle outside app/: ${output.path}`);
    }
    await writeFile(output.path, output.contents);
  }

  // The command palette ships on most pages as a classic deferred script.
  // Minify it once and give it a content hash like the route bundles.
  const paletteSource = await readFile(join(appDirectory, 'workspace-palette.js'), 'utf8');
  const paletteOutput = await transform(paletteSource, { loader: 'js', minify: true, target: 'es2022', legalComments: 'none' });
  const paletteDigest = createHash('sha256').update(paletteOutput.code).digest('hex').slice(0, 10).toUpperCase();
  const paletteName = `route-palette.${paletteDigest}.js`;
  await writeFile(join(appDirectory, paletteName), paletteOutput.code);

  const changedMarkup = new Set();
  const styleNames = [];
  for (const [route, modules] of Object.entries(routes)) {
    const styles = await syncStyles(route);
    if (styles.name) styleNames.push(styles.name);
    if (styles.changed) changedMarkup.add(route + '.html');
    if (await syncPalette(route, paletteName)) changedMarkup.add(route + '.html');
    const bundle = bundleByRoute.get(route);
    if (!bundle) throw new Error(`No bundle was produced for ${route}.html`);
    if (await syncMarkup(route, modules, bundle)) changedMarkup.add(route + '.html');
  }

  const generated = new Set(outputs.map(output => output.path.slice(appDirectory.length + 1)));
  for (const name of styleNames) generated.add(name);
  generated.add(paletteName);
  const stale = (await readdir(appDirectory)).filter(file =>
    /^route-[\w.-]+\.bundle\.js$/.test(file) ||
    /^route-chunk-[A-Z0-9]+\.js$/.test(file) ||
    /^route-asset-[A-Z0-9]+\./.test(file) ||
    /^route-palette\.[A-Z0-9]+\.js$/.test(file) ||
    /^route-[\w.-]+\.css$/.test(file)
  ).filter(file => !generated.has(file));
  await Promise.all(stale.map(file => rm(join(appDirectory, file), { force: true })));

  const scripts = outputs.filter(output => /\.js$/.test(output.path));
  const stylesheets = await Promise.all(styleNames.map(name => readFile(join(appDirectory, name), 'utf8').then(text => text.length, () => 0)));
  console.log(`Built ${Object.keys(routes).length} route entries (${scripts.length} JS files, ${(scripts.reduce((total, output) => total + output.contents.length, 0) / 1024).toFixed(0)} KiB; ${stylesheets.length} CSS files, ${(stylesheets.reduce((total, bytes) => total + bytes, 0) / 1024).toFixed(0)} KiB).`);
  if (changedMarkup.size) console.log(`Updated ${[...changedMarkup].join(', ')}.`);
  if (stale.length) console.log(`Removed ${stale.length} stale route file(s).`);
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 1;
});
