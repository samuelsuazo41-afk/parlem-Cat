// js/10-metriques-produccio.js - Parlem 1.17 · mòdul 10/11 (ordre de càrrega a index.html)
// Mètriques locals sense servidor, producció lliure corregida per regles i
// interfície de veu neuronal enchufable. Res surt del dispositiu: les
// mètriques viuen a localStorage i només surten si l'usuari les exporta.

// ---------- Mètriques locals ----------
const METRIQUES_CLAU = 'cat_metriques_v1';
function _metriquesBuides() {
  return { versio: 1, creat: new Date().toISOString(), sessions: [],
    totals: { encerts: 0, fallades: 0, preguntesLectura: 0, quizGramatica: 0,
      preposicions: 0, produccioIntents: 0, produccioCorrectes: 0,
      parlaIntents: 0, parlaPuntuacioTotal: 0, parlaComprovacions: 0 },
    perFase: {}, perEstructura: {}, nivellsVistos: {}, ratxaMax: 0,
    repas: { falladesRegistrades: 0, encertsRepas: 0 } };
}
function _metriques() {
  try { const m = JSON.parse(localStorage.getItem(METRIQUES_CLAU) || 'null');
    if (m && m.versio === 1) return Object.assign(_metriquesBuides(), m); } catch (e) {}
  return _metriquesBuides();
}
function _metriquesGuardar(m) { try { localStorage.setItem(METRIQUES_CLAU, JSON.stringify(m)); } catch (e) {} }
function _comptador(obj, clau, camp) {
  if (!obj[clau]) obj[clau] = { encerts: 0, fallades: 0 };
  obj[clau][camp]++;
}
let _sessioActual = null;
function iniciarSessioMetriques() {
  const m = _metriques(); const ara = Date.now();
  _sessioActual = { inici: new Date(ara).toISOString(), fi: new Date(ara).toISOString(), segons: 0 };
  m.sessions.push(_sessioActual); if (m.sessions.length > 365) m.sessions = m.sessions.slice(-365);
  _metriquesGuardar(m); return _sessioActual;
}
function tancarSessioMetriques() {
  if (!_sessioActual) return;
  const m = _metriques(); const s = m.sessions[m.sessions.length - 1];
  if (s && s.inici === _sessioActual.inici) {
    s.fi = new Date().toISOString();
    s.segons = Math.max(0, Math.round((Date.parse(s.fi) - Date.parse(s.inici)) / 1000));
    _metriquesGuardar(m);
  }
}
function registrarMetrica(tipus, dades) {
  const m = _metriques(); dades = dades || {};
  if (tipus === 'encert' || tipus === 'fallada') {
    m.totals[tipus === 'encert' ? 'encerts' : 'fallades']++;
    _comptador(m.perFase, dades.fase || 'minijoc', tipus === 'encert' ? 'encerts' : 'fallades');
    _comptador(m.perEstructura, dades.estructura || 'general', tipus === 'encert' ? 'encerts' : 'fallades');
    if (dades.nivell) m.nivellsVistos[dades.nivell] = (m.nivellsVistos[dades.nivell] || 0) + 1;
    if (tipus === 'fallada') m.repas.falladesRegistrades++;
    if (tipus === 'encert' && dades.repas) m.repas.encertsRepas++;
  } else if (m.totals[tipus] !== undefined) m.totals[tipus]++;
  if (tipus === 'parlaResultat') { m.totals.parlaPuntuacioTotal += dades.puntuacio || 0; m.totals.parlaComprovacions++; }
  try { const r = (typeof estat !== 'undefined' && estat.progres && estat.progres.ratxa) || 0;
    if (r > m.ratxaMax) m.ratxaMax = r; } catch (e) {}
  _metriquesGuardar(m);
  if (typeof renderMetriques === 'function') renderMetriques();
  return m;
}
function resumMetriques(m) {
  m = m || _metriques();
  const segons = m.sessions.reduce((a, s) => a + (s.segons || 0), 0);
  const dies = new Set(m.sessions.map(s => String(s.inici).slice(0, 10))).size;
  const intents = m.totals.encerts + m.totals.fallades;
  return { sessions: m.sessions.length, diesActius: dies, minuts: Math.round(segons / 60),
    encerts: m.totals.encerts, fallades: m.totals.fallades,
    precisio: intents ? Math.round(100 * m.totals.encerts / intents) : null,
    nivellsVistos: Object.keys(m.nivellsVistos).length,
    nivellMax: Math.max(0, ...Object.keys(m.nivellsVistos).map(Number)),
    ratxaMax: m.ratxaMax,
    produccio: m.totals.produccioIntents,
    parlaMitjana: m.totals.parlaComprovacions
      ? Math.round(m.totals.parlaPuntuacioTotal / m.totals.parlaComprovacions) : null };
}
function metriquesCSV(m) {
  m = m || _metriques(); const r = resumMetriques(m);
  const files = [['metrica', 'valor']];
  Object.entries(r).forEach(([k, v]) => files.push([k, v === null ? '' : v]));
  Object.entries(m.perFase).forEach(([k, v]) => files.push(['fase_' + k + '_encerts', v.encerts], ['fase_' + k + '_fallades', v.fallades]));
  Object.entries(m.perEstructura).forEach(([k, v]) => files.push(['estructura_' + k.replace(/[,;\n]/g, ' ') + '_encerts', v.encerts], ['estructura_' + k.replace(/[,;\n]/g, ' ') + '_fallades', v.fallades]));
  m.sessions.forEach((s, i) => files.push(['sessio_' + (i + 1) + '_inici', s.inici], ['sessio_' + (i + 1) + '_segons', s.segons]));
  return files.map(f => f.join(',')).join('\n');
}
function _descarregarFitxer(nom, contingut, tipus) {
  const blob = new Blob([contingut], { type: tipus });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportarMetriquesJSON() {
  _descarregarFitxer('parlem-metriques.json',
    JSON.stringify({ exportat: new Date().toISOString(), resum: resumMetriques(), dades: _metriques() }, null, 2),
    'application/json');
}
function exportarMetriquesCSV() { _descarregarFitxer('parlem-metriques.csv', metriquesCSV(), 'text/csv'); }
function esborrarMetriques() {
  if (typeof confirm === 'function' && !confirm(t('metriques_confirmar_esborrar'))) return;
  try { localStorage.removeItem(METRIQUES_CLAU); } catch (e) {}
  _sessioActual = null; iniciarSessioMetriques(); renderMetriques();
}
function renderMetriques() {
  const c = typeof document !== 'undefined' && document.getElementById
    ? document.getElementById('metriques-contenidor') : null;
  if (!c) return;
  const r = resumMetriques();
  const fila = (k, v) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #333;"><span>${k}</span><b>${v}</b></div>`;
  c.innerHTML = `<div class="missio-item"><h3>${t('metriques_titol')}</h3>
    <p style="color:#aaa;font-size:13px;line-height:1.5;">${t('metriques_privadesa')}</p>
    ${fila(t('metriques_sessions'), r.sessions + ' · ' + r.diesActius + ' ' + t('metriques_dies'))}
    ${fila(t('metriques_temps'), r.minuts + ' min')}
    ${fila(t('metriques_encerts'), r.encerts + ' / ' + (r.encerts + r.fallades) + (r.precisio === null ? '' : ' · ' + r.precisio + '%'))}
    ${fila(t('metriques_nivells'), r.nivellsVistos + ' · max ' + r.nivellMax)}
    ${fila(t('metriques_ratxa'), r.ratxaMax)}
    ${fila(t('metriques_produccio'), r.produccio)}
    ${fila(t('metriques_parla'), r.parlaMitjana === null ? '—' : r.parlaMitjana + '/100')}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
      <button class="btn btn-sec" onclick="exportarMetriquesJSON()">${t('metriques_exportar_json')}</button>
      <button class="btn btn-sec" onclick="exportarMetriquesCSV()">${t('metriques_exportar_csv')}</button>
      <button class="btn btn-sec" onclick="esborrarMetriques()">${t('metriques_esborrar')}</button>
    </div></div>`;
}

// Ganxos de registre sense tocar el motor: embolcallem els punts existents.
(function _ganxosMetriques() {
  const fases = ['veure', 'tapar', 'construir', 'escoltar', 'ordenar'];
  const context = () => ({ fase: fases[typeof minijocFase !== 'undefined' ? minijocFase : 2] || 'minijoc',
    estructura: (typeof minijoc !== 'undefined' && minijoc.fraseObjectiu &&
      (minijoc.fraseObjectiu.gramatica || minijoc.fraseObjectiu.tipusFrase)) || 'general',
    nivell: typeof _nivellActiuMinijoc === 'function' ? _nivellActiuMinijoc() : null });
  if (typeof _registrarEncertRepas === 'function') {
    const orig = _registrarEncertRepas;
    _registrarEncertRepas = function (emojis, nivell) {
      const deguts = typeof _repasDegutsUnics === 'function' ? _repasDegutsUnics(nivell).length : 0;
      orig(emojis, nivell);
      registrarMetrica('encert', { ...context(), nivell, repas: deguts > 0 });
    };
  }
  if (typeof _registrarFalladaRepas === 'function') {
    const orig = _registrarFalladaRepas; let ultima = '';
    _registrarFalladaRepas = function (emoji) {
      orig(emoji);
      const clau = (typeof minijoc !== 'undefined' && minijoc.fraseObjectiu ? minijoc.fraseObjectiu.text : '') + '|' + Date.now().toString().slice(0, -3);
      if (clau !== ultima) { ultima = clau; registrarMetrica('fallada', context()); }
    };
  }
  const embolcalla = (nom, clau, esCorrecte) => {
    if (typeof globalThis[nom] !== 'function') return;
    const orig = globalThis[nom];
    globalThis[nom] = function (...args) {
      try { if (esCorrecte(...args)) registrarMetrica(clau); } catch (e) {}
      return orig.apply(this, args);
    };
  };
  embolcalla('comprovarPregunta', 'preguntesLectura',
    (i, r) => typeof lecturaActualPreguntes !== 'undefined' && lecturaActualPreguntes[i] && r === lecturaActualPreguntes[i].correcta);
  embolcalla('comprovarQuizGramatica', 'quizGramatica',
    (i, j) => typeof lecturaContext !== 'undefined' && lecturaContext._gramatica &&
      lecturaContext._gramatica.mini_quiz[i] && j === lecturaContext._gramatica.mini_quiz[i].correcta);
  embolcalla('comprovarPreposicio', 'preposicions', (btn, op, correcta) => op === correcta);
  embolcalla('diguesLaFrase', 'parlaIntents', () => true);
  if (typeof compararParla === 'function') {
    const orig = compararParla;
    compararParla = function (...args) {
      const r = orig.apply(this, args);
      registrarMetrica('parlaResultat', { puntuacio: r.puntuacio });
      return r;
    };
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', () => { iniciarSessioMetriques(); renderMetriques(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') tancarSessioMetriques(); });
  }
  if (typeof window !== 'undefined' && window.addEventListener)
    window.addEventListener('beforeunload', tancarSessioMetriques);
  if (typeof setInterval === 'function') {
    const _lat = setInterval(tancarSessioMetriques, 30000);
    if (_lat && _lat.unref) _lat.unref();
  }
})();

