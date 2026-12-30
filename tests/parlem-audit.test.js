// Parlem 1.10 - auditoria executable sense dependències: node tests/parlem-audit.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const json = f => JSON.parse(read(f));
let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok - ' + name); }

// 1. JSON vàlids i estructura de dades
const temes = json('data/temes.json');
const minijoc = json('data/minijoc_frases.json');
const banco = json('data/banco_lectura.json');
const tips = json('data/tips.json');
json('data/biblioteca_emoji.json'); json('data/categories_emoji.json'); json('data/botiga_emoji.json');
const manifest = json('manifest.json');
check('7 JSON de data/ + manifest vàlids', () => {});

check('100 nivells i 100 temes', () => {
  assert.strictEqual(temes.nivells.length, 100);
});

const lectures = ['a1', 'a2', 'b1'].flatMap(l => banco[l].plantillas);
check('50 lectures amb 3 preguntes de comprensió cadascuna', () => {
  assert.strictEqual(lectures.length, 50);
  for (const lec of lectures) {
    assert.strictEqual((lec.preguntes || []).length, 3, lec.name);
    for (const p of lec.preguntes) {
      assert.ok(p.q && Array.isArray(p.opcions) && p.opcions.length >= 3, lec.name);
      assert.ok(p.correcta >= 0 && p.correcta < p.opcions.length, lec.name);
    }
    assert.ok(lec.lectura.split(/\s+/).length >= 110, lec.name + ' massa curta');
  }
});

check('vocabulari de lectures preservat (2.321 elements)', () => {
  let total = 0;
  for (const lec of lectures) {
    total += (lec.vocab || []).length;
    for (const arr of Object.values(lec.vocab_ampliat || {})) total += arr.length;
  }
  assert.strictEqual(total, 2321);
});

// 2. Versionat coherent i testeo encès a propòsit
const index = read('index.html'), main = read('main.js'), sw = read('sw.js');
check('versionat coherent 1.10 a index/main/sw/manifest', () => {
  assert.ok(index.includes('main.js?v=1.10'));
  assert.ok(main.includes("PARLEM_VERSION='1.10'"));
  assert.ok(sw.includes("CACHE_NAME = 'parlem-v1.10'"));
  assert.strictEqual(manifest.version, '1.10');
  for (const vell of ['main.js?v=36', 'parlem-v1.9', 'v1.3.1']) {
    assert.ok(!index.includes(vell) && !main.includes(vell) && !sw.includes(vell), vell);
  }
});
check('TESTEO_LIBRE encès a propòsit i veu 0,87 intacta', () => {
  assert.ok(main.includes('TESTEO_LIBRE=true'));
  assert.ok(/rate\s*=\s*0\.87|rate:0\.87|\.rate=0\.87/.test(main) || main.includes('0.87'));
});
check('accessibilitat: zoom lliure i etiquetes presents', () => {
  assert.ok(!index.includes('user-scalable=no'));
  assert.ok((index.match(/aria-label/g) || []).length >= 10);
  assert.ok(main.includes('millorarAccessibilitat'));
});

// 3. Simulació amb el motor real: 100 x 25 frases
global.window = global; try { Object.defineProperty(global, 'navigator', { value: {}, configurable: true }); } catch (e) {}
global.document = { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {}, body: { appendChild: () => {} } };
const store = {};
global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => delete store[k] };
global.addEventListener = () => {};
global.speechSynthesis = { getVoices: () => [], cancel: () => {}, speak: () => {} };
global.SpeechSynthesisUtterance = function () {};
let src = main + `\n;globalThis.__api={plan:_planFraseNivell,set:(t,m,b,c)=>{TEMES_JOC=t.nivells;TEMES_PER_NIVELL={};t.nivells.forEach(x=>TEMES_PER_NIVELL[x.nivell]=x);FRASES_MINIJOC=m.frases;MARCS_COMPATIBLES=m.marcs_compatibles;BIBLIOTECA_PLA=b;CATEGORIES_TOTS=c;}};`;
eval(src);
__api.set(temes, minijoc, json('data/biblioteca_emoji.json'), json('data/categories_emoji.json'));

check('2.500 frases: 25 úniques per nivell, 0 trencades, sostre 7 emojis', () => {
  let total = 0, diana = 0;
  const dolentes = [/cuid\w* la concentració/i, /invert\w+ en (esport|cinema|música)\b/i, /pilot\w+ un veler/i];
  for (let nivell = 1; nivell <= 100; nivell++) {
    const textos = new Set();
    for (let pos = 0; pos < 25; pos++) {
      const f = __api.plan(nivell, pos);
      assert.ok(f && f.text, `nivell ${nivell} pos ${pos} nul·la`);
      assert.ok(!/\{\w+\}|\$1|undefined|NaN|  | ,| \./.test(f.text), f.text);
      for (const re of dolentes) assert.ok(!re.test(f.text), f.text);
      const n = (f.solucio || []).length;
      assert.ok(n >= 3 && n <= 7, `${n} emojis: ${f.text}`);
      if ((f.solucio || []).includes('🎯')) diana++;
      textos.add(f.text); total++;
    }
    assert.strictEqual(textos.size, 25, `nivell ${nivell} amb duplicades`);
  }
  assert.strictEqual(total, 2500);
  assert.ok(diana <= 10, `emoji diana de farciment massa freqüent: ${diana}`);
});

console.log(`\n${passed} comprovacions en verd.`);
