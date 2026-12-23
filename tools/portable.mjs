import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../dist-portable/', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const page = await read('index.html');
const [, script] = page.match(/<script [^>]*src="([^"]+)"/);
const [, style] = page.match(/<link rel="stylesheet" [^>]*href="([^"]+)"/);
const js = await read(script);
const css = await read(style);
const icon = Buffer.from(await read('favicon.svg')).toString('base64');
const notice = await read('NOTICE.txt');
if (/<\/script/i.test(js + notice) || /<\/style/i.test(css)) throw Error('Unexpected raw closing tag');
const html = page
  .replace(/<script [^>]*src="[^"]+"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet" [^>]*>/, () => '<style>' + css + '</style>')
  .replace(/href="[^"]*favicon.svg[^"]*"/, 'href="data:image/svg+xml;base64,' + icon + '"')
  .replace('</body>', () => '<script type="text/plain" id="licenses">' + notice + '</script>\n' +
    '<script type="module">' + js + '</script>\n</body>');
await writeFile(new URL('DealPoint-Demo.html', root), html);
