import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const html = await readFile('index.html', 'utf8');
const verbExtra = await readFile('verbs-extra.js', 'utf8');
const aliasMarker = 'window.TIEMPOS_EXTRA_SPANISH_IRREGULAR_SEARCH = ';
const aliasStart = verbExtra.indexOf(aliasMarker);
const aliasEnd = verbExtra.indexOf(';\n', aliasStart + aliasMarker.length);
if (aliasStart < 0 || aliasEnd < 0) throw new Error('Could not read additional Spanish verb aliases.');
const extraAliases = JSON.parse(verbExtra.slice(aliasStart + aliasMarker.length, aliasEnd));

const dataMarker = 'window.__DATA=';
const dataStart = html.indexOf(dataMarker);
const dataValueStart = dataStart + dataMarker.length;
const dataEnd = html.indexOf(';\n', dataValueStart);
if (dataStart < 0 || dataEnd < 0) throw new Error('Could not locate the embedded base verb data.');
const baseData = JSON.parse(html.slice(dataValueStart, dataEnd));
const rogar = (baseData.verbs || []).find(verb => verb.inf === 'rogar');
if (!rogar || !String(rogar.ru || '').split(/[;,/]/).some(part => part.trim() === 'молить')) {
  throw new Error('The Russian synonym «молить» is missing from the rogar dictionary entry.');
}

const keyStart = html.indexOf('const SEARCH_KEY_CACHE=new Map();');
const keyEnd = html.indexOf('\nfunction searchHTML()', keyStart);
const helperStart = html.indexOf('const EN_KEYS=', keyEnd);
const helperEnd = html.indexOf('\nconst I18N_EN=', helperStart);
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
  { fields: ['rogar', rogar.ru], query: 'молить', label: 'Russian infinitive synonym' },
  { fields: ['rogar', rogar.ru], query: 'молит', label: 'Russian third-person form' },
  { fields: ['rogar', rogar.ru], query: 'молишь', label: 'Russian second-person form' },
  { fields: ['молоть'], query: 'молить', shouldMatch: false, label: 'Russian near-spelling remains distinct' },
  { fields: ['коридор'], query: 'кор', label: 'Short Russian prefix' },
  { fields: ['hablar'], query: 'hablando', label: 'Spanish gerund' },
  { fields: ['comer'], query: 'comiendo', label: 'Spanish -iendo gerund' },
  { fields: ['hablar'], query: 'hablé', label: 'Spanish accented preterite' },
  { fields: ['vivir'], query: 'vivimos', label: 'Spanish present form' },
  { fields: ['tener'], query: 'tengo', label: 'Spanish irregular present form' },
  { fields: ['ser'], query: 'fue', label: 'Spanish irregular preterite' },
  { fields: ['querer'], query: 'quisieron', label: 'Spanish irregular preterite plural' },
  { fields: ['doler'], query: 'duelo', label: 'Added verb: irregular present stem change' },
  { fields: ['costar'], query: 'cuesta', label: 'Added verb: irregular present stem change' },
  { fields: ['hervir'], query: 'hiervo', label: 'Added verb: e-to-ie present form' },
  { fields: ['bendecir'], query: 'bendigo', label: 'Added verb: irregular yo form' },
  { fields: ['reunirse'], query: 'reúno', label: 'Added verb: accented irregular form' },
  { fields: ['prohibir'], query: 'prohíbo', label: 'Added verb: accented yo form' },
  { fields: ['desenvolverse'], query: 'desenvuelvo', label: 'Added reflexive stem-changing verb' },
  { fields: ['acostumbrarse'], query: 'acostumbro', label: 'Added reflexive verb' },
  { fields: ['la casa'], query: 'casas', label: 'Spanish plural noun' },
  { fields: ['love'], query: 'loved', label: 'English past form' },
  { fields: ['love'], query: 'loving', label: 'English gerund' },
  { fields: ['run'], query: 'running', label: 'English doubled consonant' },
  { fields: ['study'], query: 'studies', label: 'English spelling change' }
];

const context = {
  window: { TIEMPOS_EXTRA_SPANISH_IRREGULAR_SEARCH: extraAliases },
  VERB_EN: {},
  VOCAB_EN: { 'el baño': 'bathroom' }
};
runInNewContext(helpers + '\nconst tests = ' + JSON.stringify(tests) + ';\n' +
  'for (const test of tests) { const actual = searchFieldsMatch(test.fields, test.query); const expected = test.shouldMatch !== false; if (actual !== expected) throw new Error("Search morphology failed: " + test.label + " (expected " + expected + ", got " + actual + ")"); }\n' +
  'if (findExactVerb("молить", [' + JSON.stringify(rogar) + '])?.inf !== "rogar") throw new Error("Exact Russian synonym lookup did not resolve to rogar.");\n' +
  'const bathroom = { es: "el baño", ru: "ванная комната", example: "El baño está al fondo del pasillo.", translation: "Ванная в конце коридора.", topic: "Дом" };\n' +
  'if (searchFieldsMatch(vocabSearchFields(bathroom), "кор")) throw new Error("Vocabulary search matched a word that only appears in the example translation.");\n' +
  'if (!searchFieldsMatch(vocabSearchFields(bathroom), "bath")) throw new Error("English vocabulary translation lookup failed.");',
  context
);

console.log('Search morphology OK: ' + tests.length + ' multilingual form checks plus false-positive and exact-lookup regressions passed.');
