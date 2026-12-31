# Plantilla Parlem — guía de idioma nuevo y documentación comercial (v1.17)

La plantilla es el sistema que produce apps de idiomas tipo Parlem: ruta
A1→B1 de 100 niveles, 25 frases por nivel con fórmula 8 marco + 8 huecos +
5 contraste + 4 repaso, 22 mundos rotando 8 por nivel, mini-joc de 5 fases
con emojis exactos (techo 7), lecturas/vocabulario/gramática, biblioteca
coleccionable, voz del dispositivo, pronunciación corregida por
reconocimiento, producción escrita corregida por reglas, repetición
espaciada que gobierna el plan y métricas locales exportables. Sin backend.

Parlem v1.17 no cambia como app respecto a v1.16: la simulación de las
2.500 frases es idéntica (hash en los tests), con el paquete de idioma
cargado y con el fallback. Lo que cambia es la plantilla.

## Qué incluye la plantilla (v1.17)

- **Motor genérico** en `js/01..11`, cargado en orden sin build: estado,
  datos/navegación, mapa/misiones/biblioteca, motor de frases, mini-joc/voz,
  motor/plan con gramática generada por bloque, lectura/gramática/botiga,
  accesibilidad, reconocimiento de voz, métricas/producción y plantilla
  (paquete de idioma + glosas).
- **Configuración por idioma** en `data/idioma.json`: código, idioma puente,
  marca/subtítulo, locale y ritmo de voz, caché, prefijo de claves,
  progresión/peaje, mundos, supervivencia y testeo como configuración de
  entrega.
- **Paquete de idioma como datos** en `data/paquet_idioma.json`
  (esquema `parlem-paquet-idioma-v1`): personas, artículos/género/plural,
  conjugaciones que usa el motor (infinitivo, plural, imperfecto,
  condicional, subjuntivo con disparadores), flexión de emociones, tablas
  de producción (género, acentos, adjetivos, clíticos con posición),
  preparación fonética de voz, tolerancias fonéticas de reconocimiento y
  retirada de glosas. El motor lo lee en arranque (`js/11-plantilla.js`,
  `_pv(ruta, fallback)`); si la carga falla, usa tablas equivalentes
  embegudas. Los tests comprueban que paquete y fallback no derivan:
  misma simulación, misma voz preparada, mismo reconocimiento y misma
  producción con y sin paquete.
- **Esquema de datos v2** (`data/esquema-v2.json`): `glosa_pont`, `lema`,
  `genere`, `plural`, `clitics`, `posicio_clitics`, `disparador`,
  `contrast_pont`, `nota_fonetica` en marcos, objetos y biblioteca.
- **Motor de glosas puente** (`js/11-plantilla.js`): glosa por forma y por
  marco/frase (`glosa_pont`), con retirada gradual A1 siempre visible,
  A2 a toque y B1 oculta por defecto. Sin idioma puente no se muestra nada
  (caso Parlem: ninguna UI nueva). Muestra real español→inglés de los
  niveles 1-2 del estudio en `data/gloses_exemple_es_en.json`, probada en
  la suite; Parlem no la carga.
- **Textos de interfaz fuera del código** (`data/textos_ui.json`, `t()` /
  `data-i18n`) y diccionario emoji→palabra como datos.
- **Pipeline de contenido** en `tools/`:
  - `node tools/auditoria-idioma.js [--root carpeta] [--json]` audita
    cualquier idioma con los mismos criterios: simulación 100×25 con el
    motor real, hash de identidad, gramática generada por bloque (patrones
    del paquete si los declara), variedad, formas nuevas por bloque,
    peaje, rotación de mundos y supervivencia. Sale con error si hay
    frases rotas, duplicadas por nivel o techo de emojis superado.
  - `node tools/crear-idioma.js --codi es --pont en --marca Hablemos
    --sortida carpeta` genera el esqueleto de datos de un idioma nuevo
    (idioma, paquete, claves de textos UI, gloses y CHECKLIST) sin tocar
    el motor y sin sobrescribir carpetas con archivos.
- **Tests sin dependencias** (`tests/parlem-audit.test.js`): identidad de
  simulación, gramática por bloque, rotación/supervivencia, repetición
  espaciada, reconocimiento, métricas, producción, glosas y pipeline.

## Cómo crear un idioma nuevo, paso a paso

