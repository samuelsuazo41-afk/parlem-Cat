// tools/crear-idioma.js - Plantilla Parlem v1.17
// Genera el esqueleto de datos de un idioma nuevo sin tocar el motor:
// idioma.json, paquet_idioma.json, textos_ui.json (claves), gloses y
// CHECKLIST.md con qué rellenar y qué tests deben pasar.
// Uso: node tools/crear-idioma.js --codi es --pont en --marca Hablemos --sortida carpeta
// No sobrescribe una carpeta con archivos.
'use strict';
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const codi = opt('--codi', 'es'), pont = opt('--pont', 'en');
const marca = opt('--marca', 'Hablemos');
const sortida = path.resolve(opt('--sortida', 'idioma-' + codi));
if (fs.existsSync(sortida) && fs.readdirSync(sortida).length) {
  console.error('La carpeta ya tiene archivos, no sobrescribo:', sortida);
  process.exit(1);
}
fs.mkdirSync(path.join(sortida, 'data'), { recursive: true });
const escriu = (f, obj) => fs.writeFileSync(path.join(sortida, f),
  typeof obj === 'string' ? obj : JSON.stringify(obj, null, 1) + '\n');
// Claves de textos_ui desde la app actual: mismo contrato, valores por traducir.
let claus = [];
try {
  const textos = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'textos_ui.json'), 'utf8'));
  claus = Object.keys(textos);
} catch (e) { claus = ['nav_mapa', 'nav_missions', 'btn_digues_la']; }
escriu('data/idioma.json', {
  esquema: 'parlem-idioma-v2', versio: '0.1', codi, idiomaPont: pont,
  marca, subtitol: 'TODO subtítulo', localeVeu: codi + '-ES', ritmeVeu: 0.9, toVeu: 1.05,
  cache: marca.toLowerCase() + '-v0.1', prefixClaus: codi + '_', testeoLliure: true,
  progressio: { nivells: 100, blocs: { a1: [1, 33], a2: [34, 66], b1: [67, 100] },
    frasesPerNivell: 25, formula: { marc: 8, buits: 8, contrast: 5, repas: 4 },
    sostreEmojis: 7, peaje: { inici: 25, final: 47, total: 3600 },
    repasFalladesIntervals: [1, 3, 7] },
  mons: ['TODO: 22 mundos, 8 rotando por nivel'],
  supervivencia: { mon: 'direcciones_horas', a1: '3-33', repasA2: [36, 42, 48, 54, 60, 66] },
  textosUi: 'data/textos_ui.json', paquetIdioma: 'data/paquet_idioma.json',
  gloses: { retirada: { a1: 'sempre', a2: 'toc', b1: 'oculta' } },
  veuNeuronal: { activa: false, proveidor: null } });
escriu('data/paquet_idioma.json', {
  esquema: 'parlem-paquet-idioma-v1', versio: '0.1', codi, idiomaPont: pont,
  nota: 'TODO: morfología y fonética del idioma como datos. Ver PLANTILLA.md.',
  persones: { ordre: ['TODO'], text: {} },
  articles: { definit: {}, indefinit: {}, apostrofDavantVocal: false, excepcions: {}, nomsPersona: { m: [], f: [] } },
  morfologia: { conjugarInfinitiu: {}, pluralVerbs: {},
    imperfet: { arrelsEspecials: {}, terminacions: [] },
    condicional: { arrels: {}, terminacions: [] },
    subjuntiu: { taula: {}, indexosPersona: [], disparadors: { general: [] } },
    emocions: {},
    produccio: { nomsGenere: {}, accentsConeguts: {}, adjectius: {},
      clitics: { posicio: 'TODO', regles: [] } } },
  foneticaVeu: { connectorsPausa: [], substitucions: [] },
  reconeixement: { parelles: {}, formaFonetica: { substitucions: [] },
    accentsPerBloc: { a1: 'ignorats', a2: 'detall', b1: 'error' } },
  gloses: { retirada: { a1: 'sempre', a2: 'toc', b1: 'oculta' } },
  auditoria: { patronsGramatica: { negacio: 'TODO', pero: 'TODO', si: 'TODO', quan: 'TODO' } } });
escriu('data/textos_ui.json', Object.fromEntries(claus.map(k => [k, 'TODO ' + k])));
escriu('data/gloses.json', { esquema: 'parlem-gloses-exemple-v1', idiomaMeta: codi, idiomaPont: pont,
  nota: 'glosa_pont por frase/marco y diccionario de formas; retirada A1 siempre, A2 a toque, B1 oculta.',
  frases: [], formes: {}, marcs: [] });
escriu('CHECKLIST.md', `# Idioma nuevo ${codi} (puente ${pont}) — checklist de plantilla

1. Copiar la app (index, main, js/01..11, sw, manifest, iconos) y estos datos.
2. Rellenar data/idioma.json: marca, voz/ritmo de oído, mundos, supervivencia.
3. Rellenar data/paquet_idioma.json: personas, artículos/género/plural,
   conjugaciones del motor, disparadores, clíticos, fonética de voz y
   tolerancias de reconocimiento. Sustituir también el fallback embegut.
4. Contenido: temes.json (100 temas, 8 mundos/nivel), minijoc_frases.json
   (marcos verbo-objeto con glosa_pont, género, clíticos, disparador),
   banco_lectura, tips, biblioteca/categories/botiga, diccionari_emoji.
5. Glosas puente en cada frase/marco y diccionario de formas.
6. Textos UI traducidos (mismas claves).
7. Tests que deben pasar: node tests/parlem-audit.test.js adaptado y
   node tools/auditoria-idioma.js --root . (25 únicas/nivel, 0 rotas,
   techo 7 emojis, gramática generada por bloque, supervivencia exacta).
8. Voz nivelada de oído con el dueño; testeo libre hasta la entrega.
`);
console.log('Esqueleto creado en', sortida);
