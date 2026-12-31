// Parlem 1.17 - auditoria executable sense dependències: node tests/parlem-audit.test.js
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
const idioma=json('data/idioma.json');const paquet=json('data/paquet_idioma.json');const glosesExemple=json('data/gloses_exemple_es_en.json');const diccionari=json('data/diccionari_emoji.json');const esquema=json('data/esquema-v2.json');const textos=json('data/textos_ui.json');
const MODULS=['01-estat-config','02-dades-navegacio','03-mapa-missions-biblioteca','04-motor-frases','05-minijoc-veu','06-motor-plan','07-lectura-gramatica-botiga','08-accessibilitat','09-reconeixement-veu','10-metriques-produccio','11-plantilla'];
const mainBootstrap=read('main.js');
const main=MODULS.map(m=>read('js/'+m+'.js')).join('\n')+'\n'+mainBootstrap;
check('JSON de data/ + manifest vàlids (incl. idioma/diccionari/esquema v2)', () => {});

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
const index = read('index.html'), sw = read('sw.js');
check('versionat coherent 1.17 a index/mòduls/sw/manifest', () => {
  assert.ok(index.includes('main.js?v=1.17'));
  for (const m of MODULS) assert.ok(index.includes('js/'+m+'.js?v=1.17'), m);
  assert.ok(main.includes("PARLEM_VERSION='1.17'"));
  assert.ok(sw.includes("CACHE_NAME = 'parlem-v1.17'"));
  assert.strictEqual(manifest.version, '1.17');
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
let src = main + `\n;globalThis.__api={plan:_planFraseNivell,planRepas:_planAmbRepas,registrarFallada:_registrarFalladaRepas,marcarFet:_marcarRepasFet,cua:_repasCua,deguts:_repasDegutsUnics,compararParla,triarAlternativaParla,corregirProduccio,setPaquet:_setPaquetIdioma,modeGlosa:_modeGlosa,glosaVisible:_glosaVisible,textGlosa:_textGlosa,glosaPerForma:_glosaPerForma,prepararVeu:_prepararTextVeu,formaFonetica:_formaFoneticaParla,flexionarEmocio,registrarMetrica,resumMetriques,metriquesCSV,registrarVeuNeuronalParlem,encerts:encertsNecessarisPerNivell,set:(t,m,b,c,d)=>{if(d)_setDiccionariEmoji(d);TEMES_JOC=t.nivells;TEMES_PER_NIVELL={};t.nivells.forEach(x=>TEMES_PER_NIVELL[x.nivell]=x);FRASES_MINIJOC=m.frases;MARCS_COMPATIBLES=m.marcs_compatibles;BIBLIOTECA_PLA=b;CATEGORIES_TOTS=c;}};`;
eval(src);
__api.set(temes, minijoc, json('data/biblioteca_emoji.json'), json('data/categories_emoji.json'), diccionari);

const TEXTOS_V111=[];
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
      textos.add(f.text); total++; TEXTOS_V111.push({nivell,text:f.text});
    }
    assert.strictEqual(textos.size, 25, `nivell ${nivell} amb duplicades`);
  }
  assert.strictEqual(total, 2500);
  assert.ok(diana <= 10, `emoji diana de farciment massa freqüent: ${diana}`);
});