1. Generar el esqueleto con `tools/crear-idioma.js` y copiar la app
   (index, main, `js/01..11`, sw, manifest, iconos propios).
2. Rellenar `data/idioma.json`: marca, subtítulo, locale de voz y ritmo
   nivelado de oído, mundos (22) y mundo de supervivencia.
3. Rellenar `data/paquet_idioma.json`: personas, artículos/género/plural,
   conjugaciones del motor, disparadores de subjuntivo, clíticos y su
   posición, fonética de voz y tolerancias de reconocimiento. Sustituir
   también el fallback embegut en los módulos por las tablas del idioma
   nuevo (es la red de seguridad offline; los tests de identidad lo
   verifican).
4. Contenido: `temes.json` (100 temas, 8 mundos por nivel, supervivencia
   A1 3-33 y repaso A2), `minijoc_frases.json` (marcos verbo-objeto con
   `glosa_pont`, género, clíticos y disparador), `banco_lectura.json`,
   `tips.json`, biblioteca/categories/botiga y `diccionari_emoji.json`.
5. Glosas puente en cada frase/marco y diccionario de formas; la glosa
   traduce el sentido y ningún ejercicio se resuelve solo con ella.
6. Traducir `textos_ui.json` manteniendo las claves.
7. Pasar `node tests/parlem-audit.test.js` (adaptado) y
   `node tools/auditoria-idioma.js --root .`: 25 únicas por nivel, 0 rotas,
   techo 7 emojis, gramática generada por bloque y supervivencia exacta.
8. Nivelar la voz de oído con el propietario y probar en móvil real:
   Escoltar, Digues-la, producción y panel de métricas. Testeo libre
   encendido hasta la entrega; se apaga solo al cerrar.

## Qué cuesta un idioma nuevo en trabajo (estimación honesta)

El motor, el ciclo de lección, la repetición espaciada, el reconocimiento,
las métricas y los tests se reutilizan tal cual. El coste es lingüístico:

- Espina de 100 temas y mundos: diseño, no traducción mecánica.
- Marcos verbo-objeto, objetos con género/plural/clíticos y motivos:
  el grueso del trabajo; cada marco debe sonar nativo.
- Paquete de idioma: conjugaciones, disparadores, fonética y tolerancias.
- Lecturas (50), tips, biblioteca y diccionario emoji.
- Glosas puente de frases/marcos/biblioteca si hay idioma puente
  (coste extra frente a Parlem, continuo: cada frase nueva nace con glosa).
- Voz nivelada de oído y prueba en móvil real.

Orden de magnitud: semanas de trabajo lingüístico concentrado por idioma,
no meses de ingeniería. La prueba de que la plantilla funciona de verdad
será la segunda app (español para angloparlantes, estudio y espina ya
escritos): hasta que no exista, la reutilización está probada por tests e
identidad, no por un segundo producto publicado.

## Qué queda en código y por qué

- Las **reglas** (no las tablas): orden de slots gramaticales por bloque,
  fórmula 8+8+5+4, alineación del comparador de voz, estructura de la
  corrección por reglas y renders. Son el sistema pedagógico común.
- El **fallback embegut** de las tablas del paquete: red de seguridad para
  primer arranque sin caché. Es la misma tabla; los tests fallan si deriva.
- Textos dinámicos secundarios dentro de algunos renders y reglas regex
  de producción (ser/estar, preposiciones) que aún no son datos: en un
  idioma nuevo se reescriben esas reglas concretas, no el motor.
- La morfología que el motor no genera (presente completo por persona en
  plantillas) vive en los datos de frases/marcos de cada idioma.

## Qué queda para un estudio

Cuentas y sincronización, métricas con usuarios reales y validación
pedagógica, voz neuronal consistente entre teléfonos (interfaz enchufable
ya documentada), corrección de conversación libre, prueba con lector de
pantalla real, captación y empaquetado para tiendas. La plantilla entrega
producto y sistema; la evidencia y la escala son capa de estudio.

## Nota de plantilla estimada (mismos criterios)

- Pedagogía 8,5 · motor 8,5 · datos 8,5 · configuración 9 · producto 6,5 ·
  QA 9 · comercial 8 → **plantilla 9,0/10** (v1.16: 7,8).
- Para el 10 faltaría: segunda app publicada con la plantilla, cuentas y
  métricas comunes, voz neuronal por idioma, validación pedagógica
  documentada y usuarios reales. Eso ya es empresa, no archivos.
