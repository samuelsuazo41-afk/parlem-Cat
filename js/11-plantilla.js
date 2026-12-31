// js/11-plantilla.js - Parlem 1.17 · mòdul 11/11 (ordre de càrrega a index.html)
// Plantilla: paquet de idioma com a dades + motor de gloses pont.
// Parlem com a app no canvia: el paquet (data/paquet_idioma.json) porta les
// mateixes taules que el fallback embegut als mòduls; si la càrrega falla o
// encara no ha arribat, el motor fa servir el fallback equivalent. La
// identitat de les 2.500 frases contra v1.17 la comproven els tests.
// Sense idioma pont (idiomaPont=null, cas Parlem) el motor de gloses no
// mostra res: cap UI nova, cap text nou a la pantalla.
let PAQUET_IDIOMA = null;
function _setPaquetIdioma(p) {
  if (p === null) PAQUET_IDIOMA = null; // tests/tools: tornar al fallback
  else if (p && typeof p === 'object' && p.esquema === 'parlem-paquet-idioma-v1') PAQUET_IDIOMA = p;
  return PAQUET_IDIOMA;
}
// Llegeix una ruta del paquet ('morfologia.subjuntiu.taula'); si no hi és,
// torna el fallback equivalent que passa el mòdul que crida.
function _paquetValor(ruta, fallback) {
  let node = PAQUET_IDIOMA;
  if (!node) return fallback;
  for (const part of String(ruta).split('.')) {
    if (!node || typeof node !== 'object' || !(part in node)) return fallback;
    node = node[part];
  }
  return node === undefined || node === null ? fallback : node;
}
// Aplica substitucions fonètiques del paquet: [[patró, flags, reemplaç], ...]
// en ordre. Si el paquet no en porta, torna null i el mòdul fa el seu camí.
function _aplicarSubstitucions(text, substitucions) {
  if (!Array.isArray(substitucions) || !substitucions.length) return null;
  let out = String(text);
  for (const [patro, flags, reemplaç] of substitucions) {
    out = out.replace(new RegExp(patro, flags || 'g'), reemplaç);
  }
  return out;
}

// ---------- Motor de gloses pont (idioma meta -> idioma pont) ----------
// Retirada gradual de l'andamiaje, mateixa lògica que les etiquetes
// d'Escoltar: A1 glosa sempre visible, A2 visible només a toc, B1 oculta
// per defecte (visible si l'usuari la demana). La glosa tradueix el sentit,
// no paraula per paraula, i cap exercici es resol només amb la glosa.
function _modeGlosa(nivell) {
  const retirada = _paquetValor('gloses.retirada', { a1: 'sempre', a2: 'toc', b1: 'oculta' });
  if (nivell <= 33) return retirada.a1 || 'sempre';
  if (nivell <= 66) return retirada.a2 || 'toc';
  return retirada.b1 || 'oculta';
}
function _glosaVisible(nivell, opcions) {
  const op = opcions || {};
  const pont = op.idiomaPont !== undefined ? op.idiomaPont
    : (typeof CONFIG_IDIOMA !== 'undefined' ? CONFIG_IDIOMA.idiomaPont : null);
  if (!pont) return false; // sense idioma pont no es mostra res (Parlem)
  const mode = _modeGlosa(nivell);
  if (mode === 'sempre') return true;
  return !!op.demanada; // 'toc' i 'oculta': només si l'usuari la demana
}
// Glosa d'una forma des del diccionari de gloses del paquet/dades de l'idioma
// nou ({ forma: 'gloss', ... }); buida si no hi és, mai inventada.
function _glosaPerForma(forma, gloses) {
  if (!forma || !gloses) return '';
  return gloses[String(forma).toLowerCase()] || gloses[forma] || '';
}
// Glosa d'un marc o objecte v2: camp glosa_pont de l'esquema v2.
function _glosaPerMarc(marc) {
  return (marc && typeof marc.glosa_pont === 'string') ? marc.glosa_pont : '';
}
// Text de glosa a mostrar per a un element (frase/marc/objecte v2) en un
// nivell, o null si no toca mostrar-ne. És l'única porta d'entrada per a la
// UI d'una app amb idioma pont; Parlem no la crida i no hi veu res nou.
function _textGlosa(element, nivell, opcions) {
  if (!_glosaVisible(nivell, opcions)) return null;
  const glosa = _glosaPerMarc(element)
    || _glosaPerForma(element && (element.forma || element.lema || element.text), (opcions || {}).gloses);
  return glosa ? glosa : null;
}
