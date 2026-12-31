# Parlem — Aprèn català amb emojis

App educativa (PWA) per aprendre català construint frases, no traduint-les.
Ruta A1 → B1 de entrada: 100 nivells i 100 temes, 25 frases per nivell,
mini-joc de 5 fases (Veure, Tapar, Construir, Escoltar, Ordenar), 22 mons
que roten 8 per nivell (el 22, Emocions i relacions), 50 lectures
amb vocabulari i gramàtica, 241 tips i biblioteca col·leccionable d'emojis.
Sense registre, sense anuncis i sense backend: el progrés es guarda al dispositiu.

Nivell honest: A2 sòlid / B1 d'entrada. Ensenya a reconèixer i construir frases;
no és un examen oficial, no certifica i no corregeix conversa lliure;
la Producció corregeix per regles els errors freqüents declarats (v1.15).

## Estructura

- `index.html` — estructura, estils i secció Producte.
- `main.js` — bootstrap; la lògica viu a `js/01..10` (estat/config,
  dades/navegació, mapa/missions/biblioteca, motor de frases, mini-joc/veu,
  motor/pla, lectura/gramàtica/botiga, accessibilitat, reconeixement de veu,
  mètriques locals/producció per regles/veu enchufable),
  carregats en ordre des d'`index.html` sense build i amb àmbit global
  (els `onclick` inline segueixen funcionant).
