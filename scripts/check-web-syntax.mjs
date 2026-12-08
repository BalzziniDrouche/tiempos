import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const html = await readFile('index.html', 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1])
  .filter(source => source.trim());

if (!scripts.length) throw new Error('No inline JavaScript found in index.html.');

for (let index = 0; index < scripts.length; index += 1) {
  try {
    new Script(scripts[index], { filename: 'index.html:inline-script-' + (index + 1) });
  } catch (error) {
    const location = error.stack.match(/inline-script-\d+:(\d+)(?::(\d+))?/);
    const lineNumber = location ? Number(location[1]) : 0;
    const columnNumber = location && location[2] ? Number(location[2]) : 0;
    const lines = scripts[index].split('\n');
    const line = lineNumber ? lines[lineNumber - 1] || '' : '';
    const excerpt = line ? line.slice(Math.max(0, columnNumber - 100), columnNumber + 100) : '';
    throw new Error('Inline script ' + (index + 1) + ' syntax error at line ' + lineNumber +
      ', column ' + columnNumber + ': ' + error.message + (excerpt ? '\nNear: ' + excerpt : ''));
  }
}

console.log('JavaScript syntax OK (' + scripts.length + ' inline script(s)).');
