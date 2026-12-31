// js/01-estat-config.js - Parlem 1.17 · mòdul 1/11 (ordre de càrrega a index.html)
// main.js - Parlem 1.17 · Aprèn català amb emojis (PWA sense backend)
// Versió única: PARLEM_VERSION='1.17' = index main.js?v=1.17 = cache parlem-v1.17.
// Els sufixos V48/V49/V53 en noms interns són història del motor, no versions de l'app.
// TESTEO_LIBRE=true a propòsit (prova interna de Samuel): no apagar fins que ell ho digui.
// Veu: ca-ES del dispositiu, ritme 0,87, to 1,05. No canviar sense provar-ho d'oïda.
//
// MAPA DE MÒDULS v1.17 (js/01..11, carregats en ordre des d'index.html;
// main.js queda com a bootstrap. Mateix àmbit global: onclick inline intacte)
//  1. Estat, energia, monedes i UI general (actualitzarUI, guardarEstat)
//  2. Mapa de nivells i missions (renderMapa, renderMissio)
//  3. Biblioteca, avatar i botiga (renderDiccionari, mostrarGremiPersonatges, renderBotiga)
//  4. Motor de frases del mini-joc: marcs compatibles, mons que roten, solució
//     visual d'emojis en ordre de frase i supervivència Direccions i hores
//     (_planFraseNivell, _planMonsV53, _solucioVisualV53, _fraseSupervivenciaV53)
//  5. Mini-joc de 5 fases Veure/Tapar/Construir/Escoltar/Ordenar
//  6. Veu Escoltar (_veuCatalana, _prepararTextVeu, parlarFraseMinijoc)
//  7. Lectura, vocabulari i gramàtica (generarLectura, generarGramatica;
//     Contextual, Guia, Preposicions, Producció guiada; desbloqueig 3/3)
//  8. Tips, intro, navegació i accessibilitat (millorarAccessibilitat)
let deferredPrompt;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;});
const PARLEM_VERSION='1.17';const COST_LECTURA=30,COST_MINIJOC=5;let TESTEO_LIBRE=true;
// Configuració per idioma (font: data/idioma.json; valors per defecte = Parlem ca)
let CONFIG_IDIOMA={codi:'ca',localeVeu:'ca-ES',ritmeVeu:0.87,toVeu:1.05,prefixClaus:'cat_',testeoLliure:true,marca:'Parlem',subtitol:'Aprèn català amb emojis',cache:'parlem-v1.17'};
function aplicarConfigIdioma(c){if(!c||typeof c!=='object')return;CONFIG_IDIOMA={...CONFIG_IDIOMA,...c};if(typeof c.testeoLliure==='boolean')TESTEO_LIBRE=c.testeoLliure;try{document.documentElement.lang=c.codi||'ca';}catch(e){}}
// Plantilla v1.17: accés al paquet de idioma (js/11) amb fallback equivalent.
// Si el paquet encara no ha carregat, el fallback és la mateixa taula: Parlem no canvia.
function _pv(ruta,fallback){return (typeof _paquetValor==='function')?_paquetValor(ruta,fallback):fallback;}