check('gramàtica generada per bloc (v1.17)', () => {
  const W = w => new RegExp("(?<![a-zà-ÿ'])" + w + "(?![a-zà-ÿ'])", 'i');
  const marques = {
    negacio: W('no'), pero: W('però'), si: W('si'), quan: W('quan'),
    perifrastic: /(?<![a-zà-ÿ'])(vaig|vas|va|vam|vau|van) [a-zà-ÿ]+(ar|er|re|ir)(?![a-zà-ÿ'])/i,
    perfet: /(?<![a-zà-ÿ'])(he|has|ha|hem|heu|han) (?:[a-zà-ÿ]+(?:at|ut|it)|fet|après)(?![a-zà-ÿ'])/i,
    imperfet: W('(?:dirigia|pilotava|feia|invertia|estudiava|creava|ajudava|cuidava|vivia|creia|aprenia|protegia|preparava|cuinava|tocava|mirava|nedava|pujava|era)'),
    condicional: W('(?:dirigiria|pilotaria|faria|invertiria|estudiaria|crearia|ajudaria|cuidaria|viuria|creuria|aprendria|protegiria|prepararia|cuinaria|tocaria|miraria|nedaria|pujaria|escoltaria|acompanyaria|respectaria|agrairia|confiaria)'),
    subjuntiu: /(?<![a-zà-ÿ'])que (?:jo |tu |ell |ella |nosaltres |vosaltres |ells |vostè )?(?:[a-zà-ÿ]+(?:i|is|em|eu|in)|faci|visqui|cregui|aprengui|tingui|hagi)(?![a-zà-ÿ'])/i,
    haverDe: /(?<![a-zà-ÿ'])(he|has|ha|hem|heu|han) de [a-zà-ÿ]+(ar|er|re|ir)(?![a-zà-ÿ'])/i
  };
  const compta = (re, a, b) => TEXTOS_V111.filter(x => x.nivell >= a && x.nivell <= b && re.test(x.text)).length;
  assert.ok(compta(marques.negacio, 1, 33) >= 40, 'negació A1');
  assert.ok(compta(marques.pero, 1, 33) >= 20, 'però A1');
  for (const k of ['perifrastic', 'perfet', 'imperfet']) assert.ok(compta(marques[k], 34, 66) >= 40, k + ' A2');
  for (const k of ['pero', 'si', 'quan']) assert.ok(compta(marques[k], 34, 66) >= 20, k + ' A2');
  assert.ok(compta(marques.condicional, 67, 100) >= 60, 'condicional B1');
  assert.ok(compta(marques.subjuntiu, 67, 100) >= 40, 'subjuntiu B1');
  assert.ok(compta(marques.haverDe, 67, 100) >= 20, 'haver de B1');
});
check('peaje suau 25→47 i tips B1 reequilibrats', () => {
  assert.strictEqual(__api.encerts(1), 25);
  assert.ok(__api.encerts(67) >= 40 && __api.encerts(67) <= 50);
  assert.ok(__api.encerts(100) >= 40 && __api.encerts(100) <= 50);
  let total = 0; for (let l = 1; l <= 100; l++) total += __api.encerts(l);
  assert.ok(total < 4000, 'total peaje ' + total);
  assert.ok(tips.b1.length >= 70, 'tips B1 ' + tips.b1.length);
});


