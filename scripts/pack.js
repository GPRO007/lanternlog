// Build a standalone copy from the same files that run directly from disk.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const image = (name, type) => 'data:image/' + type + ';base64,' +
  fs.readFileSync(path.join(root, 'assets', name)).toString('base64');
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const css = read('src/style.css').replaceAll('../assets/lookout.webp', image('lookout.webp', 'webp'));

const scripts = [];
let html = read('index.html').replace(/  <script defer src="([^"]+)"><\/script>\n/g, (_, name) => {
  scripts.push(read(name));
  return '';
});
if (scripts.length !== 3 || scripts.some(s => /<\/script/i.test(s))) {
  throw new Error('Review the script tags before packing this page.');
}
html = html.replaceAll('assets/lantern.png', image('lantern.png', 'png'))
  .replace('<link rel="stylesheet" href="src/style.css">', () => '<style>' + css + '</style>')
  .replace("script-src 'self'", 'script-src ' + scripts.map(hash).join(' '))
  .replace("style-src 'self'", 'style-src ' + hash(css))
  .replace('</body>', () => scripts.map(s => '<script>' + s + '</script>').join('\n') + '\n</body>');
const output = path.join(root, 'dist', 'Lanternlog.html');
fs.mkdirSync(path.dirname(output), {recursive: true});
fs.writeFileSync(output, html);
console.log('Wrote ' + output);
