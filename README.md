# Parlem — Aprèn català amb emojis

App educativa (PWA) per aprendre català construint frases, no traduint-les.
Ruta A1 → B1 de entrada: 100 nivells i 100 temes, 25 frases per nivell,
mini-joc de 5 fases (Veure, Tapar, Construir, Escoltar, Ordenar), 22 mons
que roten 8 per nivell (el 22, Emocions i relacions), 50 lectures
amb vocabulari i gramàtica, 241 tips i biblioteca col·leccionable d'emojis.
Sense registre, sense anuncis i sense backend: el progrés es guarda al dispositiu.

Nivell honest: A2 sòlid / B1 d'entrada. Ensenya a reconèixer i construir frases;
no és un examen oficial, no certifica i no corregeix conversa lliure.

## Estructura

- `index.html` — estructura, estils i secció Producte.
- `main.js` — tota la lògica (mapa de seccions a la capçalera del fitxer).
  Un sol fitxer a propòsit: no partir-lo en mòduls sense tests que ho cobreixin.
- `sw.js` — service worker de la PWA (cache versionada, instal·lació resilient).
- `manifest.json` i icones PNG a l'arrel.
- `data/` — contingut en JSON reutilitzable, separat del codi:
  `temes.json`, `minijoc_frases.json`, `banco_lectura.json`, `tips.json`,
  `categories_emoji.json`, `biblioteca_emoji.json`, `botiga_emoji.json`,
  `idioma.json` (configuració per idioma: codi, veu/ritme, marca, cache,
  prefix de claus, progressió/peaje i testeo com a configuració d'entrega),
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

Versió única de l'app: **1.13** (font: `data/idioma.json`). Ha de coincidir en:

1. `index.html`: `main.js?v=1.13`
2. `main.js`: `PARLEM_VERSION='1.13'`
3. `sw.js`: `CACHE_NAME='parlem-v1.13'` (i `version` al `manifest.json`,
   `package.json` 1.13.0 i `versio` a `data/idioma.json`; els tests fallen si divergeixen)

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
veu catalana. No és veu neuronal i no hi ha reconeixement de veu.

## Llicència

Copyright del propietari, tots els drets reservats (veure `LICENSE`).
Que el codi sigui visible no dona permís per copiar-lo, vendre'l ni fer-ne
versions. Per a llicència o compra, contacta amb el propietari.

## Plantilla per a altres idiomes (v1.13)

- Configuració per idioma a `data/idioma.json`; `main.js` la llegeix en
  arrencar amb valors per defecte equivalents si falla la càrrega (offline).
- Esquema de dades v2 a `data/esquema-v2.json`, validat als tests. Els camps
  v2 són opcionals i no trenquen els v1; la mostra migrada viu a
  `objectes_v2_mostra` de cada marc i `glosa_pont` a biblioteca/plantilles.
- Diccionari emoji com a dades (`data/diccionari_emoji.json`). Els marcos
  verbo-objecte ja eren dades (`marcs_compatibles`). Queda en codi la
  morfologia catalana (conjugacions, fonètica de veu): és específica de
  l'idioma i cada app nova l'ha de substituir, no traduir.
- Repàs de fallades +1/+3/+7 nivells (`cat_repas_fallades`), visible a
  Missions quan hi ha deguts.
- Font única: els JSON vius són els de `data/`; les còpies planes de l'arrel
  són només per copiar/reemplaçar i han de ser idèntiques (check als tests
  de lliurament, no a la repo).

## Checklist accessibilitat i privadesa de plantilla

- [ ] Zoom lliure (sense `user-scalable=no`), focus visible, `aria-label`
      en navegació i controls, rols en elements clicables generats,
      `prefers-reduced-motion` respectat.
- [ ] Prova amb lector de pantalla real abans de vendre a institucions
      (pendent: no feta encara).
- [ ] Sense compte, backend ni analítica; progrés només al dispositiu.
- [ ] Política de privadesa breu visible a Producte i aquí sota.
- [ ] Escapar sempre el nom del jugador i qualsevol text d'usuari a
      `innerHTML`.

## Privadesa

Sense registre, sense anuncis, sense backend i sense analítica. El progrés,
el nom opcional, les compres de packs i les fallades es guarden només en
aquest dispositiu (`localStorage`, prefix `cat_`). Esborrar les dades del
navegador esborra el progrés. La veu és la del dispositiu; no s'envia àudio
a cap servidor.
