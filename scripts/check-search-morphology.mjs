import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const html = await readFile('index.html', 'utf8');
const keyStart = html.indexOf('const SEARCH_KEY_CACHE=new Map();');
const keyEnd = html.indexOf('\nfunction searchHTML()', keyStart);
const helperStart = html.indexOf('const EN_KEYS=', keyEnd);
const helperEnd = html.indexOf('function exactAliasMatch', helperStart);

if (keyStart < 0 || keyEnd < 0 || helperStart < 0 || helperEnd < 0) {
  throw new Error('Could not locate the live search normalisation helpers in index.html.');
}

const helpers = html.slice(keyStart, keyEnd) + '\n' + html.slice(helperStart, helperEnd);
const tests = [
  { fields: ['amar: любить'], query: 'полюбить', label: 'Russian prefix + infinitive' },
  { fields: ['amar: любить'], query: 'полюбила', label: 'Russian prefix + past form' },
  { fields: ['amar: любить'], query: 'люблю', label: 'Russian present-tense form' },
  { fields: ['книга'], query: 'книгами', label: 'Russian instrumental plural' },
  { fields: ['дом'], query: 'домами', label: 'Russian instrumental plural' },
  { fields: ['hablar'], query: 'hablando', label: 'Spanish gerund' },
  { fields: ['comer'], query: 'comiendo', label: 'Spanish -iendo gerund' },
  { fields: ['hablar'], query: 'hablé', label: 'Spanish accented preterite' },
  { fields: ['vivir'], query: 'vivimos', label: 'Spanish present form' },
  { fields: ['tener'], query: 'tengo', label: 'Spanish irregular present form' },
  { fields: ['ser'], query: 'fue', label: 'Spanish irregular preterite' },
  { fields: ['querer'], query: 'quisieron', label: 'Spanish irregular preterite plural' },
  { fields: ['la casa'], query: 'casas', label: 'Spanish plural noun' },
  { fields: ['love'], query: 'loved', label: 'English past form' },
  { fields: ['love'], query: 'loving', label: 'English gerund' },
  { fields: ['run'], query: 'running', label: 'English doubled consonant' },
  { fields: ['study'], query: 'studies', label: 'English spelling change' }
];

const context = {};
runInNewContext(helpers + '\n' + tests.map((test, index) =>
  'if (!searchFieldsMatch(' + JSON.stringify(test.fields) + ', ' + JSON.stringify(test.query) +
  ')) throw new Error(' + JSON.stringify('Search morphology failed: ' + test.label) + ');'
).join('\n'), context);

console.log('Search morphology OK: ' + tests.length + ' multilingual form checks passed.');