// Textos d'interfície fora del codi: font data/textos_ui.json.
// Fallback compacte només per a navegació/botons crítics si la càrrega falla
// sense cache; la resta de claus cau al nom de la clau (mai bloqueja l'app).
let TEXTOS_UI={};
const TEXTOS_FALLBACK={nav_mapa:'Mapa',nav_missions:'Missions',nav_gremi:'Gremi',nav_lectura:'Lectura',nav_tips:'Tips',nav_producte:'Producte',nav_botiga:'Botiga',btn_escoltar:'🔊 Escoltar',btn_digues_la:'🎙️ Digues-la',btn_nova_frase:'🔄 Nova frase',btn_seguent_fase:'⏭ Següent fase',btn_desfer:'↩ Desfer',carregant:'Carregant...'};
function t(clau){return TEXTOS_UI[clau]||TEXTOS_FALLBACK[clau]||clau;}
function tf(clau,vars){let s=t(clau);for(const k in (vars||{}))s=s.split('{'+k+'}').join(vars[k]);return s;}
function aplicarTextosUI(d){if(d&&typeof d==='object')TEXTOS_UI={...TEXTOS_UI,...d};
  try{document.querySelectorAll('[data-i18n]').forEach(el=>{const v=TEXTOS_UI[el.getAttribute('data-i18n')];if(v)el.textContent=v;});
  document.querySelectorAll('[data-i18n-html]').forEach(el=>{const v=TEXTOS_UI[el.getAttribute('data-i18n-html')];if(v)el.innerHTML=v;});
  document.querySelectorAll('[data-i18n-aria]').forEach(el=>{const v=TEXTOS_UI[el.getAttribute('data-i18n-aria')];if(v)el.setAttribute('aria-label',v);});
  if(Array.isArray(TEXTOS_UI.intro_slides)&&TEXTOS_UI.intro_slides.length){INTRO_SLIDES.splice(0,INTRO_SLIDES.length,...TEXTOS_UI.intro_slides);}
  if(Array.isArray(TEXTOS_UI.minijoc_noms)&&TEXTOS_UI.minijoc_noms.length===5){MINIJOC_NOMS.splice(0,5,...TEXTOS_UI.minijoc_noms);}
  }catch(e){}}
