// Architecture lint: checks the rules in CLAUDE.md that a syntax check can't see.
//
//   node tools/lint.js
//
//  1. The simulation stays out of the renderer and the page: src/sim/ (and src/core/ outside its browser glue) never
//     uses Three.js, the DOM, or any name defined in src/render/ or src/ui/. main.js passes what the simulation needs.
//  2. No function is declared twice at the top level: all files share one scope, and a second declaration silently
//     replaces the first.
//  3. The game's one-letter globals (S, P, T, W, H, $) are never shadowed by a local variable or a parameter.
//  4. No console.log left in the game, and no documentation files besides CLAUDE.md (the repo rule).
//  5. No code swallowed by a line comment (a lost line break turns the rest of the line into a comment).
// Exit code 1 with a list of problems, or "lint ok".
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { buildFiles, ROOT } = require('./test/harness');

const files = buildFiles();
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const problems = [];
const report = (f, line, msg) => problems.push(`src/${f}:${line}: ${msg}`);

// Code with comments and string/template contents blanked out (same length, so line numbers stay right).
function codeOnly(text) {
  let out = '', i = 0;
  const blank = s => s.replace(/[^\n]/g, ' ');
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (c === '/' && n === '/') { const e = text.indexOf('\n', i); const j = e < 0 ? text.length : e; out += blank(text.slice(i, j)); i = j; continue; }
    if (c === '/' && n === '*') { const j = text.indexOf('*/', i + 2) + 2; out += blank(text.slice(i, j)); i = j; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1; while (j < text.length && text[j] !== c) { if (text[j] === '\\') j++; j++; }
      out += c + blank(text.slice(i + 1, j)) + c; i = j + 1; continue;
    }
    // a regex literal after an operator or bracket: /.../flags
    if (c === '/' && /[=(,:!&|?{};\[]\s*$/.test(out.slice(-3))) {
      let j = i + 1, cls = false;
      while (j < text.length && text[j] !== '\n' && (text[j] !== '/' || cls)) { if (text[j] === '\\') j++; else if (text[j] === '[') cls = true; else if (text[j] === ']') cls = false; j++; }
      if (text[j] === '/') { out += '/' + blank(text.slice(i + 1, j)) + '/'; i = j + 1; continue; }
    }
    out += c; i++;
  }
  return out;
}
const lineOf = (text, idx) => text.slice(0, idx).split('\n').length;

// Top-level names a file declares: `function f`, and every name in a `const/let/var a=..., b=...` at column 0.
function topLevelNames(code) {
  const names = [];
  for (const m of code.matchAll(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/gm)) names.push(m[1]);
  for (const m of code.matchAll(/^(?:const|let|var)\s+([^;]*)/gm)) {
    // names at bracket depth 0 followed by '=' (or ',' / end): `const a=1,b=f(x,y),c=[1,2]`
    let depth = 0, cur = '', expectName = true;
    for (const ch of m[1]) {
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth--;
      if (depth === 0 && ch === ',') { expectName = true; cur = ''; continue; }
      if (expectName && depth === 0) {
        if (/[\w$]/.test(ch)) cur += ch;
        else if (cur) { names.push(cur); expectName = false; cur = ''; }
        else if (ch === '[' || ch === '{') expectName = false;     // destructuring: skip
      }
    }
    if (expectName && cur) names.push(cur);
  }
  return names;
}

// Every name a file declares anywhere (variables, destructured names, parameters): its own, not someone else's.
function declaredAnywhere(c) {
  const out = new Set(topLevelNames(c));
  for (const m of c.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g)) out.add(m[1]);
  for (const m of c.matchAll(/\b(?:const|let|var)\s*[\[{]([^\]}]*)[\]}]/g)) for (const n of m[1].matchAll(/[A-Za-z_$][\w$]*/g)) out.add(n[0]);
  for (const m of c.matchAll(/,\s*([A-Za-z_$][\w$]*)\s*=(?![=>])/g)) out.add(m[1]);                 // const a=1, b=2
  for (const m of [...c.matchAll(/function\s*[\w$]*\s*\(([^()]*)\)/g), ...c.matchAll(/\(([^()]*)\)\s*=>/g)])
    for (const n of m[1].matchAll(/[A-Za-z_$][\w$]*/g)) out.add(n[0]);
  for (const m of c.matchAll(/([A-Za-z_$][\w$]*)\s*=>/g)) out.add(m[1]);
  return out;
}

const code = Object.fromEntries(files.map(f => [f, codeOnly(src(f))]));

