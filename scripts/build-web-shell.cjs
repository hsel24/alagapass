/* global __dirname */
const { Buffer } = require('node:buffer');
const { createHash } = require('node:crypto');
const { readFileSync, readdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const hash = data => createHash('sha256').update(data).digest('base64');

// Only Expo’s generated icon and fingerprinted Metro assets. No general public/ glob.
function isStaticFile(file) {
  return file === 'favicon.ico' || /^_expo\/static\/(?:js\/[\w/-]+-[a-f0-9]{32}\.js|css\/[\w/-]+-[a-f0-9]{32}\.css)$/.test(file) ||
    /^assets\/(?:assets|node_modules)\/(?:[\w@-]+\/)*[\w.-]+\.[a-f0-9]{32}(?:@\dx)?\.(?:png|jpe?g|webp|svg|ttf|woff2?)$/.test(file);
}

function buildShell(dir) {
  const html = readFileSync(path.join(dir, 'index.html'), 'utf8');
  const files = { '/': 'sha256-' + hash(html) };
  let bytes = Buffer.byteLength(html);
  const references = new Set();
  const paths = readdirSync(dir, { recursive: true }).map(name => name.split(path.sep).join('/')).sort();
  for (const file of paths.filter(isStaticFile)) {
    const data = readFileSync(path.join(dir, file));
    if (!data.length) throw new Error('Empty web asset: ' + file);
    files['/' + file] = 'sha256-' + hash(data);
    bytes += data.length;
    if (/\.(?:js|css)$/.test(file)) {
      for (const [url] of data.toString().matchAll(/\/assets\/[\w@./-]+\.[a-f0-9]{32}\.[a-z0-9]+/g)) {
        references.add(url);
      }
    }
  }

  for (const url of references) {
    if (!files[url]) throw new Error('Missing fingerprinted asset: ' + url);
  }
  const links = Array.from(html.matchAll(/(?:src|href)="(\/[^"]+)"/g), match => match[1]);
  if (!links.includes('/favicon.ico') || !links.some(url => url.endsWith('.js')) || !links.some(url => url.endsWith('.css')) ||
      links.some(url => !files[url])) throw new Error('Missing or unexpected web shell dependency.');
  const worker = readFileSync(path.join(__dirname, 'shell-worker.js'), 'utf8');
  const manifest = JSON.stringify(files, null, 2);
  const version = hash(worker + manifest).slice(0, 20);
  const script = 'const VERSION = ' + JSON.stringify(version) + ';\nconst FILES = ' + manifest + ';\n' + worker;
  writeFileSync(path.join(dir, 'sw.js'), script);
  console.log('Offline shell built for ' + Object.keys(files).length + ' files (' + bytes + ' bytes).');
}

if (require.main === module) buildShell(path.resolve('dist'));

module.exports = { buildShell, isStaticFile };