check('configuració per idioma coherent (plantilla v2)', () => {
  assert.strictEqual(idioma.codi, 'ca');
  assert.strictEqual(idioma.localeVeu, 'ca-ES');
  assert.strictEqual(idioma.ritmeVeu, 0.87);
  assert.strictEqual(idioma.testeoLliure, true);
  assert.strictEqual(idioma.cache, 'parlem-v1.17');
  assert.strictEqual(idioma.progressio.peaje.total, 3600);
  assert.deepStrictEqual(idioma.progressio.repasFalladesIntervals, [1,3,7]);
  assert.ok(main.includes('aplicarConfigIdioma') && main.includes("data/idioma.json"));
  assert.ok(main.includes('_setDiccionariEmoji') && main.includes("data/diccionari_emoji.json"));
  assert.ok(Object.keys(diccionari.paraules).length >= 250);
  for (const w of ['no','però','si','quan','ahir','abans']) assert.ok(diccionari.paraules[w], w);
});
check('esquema de dades v2 validable', () => {
  assert.strictEqual(esquema.esquema, 'parlem-dades-v2');
  for (const camp of ['glosa_pont','lema','genere','plural','clitics','posicio_clitics','disparador','contrast_pont','nota_fonetica'])
    assert.ok(esquema.campsOpcionals[camp], camp);
  for (const marc of minijoc.marcs_compatibles) {
    assert.ok('glosa_pont' in marc && 'disparador' in marc && 'contrast_pont' in marc, marc.tema);
    assert.ok(Array.isArray(marc.objectes_v2_mostra) && marc.objectes_v2_mostra.length >= 1, marc.tema);
    for (const o of marc.objectes_v2_mostra) assert.ok(o.lema && 'genere' in o && Array.isArray(o.clitics), marc.tema);
  }
  const bib = json('data/biblioteca_emoji.json');
  assert.ok(bib.every(e => 'glosa_pont' in e && 'genere' in e));
});
check('varietat v1.17: sense ranura fixa ni motiu positiu en negació', () => {
  const textos = TEXTOS_V111.map(x => x.text);
  const comptaText = s => textos.filter(t => t.includes(s)).length;
  assert.ok(comptaText('però amb un somriure') <= 15, 'somriure ' + comptaText('però amb un somriure'));
  assert.ok(comptaText('però a poc a poc') <= 15, 'poc a poc ' + comptaText('però a poc a poc'));
  assert.ok(textos.filter(t => t.startsWith('Ahir ell va')).length <= 20, 'Ahir ell va');
  const negPos = textos.filter(t => /\bno\b/i.test(t) && /perquè (vull|vols|vol|volem|voleu|volen|m'agrada|t'agrada|li agrada)/i.test(t)).length;
  assert.ok(negPos <= 5, 'negació+motiu positiu ' + negPos);
  const posPero = new Set(TEXTOS_V111.filter(x => /però/.test(x.text)).map(x => (x.nivell % 25)));
  assert.ok(main.includes('_slotsV112') && main.includes('_registrarFalladaRepas'));
  assert.ok(main.includes('cat_repas_fallades'));
});
check('font única: package.json i versions alineades', () => {
  const pkg = json('package.json');
  assert.strictEqual(pkg.version, '1.17.0');
  assert.strictEqual(idioma.versio, '1.17');
});

check('món 22 Emocions i relacions: rotació 8 de 22 i supervivència intacta', () => {
  assert.strictEqual(idioma.mons.length, 22);
  assert.ok(idioma.mons.includes('emocions_relacions'));
  const freq = {};
  for (const n of temes.nivells) {
    assert.strictEqual(n.mons.length, 8, 'nivell ' + n.nivell);
    assert.strictEqual(new Set(n.mons).size, 8, 'nivell ' + n.nivell);
    for (const m of n.mons) freq[m] = (freq[m] || 0) + 1;
  }
  assert.strictEqual(Object.keys(freq).length, 22);
  for (const [m, c] of Object.entries(freq)) assert.ok(c >= 34 && c <= 38, m + ' ' + c);
  assert.strictEqual(freq.emocions_relacions, 36);
  assert.strictEqual(freq.direccions_hores, 37);
  const sup = temes.nivells.filter(n => n.mons.includes('direccions_hores')).map(n => n.nivell);
  assert.deepStrictEqual(sup, [...Array.from({length:31},(_,i)=>i+3),36,42,48,54,60,66]);
  const marcsEmo = minijoc.marcs_compatibles.filter(m => m.tema === 'emocions_relacions');
  assert.ok(marcsEmo.length >= 4, 'marcs emocions ' + marcsEmo.length);
  for (const m of marcsEmo) assert.ok(m.objectes_compatibles.length >= 10 && m.motius.length >= 4, m.verb);
  const frasesEmo = TEXTOS_V111.filter(x => /escolt|acompany|respect|agra|confi/.test(x.text));
  assert.ok(frasesEmo.length >= 80, 'frases emocions ' + frasesEmo.length);
});