const PERSONES_ORDRE_V48=["jo","tu","ell","ella","nosaltres","vosaltres","ells","voste"];let personaIndexV48=parseInt(localStorage.getItem('cat_persona_index')||'0');function triaPersonaV48(){const p=PERSONES_ORDRE_V48[personaIndexV48%PERSONES_ORDRE_V48.length];personaIndexV48++;localStorage.setItem('cat_persona_index',personaIndexV48);return p;}
function modeRapidEmojisV48(n){if(n<=5)return 3;if(n<=10)return 4;if(n<=20)return 5;if(n<=40)return 6;return 7;}
const PARAULES_SENSE_ARTICLE_V48=new Set(["bon dia","hola","adéu","gràcies","si us plau","perdona","perdó","sempre","mai","sovint","avui","què","qui","on","quan","com","per què"]);
// v49.1 COMBINATORI
const COMBOS_COHERENTS_V49={menjar:{verbs:["menja","compra","prepara","cuina","tasta","olora"],llocs:[{t:"a casa",e:"🏠"},{t:"al mercat",e:"🧺"},{t:"a la botiga",e:"🛍️"},{t:"a l'escola",e:"🏫"}]},llibre:{verbs:["llegeix","compra","obre","tanca","escriu","agafa"],llocs:[{t:"a la biblioteca",e:"📚"},{t:"a l'escola",e:"🏫"},{t:"a casa",e:"🏠"},{t:"al parc",e:"🌳"}]},musica:{verbs:["escolta","canta","balla","posa"],llocs:[{t:"a casa",e:"🏠"},{t:"al parc",e:"🌳"},{t:"al cinema",e:"🎬"},{t:"a l'escola",e:"🏫"}]},roba:{verbs:["porta","es posa","es treu","compra","neteja","renta"],llocs:[{t:"a casa",e:"🏠"},{t:"a la botiga",e:"🛍️"},{t:"al mercat",e:"🧺"}]},cos:{verbs:["renta","neteja"],llocs:[{t:"al bany",e:"🛁"},{t:"a casa",e:"🏠"}]},casa:{verbs:["neteja","obre","tanca","arregla","mira"],llocs:[{t:"a casa",e:"🏠"},{t:"a l'habitació",e:"🛏️"}]},esport:{verbs:["juga","corre","salta","guanya","perd"],llocs:[{t:"al parc",e:"🌳"},{t:"al gimnàs",e:"🏋️"},{t:"a l'escola",e:"🏫"},{t:"a la platja",e:"🏖️"}]},animal:{verbs:["mira","acaricia","alimenta","juga amb","passeja","abraça"],llocs:[{t:"al parc",e:"🌳"},{t:"a casa",e:"🏠"},{t:"a la platja",e:"🏖️"}]},escola:{verbs:["llegeix","escriu","estudia","aprèn","escolta","pregunta"],llocs:[{t:"a l'escola",e:"🏫"},{t:"a la biblioteca",e:"📚"},{t:"a casa",e:"🏠"}]},general:{verbs:["mira","agafa","porta","compra","posa","busca","troba"],llocs:[{t:"a casa",e:"🏠"},{t:"a l'escola",e:"🏫"},{t:"al parc",e:"🌳"},{t:"al mercat",e:"🧺"},{t:"al centre",e:"🏙️"},{t:"a la feina",e:"💼"},{t:"a la platja",e:"🏖️"},{t:"al cinema",e:"🎬"}]}};
const PERSONES_VARIADES_V49=["La dona","L'home","La mare","El pare","L'àvia","L'avi","La nena","El nen","La mestra","El mestre","La família","El pare i el fill","La mare i la filla"];
const TEMPS_VARIATS_V49=[{t:"avui",e:"☀️"},{t:"demà",e:"📅"},{t:"cada dia",e:"🔁"},{t:"al matí",e:"🌅"},{t:"a la tarda",e:"🌇"},{t:"a la nit",e:"🌙"}];
let HISTORIAL_V49_1=JSON.parse(localStorage.getItem('cat_hist_v491')||'[]');
function generarCombinacioCoherentV49(){const cats=Object.keys(COMBOS_COHERENTS_V49);let cat=cats[Math.floor(Math.random()*cats.length)];const persona=PERSONES_VARIADES_V49[Math.floor(Math.random()*PERSONES_VARIADES_V49.length)];const info=COMBOS_COHERENTS_V49[cat];const verb=info.verbs[Math.floor(Math.random()*info.verbs.length)];const poolObj=(BIBLIOTECA_POR_CAT[cat]||BIBLIOTECA_PLA.filter(e=>e.categoria===cat)||[]);const objEmoji=poolObj.length?poolObj[Math.floor(Math.random()*poolObj.length)].emoji:"📚";const nomObj=obtenirNomSenseArticle(objEmoji);const articleObj=obtenirArticleNet(objEmoji,{forca_article:true});const lloc=info.llocs[Math.floor(Math.random()*info.llocs.length)];const temps=TEMPS_VARIATS_V49[Math.floor(Math.random()*TEMPS_VARIATS_V49.length)];let verbFinal=verb;if(/família|pare i|mare i/.test(persona)){verbFinal=verb.replace("porta","porten").replace("mira","miren").replace("agafa","agafen").replace("compra","compren").replace("llegeix","llegeixen").replace("menja","mengen").replace("juga","juguen").replace("neteja","netegen").replace("escolta","escolten");}const text=`${persona} ${verbFinal} ${articleObj.toLowerCase()} ${lloc.t} ${temps.t}`;const emojiPersona=persona.includes("dona")||persona.includes("mare")||persona.includes("àvia")||persona.includes("nena")||persona.includes("mestra")?"👩":persona.includes("família")?"👨‍👩‍👧":persona.includes("pare i")||persona.includes("mare i")?"👨‍👧":"👨";const sol=[emojiPersona,objEmoji,lloc.e,temps.e];const clau=`${persona}-${verb}-${nomObj}-${lloc.t}`;if(HISTORIAL_V49_1.slice(-20).includes(clau))return null;HISTORIAL_V49_1.push(clau);if(HISTORIAL_V49_1.length>30)HISTORIAL_V49_1=HISTORIAL_V49_1.slice(-30);localStorage.setItem('cat_hist_v491',JSON.stringify(HISTORIAL_V49_1));return{text:netejarFraseFinal(text,{forca_article:true}),solucio:sol,persona:"jo",regla:"Verb + objecte + lloc + temps",vocabulari:[nomObj,verb,lloc.t]};}
const VERB_PER_OBJECTE={"mirall":["mira","neteja"],"llit":["fa","neteja"],"porta":["obre","tanca"],"bomba":["mira"],"antena":["mira"],"DVD":["mira","posa"],"escombra":["agafa"],"temporitzador":["mira","posa"],"CD":["escolta","posa"],"poma":["menja","agafa","compra"],"llibre":["llegeix","agafa"]};
function verbCoherent(verb,nomObjecte){const n=(nomObjecte||"").toLowerCase();if(VERB_PER_OBJECTE[n])return VERB_PER_OBJECTE[n].includes(verb);if(["tanca","treu","renta","deixa"].includes(verb)&&["antena","bomba","porta","DVD","temporitzador"].includes(n))return false;return true;}
let estat={progres:{nivellActualMapa:parseInt(localStorage.getItem('cat_nivell'))||1,encerts:parseInt(localStorage.getItem('cat_encerts'))||0,frasesDesDeUltimNivell:parseInt(localStorage.getItem('cat_frasesContador'))||0,energia:(()=>{const s=localStorage.getItem('cat_energia');return s===null?100:parseInt(s);})(),xp:parseInt(localStorage.getItem('cat_xp'))||0,ratxa:parseInt(localStorage.getItem('cat_ratxa'))||0},monedes:parseInt(localStorage.getItem('cat_monedes'))||0,compres:JSON.parse(localStorage.getItem('cat_compres')||'[]'),introVist:JSON.parse(localStorage.getItem('cat_intro')||'false'),personatgeTriat:localStorage.getItem('cat_personatge')||'joven',ultimaRecargaEnergia:parseInt(localStorage.getItem('cat_ultimaEnergia'))||Date.now(),desbloquejats:JSON.parse(localStorage.getItem('cat_desbloquejats')||'{}')};
const PACK_INICIAL=["😀","😊","😂","👨","👩","🐶","🐱","🏠","🍎","🚗","⚽","📱","💻","🎵","❤️"];
const PERSONATGES_JUGADOR=[{id:'joven',emoji:'👨',nom:'Joven'},{id:'jova',emoji:'👩',nom:'Jova'},{id:'noi',emoji:'👦',nom:'Noi'},{id:'noia',emoji:'👧',nom:'Noia'},{id:'home',emoji:'👨‍🦰',nom:'Home'},{id:'dona',emoji:'👩‍🦰',nom:'Dona'}];
let nomPersonatge=localStorage.getItem('cat_nom_personatge')||null;
let CATEGORIES_TOTS={},BIBLIOTECA_PLA=[],BIBLIOTECA_POR_CAT={},PACKS_BOTIGA=[],FRASES_MINIJOC=[],TOTS_EMOJIS=[],CATEGORIES_DESBLOQUEJADES={},BANCO_VOCAB={},dadesTips={},BANCO_LECTURA=null;
let TEMES_JOC=[],TEMES_PER_NIVELL={},TEMA_ACTUAL_MINIJOC=null;let MARCS_COMPATIBLES=[];
async function carregarTemes(){try{const r=await fetch('./data/temes.json');if(!r.ok)return;const d=await r.json();const arr=Array.isArray(d)?d:(d.temes||d.nivells||[]);TEMES_JOC=arr;TEMES_PER_NIVELL={};arr.forEach(t=>{const n=t.nivell||t.nivell_nou||t.id;if(n)TEMES_PER_NIVELL[n]=t;});}catch(e){}}
function getTemaPerNivellMapa(n){return TEMES_PER_NIVELL[n]||null;}
function getTemaIdPerNivellMapa(n){const t=getTemaPerNivellMapa(n);if(!t)return null;return t.tema_id||t.id||null;}
function getNomTemaActual(){if(TEMA_ACTUAL_MINIJOC&&TEMA_ACTUAL_MINIJOC.titol)return TEMA_ACTUAL_MINIJOC.titol;const t=getTemaPerNivellMapa(_nivellMostrat||estat.progres.nivellActualMapa);return t?(t.titol||t.nom||t.tema||''):'';}
let lecturaActualVocab=[],lecturaActualText='',lecturaActualHTML='',lecturaActualPreguntes=[],lecturaContext={};
let lecturaProgres={preguntes:false,vocab:false,gramatica:false,minijoc:false};
function lecturaLlicoCompleta(){return lecturaProgres.preguntes&&lecturaProgres.vocab&&lecturaProgres.gramatica;}
function lecturaLlicoFetes(){return (lecturaProgres.preguntes?1:0)+(lecturaProgres.vocab?1:0)+(lecturaProgres.gramatica?1:0);}
function intentarNovaLectura(){if(lecturaActualText&&!lecturaLlicoCompleta()){mostrarMissatge('🔒 Completa la lliçó: '+lecturaLlicoFetes()+'/3');renderVocabLectura();generarGramatica();return;}generarLectura();}
let minijoc={fraseObjectiu:null,emojisTriats:[],emojisDisponibles:[],plantillaActual:null,emojisTriatsIdx:[]};
let minijocFase=0,minijocTemaActual=null,minijocFrasesTema=[],minijocIndexTema=0,minijocParaulesFallades=JSON.parse(localStorage.getItem('cat_minijoc_fallades')||'[]'),minijocFraseVista=false;
const MINIJOC_NOMS=['👀 Veure','🕵️ Tapar','🧩 Construir','🔊 Escoltar','🔤 Ordenar'];const MINIJOC_TOTAL_FASES=5;
function minijocGuardarFallades(){localStorage.setItem('cat_minijoc_fallades',JSON.stringify(minijocParaulesFallades.slice(0,30)));}
function _repasCua(){try{return JSON.parse(localStorage.getItem('cat_repas_fallades')||'[]');}catch(e){return[];}}
function _registrarFalladaRepas(emoji){const nivell=(typeof _nivellActiuMinijoc==='function'&&_nivellActiuMinijoc())||1;const cua=_repasCua().filter(x=>x.emoji!==emoji);[1,3,7].forEach(d=>cua.push({emoji,nivellFallada:nivell,degut:Math.min(100,nivell+d),interval:d}));localStorage.setItem('cat_repas_fallades',JSON.stringify(cua.slice(-90)));}
function _repasDeguts(nivell){return _repasCua().filter(x=>x.degut<=nivell);}
function _marcarRepasFet(emoji,nivell){const cua=_repasCua().filter(x=>!(x.emoji===emoji&&x.degut<=nivell));localStorage.setItem('cat_repas_fallades',JSON.stringify(cua));}
function minijocCategoriaDe(emoji){const i=MAPA_DET[quitarSkinTone(emoji)];return i?i.categoria:null;}
function aplicarLayoutAmple(){if(document.getElementById('css-ample-v33'))return;const s=document.createElement('style');s.id='css-ample-v33';s.textContent='@media(min-width:700px){.app,.container,main,#app{max-width:1100px!important;margin:0 auto!important}.nivells-grid{grid-template-columns:repeat(10,1fr)!important}.emoji-grid{grid-template-columns:repeat(8,1fr)!important}.botiga-grid-luxe{grid-template-columns:repeat(3,1fr)!important}.vocab-grid{grid-template-columns:repeat(3,1fr)!important}.lectura-card{max-width:900px;margin:0 auto}.gremi-minijoc,.minijoc-card{max-width:900px;margin:0 auto}}@media(min-width:1100px){.nivells-grid{grid-template-columns:repeat(10,1fr)!important}.emoji-grid{grid-template-columns:repeat(10,1fr)!important}}';document.head.appendChild(s);}