// ---------- Producció lliure corregida per regles ----------
// Abast declarat: detecta errors freqüents i comprovables per regles
// (ser/estar/haver-hi, concordança bàsica, preposicions, accents coneguts,
// ordre de l'adjectiu de color, clítics, negació i perquè/però). No és
// correcció total ni conversa lliure: el que no sap comprovar, no ho jutja.
const _NOMS_GENERE = { casa:'f', ciutat:'f', escola:'f', oficina:'f', platja:'f', família:'f',
  feina:'f', música:'f', història:'f', ciència:'f', llum:'f', aigua:'f', porta:'f', taula:'f',
  cadira:'f', finestra:'f', muntanya:'f', illa:'f', nit:'f', tarda:'f', setmana:'f', idea:'f',
  pregunta:'f', resposta:'f', paraula:'f', frase:'f', relació:'f', emoció:'f',
  llibre:'m', problema:'m', tema:'m', dia:'m', parc:'m', mercat:'m', tren:'m', cotxe:'m',
  carrer:'m', pont:'m', mar:'m', sol:'m', temps:'m', treball:'m', projecte:'m', equip:'m',
  ordinador:'m', telèfon:'m', pis:'m', barri:'m', país:'m', idioma:'m', català:'m' };
const _ACCENTS_CONEGUTS = { catala:'català', perque:'perquè', pero:'però', dema:'demà',
  tambe:'també', mes:'més', musica:'música', historia:'història', familia:'família',
  ciencia:'ciència', telefon:'telèfon', pais:'país', relacio:'relació', emocio:'emoció',
  aixo:'això', allo:'allò', que:'què', on:'on', com:'com' };
