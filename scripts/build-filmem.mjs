// Rebuilds content/banks/filmem.json accepted-title lists from the film
// metadata database in scripts/data/filmdb/*.json.
//
// Each grid cell is (row category x column category). Instead of a short
// hand-picked list per cell, every film in the database that matches BOTH
// categories is accepted, so a cell like "MCU film x 2010s" takes any MCU
// film of that decade - not just two or three titles. Existing accepted
// titles are always kept (canonical first); generated titles are appended.
//
// Film entry shape (compact keys):
//   t = title, y = year, d = director, c = cast array, g = tags array,
//   bp = "nom" | "win" (Best Picture Oscar), palme = true (Palme d'Or)
// Tags: genres (horror, romcom, animated, comedy, western, war, sports,
// musical, heist, courtroom, scifi), franchise, mcu, dc, disney, pixar,
// dreamworks, settings (nyc, london, paris, scotland, ireland, space,
// underwater, haunted), sources (trueStory, novel, videoGame), countries
// (uk, ie) and language (fr).
//
// Run: node scripts/build-filmem.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DB_DIR = join(ROOT, 'scripts', 'data', 'filmdb');
const BANK_PATH = join(ROOT, 'content', 'banks', 'filmem.json');

const has = (film, tag) => Array.isArray(film.g) && film.g.includes(tag);

// Returns true/false when the label is understood, null when unknown (in
// which case only the existing accepted titles are kept for that cell).
function labelMatch(film, label) {
  let m;
  if ((m = label.match(/^Actor (.+)$/))) return (film.c || []).includes(m[1]);
  if ((m = label.match(/^Directed by (.+)$/))) return (film.d || '').includes(m[1]);
  if ((m = label.match(/^Released in the (\d{4})s or earlier$/))) return film.y <= Number(m[1]) + 9;
  if ((m = label.match(/^Released in the (\d{4})s$/))) {
    const y = Number(m[1]);
    return film.y >= y && film.y <= y + 9;
  }
  if ((m = label.match(/^Released (\d{4})[–-](\d{4})$/))) return film.y >= Number(m[1]) && film.y <= Number(m[2]);
  if (label === 'Nominated for the Best Picture Oscar') return film.bp === 'nom' || film.bp === 'win';
  if (label === 'Nominated for the Best Picture Oscar but did not win') return film.bp === 'nom';
  if (label === 'Won the Best Picture Oscar') return film.bp === 'win';
  if (label === "Won the Palme d'Or at Cannes") return film.palme === true;
  if (label === 'A franchise film') return has(film, 'franchise');
  if (label === 'A Marvel Cinematic Universe film') return has(film, 'mcu');
  if (label === 'A DC film') return has(film, 'dc');
  if (label === 'A Walt Disney Animation Studios film') return has(film, 'disney');
  if (label === 'A Pixar film') return has(film, 'pixar');
  if (label === 'A DreamWorks Animation film') return has(film, 'dreamworks');
  const word = label.match(/^A film with a (one|two|three)-word title$/);
  if (word) {
    const n = { one: 1, two: 2, three: 3 }[word[1]];
    return film.t.trim().split(/\s+/).length === n;
  }
  const genres = {
    'A horror film': 'horror', 'A romantic comedy': 'romcom', 'An animated film': 'animated',
    'A comedy film': 'comedy', 'A Western': 'western', 'A war film': 'war', 'A sports film': 'sports',
    'A musical': 'musical', 'A heist film': 'heist', 'A courtroom drama': 'courtroom',
    'A science-fiction film': 'scifi',
  };
  if (genres[label]) return has(film, genres[label]);
  const settings = {
    'Set in New York City': 'nyc', 'Set in London': 'london', 'Set in Paris': 'paris',
    'Set in Scotland': 'scotland', 'Set in Ireland': 'ireland',
    'Set in space or on another planet': 'space', 'Set underwater': 'underwater',
    'Set in a haunted house': 'haunted',
  };
  if (settings[label]) return has(film, settings[label]);
  const sources = { 'Based on a true story': 'trueStory', 'Based on a novel': 'novel', 'Based on a video game': 'videoGame' };
  if (sources[label]) return has(film, sources[label]);
  const countries = { 'A British film': 'uk', 'An Irish film': 'ie', 'A French-language film': 'fr' };
  if (countries[label]) return has(film, countries[label]);
  return null;
}

const normTitle = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function main() {
  const films = readdirSync(DB_DIR)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(join(DB_DIR, f), 'utf8')));
  const bank = JSON.parse(readFileSync(BANK_PATH, 'utf8'));
  const unknown = new Set();
  let added = 0;

  bank.forEach((puzzle, pi) => {
    puzzle.rows.forEach((row, ri) => {
      puzzle.cols.forEach((col, ci) => {
        const rowOk = labelMatch(films[0], row.label); // probe for unknown labels
        const colOk = labelMatch(films[0], col.label);
        if (rowOk === null) unknown.add(row.label);
        if (colOk === null) unknown.add(col.label);
        const generated = films
          .filter((f) => labelMatch(f, row.label) === true && labelMatch(f, col.label) === true)
          .map((f) => f.t);
        const cell = puzzle.answers[ri][ci];
        const before = cell.length;
        for (const t of generated) {
          if (!cell.some((e) => normTitle(e) === normTitle(t))) cell.push(t);
        }
        added += cell.length - before;
        if (cell.length !== before) {
          console.log(`puzzle ${pi} cell ${ri},${ci} [${row.label} x ${col.label}]: ${before} -> ${cell.length}`);
        }
      });
    });
  });

  writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2) + '\n');
  console.log(`\nDone: ${films.length} films in database, ${added} accepted titles added.`);
  if (unknown.size) console.log('Unknown labels (existing answers kept): ' + [...unknown].join(' | '));
}

main();
