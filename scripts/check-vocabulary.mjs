import { readFile } from 'node:fs/promises';

const html = await readFile('index.html', 'utf8');

function readJsonLiteral(name, terminator) {
  const marker = 'const ' + name + '=';
  const declaration = html.indexOf(marker);
  if (declaration < 0) throw new Error('Missing ' + name + ' declaration.');
  const start = declaration + marker.length;
  const end = html.indexOf(terminator, start);
  if (end < 0) throw new Error('Could not find the end of ' + name + '.');
  return JSON.parse(html.slice(start, end + 1));
}

const base = readJsonLiteral('VOCABULARY', '];');
const extra = readJsonLiteral('VOCABULARY_EXTRA', '];');
const baseEnglish = readJsonLiteral('VOCAB_EN', '};');
const extraEnglish = readJsonLiteral('VOCAB_EN_EXTRA', '};');
const words = base.concat(extra);
const english = Object.assign({}, baseEnglish, extraEnglish);
const ids = words.map(word => word.es);
const duplicates = ids.filter((word, index) => ids.indexOf(word) !== index);
const missingFields = words.filter(word => !word.es || !word.ru || !word.pos || !word.level || !word.topic || !word.example || !word.translation);
const missingEnglish = words.filter(word => typeof english[word.es] !== 'string' || !english[word.es].trim());
const missingExampleEnglish = extra.filter(word => typeof word.translationEn !== 'string' || !word.translationEn.trim());

if (duplicates.length || missingFields.length || missingEnglish.length || missingExampleEnglish.length) {
  throw new Error('Vocabulary validation failed: ' + JSON.stringify({
    duplicates: [...new Set(duplicates)],
    missingFields: missingFields.map(word => word.es),
    missingEnglish: missingEnglish.map(word => word.es),
    missingExampleEnglish: missingExampleEnglish.map(word => word.es)
  }));
}

console.log('Vocabulary OK: ' + words.length + ' unique entries; English glosses and example translations are complete.');