const _ADJ = { petit:['petit','petita','petits','petites'], gran:['gran','gran','grans','grans'],
  nou:['nou','nova','nous','noves'], bo:['bo','bona','bons','bones'],
  interessant:['interessant','interessant','interessants','interessants'],
  important:['important','important','importants','importants'] };
function corregirProduccio(frase, nivell) {
  const errors = [], encerts = [];
  const original = String(frase || '').trim();
  const text = ' ' + original.toLowerCase().replace(/[.!?¡¿,;:"]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const paraules = text.trim().split(/\s+/).filter(Boolean);
  // Plantilla v1.17: taules lèxiques des del paquet de idioma, fallback idèntic.
  const nomsGenere = _pv('morfologia.produccio.nomsGenere', _NOMS_GENERE);
  const accentsConeguts = _pv('morfologia.produccio.accentsConeguts', _ACCENTS_CONEGUTS);
  const adjectius = _pv('morfologia.produccio.adjectius', _ADJ);
  const err = (tipus, trobat, suggeriment, explicacio) =>
    errors.push({ tipus, trobat, suggeriment, explicacio });
  const te = re => re.test(text);

  if (paraules.length < 3) err('estructura', original, 'frase completa',
    'Escriu una frase sencera: subjecte (o verb) + verb + complement.');
  // perquè / però i estructura idea + motiu
  if (te(/ perque /)) err('accent', 'perque', 'perquè', '«Perquè» porta accent obert: introdueix el motiu.');
  if (te(/ pero /)) err('accent', 'pero', 'però', '«Però» porta accent obert: marca contrast.');
  if (te(/ perquè /)) encerts.push('Motiu amb «perquè» ben introduït.');
  else if (!te(/ perque /)) err('estructura', '(sense perquè)', '… perquè …',
    'La consigna demana idea + «perquè» + motiu.');
  if (te(/ però /)) encerts.push('Contrast amb «però» ben marcat.');
  // ser / estar / haver-hi freqüents
  const serEstar = [
    [/ (jo )?estic de [a-zà-ÿ]+ /, 'estic de…', 'sóc de…', 'L’origen va amb ser: «sóc de Girona».'],
    [/ (ell|ella) és (cansat|cansada|content|contenta|trist|trista|malalt|malalta) /, 'és + estat', 'està + estat', 'Els estats temporals van amb estar: «està cansada».'],
    [/ (ell|ella|jo|tu) (és|estic|estàs) a (casa|l'escola|l'oficina|la platja|el parc) /, 'és a…', 'està a…', 'La localització va amb estar: «està a casa».'],
    [/ hi han /, 'hi han', 'hi ha', '«Hi ha» és invariable: «hi ha molts llibres».'],
    [/ (és|son|són) (molts|moltes|pocs|poques) [a-zà-ÿ]+ /, 'és molts…', 'hi ha molts…', 'Per dir que una cosa existeix: «hi ha».'],
    [/ jo és /, 'jo és', 'jo sóc', 'Amb jo, ser és «sóc».'],
    [/ tu sóc /, 'tu sóc', 'tu ets', 'Amb tu, ser és «ets».'],
    [/ (ell|ella) sóc /, 'ell sóc', 'ell és', 'Amb ell/ella, ser és «és».'],
    [/ jo té /, 'jo té', 'jo tinc', 'Amb jo, tenir és «tinc».'],
    [/ (ell|ella) tinc /, 'ell tinc', 'ell té', 'Amb ell/ella, tenir és «té».'],
    [/ jo va /, 'jo va', 'jo vaig', 'Amb jo, anar és «vaig».']];
  for (const [re, trobat, sug, exp] of serEstar) if (te(re)) err('ser-estar', trobat, sug, exp);
  if (te(/ (sóc|és|som) de /) && !errors.some(e => e.tipus === 'ser-estar'))
    encerts.push('Origen amb ser ben dit.');
  if (te(/ hi ha /)) encerts.push('«Hi ha» ben fet servir.');
  // concordança article + nom i nom + adjectiu
  for (let i = 0; i < paraules.length - 1; i++) {
    const [a, b] = [paraules[i], paraules[i + 1]];
    const genere = nomsGenere[b];
    if (genere) {
      const artM = ['el', 'un', 'aquest', 'aquell'].includes(a);
      const artF = ['la', 'una', 'aquesta', 'aquella'].includes(a);
      if ((genere === 'f' && artM) || (genere === 'm' && artF))
        err('concordança', a + ' ' + b, (genere === 'f' ? 'la' : 'el') + ' ' + b,
          `«${b}» és ${genere === 'f' ? 'femení' : 'masculí'}: l’article hi ha de concordar.`);
      else if (artM || artF) encerts.push(`Article i nom concorden: «${a} ${b}».`);
    }
    const genereA = nomsGenere[a];
    if (genereA) for (const formes of Object.values(adjectius)) {
      const idx = formes.indexOf(b);
      if (idx >= 0) {
        const esperat = formes[genereA === 'f' ? 1 : 0];
        if (b !== esperat) err('concordança', a + ' ' + b, a + ' ' + esperat,
          `L’adjectiu concorda amb «${a}» (${genereA === 'f' ? 'femení' : 'masculí'}).`);
        else encerts.push(`Adjectiu ben concordat: «${a} ${b}».`);
      }
    }
  }
  // preposicions a/en/per/per a i contraccions
  const preps = [
    [/ (vaig|vas|va|anem|aneu|van|visc|vius|viu|vivim|treballo|treballes|treballa) en (barcelona|girona|madrid|casa|l'escola|l'oficina|la ciutat|el parc) /,
      'en + lloc', 'a + lloc', 'El lloc on ets o on vas va amb a: «visc a Girona», «vaig a casa».'],
    [/ per a (aprendre|treballar|viatjar|estudiar|cuinar|arribar|comprar) /,
      'per a + infinitiu', 'per + infinitiu', 'La finalitat amb infinitiu va amb per: «per aprendre».'],
    [/ gràcies per a /, 'gràcies per a', 'gràcies per', '«Gràcies per» + nom o infinitiu.'],
    [/ a el /, 'a el', 'al', 'A + el es contrau: «al parc».'],
    [/ de el /, 'de el', 'del', 'De + el es contrau: «del parc».'],
    [/ per el /, 'per el', 'pel', 'Per + el es contrau: «pel carrer».'],
    [/ penso (a|amb) /, 'penso a/amb', 'penso en', 'Pensar regeix en: «penso en el projecte».']];
  for (const [re, trobat, sug, exp] of preps) if (te(re)) err('preposició', trobat, sug, exp);
  if (te(/ (al|del|pel) /)) encerts.push('Contracció ben feta (al/del/pel).');
  // accents de paraules conegudes del vocabulari
  for (const p of paraules) {
    const net = p.replace(/^l'|^d'|^m'|^t'|^s'|^n'/, '');
    if (accentsConeguts[net] && accentsConeguts[net] !== net && net !== 'que')
      err('accent', net, accentsConeguts[net], `«${accentsConeguts[net]}» porta accent escrit.`);
  }
  // ordre: adjectiu de color/nacionalitat davant del nom
  const colors = ['vermell', 'vermella', 'blau', 'blava', 'verd', 'verda', 'groc', 'groga', 'negre', 'negra', 'blanc', 'blanca'];
  for (let i = 0; i < paraules.length - 1; i++)
    if (colors.includes(paraules[i]) && nomsGenere[paraules[i + 1]])
      err('ordre', paraules[i] + ' ' + paraules[i + 1], paraules[i + 1] + ' ' + paraules[i],
        'L’adjectiu de color va darrere del nom: «cotxe vermell».');
  // clítics freqüents
  const cliticsFallback = [
    [/ (ell|ella) me (dona|diu|mira|ajuda) /, 'me', 'em', 'El pronom feble és «em»: «ell em dona».'],
    [/ jo te (veig|dic|dono|ajudo) /, 'te', 'et', 'El pronom feble és «et»: «jo et veig».'],
    [/ nosaltres se (quedem|lleventem|llevem) /, 'se', 'ens', 'Amb nosaltres: «ens quedem».'],
    [/ (veure|fer|dir|comprar) ho /, 'infinitiu + ho', 'infinitiu-ho', 'El clític s’enganxa amb guionet: «veure-ho».']];
  const reglesClitics = _pv('morfologia.produccio.clitics.regles', null);
  const clitics = reglesClitics
    ? reglesClitics.map(r => [new RegExp(r.patro), r.trobat, r.suggeriment, r.explicacio])
    : cliticsFallback;
  for (const [re, trobat, sug, exp] of clitics) if (te(re)) err('clític', trobat, sug, exp);
  if (te(/ (em|et|ens|us|li|ho) [a-zà-ÿ]+ /)) encerts.push('Pronom feble ben col·locat davant del verb.');
  // negació
  if (te(/ (vull|puc|estic|sóc) no /)) err('negació', 'verb + no', 'no + verb',
    'La negació va davant del verb: «no vull».');
  if (te(/ no [a-zà-ÿ]+ /)) encerts.push('Negació amb «no» davant del verb.');

  const vistos = new Set();
  const errorsUnics = errors.filter(e => { const k = e.tipus + e.trobat;
    if (vistos.has(k)) return false; vistos.add(k); return true; });
  return { correcta: errorsUnics.length === 0, errors: errorsUnics,
    encerts: [...new Set(encerts)].slice(0, 4),
    puntuacio: Math.max(0, 100 - errorsUnics.length * 20),
    abast: 'Correcció per regles: ser/estar/haver-hi, concordança bàsica, preposicions, accents coneguts, ordre de l’adjectiu, clítics, negació i perquè/però. No jutja el que no sap comprovar.' };
}
function consignaProduccio(nivell) {
  const n = nivell || (typeof estat !== 'undefined' ? estat.progres.nivellActualMapa : 1) || 1;
  const tema = typeof getNomTemaActual === 'function' ? getNomTemaActual() : '';
  const bloc = n <= 33 ? 'A1' : n <= 66 ? 'A2' : 'B1';
  const guia = bloc === 'A1' ? 'present, ser/estar i un motiu senzill'
    : bloc === 'A2' ? 'un passat o un pla, amb perquè o però'
    : 'condicional o subjuntiu si pots, amb perquè i un contrast amb però';
  return `Consigna ${bloc} · nivell ${n}${tema ? ' · ' + tema : ''}: escriu la teva frase (${guia}).`;
}
// Substitueix la comprovació guiada anterior per la correcció per regles.
function comprovarProduccio() {
  const inp = document.getElementById('prod-frase'), res = document.getElementById('prod-res');
  if (!inp || !res) return;
  const frase = inp.value.trim();
  const nivell = typeof estat !== 'undefined' ? estat.progres.nivellActualMapa : 1;
  const r = corregirProduccio(frase, nivell);
  registrarMetrica('produccioIntents');
  if (r.correcta) registrarMetrica('produccioCorrectes');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  res.innerHTML = `<div role="status" aria-live="polite" style="text-align:left;line-height:1.6;">
    <p><b>${r.correcta ? '✅ ' + t('produccio_be') : '✍️ ' + t('produccio_revisa')} · ${r.puntuacio}/100</b></p>
    ${r.encerts.map(e => `<p style="color:#4CAF50;">✅ ${esc(e)}</p>`).join('')}
    ${r.errors.map(e => `<p style="color:#f59e0b;">⚠️ <b>${esc(e.trobat)}</b> → <b>${esc(e.suggeriment)}</b><br><span style="color:#aaa;">${esc(e.explicacio)}</span></p>`).join('')}
    <p style="color:#aaa;font-size:12px;">${esc(r.abast)}</p></div>`;
}

// ---------- Veu neuronal enchufable ----------
// Avaluació v1.15: Piper ca_ES-upc_ona-medium = 63,2 MB i upc_pau-x_low =
// 28,1 MB (ONNX), llicència CC BY-SA 3.0 ES del corpus UPC, més runtime
// ONNX/WASM i fonemitzador. No cap raonablement en una PWA lleugera sense
// trencar pes, càrrega i llicència (share-alike + atribució). Queda la
// interfície: un estudi registra un proveïdor i Escoltar l'usa; si no n'hi
// ha o falla, cau a la veu del dispositiu (ca-ES, ritme 0,87) com fins ara.
let _proveidorVeuNeuronal = null;
function registrarVeuNeuronalParlem(proveidor) {
  if (!proveidor || typeof proveidor.sintetitzar !== 'function')
    throw new Error('Proveïdor de veu neuronal: cal sintetitzar(text, opcions)');
  _proveidorVeuNeuronal = proveidor;
  return true;
}
if (typeof window !== 'undefined') window.registrarVeuNeuronalParlem = registrarVeuNeuronalParlem;
if (typeof _parlarAra === 'function') {
  const _parlarAmbVeuDispositiu = _parlarAra;
  _parlarAra = function (txt) {
    const cfg = (typeof CONFIG_IDIOMA !== 'undefined' && CONFIG_IDIOMA.veuNeuronal) || {};
    if (!_proveidorVeuNeuronal || cfg.activa === false) { _parlarAmbVeuDispositiu(txt); return; }
    try {
      const resultat = _proveidorVeuNeuronal.sintetitzar(txt, {
        lang: CONFIG_IDIOMA.localeVeu || 'ca-ES',
        rate: CONFIG_IDIOMA.ritmeVeu || 0.87, pitch: CONFIG_IDIOMA.toVeu || 1.05 });
      Promise.resolve(resultat).then(audio => {
        const url = typeof audio === 'string' ? audio
          : (audio && typeof URL !== 'undefined' ? URL.createObjectURL(audio) : null);
        if (!url) throw new Error('sense àudio');
        return new Audio(url).play();
      }).catch(() => _parlarAmbVeuDispositiu(txt));
    } catch (e) { _parlarAmbVeuDispositiu(txt); }
  };
}
