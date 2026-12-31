# Parlem — Aprèn català amb emojis

App educativa (PWA) per aprendre català construint frases, no traduint-les.
Ruta A1 → B1 de entrada: 100 nivells i 100 temes, 25 frases per nivell,
mini-joc de 5 fases (Veure, Tapar, Construir, Escoltar, Ordenar), 50 lectures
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
  `categories_emoji.json`, `biblioteca_emoji.json`, `botiga_emoji.json`.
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

Versió única de l'app: **1.11**. Ha de coincidir en tres llocs:

1. `index.html`: `main.js?v=1.11`
2. `main.js`: `PARLEM_VERSION='1.11'`
3. `sw.js`: `CACHE_NAME='parlem-v1.11'` (i `version` al `manifest.json`)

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