check('mòduls js/01..11 presents i precachejats', () => {
  for (const m of MODULS) {
    assert.ok(fs.existsSync(path.join(ROOT,'js',m+'.js')), m);
    assert.ok(sw.includes("'./js/"+m+".js'"), 'sw '+m);
  }
  assert.ok(sw.includes("'./data/textos_ui.json'"));
  assert.ok(sw.includes("'./data/paquet_idioma.json'"));
  for (const fn of ['_planFraseNivell','novaFraseMinijoc','generarLectura','renderBotiga','millorarAccessibilitat','diguesLaFrase','compararParla'])
    assert.ok(main.includes('function '+fn), fn);
});
check('textos UI fora del codi (data/textos_ui.json)', () => {
  for (const k of ['nav_mapa','missions_titol','fase_escoltar','btn_digues_la','parla_privadesa','biblioteca_titol','producte_privadesa_html'])
    assert.ok(textos[k], k);
  assert.ok((index.match(/data-i18n/g)||[]).length >= 30);
  assert.ok(main.includes("data/textos_ui.json") && main.includes('aplicarTextosUI'));
  for (const literal of ['Mapa de Nivells','Pujar de nivell','Ja ho he vist','Tornar a escoltar'])
    assert.ok(!main.includes(literal), 'literal UI al codi: '+literal);
});
check('repetició espaiada governa el slot de repàs', () => {
  // Usuari simulat: falla un emoji al nivell 10 -> degut a 11, 13 i 17.
  const sol10 = __api.plan(10, 3).solucio;
  const emoji = sol10[sol10.length-1];
  store['cat_repas_fallades'] = '[]';
  globalThis.__nivellSim = 10;
  // registrar usa el nivell actiu; el forcem via cua directa equivalent
  store['cat_repas_fallades'] = JSON.stringify([1,3,7].map(d=>({emoji,nivellFallada:10,degut:10+d,interval:d})));
  assert.strictEqual(__api.deguts(10).length, 0, 'no degut encara');
  assert.strictEqual(__api.deguts(11).length, 1, 'degut a +1');
  const pla11 = __api.planRepas(11, 21);
  assert.ok(pla11.solucio.map(e=>e.replace(/[\u{1F3FB}-\u{1F3FF}]/gu,'')).includes(emoji.replace(/[\u{1F3FB}-\u{1F3FF}]/gu,'')), 'reapareix al slot de repàs del nivell 11: '+pla11.text);
  assert.ok((pla11.tipus||'').includes('Repàs espaiat'));
  // en encertar surt de la cua deguda; queden +3/+7
  __api.marcarFet(emoji, 11);
  assert.strictEqual(__api.deguts(11).length, 0, 'surt en encertar');
  assert.strictEqual(__api.cua().length, 2, 'queden +3 i +7');
  assert.strictEqual(__api.deguts(13).length, 1, 'degut a +3');
  store['cat_repas_fallades'] = '[]';
});
check('compararParla: exacta, accent, canviada i ordre', () => {
  assert.strictEqual(__api.compararParla('Avui cuino a casa.','avui cuino a casa',10).puntuacio, 100);
  assert.strictEqual(__api.compararParla('Demà vindré','dema vindre',10).puntuacio, 100, 'A1 ignora accents');
  const a2 = __api.compararParla('Demà vindré','dema vindre',50);
  assert.ok(a2.puntuacio < 100 && a2.paraules.every(p=>p.estat==='accent'), 'A2 marca accent');
  const canvi = __api.compararParla('Cuino a casa','cuino al parc',50);
  assert.ok(canvi.paraules.some(p=>p.estat==='canviada'));
  const ordre = __api.compararParla('Avui cuino a casa','a casa cuino avui',50);
  assert.ok(ordre.ordre && ordre.paraules.some(p=>p.estat==='ordre'));
  assert.ok(main.includes('webkitSpeechRecognition') && main.includes("rec.lang=CONFIG_IDIOMA.localeVeu"));
  assert.ok(textos.parla_no_disponible.includes('sense bloqueig'));
});
check('reconeixement v1.17: alternatives i tolerància fonètica', () => {
  // Cas real de Samuel: abans 50/100 amb al->el com a error sencer.
  const real = __api.compararParla('Al parc fas exercici.', 'el parc fas és el sexy', 1);
  assert.strictEqual(real.puntuacio, 77, 'cas real ' + real.puntuacio);
  assert.strictEqual(real.paraules[0].estat, 'assembla', 'al/el parcial');
  assert.strictEqual(real.paraules[3].estat, 'assembla', 'exercici semblant');
  assert.strictEqual(real.paraules[3].dit, 'és el sexy');
  assert.ok(!real.paraules.some(p => p.estat === 'extra'), 'sense extres falsos');
  // L'alternativa correcta guanya encara que el navegador la posi segona.
  const tria = __api.triarAlternativaParla('Al parc fas exercici', [
    { transcript: 'el parc fas és el sexy', confidence: 0.9 },
    { transcript: 'al parc fas exercici', confidence: 0.4 }], 1);
  assert.strictEqual(tria.transcripcio, 'al parc fas exercici');
  assert.strictEqual(tria.resultat.puntuacio, 100);
  assert.strictEqual(tria.alternatives, 2);
  assert.ok(main.includes('rec.maxAlternatives=5'), 'maxAlternatives=5');
  // Parelles i fonètica catalana: parcial, no error sencer.
  for (const [obj, dit] of [
    ['Vaig amb la família', 'vaig en la familia'],
    ['La biblioteca és gran', 'la vivlioteca es gran'],
    ['La platja és a prop', 'la playa es a prop'],
    ['La força del vent', 'la forsa del vent'],
    ['Hola, germana', 'ola jermana']]) {
    const r = __api.compararParla(obj, dit, 50);
    assert.ok(r.paraules.some(p => p.estat === 'assembla'), obj + ' / ' + dit);
    assert.ok(r.puntuacio >= 70, obj + ' -> ' + r.puntuacio);
  }
  // Una paraula totalment diferent segueix sent error.
  const diferent = __api.compararParla('Exercici', 'cotxe', 1);
  assert.strictEqual(diferent.puntuacio, 0);
  assert.strictEqual(diferent.paraules[0].estat, 'canviada');
  assert.ok(textos.parla_assembla.includes("S'hi assembla"));
});