- `sw.js` — service worker de la PWA (cache versionada, instal·lació resilient).
- `manifest.json` i icones PNG a l'arrel.
- `data/` — contingut en JSON reutilitzable, separat del codi:
  `temes.json`, `minijoc_frases.json`, `banco_lectura.json`, `tips.json`,
  `categories_emoji.json`, `biblioteca_emoji.json`, `botiga_emoji.json`,
  `idioma.json` (configuració per idioma: codi, veu/ritme, marca, cache,
  prefix de claus, progressió/peaje i testeo com a configuració d'entrega),
  `textos_ui.json` (textos d'interfície fora del codi, aplicats amb `t()`/`data-i18n`),
  `diccionari_emoji.json` (paraula→emoji com a dades, amb marques
  gramaticals no/però/si/quan/ahir/abans) i `esquema-v2.json` (contracte de
  dades v2: glosa_pont, lema/gènere/plural, clítics i posició, disparador,
  contrast_pont, nota_fonetica).
  El motor de frases es pot reutilitzar per a altres idiomes canviant els JSON.
- `tests/parlem-audit.test.js` — auditoria executable amb Node, sense dependències.
- `LICENSE` — tots els drets reservats. Veure la secció Llicència.

## Com provar

Cal servir la carpeta per HTTP (els JSON es carreguen amb `fetch`):

```sh
python3 -m http.server 8000
# obre http://localhost:8000
```

Tests (Node, sense instal·lar res):

```sh
npm test
# o directament:
node tests/parlem-audit.test.js
```

Els tests comproven: JSON vàlids, 100 nivells amb 25 frases simulades amb el
motor real sense frases trencades ni duplicades dins del nivell, sostre de
7 emojis, versionat coherent, mode testeo, lectures amb 3 preguntes i
vocabulari preservat, gramàtica generada per bloc
(negació/però a A1, passats i si/quan a A2, condicional/subjuntiu a B1)
i peaje d'avanç suau (25→47 encerts).

## Versionat i cache

Versió única de l'app: **1.16** (font: `data/idioma.json`). Ha de coincidir en:

1. `index.html`: `main.js?v=1.16`
2. `main.js`: `PARLEM_VERSION='1.16'`
3. `sw.js`: `CACHE_NAME='parlem-v1.16'` (i `version` al `manifest.json`,
   `package.json` 1.16.0 i `versio` a `data/idioma.json`; els tests fallen si divergeixen)

En cada entrega puja la versió als tres llocs alhora i recarrega dues vegades
a la PWA instal·lada per veure l'últim. Els sufixos V48/V49/V53 en noms interns
de `main.js` són història del motor, no versions de l'app.

## Mode testeo

`TESTEO_LIBRE=true` a `main.js` està encès a propòsit per a prova interna:
energia infinita i nivells i packs oberts. No és l'estat de llançament;
s'apaga només quan el propietari digui tancar-lo, en la versió d'entrega.

## Veu

Escoltar usa la veu del dispositiu forçada a català (`ca-ES`), ritme 0,87 i
to 1,05, amb preparació fonètica només per a la veu si el dispositiu no té
veu catalana. No és veu neuronal. «Digues-la» (fase Escoltar i Producció)
usa el reconeixement de veu del navegador (`SpeechRecognition`/
`webkitSpeechRecognition`, ca-ES) sense servidor ni comptes: demana fins a
5 alternatives, puntua la que millor encaixa amb la frase i compara amb
tolerància fonètica catalana (al/el, amb/en, b/v, g/j suaus, ll/y, ç/s,
h muda i paraules llargues deformades o partides pel reconeixedor), amb
crèdit parcial «s'hi assembla» en lloc d'error sencer. No guarda àudio.
Si el dispositiu no el suporta, avisa i es segueix com fins ara.

## Llicència

Copyright del propietari, tots els drets reservats (veure `LICENSE`).
Que el codi sigui visible no dona permís per copiar-lo, vendre'l ni fer-ne
versions. Per a llicència o compra, contacta amb el propietari.

## Novetats v1.16: reconeixement de veu

- **Alternatives**: «Digues-la» demana `maxAlternatives=5` i tria la
  transcripció que millor encaixa amb la frase objectiu; la triada és la
  que es mostra com a «S'ha entès» i la que registra mètriques, una sola
  vegada.
- **Tolerància fonètica**: parelles curtes confoses pel reconeixedor
  (al/el, amb/en, a/la), b/v, g/j suaus, ll/y, ç/s, h muda, accents segons
  bloc i similitud fonètica en paraules llargues, incloses les partides en
  2-3 trossos, compten com a ⚠️ «s'hi assembla» amb crèdit parcial
  ponderat a la puntuació /100. Una paraula totalment diferent segueix
  sent ❌.
- Cas real de prova: «Al parc fas exercici» entès com «el parc fas és el
  sexy» passa de 50/100 a 77/100 (al/el parcial i «exercici» reconeguda
  com a semblant a «és el sexy», sense donar-la per bona del tot).

## Novetats v1.15 sense estudi

- **Mètriques locals** (`js/10`, clau `cat_metriques_v1`): sessions, temps,
  dies actius, encerts/fallades per fase i estructura, nivells vistos, ratxa
  màxima, repàs espaiat, producció i pronunciació. Panell discret a Missions
  amb exportació JSON/CSV i esborrat. Sense compte ni servidor: res surt del
  dispositiu llevat que l'usuari exporti. Evidència llesta per a un estudi.
- **Producció lliure corregida per regles**: consigna per nivell/tema i
  correcció declarada de ser/estar/haver-hi, concordança bàsica,
  preposicions a/en/per/per a i contraccions, accents coneguts, ordre de
  l'adjectiu de color, clítics, negació i perquè/però, amb què està bé,
  què corregir i per què. No és correcció total ni conversa lliure.
- **Veu neuronal avaluada, no inclosa**: Piper `ca_ES-upc_ona-medium` són
  63,2 MB ONNX i `upc_pau-x_low` 28,1 MB, més runtime ONNX/WASM i
  fonemitzador, amb llicència CC BY-SA 3.0 ES del corpus UPC (atribució i
  share-alike). No cap raonablement en la PWA lleugera sense trencar pes,
  càrrega i llicència. Queda la interfície enchufable
  `registrarVeuNeuronalParlem({sintetitzar(text,{lang,rate,pitch})})`
  (config a `data/idioma.json` → `veuNeuronal`); sense proveïdor o si falla,
  cau a la veu del dispositiu ca-ES 0,87 com fins ara.

## Plantilla per a altres idiomes (v1.16)

- Configuració per idioma a `data/idioma.json`; `main.js` la llegeix en
  arrencar amb valors per defecte equivalents si falla la càrrega (offline).
- Esquema de dades v2 a `data/esquema-v2.json`, validat als tests. Els camps
  v2 són opcionals i no trenquen els v1; la mostra migrada viu a
  `objectes_v2_mostra` de cada marc i `glosa_pont` a biblioteca/plantilles.
- Diccionari emoji com a dades (`data/diccionari_emoji.json`). Els marcos
  verbo-objecte ja eren dades (`marcs_compatibles`). Queda en codi la
  morfologia catalana (conjugacions, fonètica de veu): és específica de
  l'idioma i cada app nova l'ha de substituir, no traduir.
- Repetició espaiada que governa el pla: les fallades (+1/+3/+7 nivells)
  prioritzen els slots de repàs del pla de frases (màxim 2 per nivell),
  surten de la cua en encertar i Missions mostra deguts i proper repàs.
- Font única: els JSON vius són els de `data/`; les còpies planes de l'arrel
  són només per copiar/reemplaçar i han de ser idèntiques (check als tests
  de lliurament, no a la repo).

## Checklist accessibilitat i privadesa de plantilla

- [ ] Zoom lliure (sense `user-scalable=no`), focus visible, `aria-label`
      en navegació i controls, rols en elements clicables generats,
      `prefers-reduced-motion` respectat.
- [x] Auditoria automàtica v1.15: zoom lliure, etiquetes i rols en HTML i
      dinàmic, focus visible, `aria-current`/`aria-pressed`/`aria-valuenow`,
      objectius tàctils ≥44 px (navegació 48 px), contrast del text
      principal ≥7:1 i secundari #aaa sobre fosc 7,18:1 (el #666 de 3,16:1
      s'ha pujat a #aaa), `prefers-reduced-motion` respectat.
- [ ] Prova amb lector de pantalla real abans de vendre a institucions
      (pendent: no feta encara).

### Checklist lector de pantalla (prova real pendent)

1. TalkBack (Android) i VoiceOver (iOS): benvinguda, intro i saltar.
2. Navegació inferior: nom, estat actual i ordre de lectura.
3. Mapa: nivell, bloqueig i guia de cada targeta.
4. Mini-joc 5 fases: frase, emojis amb nom, triats, instrucció i feedback
   anunciat (`aria-live`), botons Escoltar i Digues-la amb estat.
5. Lectura/Gramàtica/Producció: preguntes, opcions, camp de frase i
   correcció anunciada.
6. Missions i panell de mètriques: xifres, exportar i esborrar.
7. Biblioteca/Botiga: cercador etiquetat, bloquejats com a «???» sense
   revelar el nom, preus i compra.
8. Zoom 200 % sense pèrdua de contingut i focus sempre visible.
- [ ] Sense compte, backend ni analítica; progrés només al dispositiu.
- [ ] Política de privadesa breu visible a Producte i aquí sota.
- [ ] Escapar sempre el nom del jugador i qualsevol text d'usuari a
      `innerHTML`.

## Privadesa

Sense registre, sense anuncis, sense backend i sense analítica externa. El
progrés, el nom opcional, les compres, les fallades i les mètriques locals
es guarden només en aquest dispositiu (`localStorage`, prefix `cat_`); les
mètriques només surten si l'usuari les exporta des de Missions. Esborrar les dades del
navegador esborra el progrés. La veu és la del dispositiu; no s'envia àudio
a cap servidor.
