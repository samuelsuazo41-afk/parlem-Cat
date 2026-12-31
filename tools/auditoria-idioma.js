// tools/auditoria-idioma.js - Plantilla Parlem v1.17
// Auditoría de cualquier idioma de la plantilla con los mismos criterios:
// simulación 100x25 con el motor real, gramática generada por bloque,
// variedad, progresión/peaje, rotación de mundos y supervivencia.
// Uso: node tools/auditoria-idioma.js [--root carpeta] [--json]
// Sin dependencias. Sale con código 1 si algo está roto.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const args = process.argv.slice(2);
const rootArg = args.includes('--root') ? args[args.indexOf('--root') + 1] : path.join(__dirname, '..');
const ROOT = path.resolve(rootArg);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const json = f => JSON.parse(read(f));
const idioma = json('data/idioma.json');
const temes = json('data/temes.json');
const minijoc = json('data/minijoc_frases.json');
let paquet = null;
try { paquet = json('data/paquet_idioma.json'); } catch (e) { /* idioma sin paquete: fallback */ }

const moduls = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort();
const main = moduls.map(m => read('js/' + m)).join('\n') + '\n' + read('main.js');
global.window = global;
try { Object.defineProperty(global, 'navigator', { value: {}, configurable: true }); } catch (e) {}
global.document = { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {}, body: { appendChild: () => {} } };
const store = {};
global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => delete store[k] };
global.addEventListener = () => {};
global.speechSynthesis = { getVoices: () => [], cancel: () => {}, speak: () => {} };
global.SpeechSynthesisUtterance = function () {};
eval(main + `\n;globalThis.__api={plan:_planFraseNivell,encerts:encertsNecessarisPerNivell,
  setPaquet:(p)=>{if(p&&typeof _setPaquetIdioma==='function')_setPaquetIdioma(p);},
  set:(t,m,b,c,d)=>{if(d)_setDiccionariEmoji(d);TEMES_JOC=t.nivells;TEMES_PER_NIVELL={};
    t.nivells.forEach(x=>TEMES_PER_NIVELL[x.nivell]=x);FRASES_MINIJOC=m.frases;
    MARCS_COMPATIBLES=m.marcs_compatibles;BIBLIOTECA_PLA=b;CATEGORIES_TOTS=c;}};`);
__api.set(temes, minijoc, json('data/biblioteca_emoji.json'),
  json('data/categories_emoji.json'), json('data/diccionari_emoji.json'));
__api.setPaquet(paquet);

const files = [];
let trencades = 0, maxEmojis = 0;
const unicsPerNivell = [];
for (let n = 1; n <= 100; n++) {
  const textos = new Set();
  for (let p = 0; p < 25; p++) {
    const f = __api.plan(n, p);
    if (!f || !f.text || /\{\w+\}|undefined|NaN/.test(f.text)) trencades++;
    maxEmojis = Math.max(maxEmojis, (f.solucio || []).length);
    textos.add(f.text);
    files.push({ nivell: n, pos: p, text: f.text, solucio: f.solucio || [] });
  }
  unicsPerNivell.push(textos.size);
}
const hash = crypto.createHash('sha256')
  .update(files.map(r => r.nivell + '|' + r.pos + '|' + r.text + '|' + r.solucio.join('')).join('\n'))
  .digest('hex');
// Patrones de gramática por idioma: del paquete si los declara; si no, catalán.
const patronsCa = {
  negacio: 'no', pero: 'però', si: 'si', quan: 'quan',
  perifrastic: '(vaig|vas|va|vam|vau|van) [a-zà-ÿ]+(ar|er|re|ir)',
  perfet: '(he|has|ha|hem|heu|han) (?:[a-zà-ÿ]+(?:at|ut|it)|fet|après)',
  condicional: '(dirigiria|pilotaria|faria|invertiria|estudiaria|crearia|ajudaria|cuidaria|viuria|creuria|aprendria|protegiria|prepararia|cuinaria|tocaria|miraria|nedaria|pujaria|escoltaria|acompanyaria|respectaria|agrairia|confiaria)',
  subjuntiu: 'que (?:jo |tu |ell |ella |nosaltres |vosaltres |ells |vostè )?(?:[a-zà-ÿ]+(?:i|is|em|eu|in)|faci|visqui|cregui|aprengui|tingui|hagi)',
  haverDe: '(he|has|ha|hem|heu|han) de [a-zà-ÿ]+(ar|er|re|ir)' };
const patrons = (paquet && paquet.auditoria && paquet.auditoria.patronsGramatica) || patronsCa;
const blocs = [[1, 33], [34, 66], [67, 100]];
const gramatica = {};
for (const [k, patro] of Object.entries(patrons)) {
  const re = new RegExp("(?<![a-zà-ÿ'])" + patro + "(?![a-zà-ÿ'])", 'i');
  gramatica[k] = blocs.map(([a, b]) =>
    files.filter(r => r.nivell >= a && r.nivell <= b && re.test(r.text)).length);
}
// Rotación de mundos y supervivencia desde temes + idioma.
const freq = {};
for (const n of temes.nivells) for (const m of n.mons || []) freq[m] = (freq[m] || 0) + 1;
const monSup = idioma.supervivencia && idioma.supervivencia.mon;
const supervivencia = monSup
  ? temes.nivells.filter(n => (n.mons || []).includes(monSup)).map(n => n.nivell) : [];
// Progresión: formas nuevas por bloque y peaje total.
const vistes = new Set(); const formesNoves = [0, 0, 0];
for (const r of files) {
  const bloc = r.nivell <= 33 ? 0 : r.nivell <= 66 ? 1 : 2;
  for (const w of r.text.toLowerCase().replace(/[.,?¡!¿]/g, '').split(/\s+/)) {
    if (w && !vistes.has(w)) { vistes.add(w); formesNoves[bloc]++; }
  }
}
let peaje = 0; for (let l = 1; l <= 100; l++) peaje += __api.encerts(l);
const informe = {
  idioma: idioma.codi, idiomaPont: idioma.idiomaPont || null,
  versio: idioma.versio, paquet: !!paquet,
  frases: files.length, textosDistintos: new Set(files.map(r => r.text)).size,
  unicasPorNivelMin: Math.min(...unicsPerNivell), rotas: trencades, maxEmojis,
  hashSimulacion: hash, gramaticaPorBloque: gramatica,
  mundos: Object.keys(freq).length, frecuenciaMundos: freq,
  supervivenciaNiveles: supervivencia, formasNuevasPorBloque: formesNoves,
  peajeTotal: peaje };
const ok = trencades === 0 && informe.unicasPorNivelMin === 25 && maxEmojis <= 7;
if (args.includes('--json')) console.log(JSON.stringify(informe, null, 1));
else {
  console.log(`Auditoría plantilla · idioma ${informe.idioma} v${informe.versio} · paquete: ${paquet ? 'sí' : 'no (fallback)'}`);
  console.log(`Frases ${informe.frases} · distintos ${informe.textosDistintos} · únicas/nivel mín ${informe.unicasPorNivelMin} · rotas ${trencades} · techo emojis ${maxEmojis}`);
  console.log('Hash simulación:', hash);
  console.log('Gramática A1/A2/B1:', JSON.stringify(gramatica));
  console.log(`Mundos ${informe.mundos} · supervivencia en ${supervivencia.length} niveles · formas nuevas ${formesNoves.join('/')} · peaje ${peaje}`);
  console.log(ok ? 'OK' : 'FALLO');
}
process.exit(ok ? 0 : 1);