check('mètriques locals: registre, resum i CSV sense servidor', () => {
  store['cat_metriques_v1'] = undefined; delete store['cat_metriques_v1'];
  __api.registrarMetrica('encert', { fase: 'construir', estructura: 'present', nivell: 5 });
  __api.registrarMetrica('fallada', { fase: 'tapar', estructura: 'present', nivell: 5 });
  __api.registrarMetrica('produccioIntents');
  const r = __api.resumMetriques();
  assert.strictEqual(r.encerts, 1); assert.strictEqual(r.fallades, 1);
  assert.strictEqual(r.precisio, 50); assert.strictEqual(r.nivellMax, 5);
  assert.ok(__api.metriquesCSV().includes('fase_construir_encerts,1'));
  assert.ok(main.includes('cat_metriques_v1') && main.includes('exportarMetriquesJSON'));
  assert.ok(index.includes('metriques-contenidor'));
  assert.ok(textos.metriques_privadesa.includes('només'));
});
check('producció lliure per regles: bones i amb errors', () => {
  const bona = __api.corregirProduccio('Vull aprendre català perquè visc a Girona i m\'agrada la ciutat.', 20);
  assert.ok(bona.correcta, JSON.stringify(bona.errors));
  const casos = [
    ['Jo estic de Girona perquè treballo aquí.', 'ser-estar'],
    ['Ella és cansada perquè treballa molt.', 'ser-estar'],
    ['Hi han molts llibres perquè estudio.', 'ser-estar'],
    ['La problema és gran perquè és nou.', 'concordança'],
    ['Visc en Girona perquè m\'agrada.', 'preposició'],
    ['Estudio per a aprendre perquè vull viatjar.', 'preposició'],
    ['Vaig a el parc perquè fa sol.', 'preposició'],
    ['Vull el vermell cotxe perquè és nou.', 'ordre'],
    ['Ell me dona el llibre perquè estudio.', 'clític'],
    ['Jo vull no estudiar perquè estic cansat.', 'negació'],
    ['Estudio catala perque visc a Girona.', 'accent'],
    ['Estudio català.', 'estructura']];
  for (const [frase, tipus] of casos) {
    const r = __api.corregirProduccio(frase, 40);
    assert.ok(!r.correcta && r.errors.some(e => e.tipus === tipus), frase + ' -> ' + JSON.stringify(r.errors));
    assert.ok(r.errors.every(e => e.suggeriment && e.explicacio), frase);
  }
  assert.ok(bona.abast.includes('No jutja'));
});
check('veu neuronal enchufable amb caiguda a dispositiu', () => {
  assert.strictEqual(idioma.veuNeuronal.activa, false);
  assert.ok(idioma.veuNeuronal.nota.includes('63,2'));
  assert.ok(main.includes('registrarVeuNeuronalParlem') && main.includes('sintetitzar'));
  assert.throws(() => __api.registrarVeuNeuronalParlem({}));
  assert.ok(__api.registrarVeuNeuronalParlem({ sintetitzar: async () => null }));
});
check('accessibilitat v1.17: tàctil, contrast i estats', () => {
  assert.ok(index.includes('min-height:44px') && index.includes('min-height:48px'));
  assert.ok(!index.includes('color:#666'), 'contrast baix residual');
  assert.ok(main.includes("aria-pressed") && main.includes('aria-valuenow'));
  const readme = read('README.md');
  assert.ok(readme.includes('Checklist lector de pantalla'));
});

