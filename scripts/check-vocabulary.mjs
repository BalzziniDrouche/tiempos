import { readFile } from 'node:fs/promises';

const html = await readFile('index.html', 'utf8');
const extraSource = await readFile('vocabulary-extra.js', 'utf8');

function readJsonLiteral(source, name, terminator) {
  const marker = 'const ' + name + '=';
  const declaration = source.indexOf(marker);
  if (declaration < 0) throw new Error('Missing ' + name + ' declaration.');
  const start = declaration + marker.length;
  const end = source.indexOf(terminator, start);
  if (end < 0) throw new Error('Could not find the end of ' + name + '.');
  return JSON.parse(source.slice(start, end + 1));
}

function readWindowLiteral(source, name) {
  const marker = 'window.' + name + ' = ';
  const declaration = source.indexOf(marker);
  if (declaration < 0) throw new Error('Missing window.' + name + ' assignment.');
  const start = declaration + marker.length;
  const end = source.indexOf(';', start);
  if (end < 0) throw new Error('Could not find the end of window.' + name + '.');
  return JSON.parse(source.slice(start, end));
}

const base = readJsonLiteral(html, 'VOCABULARY', '];');
const extra = readJsonLiteral(html, 'VOCABULARY_EXTRA', '];');
const baseEnglish = readJsonLiteral(html, 'VOCAB_EN', '};');
const extraEnglish = readJsonLiteral(html, 'VOCAB_EN_EXTRA', '};');
const moreRows = readWindowLiteral(extraSource, 'TIEMPOS_VOCABULARY_MORE');
const more = moreRows.map(row => ({
  es: row[0], ru: row[1], pos: row[2], level: row[3], topic: row[4],
  example: row[5], translation: row[6], translationEn: row[7]
}));
const moreEnglish = Object.fromEntries(moreRows.map(row => [row[0], row[8]]));
const words = base.concat(extra, more);
const english = Object.assign({}, baseEnglish, extraEnglish, moreEnglish);
const ids = words.map(word => word.es);
const duplicates = ids.filter((word, index) => ids.indexOf(word) !== index);
const missingFields = words.filter(word => !word.es || !word.ru || !word.pos || !word.level || !word.topic || !word.example || !word.translation);
const missingEnglish = words.filter(word => typeof english[word.es] !== 'string' || !english[word.es].trim());
const missingExampleEnglish = extra.concat(more).filter(word => typeof word.translationEn !== 'string' || !word.translationEn.trim());
const malformedRows = moreRows.filter(row => !Array.isArray(row) || row.length !== 9);

if (duplicates.length || missingFields.length || missingEnglish.length || missingExampleEnglish.length || malformedRows.length) {
  throw new Error('Vocabulary validation failed: ' + JSON.stringify({
    duplicates: [...new Set(duplicates)],
    missingFields: missingFields.map(word => word.es),
    missingEnglish: missingEnglish.map(word => word.es),
    missingExampleEnglish: missingExampleEnglish.map(word => word.es),
    malformedRows: malformedRows.length
  }));
}

console.log('Vocabulary OK: ' + words.length + ' unique entries (' + more.length + ' new); Russian and English glosses and example translations are complete.');
