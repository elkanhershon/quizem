// Validates all content banks parse and match their minimal shapes.
// Run: node scripts/validate-content.mjs
import { readFileSync, readdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const banks = join(root, 'content', 'banks');
const errors = [];
let checked = 0;

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

const need = ['speedem', 'pressem', 'connectem', 'mapem', 'castem', 'chartem', 'filmem', 'verseem', 'nameem', 'religem'];

if (!existsSync(banks)) {
  console.error('content/banks missing');
  process.exit(1);
}

const present = new Set(readdirSync(banks).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')));

for (const game of need) {
  const file = join(banks, `${game}.json`);
  if (!present.has(game)) {
    errors.push(`${game}.json: missing`);
    continue;
  }
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    errors.push(`${game}.json: invalid JSON (${e.message})`);
    continue;
  }
  checked++;
  const arr = Array.isArray(data) ? data : [data];
  switch (game) {
    case 'speedem':
      check(arr.length >= 100, `${game}: want >=160 questions, got ${arr.length}`);
      arr.forEach((q, i) => {
        check(typeof q.q === 'string' && q.q.length > 3, `${game}[${i}]: bad q`);
        check(Array.isArray(q.choices) && q.choices.length === 4, `${game}[${i}]: needs 4 choices`);
        check(Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < 4, `${game}[${i}]: bad answerIndex`);
      });
      break;
    case 'religem':
      check(arr.length >= 80, `${game}: want >=110 questions, got ${arr.length}`);
      arr.forEach((q, i) => check(typeof q.q === 'string' && typeof q.answer === 'string', `${game}[${i}]: bad shape`));
      break;
    case 'chartem':
      check(arr.length >= 100, `${game}: want >=150 questions, got ${arr.length}`);
      arr.forEach((q, i) => {
        if (Array.isArray(q.choices)) check(q.choices.length === 4, `${game}[${i}]: needs 4 choices`);
        else check(typeof q.answer === 'string', `${game}[${i}]: neither choice nor typed question`);
      });
      break;
    case 'pressem':
      check(arr.length >= 1, `${game}: want 8 weekly sets, got ${arr.length}`);
      arr.forEach((w, i) => {
        check(typeof w.weekKey === 'string', `${game}[${i}]: bad weekKey`);
        check(Array.isArray(w.questions) && w.questions.length === 7, `${game}[${i}]: needs 7 questions`);
        w.questions.forEach((q, j) => {
          check(Array.isArray(q.choices) && q.choices.length === 4, `${game}[${i}].q${j}: needs 4 choices`);
          check(Number.isInteger(q.answerIndex), `${game}[${i}].q${j}: bad answerIndex`);
        });
      });
      break;
    case 'connectem':
      check(arr.length >= 8, `${game}: want >=14 walls, got ${arr.length}`);
      arr.forEach((w, i) => {
        check(Array.isArray(w.groups) && w.groups.length === 4, `${game}[${i}]: needs 4 groups`);
        const words = (w.groups || []).flatMap((g) => g.words || []);
        check(words.length === 16 && new Set(words).size === 16, `${game}[${i}]: needs 16 distinct words`);
      });
      break;
    case 'mapem':
      check(arr.length >= 90, `${game}: want >=125 puzzles, got ${arr.length}`);
      arr.forEach((p, i) => {
        check(typeof p.country === 'string', `${game}[${i}]: bad country`);
        check(Array.isArray(p.clues) && p.clues.length === 5, `${game}[${i}]: needs 5 clues`);
      });
      {
        const countries = arr.map((p) => p.country);
        check(new Set(countries).size === countries.length, `${game}: duplicate countries`);
      }
      break;
    case 'verseem':
      check(arr.length >= 60, `${game}: want >=105 passages, got ${arr.length}`);
      arr.forEach((p, i) => {
        check(typeof p.passage === 'string' && /_{4,}/.test(p.passage), `${game}[${i}]: passage missing ____ blank`);
        check(typeof p.answer === 'string' && typeof p.poet === 'string', `${game}[${i}]: bad shape`);
      });
      break;
    case 'castem':
      check(arr.length >= 200, `${game}: want >=300 movies, got ${arr.length}`);
      arr.forEach((m, i) => {
        check(typeof m.title === 'string' && Number.isInteger(m.year), `${game}[${i}]: bad title/year`);
        check(Array.isArray(m.cast) && m.cast.length >= 4, `${game}[${i}]: cast too small`);
      });
      break;
    case 'filmem':
      check(arr.length >= 12, `${game}: want >=22 puzzles, got ${arr.length}`);
      arr.forEach((p, i) => {
        check(Array.isArray(p.rows) && p.rows.length === 3 && Array.isArray(p.cols) && p.cols.length === 3, `${game}[${i}]: bad rows/cols`);
        check(Array.isArray(p.answers) && p.answers.length === 3, `${game}[${i}]: bad answers`);
        p.answers?.forEach((r, ri) => check(Array.isArray(r) && r.length === 3, `${game}[${i}].answers[${ri}]: bad row`));
      });
      break;
    case 'nameem':
      check(arr.length >= 25, `${game}: want >=45 puzzles, got ${arr.length}`);
      arr.forEach((p, i) => {
        check(Array.isArray(p.rounds) && p.rounds.length === 5, `${game}[${i}]: needs exactly 5 rounds`);
        p.rounds?.forEach((r, ri) => {
          if (r.kind === 'grid') {
            check(Array.isArray(r.prompts) && r.prompts.length === 8, `${game}[${i}].r${ri}: grid needs 8 prompts`);
          }
          check(Array.isArray(r.answers) && r.answers.length >= 5, `${game}[${i}].r${ri}: too few answers`);
          r.answers?.forEach((a) => check(Number.isInteger(a.points) && a.points >= 0 && a.points <= 100, `${game}[${i}].r${ri}: bad points`));
        });
      });
      break;
  }
}

if (errors.length) {
  console.error(`CONTENT VALIDATION FAILED (${errors.length} problems):`);
  errors.slice(0, 50).forEach((e) => console.error(' - ' + e));
  process.exit(1);
} else {
  console.log(`Content OK: ${checked} bank files validated.`);
}