check('plantilla v1.17: paquet de idioma com a dades, sense deriva', () => {
  assert.strictEqual(paquet.esquema, 'parlem-paquet-idioma-v1');
  assert.strictEqual(paquet.codi, 'ca');
  assert.strictEqual(idioma.paquetIdioma, 'data/paquet_idioma.json');
  assert.ok(main.includes("data/paquet_idioma.json") && main.includes('_setPaquetIdioma'));
  assert.strictEqual(Object.keys(paquet.morfologia.conjugarInfinitiu).length, 25);
  assert.strictEqual(Object.keys(paquet.morfologia.subjuntiu.taula).length, 25);
  assert.strictEqual(paquet.morfologia.subjuntiu.disparadors.general.length, 7);
  assert.strictEqual(paquet.morfologia.subjuntiu.disparadors.emocions_relacions[0], "M'alegra que ");
  assert.strictEqual(paquet.reconeixement.parelles['al|el'], 0.7);
  assert.strictEqual(paquet.morfologia.produccio.nomsGenere.problema, 'm');
  assert.strictEqual(paquet.morfologia.produccio.clitics.regles.length, 4);
  assert.ok(paquet.foneticaVeu.substitucions.length >= 20);
  assert.deepStrictEqual(paquet.gloses.retirada, { a1: 'sempre', a2: 'toc', b1: 'oculta' });
});
check('identitat v1.16: mateixes 2.500 frases amb paquet i amb fallback', () => {
  const crypto = require('crypto');
  const hashPla = () => {
    const files = [];
    for (let n = 1; n <= 100; n++) for (let p = 0; p < 25; p++) {
      const f = __api.plan(n, p);
      files.push(n + '|' + p + '|' + f.text + '|' + (f.solucio || []).join(''));
    }
    return crypto.createHash('sha256').update(files.join('\n')).digest('hex');
  };
  const HASH_V116 = '132bdd6e2de0d9cd515963192757af84a6497120a5387e4370ef471a45f8ae4e';
  __api.setPaquet(null);
  assert.strictEqual(hashPla(), HASH_V116, 'fallback idèntic a v1.16');
  __api.setPaquet(paquet);
  assert.strictEqual(hashPla(), HASH_V116, 'paquet idèntic a v1.16');
  // Veu, reconeixement, emocions i producció: mateix resultat amb i sense paquet.
  const casosVeu = ['La maduixa és a la platja, però vull nyam.', 'El germà juga amb la lluna perquè li agrada.'];
  const casosParla = [['Al parc fas exercici.', 'el parc fas és el sexy', 1],
    ['Vaig amb la família', 'vaig en la familia', 50]];
  const casosProd = ['Ell me dona el llibre perquè estudio.', 'La problema és gran perquè és nou.'];
  const recull = () => JSON.stringify({
    veu: casosVeu.map(x => __api.prepararVeu(x)),
    parla: casosParla.map(([a, b, n]) => __api.compararParla(a, b, n).puntuacio),
    prod: casosProd.map(x => __api.corregirProduccio(x, 40).errors.map(e => e.tipus + e.trobat)),
    emo: [__api.flexionarEmocio('content', 'f', true), __api.flexionarEmocio('feliç', 'm', true)] });
  const ambPaquet = recull();
  __api.setPaquet(null);
  assert.strictEqual(recull(), ambPaquet, 'veu/reconeixement/producció idèntics');
  __api.setPaquet(paquet);
});
check('gloses pont: retirada gradual i mostra es→en, Parlem sense res nou', () => {
  assert.strictEqual(__api.modeGlosa(1), 'sempre');
  assert.strictEqual(__api.modeGlosa(40), 'toc');
  assert.strictEqual(__api.modeGlosa(80), 'oculta');
  // Parlem: sense idioma pont, mai visible.
  assert.strictEqual(__api.glosaVisible(1, {}), false);
  assert.strictEqual(__api.textGlosa({ glosa_pont: 'hello' }, 1, {}), null);
  // App amb pont (es→en): A1 sempre, A2 a toc, B1 oculta per defecte.
  const op = { idiomaPont: 'en' };
  assert.strictEqual(__api.glosaVisible(1, op), true);
  assert.strictEqual(__api.glosaVisible(40, op), false);
  assert.strictEqual(__api.glosaVisible(40, { ...op, demanada: true }), true);
  assert.strictEqual(__api.glosaVisible(80, op), false);
  assert.strictEqual(__api.glosaVisible(80, { ...op, demanada: true }), true);
  const f1 = glosesExemple.frases[0];
  assert.strictEqual(__api.textGlosa(f1, f1.nivell, op), "Hello, I'm new in the city.");
  const f80 = glosesExemple.frases.find(f => f.nivell === 80);
  assert.strictEqual(__api.textGlosa(f80, 80, op), null);
  assert.strictEqual(__api.textGlosa(f80, 80, { ...op, demanada: true }),
    "I'm looking for a flat with natural light.");
  assert.strictEqual(__api.glosaPerForma('ciudad', glosesExemple.formes), 'city');
  assert.strictEqual(__api.glosaPerForma('inexistent', glosesExemple.formes), '');
  // Esquema v2 amb gloses reals de mostra.
  for (const marc of glosesExemple.marcs) {
    assert.ok(marc.glosa_pont && 'disparador' in marc && 'contrast_pont' in marc);
    for (const o of marc.objectes_v2_mostra)
      assert.ok(o.lema && o.genere && o.glosa_pont && Array.isArray(o.clitics));
  }
});
check('pipeline plantilla: auditoria per idioma i esquelet de idioma nou', () => {
  const { execFileSync } = require('child_process');
  const out = execFileSync(process.execPath,
    [path.join(ROOT, 'tools', 'auditoria-idioma.js')], { encoding: 'utf8' });
  assert.ok(out.includes('132bdd6e2de0d9cd515963192757af84a6497120a5387e4370ef471a45f8ae4e'), out);
  assert.ok(out.includes('OK'));
  const fs2 = require('fs'), os = require('os');
  const dir = fs2.mkdtempSync(path.join(os.tmpdir(), 'parlem-idioma-'));
  execFileSync(process.execPath, [path.join(ROOT, 'tools', 'crear-idioma.js'),
    '--codi', 'es', '--pont', 'en', '--marca', 'Hablemos', '--sortida', path.join(dir, 'es')],
    { encoding: 'utf8' });
  const nouIdioma = JSON.parse(fs2.readFileSync(path.join(dir, 'es', 'data', 'idioma.json'), 'utf8'));
  assert.strictEqual(nouIdioma.idiomaPont, 'en');
  assert.ok(fs2.existsSync(path.join(dir, 'es', 'data', 'paquet_idioma.json')));
  assert.ok(fs2.existsSync(path.join(dir, 'es', 'CHECKLIST.md')));
  assert.ok(read('PLANTILLA.md').includes('crear-idioma'));
});

console.log(`\n${passed} comprovacions en verd.`);
