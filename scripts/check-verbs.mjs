import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const html = await readFile('index.html', 'utf8');
const extraSource = await readFile('verbs-extra.js', 'utf8');

function readWindowJson(source, name) {
  const marker = 'window.' + name + ' = ';
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Missing window.' + name + ' assignment.');
  const valueStart = start + marker.length;
  const end = source.indexOf(';\n', valueStart);
  if (end < 0) throw new Error('Could not find the end of window.' + name + '.');
  return JSON.parse(source.slice(valueStart, end));
}

const dataMarker = 'window.__DATA=';
const dataStart = html.indexOf(dataMarker);
const dataValueStart = dataStart + dataMarker.length;
const dataEnd = html.indexOf(';\n', dataValueStart);
if (dataStart < 0 || dataEnd < 0) throw new Error('Could not locate the embedded base verb data.');
const baseData = JSON.parse(html.slice(dataValueStart, dataEnd));
const base = baseData.verbs || [];
const extra = readWindowJson(extraSource, 'TIEMPOS_EXTRA_VERBS');
const english = readWindowJson(extraSource, 'TIEMPOS_EXTRA_VERB_EN');
const aliases = readWindowJson(extraSource, 'TIEMPOS_EXTRA_SPANISH_IRREGULAR_SEARCH');
const all = base.concat(extra);
const ids = all.map(verb => verb.inf);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
const missingFields = extra.filter(verb => !verb.inf || !verb.ru || !['reg','boot','go','spell','irr','refl'].includes(verb.cat));
const missingEnglish = extra.filter(verb => typeof english[verb.inf] !== 'string' || !english[verb.inf].trim());
const invalidAliases = Object.entries(aliases).flatMap(([form, targets]) =>
  !form || !Array.isArray(targets) || !targets.length || targets.some(target => !ids.includes(target))
    ? [form] : []
);
if (duplicates.length || missingFields.length || missingEnglish.length || invalidAliases.length || extra.length < 200 || all.length < 550) {
  throw new Error('Verb library validation failed: ' + JSON.stringify({
    duplicates: [...new Set(duplicates)],
    missingFields: missingFields.map(verb => verb.inf),
    missingEnglish: missingEnglish.map(verb => verb.inf),
    invalidAliases,
    extraCount: extra.length,
    totalCount: all.length
  }));
}
if (!html.includes('<script src="verbs-extra.js"></script>') ||
    !html.includes("loadVerbs((d.verbs||[]).concat(Array.isArray(window.TIEMPOS_EXTRA_VERBS)?window.TIEMPOS_EXTRA_VERBS:[]));")) {
  throw new Error('The extra verb file is not connected to the app startup loader.');
}

/* Smoke-test the real present-tense engine against every entry. */
const presStart = html.indexOf('const PRES = (function () {');
const exportMarker = "\nif (typeof module !== 'undefined') module.exports = PRES;";
const presEnd = html.indexOf(exportMarker, presStart);
if (presStart < 0 || presEnd < 0) throw new Error('Could not locate the present-tense engine.');
const presSource = html.slice(presStart, presEnd) + '\nmodule.exports = PRES;';
const context = { module: { exports: {} } };
runInNewContext(presSource, context);
const PRES = context.module.exports;
const brokenForms = all.filter(verb => {
  try {
    const forms = PRES.forms(verb);
    return !forms || PRES.CORE.some(person => typeof forms[person] !== 'string' || !forms[person].trim());
  } catch {
    return true;
  }
});
if (brokenForms.length) {
  throw new Error('Present-tense conjugation failed for: ' + brokenForms.map(verb => verb.inf).join(', '));
}
const byInf = Object.fromEntries(all.map(verb => [verb.inf, verb]));
const samples = [
  ['costar', 'yo', 'cuesto'],
  ['doler', 'el', 'duele'],
  ['hervir', 'yo', 'hiervo'],
  ['bendecir', 'yo', 'bendigo'],
  ['reunirse', 'yo', 'me reúno'],
  ['desenvolverse', 'yo', 'me desenvuelvo']
];
for (const [inf, person, expected] of samples) {
  const actual = PRES.form(byInf[inf], person);
  if (actual !== expected) throw new Error('Conjugation sample failed for ' + inf + ': expected ' + expected + ', got ' + actual);
}
console.log('Verb library OK: ' + base.length + ' base + ' + extra.length + ' extra = ' + all.length + ' unique verbs; ' + Object.keys(aliases).length + ' search aliases; present-tense forms validated.');