// ---- 1. the simulation boundary ----
const glue = new Set(['core/viewport.js', 'core/input.js', 'core/audio.js']);   // the page's canvas, keys and sound
const renderNames = new Map();
for (const f of files) if (f.startsWith('render/') || f.startsWith('ui/') || f === 'main.js')
  for (const n of topLevelNames(code[f])) if (!renderNames.has(n)) renderNames.set(n, f);
const banned = [[/\bTHREE\./g, 'Three.js'], [/\bdocument\./g, 'the DOM'], [/\bwindow\./g, 'window'], [/(^|[^\w$.])\$\(/g, 'the DOM ($)'],
  [/\brequestAnimationFrame\b/g, 'the frame loop'], [/\bsetTimeout\b|\bsetInterval\b/g, 'wall-clock timers (use game time)']];
for (const f of files) {
  if (!(f.startsWith('sim/') || (f.startsWith('core/') && !glue.has(f)))) continue;
  const c = code[f];
  for (const [re, what] of banned) for (const m of c.matchAll(re)) {
    if (f === 'core/util.js' && /^const \$=/m.test(c.split('\n')[lineOf(c, m.index) - 1])) continue;   // the definition of $ itself
    report(f, lineOf(c, m.index), `simulation code uses ${what}`);
  }
  const own = declaredAnywhere(c);
  for (const m of c.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\b(?!\s*:(?!:))/g)) {   // not an object key {name: ...}
    const owner = renderNames.get(m[1]);
    if (owner && !own.has(m[1])) report(f, lineOf(c, m.index), `simulation code uses ${m[1]} from src/${owner}`);
  }
}

// ---- 2. a top-level function declared twice ----
const seen = new Map();
for (const f of files) for (const m of code[f].matchAll(/^function\s+([A-Za-z_$][\w$]*)/gm)) {
  if (seen.has(m[1])) report(f, lineOf(code[f], m.index), `function ${m[1]} is already declared in src/${seen.get(m[1])}`);
  else seen.set(m[1], f);
}

// ---- 3. shadowing the one-letter globals ----
const ONE = ['S', 'P', 'T', 'W', 'H', '\\$'];
const one = `(?:${ONE.join('|')})`;
for (const f of files) {
  const c = code[f];
  for (const m of c.matchAll(new RegExp(`(?<!^)\\b(?:const|let|var)\\s+(${one})(?![\\w$])`, 'gm'))) {
    const atTop = c.lastIndexOf('\n', m.index) === m.index - 1;
    if (!atTop) report(f, lineOf(c, m.index), `a local named ${m[1]} hides the global ${m[1]}`);
  }
  const params = [...c.matchAll(/function\s*[\w$]*\s*\(([^()]*)\)/g), ...c.matchAll(/\(([^()]*)\)\s*=>/g)];
  for (const m of params) for (const p of m[1].split(',').map(s => s.trim().replace(/=.*/, '').replace(/^\.\.\./, '')))
    if (new RegExp(`^${one}$`).test(p)) report(f, lineOf(c, m.index), `a parameter named ${p} hides the global ${p}`);
  for (const m of c.matchAll(new RegExp(`(?<![\\w$.])(${one})\\s*=>`, 'g'))) report(f, lineOf(c, m.index), `a parameter named ${m[1]} hides the global ${m[1]}`);
}

// ---- 4. leftovers and docs ----
for (const f of files) for (const m of code[f].matchAll(/\bconsole\.log\(/g)) report(f, lineOf(code[f], m.index), 'console.log left in the game');
// 5. Code hidden inside a line comment: a comment written on a line, then the code that followed it run together
//    with it (a lost line break), turns that code into comment text. It still parses, so only this catches it.
for (const f of files) src(f).split('\n').forEach((line, i) => {
  const at = line.indexOf('//'); if (at < 0 || /https?:$/.test(line.slice(0, at))) return;
  const note = line.slice(at + 2);
  if (/^[^'"`]*([A-Za-z_$][\w$.]*\s*=\s*[^=;]+;|[A-Za-z_$][\w$.]*\([^()]*\)\s*;|;\s*\})/.test(note)) report(f, i + 1, 'code inside a comment (a lost line break?): ' + note.trim().slice(0, 60));
});
try {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n');
  for (const t of tracked) if (/\.(md|markdown|rst|txt)$/i.test(t) && t !== 'CLAUDE.md') problems.push(`${t}: documentation goes in CLAUDE.md or in code comments (repo rule)`);
} catch (e) { /* not a git checkout: skip */ }

if (problems.length) { console.error(problems.join('\n')); console.error(`\nlint: ${problems.length} problem(s)`); process.exit(1); }
console.log(`lint ok (${files.length} files)`);
