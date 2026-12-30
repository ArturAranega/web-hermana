(() => {
  'use strict';
  const { EQUIP, ZONES, BANDS, ANCHOR, EX, byId, FOCUS, WARMUP, LEVELS } = window.DATA;
  const KEY = 'entreno.v1';
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');
  const nav = $('#nav');

  // ───────────────── Estado ─────────────────
  const DEFAULT = {
    onboarded: false, introSeen: false,
    equip: { mancuernas: true, bandas: true, minibanda: true, tobilleras: false },
    level: 1, explain: 'first', sound: true,
    seen: {}, weights: {}, plan: {}, history: [],
    last: { focus: null, minutes: 30 },
    draft: null, run: null,
    stats: {}, program: null, saved: [], giftSeen: false, installHint: true, bands: {}, matSeen: false, backupN: 0, backupAsk: 0,
  };
  let S = load();
  function load() {
    try { return Object.assign(structuredClone(DEFAULT), JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch { return structuredClone(DEFAULT); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* sin espacio o modo privado */ } }

  // ───────────────── Utilidades ─────────────────
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => iso(new Date());
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const DAYS_S = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fmtDate = s => { const d = parseISO(s); return `${DAYS[d.getDay()].toLowerCase()} ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
  const mondayOf = d => { const x = new Date(d); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); x.setHours(0, 0, 0, 0); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const hasEquip = ex => ex.equip.every(e => EQUIP[e].always || S.equip[e]);
  const usesWeight = ex => ex.weighted && [...ex.equip, ...(ex.opt || [])].some(e => (e === 'mancuernas' || e === 'tobilleras') && S.equip[e]);
  const weightLabel = ex => isDb(ex) ? 'kg por mancuerna' : 'kg por tobillera';
  const isDb = ex => (ex.equip.includes('mancuernas') || (ex.opt || []).includes('mancuernas')) && S.equip.mancuernas;
  // Bandas: qué juego usa y qué color toca (el índice va de más suave a más fuerte)
  const bandSet = ex => ex.band == null ? null : ex.equip.includes('minibanda') ? 'minibanda' : 'bandas';
  const bandTop = ex => ex.bandMax ?? BANDS[bandSet(ex)].length - 1;
  const bandIdx = ex => Math.min(bandTop(ex), S.bands[ex.id] ?? ex.band);
  const bandName = (ex, i = bandIdx(ex)) => BANDS[bandSet(ex)][i][0];
  const bandTag = (ex, i = bandIdx(ex)) => `<span class="band-tag"><i style="background:${BANDS[bandSet(ex)][i][1]}"></i>${bandSet(ex) === 'minibanda' ? 'mini banda' : 'banda'} ${bandName(ex, i)}</span>`;
  const maxKg = ex => isDb(ex) ? 22 : 10;
  const doneOn = date => S.history.some(h => h.date.slice(0, 10) === date);
  const focusOf = k => FOCUS[k] || FOCUS.completo;
  const VIDEOS = window.VIDEOS || {};
  const FIG = window.FIG || { svg: () => '', thumb: () => '', mount() { } };
  const ytId = url => (String(url || '').match(/(?:v=|shorts\/|youtu\.be\/)([\w-]{11})/) || [])[1];
  const videoOf = ex => {
    const v = VIDEOS[ex.id];
    return v && ytId(v.url) ? { id: ytId(v.url), url: v.url, channel: v.channel, title: v.title, lang: v.lang }
      : { id: null, url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(ex.video) };
  };
  const standalone = () => !!window.matchMedia?.('(display-mode: standalone)')?.matches || navigator.standalone === true;
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(navigator.userAgent || '');
  const canInstall = () => (isIOS || isAndroid) && !standalone();
  // Pide al navegador que no borre los datos por falta de espacio
  try { navigator.storage?.persist?.(); } catch { }

  // ───────────────── Iconos ─────────────────
  const I = {
    hoy: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    ejercicios: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    progreso: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    swap: '<path d="M7 16V4M7 4 3 8M7 4l4 4M17 8v12M17 20l4-4M17 20l-4-4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5 21 7.5v9l-5-3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    alert: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4.5M12 17.5v.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    skip: '<path d="M5 5v14l10-7zM19 5v14"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v4M10 15h4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    heart: '<path d="M12 20s-7-4.5-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

  // ───────────────── Generador de rutinas ─────────────────
  function holdSecs(reps) { const m = /\((\d+)(?:–(\d+))?\s*s\)/.exec(reps || ''); return m ? +(m[2] || m[1]) : 0; }
  function repsNum(reps) { const m = String(reps).split('(')[0].match(/\d+/g); return m ? +m[m.length - 1] : 10; }
  function estItem(it) {
    const ex = byId[it.id]; const sides = ex.perSide ? 2 : 1;
    const per = ex.type === 'time' ? it.secs * sides + (ex.perSide ? 5 : 0)
      : repsNum(it.reps) * (holdSecs(it.reps) || 3.5) * sides;
    return it.sets * per + Math.max(0, it.sets - 1) * it.rest + (it.block === 'main' ? it.rest : 0) + 15;
  }
  const estTotal = items => items.reduce((a, it) => a + estItem(it), 0);

  // ───────────────── Programa de 8 semanas ─────────────────
  const PHASES = [
    { weeks: [1, 2], key: 'aprender', label: 'Aprender', sets: 2, lvl: 0, desc: 'Semanas para aprender la técnica y las sensaciones. Pesos ligeros y sin prisa.' },
    { weeks: [3, 4, 5], key: 'construir', label: 'Construir', sets: 3, lvl: 0, desc: 'Más series y, cuando algo te resulte fácil, un poco más de peso.' },
    { weeks: [6], key: 'descarga', label: 'Semana suave', sets: 2, lvl: 0, desc: 'El cuerpo se hace fuerte cuando descansa: esta semana bajamos un poco el volumen.' },
    { weeks: [7, 8], key: 'afianzar', label: 'Afianzar', sets: 3, lvl: 1, desc: 'Pruebas versiones un poco más exigentes de lo que ya dominas.' },
  ];
  function programWeek() {
    if (!S.program) return null;
    const w = Math.round((mondayOf(new Date()) - mondayOf(parseISO(S.program.start))) / (7 * 864e5)) + 1;
    return w;
  }
  function phaseNow() {
    const w = programWeek();
    if (!w || w < 1 || w > 8) return null;
    return { week: w, ...PHASES.find(p => p.weeks.includes(w)) };
  }

  // ───────────────── Adaptación ─────────────────
  const daysAgo = isoDate => Math.round((parseISO(today()) - parseISO(isoDate.slice(0, 10))) / 864e5);
  const st = id => S.stats[id] || { n: 0 };
  // Molestia en un ejercicio en los últimos 21 días: se aparta de las rutinas
  const painRecent = id => st(id).painAt && daysAgo(st(id).painAt) <= 21;
  // Valoraciones del ejercicio: 1 fácil (me sobraban), 2 justo, 3 duro
  const lastRates = (id, k = 2) => (st(id).log || []).filter(l => l.r).slice(-k);
  // Dominado: dos veces seguidas fácil, o 6 veces sin que haya sido duro últimamente; y sin molestias
  const mastered = id => {
    if (painRecent(id)) return false;
    const L = lastRates(id); const n = st(id).m || 0; // veces en el bloque principal
    return (n >= 3 && L.length === 2 && L.every(l => l.r === 1)) || (n >= 6 && !L.some(l => l.r === 3));
  };
  // Una molestia (o dos «algo leve») en la última semana activa el modo suave,
  // hasta que haya dos sesiones seguidas sin notar nada.
  function backFlag() {
    let good = 0, mild = 0;
    for (let i = S.history.length - 1; i >= 0; i--) {
      const h = S.history[i];
      if (daysAgo(h.date) > 7) return null;
      if (h.back === 'nada' && ++good === 2) return null;
      if (h.back === 'molestia' || (h.back === 'leve' && ++mild === 2)) return h;
    }
    return null;
  }
  // Días en los que no toca subir peso
  function holdWeights() {
    if (backFlag()) return 'Hoy mantenemos el peso para cuidar la espalda.';
    const last = [...S.history].reverse().find(h => h.back);
    if (last?.back === 'leve' && daysAgo(last.date) <= 7) return 'La última vez notaste algo en la espalda: hoy mantenemos el peso.';
    if (phaseNow()?.key === 'descarga') return 'Semana suave: hoy mantenemos el peso.';
    return '';
  }
  // Se desbloquea al dominar su versión más fácil
  const prereqMastered = e => (e.easier && mastered(e.easier)) || EX.some(x => x.harder === e.id && mastered(x.id));
  // Doble progresión: si las dos últimas veces con este peso fueron llevaderas, toca subir
  function weightAdvice(ex) {
    const w = S.weights[ex.id]; const L = lastRates(ex.id).filter(l => l.w);
    if (!w || !L.length) return null;
    const last = L[L.length - 1];
    // Vuelve tras una molestia: se retoma con menos peso
    const pa = st(ex.id).painAt;
    if (pa && !(st(ex.id).log || []).some(l => l.d > pa)) return { set: Math.max(0.5, Math.round(w * 1.4) / 2), txt: 'La última vez te molestó, así que volvemos con menos peso.' };
    const up = +Math.min(maxKg(ex), w + (w < 4 ? 0.5 : w < 10 ? 1 : 2)).toFixed(1);
    const down = +Math.max(0.5, w - (w <= 4 ? 0.5 : w <= 10 ? 1 : 2)).toFixed(1);
    const canUp = up > w;
    if (canUp && last.w === w && last.r === 1) return { up, txt: `La última vez con ${w} kg te sobraban repeticiones.` };
    if (canUp && L.length === 2 && L.every(l => l.w === w && l.r === 2)) return { up, txt: `Dos sesiones justas con ${w} kg: ya estás lista para subir.` };
    if (L.length === 2 && L.every(l => l.w === w && l.r === 3)) return { down, txt: `Las dos últimas veces con ${w} kg te costó mucho.` };
    return null;
  }
  // Entre un color y el siguiente hay mucho salto: solo se sube tras dos veces fáciles
  function bandAdvice(ex) {
    const b = bandIdx(ex); const all = st(ex.id).log || [];
    const pa = st(ex.id).painAt;
    if (pa && b > 0 && !all.some(l => l.d > pa)) return { to: b - 1, txt: 'La última vez te molestó, así que volvemos con un color más suave.' };
    const L = all.filter(l => l.r && l.b === b).slice(-2);
    if (b > 0 && L.length && L[L.length - 1].r === 3) return { to: b - 1, txt: `La última vez con la ${bandName(ex)} te costó mucho.` };
    if (b < bandTop(ex) && L.length === 2 && L.every(l => l.r === 1)) return { to: b + 1, up: true, txt: `Dos veces fácil con la ${bandName(ex)}.` };
    return null;
  }
  function autoBand(ex) {
    const R = S.run; R.wApplied = R.wApplied || {};
    if (R.wApplied[ex.id] !== undefined || R.set !== 1) return;
    let msg = '';
    if (S.bands[ex.id] == null) { S.bands[ex.id] = ex.band; msg = 'Color de partida. Si las últimas repeticiones salen fáciles, sube con +; si pierdes la postura, baja con −.'; }
    else {
      const a = bandAdvice(ex); const hold = a?.up ? holdWeights() : '';
      if (a && hold) msg = hold.replace('el peso', 'el color');
      else if (a) { S.bands[ex.id] = a.to; msg = `${a.txt} Hoy, la ${bandName(ex, a.to)}.`; }
    }
    R.wApplied[ex.id] = msg; save();
  }
  function bandStepper(ex) {
    if (ex.bandFixed) return `<div class="weight"><span class="w-label">${bandSet(ex) === 'minibanda' ? 'Mini banda' : 'Banda larga'}</span><div class="band-now">${bandTag(ex)}</div></div>`;
    autoBand(ex); const b = bandIdx(ex); const list = BANDS[bandSet(ex)];
    return `<div class="weight">
      <span class="w-label">${bandSet(ex) === 'minibanda' ? 'Mini banda' : 'Banda larga'}</span>
      <div class="stepper">
        <button class="icon-btn sm" data-action="b-" aria-label="Banda más suave" ${b === 0 ? 'disabled' : ''}>${icon('minus')}</button>
        <output class="band-out"><i style="background:${list[b][1]}"></i>${list[b][0]}</output>
        <button class="icon-btn sm" data-action="b+" aria-label="Banda más fuerte" ${b >= bandTop(ex) ? 'disabled' : ''}>${icon('plus')}</button>
      </div>
      <p class="w-hint">${S.run.wApplied[ex.id] || (b >= bandTop(ex) ? 'Es el color más fuerte que recomendamos en este ejercicio.' : 'Las 2 últimas repeticiones tienen que costar, pero salir bien.')}</p>
    </div>`;
  }
  function stepB(d) {
    const ex = byId[curItem().id];
    S.bands[ex.id] = Math.max(0, Math.min(bandTop(ex), bandIdx(ex) + d)); save(); renderPlayer();
  }

  function userLevel(gentle) {
    if (gentle || backFlag()) return 1;
    const ph = phaseNow();
    return Math.min(3, S.level + (ph ? ph.lvl : 0));
  }

  function makeItem(id, block, minutes, gentle) {
    const ex = byId[id];
    // Con poco tiempo, 2 series bien hechas por ejercicio dan más variedad que 3 de pocos ejercicios.
    const ph = phaseNow();
    const cap = gentle || minutes <= 30 ? 2 : ph ? ph.sets : 3;
    return {
      id, block,
      sets: block === 'main' ? Math.min(ex.sets, cap) : 1,
      reps: ex.reps, secs: ex.type === 'time' && block === 'main' ? ex.secs + (st(id).plus || 0) : ex.secs, rest: block === 'main' ? ex.rest : 0,
    };
  }

  function recentIds() {
    const h = S.history[S.history.length - 1];
    return new Set(h ? h.exercises : []);
  }

  function candidates(pattern, used, gentle) {
    const lvl = userLevel(gentle);
    const recent = recentIds();
    // Un ejercicio un nivel por encima se desbloquea cuando dominas su versión fácil
    const allowed = e => e.level <= lvl || (!gentle && !backFlag() && e.level <= lvl + 1 && prereqMastered(e));
    return EX.filter(e => e.pattern === pattern && hasEquip(e) && allowed(e) && !used.has(e.id) && !painRecent(e.id))
      .map(e => ({
        e, score: Math.random() + (recent.has(e.id) ? -0.6 : 0) + (e.level === lvl ? 0.35 : 0) +
          (prereqMastered(e) && !mastered(e.id) ? 0.5 : 0) +
          (mastered(e.id) && e.harder && byId[e.harder] && hasEquip(byId[e.harder]) && allowed(byId[e.harder]) ? -0.3 : 0),
      }))
      .sort((a, b) => b.score - a.score).map(x => x.e);
  }

  function buildRoutine(focusKey, minutes) {
    const F = focusOf(focusKey); const gentle = !!F.gentle;
    const used = new Set();
    // Calentamiento
    let warmIds = WARMUP.filter(w => (!w.focus || w.focus.includes(focusKey)) && hasEquip(byId[w.id]) && !painRecent(w.id));
    if (minutes <= 15) warmIds = warmIds.filter(w => ['gato-camello', 'bisagra-cadera', 'puente-gluteo'].includes(w.id));
    const warm = warmIds.map(w => { used.add(w.id); return { ...makeItem(w.id, 'warm', minutes), reps: w.reps }; });
    // Vuelta a la calma
    let coolIds = F.cool.filter(id => hasEquip(byId[id]) && !painRecent(id));
    if (minutes <= 15 && !gentle) coolIds = [...new Set([coolIds[0], coolIds[coolIds.length - 1]])].filter(Boolean);
    else if (minutes <= 30 && !gentle) coolIds = coolIds.slice(-3);
    const cool = coolIds.map(id => { used.add(id); return makeItem(id, 'cool', minutes); });
    // Bloque principal
    const budget = minutes * 60 - estTotal(warm) - estTotal(cool);
    const main = [];
    let t = 0;
    const slots = gentle ? F.slots : [...F.slots, ...F.slots];
    for (const p of slots) {
      const c = candidates(p, used, gentle)[0];
      if (!c) continue;
      const it = makeItem(c.id, 'main', minutes, gentle);
      const e = estItem(it);
      if (t + e > budget * 1.08 && main.length >= 3) break;
      main.push(it); used.add(c.id); t += e;
    }
    return { focus: focusKey, minutes, items: [...warm, ...main, ...cool], created: Date.now() };
  }

  function suggestFocus() {
    if (backFlag()) return 'movilidad';
    if (S.plan[today()] && !doneOn(today())) return S.plan[today()].focus;
    const keys = ['completo', 'piernas', 'superior', 'core'];
    if (!S.history.length) return 'completo';
    const lastIdx = k => { for (let i = S.history.length - 1; i >= 0; i--) if (S.history[i].focus === k) return i; return -1; };
    return keys.sort((a, b) => lastIdx(a) - lastIdx(b))[0];
  }
  function daysSince(focus) {
    for (let i = S.history.length - 1; i >= 0; i--) if (S.history[i].focus === focus) {
      return Math.round((parseISO(today()) - parseISO(S.history[i].date.slice(0, 10))) / 864e5);
    }
    return null;
  }

  // ───────────────── Navegación ─────────────────
  const TABS = [['hoy', 'Hoy'], ['agenda', 'Agenda'], ['ejercicios', 'Ejercicios'], ['progreso', 'Progreso'], ['ajustes', 'Ajustes']];
  function renderNav(active) {
    nav.innerHTML = `<div class="nav-brand"><img class="mark" src="icons/logo.svg" alt="" width="34" height="34"><span>Tu entreno</span></div>` +
      TABS.map(([k, l]) => `<a href="#/${k}" class="nav-item ${active === k ? 'on' : ''}" ${active === k ? 'aria-current="page"' : ''}>${icon(k)}<span>${l}</span></a>`).join('');
  }

  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); installEvt = e;
    if (location.hash.startsWith('#/bienvenida')) app.innerHTML = vWelcome();
    else if (location.hash.startsWith('#/ajustes')) rerender();
  });

  let timer = null;
  function route() {
    clearInterval(timer); timer = null;
    releaseWake();
    closeSheet(true);
    const [, r = 'hoy', arg] = location.hash.split('/');
    if (r === 'compartida' && arg) { try { sessionStorage.setItem('entreno.share', arg); } catch { } }
    if (S.run?.finishedAt && r !== 'fin') { commitRun(); setTimeout(() => toast('Sesión guardada. ¡Bien hecho!'), 50); }
    if (S.onboarded && !S.run && (r === 'fin' || r === 'sesion')) { location.replace('#/hoy'); return; }
    if (!S.onboarded && r !== 'bienvenida') { location.replace('#/bienvenida'); return; }
    const views = { bienvenida: vWelcome, hoy: vHoy, rutina: vRutina, antes: vAntes, sesion: vSesion, fin: vFin, agenda: vAgenda, ejercicios: vEjercicios, ejercicio: vEjercicio, progreso: vProgreso, ajustes: vAjustes, compartida: vCompartida, material: vMaterial };
    const v = views[r] || vHoy;
    const immersive = ['bienvenida', 'sesion', 'antes', 'fin'].includes(r);
    document.body.classList.toggle('immersive', immersive);
    const tab = r === 'material' ? 'ajustes' : r === 'ejercicio' ? 'ejercicios' : r === 'rutina' || r === 'compartida' ? 'hoy' : r;
    renderNav(tab);
    app.innerHTML = v(arg);
    FIG.mount(app);
    app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
    window.scrollTo(0, 0);
    const h = app.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    if (r === 'sesion') startPlayer();
  }

  // ───────────────── Vistas ─────────────────
  let welcomeStep = 0;
  const IOS_STEPS = '<ol><li>Pulsa el botón Compartir, el cuadrado con una flecha hacia arriba (si no lo ves, está dentro del menú ···).</li><li>Baja y elige «Añadir a pantalla de inicio».</li><li>Abre la app desde el icono de la bailarina.</li></ol>';
  const AND_STEPS = '<ol><li>Pulsa el menú ⋮ de arriba a la derecha.</li><li>Elige «Instalar aplicación» o «Añadir a pantalla de inicio».</li><li>Abre la app desde el icono de la bailarina.</li></ol>';
  function welcomeSteps() {
    const G = window.GIFT || {};
    const gift = G.message ? [`<div class="gift-card"><p class="eyebrow">${esc(G.to ? 'Para ' + G.to : 'Para ti')}</p>
       <p class="gift-msg">${esc(G.message).split('\n').join('<br>')}</p>
       ${G.from ? `<p class="gift-from">${esc(G.from)}</p>` : ''}</div>`] : [];
    return [...gift,
      `<img class="welcome-logo" src="icons/logo.svg" alt="" width="132" height="132">
       <p class="eyebrow">Un regalo para ti</p>
       <h1 class="display">Tu entrenadora personal, en casa.</h1>
       <p class="lead">Rutinas a tu medida, con lo que ya tienes en casa. Y la primera vez que hagas cada ejercicio, te explicamos <em>por qué</em> lo haces y en qué te va a ayudar en tu día a día.</p>`,
      ...(canInstall() ? [`<p class="eyebrow">Primero, un minuto</p>
       <h1 class="display">Ponla en tu pantalla de inicio.</h1>
       <p class="lead">${isIOS ? 'Hazlo antes de empezar: en iPhone, lo que guardes aquí en el navegador no pasa después a la app.' : 'Así se abre como una app, a pantalla completa, y la tienes siempre a mano.'}</p>
       <div class="card install-steps" data-install>${installEvt ? `<button class="btn primary" data-action="install">${icon('phone')} Instalar ahora</button>` : isIOS ? IOS_STEPS : AND_STEPS}</div>`] : []),
      `<p class="eyebrow">Antes de nada</p>
       <h1 class="display">Tu espalda, lo primero.</h1>
       <ul class="rules">
         <li><strong>Cansancio sí, dolor no.</strong> Notar el músculo trabajando es normal. Un pinchazo o un dolor que va a más es una señal para parar ese ejercicio.</li>
         <li><strong>Técnica antes que peso.</strong> Siempre empieza ligera. Subir de peso es fácil; recuperarse de una mala postura, no.</li>
         <li><strong>Deja dos en la recámara.</strong> Termina cada serie cuando aún podrías hacer un par más bien hechas.</li>
         <li><strong>Dolor que baja por la pierna, hormigueo o pérdida de fuerza.</strong> Si te pasa, no entrenes esa zona y consúltalo con un fisioterapeuta o con tu médico.</li>
       </ul>`,
      `<p class="eyebrow">Tu punto de partida</p>
       <h1 class="display">¿Con qué cuentas?</h1>
       <p class="lead small">Marca lo que tienes. Siempre puedes cambiarlo en Ajustes.</p>
       <div class="toggles">${equipToggles()}</div>
       <h2 class="h3 mt">¿Cuánta experiencia tienes?</h2>
       <div class="radio-cards">${levelCards()}</div>`,
    ];
  }
  function vWelcome() {
    const steps = welcomeSteps(); const n = steps.length;
    return `<section class="welcome">
      <div class="dots" aria-label="Paso ${welcomeStep + 1} de ${n}">${steps.map((_, i) => `<span class="${i === welcomeStep ? 'on' : ''}"></span>`).join('')}</div>
      <div class="welcome-body">${steps[welcomeStep]}</div>
      <div class="welcome-actions">
        ${welcomeStep > 0 ? `<button class="btn ghost" data-action="wback">Atrás</button>` : '<span></span>'}
        <button class="btn primary lg" data-action="wnext">${welcomeStep < n - 1 ? (welcomeStep === 0 && window.GIFT?.message ? 'Abrir mi regalo' : steps[welcomeStep].includes('data-install') ? 'Seguir en el navegador' : 'Siguiente') : 'Empezar'}</button>
      </div>
    </section>`;
  }
  function equipToggles() {
    return Object.entries(EQUIP).filter(([, v]) => !v.always).map(([k, v]) =>
      `<label class="toggle"><input type="checkbox" data-equip="${k}" ${S.equip[k] ? 'checked' : ''}><span class="tg-box">${icon('check')}</span><span>${v.label}</span></label>`).join('');
  }
  function levelCards() {
    return Object.entries(LEVELS).map(([k, v]) =>
      `<label class="radio-card"><input type="radio" name="level" value="${k}" ${+k === S.level ? 'checked' : ''}><span><strong>${v.label}</strong><small>${v.desc}</small></span></label>`).join('');
  }

  // HOY
  let pick = null; let pickKey = '';
  function vHoy() {
    const t = today();
    const planned = S.plan[t];
    const done = doneOn(t);
    // Si cambia el día o lo planificado, la propuesta se recalcula
    const key = `${t}|${done}|${planned ? planned.focus + planned.minutes : ''}`;
    if (key !== pickKey) { pick = null; pickKey = key; }
    if (!pick) pick = { focus: planned && !done ? planned.focus : suggestFocus(), minutes: planned && !done ? planned.minutes : (S.last.minutes || 30) };
    const hour = new Date().getHours();
    const hi = hour < 6 ? 'Buenas noches' : hour < 13 ? 'Buenos días' : hour < 21 ? 'Buenas tardes' : 'Buenas noches';
    const ds = daysSince(pick.focus);
    const weekCount = S.history.filter(h => parseISO(h.date.slice(0, 10)) >= mondayOf(new Date())).length;
    const plannedWeek = Object.keys(S.plan).filter(d => { const x = parseISO(d); return x >= mondayOf(new Date()) && x < addDays(mondayOf(new Date()), 7); }).length;

    return `<header class="page-head">
        <p class="eyebrow">${esc(fmtDate(t))}</p>
        <h1>${hi}. ${done ? 'Hoy ya has entrenado.' : '¿Qué hacemos hoy?'}</h1>
      </header>
      ${S.run ? `<a class="resume card" href="#/sesion">${icon('play')}<span><strong>Tienes una sesión a medias</strong><small>Toca para continuar donde lo dejaste</small></span>${icon('chevron')}</a>` : ''}
      ${done ? `<div class="card done-card">${icon('check')}<p>Sesión completada. Si te apetece algo suave, una sesión de movilidad nunca sobra.</p></div>` : ''}
      ${planned && !done ? `<p class="plan-note">${icon('agenda')} En tu agenda: <strong>${focusOf(planned.focus).label}</strong> · ${planned.minutes} min</p>` : ''}
      ${phaseNow() ? `<a class="phase-pill" href="#/agenda">${icon('spark')}<span>Tu plan · semana ${phaseNow().week} de 8 · <strong>${phaseNow().label}</strong></span>${icon('chevron')}</a>` : ''}
      ${backFlag() ? `<div class="card tip warn">${icon('heart')}<p><strong>${backFlag().back === 'leve' ? 'Llevas un par de sesiones notando la espalda.' : 'Hace poco notaste molestias en la espalda.'}</strong> Hoy te proponemos algo suave y dejamos fuera los ejercicios que te molestaron. Si la molestia sigue o va a más, consúltalo con un fisioterapeuta.</p></div>` : ''}

      ${!S.matSeen ? `<a class="resume card" href="#/material">${icon('info')}<span><strong>Conoce tu material</strong><small>Bandas, colores y anclaje de puerta, en 2 minutos</small></span>${icon('chevron')}</a>` : ''}

      <section class="builder card" aria-labelledby="b-time">
        <h2 id="b-time" class="h3">¿Cuánto tiempo tienes?</h2>
        <div class="seg" role="radiogroup" aria-label="Duración">
          ${[15, 30, 45, 60].map(m => `<button role="radio" aria-checked="${pick.minutes === m}" class="seg-b ${pick.minutes === m ? 'on' : ''}" data-action="pickmin" data-v="${m}">${m}<small>min</small></button>`).join('')}
        </div>
        <h2 class="h3 mt">¿Qué quieres trabajar?</h2>
        <div class="focus-grid" role="radiogroup" aria-label="Enfoque">
          ${Object.entries(FOCUS).map(([k, f]) => `<button role="radio" aria-checked="${pick.focus === k}" class="focus ${pick.focus === k ? 'on' : ''}" data-action="pickfocus" data-v="${k}">
            <strong>${f.label}</strong></button>`).join('')}
        </div>
        <p class="focus-desc">${focusOf(pick.focus).desc}</p>
        <p class="hint">${pick.focus === 'movilidad' && pick.minutes > 30 ? 'La movilidad suave dura unos 25–30 minutos: no hace falta más para que te siente bien.' : ds === null ? (S.history.length ? 'Aún no has hecho esta sesión.' : 'Para empezar, Cuerpo completo es la mejor opción.') : ds === 0 ? 'Ya la has hecho hoy.' : `La hiciste hace ${ds} ${ds === 1 ? 'día' : 'días'}.`}</p>
        <button class="btn primary lg block" data-action="build">Preparar mi rutina ${icon('chevron')}</button>
      </section>

      ${S.saved.length ? `<section class="saved card"><h2 class="h3">Tus rutinas guardadas</h2><ul>${S.saved.map((r, i) => `<li>
          <button class="saved-item" data-action="loadsaved" data-i="${i}"><span><strong>${esc(r.name)}</strong><small>${focusOf(r.focus).label} · ${r.items.length} ejercicios</small></span>${icon('chevron')}</button>
          <button class="icon-btn sm" data-action="delsaved" data-i="${i}" aria-label="Borrar ${esc(r.name)}">${icon('trash')}</button></li>`).join('')}</ul></section>` : ''}
      ${S.installHint && canInstall() ? `<div class="card tip install">${icon('info')}<p><strong>Ponla en tu pantalla de inicio.</strong> ${isIOS ? 'En iPhone, mejor antes de empezar: lo que guardes en el navegador no pasa a la app.' : 'Se abrirá como una app, a pantalla completa.'} <a href="#/ajustes">Cómo hacerlo</a></p><button class="icon-btn sm" data-action="hideinstall" aria-label="Ocultar aviso">${icon('close')}</button></div>` : ''}
      ${S.history.length - Math.max(S.backupN, S.backupAsk) >= 8 ? `<section class="card tip">${icon('heart')}<div><p><strong>Guarda una copia de tu progreso.</strong> Solo está en este móvil: si lo pierdes o lo cambias, la necesitarás. Guárdala en tu nube o envíatela a ti misma.</p>
        <div class="btn-row"><button class="btn secondary" data-action="export">Guardar copia</button><button class="btn text" data-action="backuplater">Más tarde</button></div></div></section>` : ''}
      <section class="mini-stats">
        <div><strong>${weekCount}</strong><span>sesiones esta semana${plannedWeek ? ` de ${plannedWeek} planificadas` : ''}</span></div>
        <div><strong>${S.history.length}</strong><span>sesiones en total</span></div>
        <a href="#/agenda" class="link-card">${icon('agenda')}<span>Organiza tu semana</span>${icon('chevron')}</a>
      </section>`;
  }

  // RUTINA (vista previa)
  function vRutina() {
    const R = S.draft;
    if (!R) return vHoy();
    const F = focusOf(R.focus);
    const total = Math.round(estTotal(R.items) / 60);
    const zones = {};
    R.items.filter(i => i.block === 'main').forEach(i => byId[i.id].zones.forEach(z => zones[z] = (zones[z] || 0) + 1));
    const blocks = [['warm', 'Calentamiento', 'Prepara articulaciones y músculos. No te lo saltes: es tu seguro para la espalda.'],
      ['main', 'Bloque principal', 'Aquí es donde ganas fuerza.'],
      ['cool', 'Vuelta a la calma', 'Estiras, sueltas tensión y bajas pulsaciones.']];
    return `<header class="page-head row">
        <a href="#/hoy" class="icon-btn" aria-label="Volver">${icon('back')}</a>
        <div><p class="eyebrow">${R.minutes} min · unos ${total} min estimados</p><h1>${R.name ? esc(R.name) : F.label}</h1></div>
      </header>
      <div class="btn-row tight">
        <button class="btn text" data-action="saveroutine">${icon('heart')} Guardar</button>
        <button class="btn text" data-action="share">${icon('share')} Compartir</button>
      </div>
      <div class="goal card">
        <p>${F.goal}</p>
        <div class="chips">${Object.entries(zones).sort((a, b) => b[1] - a[1]).map(([z]) => `<span class="chip">${ZONES[z]}</span>`).join('')}</div>
      </div>
      ${gearList(R.items)}
      ${blocks.map(([b, t, d]) => {
        const items = R.items.map((it, idx) => ({ it, idx })).filter(x => x.it.block === b);
        if (!items.length) return '';
        return `<section class="block">
          <div class="block-head"><h2 class="h3">${t}</h2><p>${d}</p></div>
          <ol class="ex-list">${items.map(({ it, idx }) => exRow(it, idx, b === 'main')).join('')}</ol>
        </section>`;
      }).join('')}
      <div class="sticky-cta">
        <button class="btn ghost nowrap" data-action="rebuild" aria-label="Generar otra combinación de ejercicios">${icon('swap')} Otra</button>
        <button class="btn primary lg" data-action="start">${icon('play')} Empezar</button>
      </div>`;
  }
  // Qué hay que sacar antes de empezar
  function gearList(items) {
    const out = []; const exs = items.map(i => byId[i.id]);
    if (exs.some(e => usesWeight(e) && isDb(e))) out.push('Mancuernas');
    for (const set of ['bandas', 'minibanda']) {
      const idx = [...new Set(exs.filter(e => bandSet(e) === set).map(e => bandIdx(e)))].sort();
      idx.forEach(i => out.push(`<span class="band-tag"><i style="background:${BANDS[set][i][1]}"></i>${set === 'bandas' ? 'banda' : 'mini banda'} ${BANDS[set][i][0]}</span>`));
    }
    if (exs.some(e => e.anchor)) out.push('Anclaje de puerta y asas');
    if (exs.some(e => e.equip.includes('casa'))) out.push('Silla o sofá');
    return out.length ? `<section class="card gear"><h2 class="h3">Prepara antes</h2><ul>${out.map(x => `<li>${x}</li>`).join('')}</ul><a href="#/material">Cómo se usa cada cosa</a></section>` : '';
  }

  // TU MATERIAL
  function anchorGuide() {
    return `<ol class="steps">
        <li><strong>Une la banda al anclaje.</strong> Pasa una punta de la banda por la anilla de tela. Mete la otra punta por dentro de la primera y tira hasta que quede apretada.</li>
        <li><strong>Coloca el anclaje.</strong> Abre la puerta, pasa la cinta por el hueco y deja la pelota al otro lado. Arriba del todo para tirar desde lo alto; por el lado de las bisagras para tirar a la altura del pecho.</li>
        <li><strong>Cierra la puerta,</strong> mejor con llave, y avisa en casa para que nadie la abra.</li>
        <li><strong>Colócate en el lado bueno:</strong> el lado desde el que la puerta se abre empujando. Así, al tirar, la aprietas contra el marco.</li>
        <li><strong>Engancha las asas</strong> en la punta libre de la banda, si el ejercicio las usa.</li>
        <li><strong>Da un tirón de prueba</strong> con la cara apartada antes de empezar.</li>
      </ol>${videoBox({ id: '_anclaje', name: 'cómo colocar el anclaje', video: 'anclaje de puerta bandas elásticas' })}`;
  }
  function vMaterial() {
    const scale = k => `<ol class="band-scale ${k}">${BANDS[k].map(([n, c]) => `<li><i style="background:${c}"></i><span>${n}</span></li>`).join('')}</ol><p class="scale-ends"><span>Más suave</span><span>Más fuerte</span></p>`;
    return `<header class="page-head row"><button class="icon-btn" data-action="goback" aria-label="Volver">${icon('back')}</button>
        <div><p class="eyebrow">Guía rápida</p><h1>Tu material</h1></div></header>
      <div class="mat"><p class="lead">Qué es cada cosa, para qué sirve y cómo se usa. No hace falta aprendérselo: en cada ejercicio te diremos qué coger.</p>
      <section class="card"><h2 class="h3">Bandas largas</h2>
        <p>Son cinco lazos cerrados. <strong>Cuanto más ancha es la banda, más cuesta.</strong> Sirven para tirar, empujar y estirar.</p>
        ${scale('bandas')}
        <p>Empezarás con la amarilla y la roja. La morada y la verde son muy fuertes: déjalas guardadas hasta que la app te las proponga.</p></section>
      <section class="card"><h2 class="h3">Lo que viene con ellas</h2>
        <ul class="mat-list">
          <li><strong>Asas (2).</strong> Se enganchan en la punta de la banda para agarrarla mejor.</li>
          <li><strong>Anclaje de puerta.</strong> Una cinta con una pelota: sujeta la banda a una puerta cerrada.</li>
          <li><strong>Correas de tobillo.</strong> Para enganchar la banda al pie. No pesan y tus rutinas no las necesitan.</li>
          <li><strong>Bolsa.</strong> Para guardarlo todo lejos del sol.</li>
        </ul></section>
      <section class="card" id="anclaje"><h2 class="h3">Montar la banda en la puerta</h2>${anchorGuide()}</section>
      <section class="card"><h2 class="h3">Mini bandas de tela</h2>
        <p>Son cortas y van alrededor de las piernas, <strong>justo por encima de las rodillas</strong>. Despiertan los glúteos, que son los que descargan tu espalda.</p>
        ${scale('minibanda')}
        <p class="muted small">Cada banda lleva una etiqueta con su resistencia. Si no coincide con este orden, haz caso a la etiqueta.</p>
        <p>Póntelas planas, sin arrugas. Si se enrollan, súbelas un poco hacia el muslo.</p></section>
      <section class="card"><h2 class="h3">Mancuernas</h2>
        <p>Aguantan hasta 22 kg, pero <strong>empezarás con muy poco peso</strong>. La app te propone uno en cada ejercicio y lo sube cuando te resulta fácil.</p>
        <p>Si son de discos, comprueba antes de cada ejercicio que los cierres están bien apretados. Para dejarlas en el suelo, dobla las rodillas y la cadera, no la espalda.</p></section>
      <section class="card tip warn">${icon('alert')}<div><h2 class="h3">Antes de cada sesión</h2>
        <ul class="mat-list">
          <li>Mira y toca la banda. Si tiene un corte, una grieta o una zona blanquecina, tírala: puede romperse.</li>
          <li>No la sueltes nunca cuando esté tensa, ni la estires apuntando a la cara.</li>
          <li>Si la pisas, que quede en el centro del pie, con zapatillas.</li>
          <li>Las bandas largas son de látex: si eres alérgica, no las uses y desmárcalas en Ajustes.</li>
        </ul></div></section>
      <div class="btn-row"><button class="btn primary lg block" data-action="matok">Entendido</button></div></div>`;
  }

  function presc(it) {
    const ex = byId[it.id];
    const side = ex.perSide ? ' por lado' : '';
    const what = ex.type === 'time' ? `${it.secs} s${side}` : `${esc(it.reps)}${side.length ? side : ' reps'}`.replace(' reps reps', ' reps');
    return it.sets > 1 ? `${it.sets} series × ${what}` : what;
  }
  function exRow(it, idx, editable) {
    const ex = byId[it.id];
    const w = usesWeight(ex) && S.weights[ex.id] ? ` · ${S.weights[ex.id]} kg` : '';
    // "Nuevo" solo tiene sentido cuando ya hay ejercicios conocidos
    const isNew = S.history.length > 0 && !S.seen[ex.id];
    return `<li class="ex-row">
      <a href="#/ejercicio/${ex.id}" class="ex-main">
        ${FIG.thumb(ex.id)}
        <span class="ex-txt"><span class="ex-name">${esc(ex.name)}${painRecent(ex.id) ? '<span class="badge warn">Te molestó</span>' : isNew ? '<span class="badge">Nuevo</span>' : ''}</span>
        <span class="ex-meta">${presc(it)}${w}</span>${ex.band != null ? bandTag(ex) : ''}</span>
      </a>
      ${editable ? `<div class="ex-tools">
        <button class="icon-btn sm" data-action="swap" data-i="${idx}" aria-label="Cambiar ${esc(ex.name)} por otro ejercicio">${icon('swap')}</button>
        <button class="icon-btn sm" data-action="remove" data-i="${idx}" aria-label="Quitar ${esc(ex.name)}">${icon('trash')}</button>
      </div>` : ''}
    </li>`;
  }

  // ANTES (primera sesión)
  function vAntes() {
    return `<section class="welcome">
      <div class="welcome-body">
        <p class="eyebrow">Tu primera sesión</p>
        <h1 class="display">Así funciona.</h1>
        <ol class="how">
          <li><strong>Calentamiento.</strong> Unos minutos de movimientos suaves para preparar la espalda y la cadera.</li>
          <li><strong>Bloque principal.</strong> Cada ejercicio te dice cuántas series y repeticiones hacer. Al terminar una serie, pulsa <em>Serie hecha</em> y empieza el descanso solo. Al acabar cada ejercicio te preguntamos si fue fácil, justo o duro: con eso ajustamos el peso y el nivel por ti.</li>
          <li><strong>Vuelta a la calma.</strong> Estiramientos y respiración para terminar mejor de lo que empezaste.</li>
        </ol>
        <div class="card tip">${icon('info')}<p>Durante esta primera vez verás la explicación completa de cada ejercicio: para qué sirve, cómo se hace y qué tienes que notar. Las siguientes veces se recoge para no molestar, aunque podrás abrirla cuando quieras.</p></div>
        <div class="card tip warn">${icon('alert')}<p>Si algo te molesta, pulsa <strong>Me molesta</strong> y te daremos una alternativa.</p></div>
      </div>
      <div class="welcome-actions"><a class="btn ghost" href="#/rutina">Volver</a><button class="btn primary lg" data-action="introok">Entendido, vamos</button></div>
    </section>`;
  }

  // ───────────────── Reproductor ─────────────────
  function vSesion() {
    if (!S.run) return vHoy();
    return `<section class="player" id="player"></section>`;
  }
  function curItem() { return S.run.routine.items[S.run.i]; }
  function showFull(ex) { return S.explain === 'always' || (S.explain === 'first' && !S.seen[ex.id]); }

  function startPlayer() {
    requestWake();
    const R = S.run;
    if (R) {
      R._last = null;
      // Un temporizador que caducó mientras no estabas no cuenta como hecho
      if (R.endAt && R.endAt < Date.now()) { R.endAt = null; R.phase = 'work'; R.justDone = null; save(); }
    }
    renderPlayer();
    timer = setInterval(tick, 200);
  }

  function renderPlayer() {
    const P = $('#player'); if (!P || !S.run) return;
    const R = S.run; const it = curItem(); const ex = byId[it.id];
    const total = R.routine.items.length;
    const blockName = { warm: 'Calentamiento', main: 'Bloque principal', cool: 'Vuelta a la calma' }[it.block];
    const pct = Math.round((R.i / total) * 100);

    const stepKey = `${R.i}|${R.phase}|${R.set}|${R.side}`;
    const newEx = P.dataset.ex !== String(R.i), newStep = P.dataset.step !== stepKey;
    P.dataset.ex = R.i; P.dataset.step = stepKey;
    P.classList.toggle('p-new', newEx); P.classList.toggle('p-swap', newStep);
    let center = '';
    if (R.phase === 'rest') {
      const nx = it; // en el descanso, R.i ya apunta a lo que viene
      center = `<div class="rest">
        <p class="eyebrow">Descansa</p>
        <div class="big-timer" id="tval">${mmss((R.endAt - Date.now()) / 1000)}</div>
        <div class="t-bar" aria-hidden="true"><span id="tbar" style="transform:scaleX(${R._tk === stepKey ? Math.max(0, Math.min(1, (R.endAt - Date.now()) / (R.endAt - R._t0 || 1))) : 1})"></span></div>
        ${R.justDone && byId[R.justDone] ? `<div class="rate" role="group" aria-label="Cómo te ha ido">
          <p>¿Qué tal <strong>${esc(byId[R.justDone].name)}</strong>?</p>
          <div class="rate-b">${[[1, 'Fácil', 'me sobraban'], [2, 'Justo', 'bien'], [3, 'Duro', 'me costó']].map(([v, l, d]) =>
            `<button class="${(R.rates || {})[R.justDone] === v ? 'on' : ''}" aria-pressed="${(R.rates || {})[R.justDone] === v}" data-action="rate" data-v="${v}"><strong>${l}</strong><small>${d}</small></button>`).join('')}</div>
        </div>` : ''}
        <div class="rest-actions">
          <button class="btn ghost" data-action="addrest">+15 s</button>
          <button class="btn primary" data-action="skiprest">Seguir ya</button>
        </div>
        ${nx ? `<p class="up-next">A continuación: <strong>${esc(byId[nx.id].name)}</strong>${R.set > 1 ? ` · serie ${R.set} de ${it.sets}` : ''}</p>` : ''}
      </div>`;
    } else {
      const sideTxt = ex.perSide && ex.type === 'time' ? (R.side === 0 ? 'Primer lado' : 'Segundo lado') : '';
      const isTimed = ex.type === 'time';
      const running = R.phase === 'work' && R.endAt;
      const ready = R.phase === 'switch' || R.phase === 'prep'; // 5 s para colocarse
      center = `<div class="work">
        ${it.sets > 1 ? `<p class="set-count">Serie <strong>${R.set}</strong> de ${it.sets}</p>` : ''}
        ${isTimed
          ? `<div class="big-timer ${running ? 'live' : ''}" id="tval">${ready ? Math.max(0, Math.ceil((R.endAt - Date.now()) / 1000)) : mmss(running ? (R.endAt - Date.now()) / 1000 : it.secs)}</div>
             ${ready ? `<p class="side"><strong>${R.phase === 'switch' ? 'Cambia de lado' : 'Colócate'}</strong></p>` : sideTxt ? `<p class="side">${sideTxt}</p>` : ''}`
          : `<div class="big-reps">${esc(String(it.reps).replace(/\s*\(.*\)/, ''))}<small>${ex.perSide ? 'reps por lado' : /pasos/.test(it.reps) ? '' : 'repeticiones'}</small></div>
             ${holdSecs(it.reps) ? `<p class="side">Aguanta ${holdSecs(it.reps)} s cada repetición</p>` : ''}`}
        ${usesWeight(ex) ? weightStepper(ex) : ''}${ex.band != null ? bandStepper(ex) : ''}
      </div>`;
    }

    const full = showFull(ex);
    const expl = `<div class="explain ${full ? 'open' : ''}">
      ${full ? explainFull(ex) : `<details><summary>${icon('info')} ¿Por qué este ejercicio y cómo se hace?</summary>${explainFull(ex)}</details>`}
    </div>`;

    let primary = '';
    if (R.phase === 'rest') primary = '';
    else if (ex.type === 'time' && !R.endAt) primary = `<button class="btn primary xl" data-action="go">${icon('play')} Empezar ${it.secs} s</button>`;
    else if (ex.type === 'time') primary = `<button class="btn ghost xl" data-action="finishset">${R.phase === 'work' ? 'Terminar antes' : 'Empezar ya'}</button>`;
    else primary = `<button class="btn primary xl" data-action="setdone">${icon('check')} ${it.sets > 1 ? 'Serie hecha' : 'Hecho'}</button>`;

    P.innerHTML = `
      <header class="p-top">
        <button class="icon-btn" data-action="quit" aria-label="Salir de la sesión">${icon('close')}</button>
        <div class="p-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso de la sesión"><span style="transform:scaleX(${pct / 100})"></span></div>
        <span class="p-count">${R.i + 1}/${total}</span>
      </header>
      <div class="p-body">
        <p class="eyebrow">${blockName}</p>
        <h1 class="p-title">${esc(ex.name)}</h1>
        <div class="p-zones">${ex.zones.map(z => `<span class="chip sm">${ZONES[z]}</span>`).join('')}${ex.band != null && R.phase !== 'rest' ? `<span class="chip sm">${bandTag(ex)}</span>` : ''}</div>
        ${R.phase !== 'rest' ? FIG.svg(ex.id, 'Animación de ' + ex.name) : ''}
        ${center}
        ${R.phase !== 'rest' ? expl : ''}
      </div>
      <footer class="p-actions">
        ${primary}
        ${R.phase !== 'rest' ? `<div class="p-sec">
          <button class="btn text" data-action="pain">${icon('alert')} Me molesta</button>
          <button class="btn text" data-action="video" data-id="${ex.id}">${icon('video')} Ver vídeo</button>
          <button class="btn text" data-action="skipex">${icon('skip')} Saltar</button>
        </div>` : ''}
      </footer>`;
    FIG.mount(P);
  }

  function autoWeight(ex) {
    const R = S.run; R.wApplied = R.wApplied || {};
    if (S.weights[ex.id] == null) { // primera vez: un peso de partida prudente
      S.weights[ex.id] = !isDb(ex) ? 1 : ex.zones.includes('hombros') ? 2 : ex.zones[0] === 'brazos' ? 3 : (ex.zones.includes('piernas') || ex.zones.includes('gluteo')) ? 6 : 4;
      R.wApplied[ex.id] = 'Peso de partida orientativo. Si las últimas repeticiones salen fáciles, súbelo con +; si no salen bien, bájalo.';
      save(); return;
    }
    if (R.wApplied[ex.id] !== undefined || R.set !== 1) return;
    const a = weightAdvice(ex); const hold = a?.up ? holdWeights() : '';
    let msg = '';
    if (a?.set) { S.weights[ex.id] = a.set; msg = `${a.txt} Hoy, ${a.set} kg.`; }
    else if (a?.up && hold) msg = hold;
    else if (a?.up) { S.weights[ex.id] = a.up; msg = `${a.txt} Hoy subimos a ${a.up} kg; si no sale bien, baja con −.`; }
    else if (a) msg = `${a.txt} Prueba con ${a.down} kg.`;
    R.wApplied[ex.id] = msg;
    save();
  }
  function weightStepper(ex) {
    autoWeight(ex);
    const msg = S.run.wApplied[ex.id];
    const w = S.weights[ex.id];
    const hist = lastWeight(ex.id);
    return `<div class="weight">
      <span class="w-label">Peso</span>
      <div class="stepper">
        <button class="icon-btn sm" data-action="w-" aria-label="Menos peso">${icon('minus')}</button>
        <output id="wval">${w ?? '–'}</output>
        <button class="icon-btn sm" data-action="w+" aria-label="Más peso">${icon('plus')}</button>
      </div>
      <span class="w-unit">${weightLabel(ex)}</span>
      <p class="w-hint">${msg || (hist ? `La última vez: ${hist} kg. Si te sobraron más de 2 repeticiones, prueba a subir un poco.` : 'Elige un peso con el que las 2 últimas repeticiones cuesten, pero salgan bien.')}</p>
    </div>`;
  }
  function lastWeight(id) {
    for (let i = S.history.length - 1; i >= 0; i--) { const w = S.history[i].weights?.[id]; if (w) return w; }
    return null;
  }

  // El vídeo solo se carga al pulsar (más rápido y sin cookies de YouTube hasta entonces)
  function videoBox(ex) {
    const v = videoOf(ex);
    if (!v.id) return `<a class="btn secondary block" href="${v.url}" target="_blank" rel="noopener">${icon('video')} Buscar vídeos de la técnica</a>`;
    return `<div class="video" data-yt="${v.id}">
      <button class="video-poster" data-action="playvideo" aria-label="Reproducir vídeo de ${esc(ex.name)}">
        <img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy"><span class="play">${icon('play')}</span>
      </button>
      <p class="video-cap">Vídeo de <strong>${esc(v.channel || 'YouTube')}</strong>${v.lang && v.lang !== 'es' ? ' · en inglés' : ''} · <a href="${v.url}" target="_blank" rel="noopener">Abrir en YouTube</a></p>
    </div>`;
  }
  function playVideo(box) {
    const id = box.dataset.yt;
    box.querySelector('.video-poster').outerHTML = `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="Vídeo del ejercicio" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  }

  function explainFull(ex) {
    return `<div class="ex-why"><h3>Para qué sirve</h3><p>${esc(ex.why)}</p></div>
      <div class="ex-daily"><h3>En tu día a día</h3><p>${esc(ex.daily)}</p></div>
      <div><h3>Cómo se hace</h3><ol class="steps">${ex.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      ${ex.anchor ? `<p class="anchor"><strong>En la puerta:</strong> ${esc(ANCHOR[ex.anchor])} ${esc(ANCHOR.nota)}</p><button class="btn text" data-action="anchorhelp">${icon('info')} Cómo se monta, paso a paso</button>` : ''}</div>
      <div><h3>Qué debes notar</h3><p>${esc(ex.feel)}</p></div>
      <div><h3>Cuidado con</h3><ul class="mist">${ex.mistakes.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>
      <div class="back-note">${icon('heart')}<p><strong>Tu espalda:</strong> ${esc(ex.back)}</p></div>`;
  }

  function tick() {
    const R = S.run; if (!R) return;
    const now = Date.now();
    if (R._last) R.active = (R.active || 0) + Math.min(now - R._last, 180000);
    R._last = now;
    if (!R.endAt) return;
    const left = (R.endAt - Date.now()) / 1000;
    const el = $('#tval');
    if (el) el.textContent = R.phase === 'switch' || R.phase === 'prep' ? Math.max(0, Math.ceil(left)) : mmss(left);
    const k = `${R.i}|${R.phase}|${R.set}|${R.side}`;
    if (R._tk !== k) { R._tk = k; R._t0 = Date.now(); }
    const bar = $('#tbar');
    if (bar?.style) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left * 1000 / (R.endAt - R._t0 || 1)))})`;
    const sec = Math.ceil(left);
    if (sec !== R._lastBeep && sec <= 3 && sec > 0) {
      R._lastBeep = sec; beep(660, 0.08);
      if (el?.classList) { el.classList.remove("pulse"); void el.offsetWidth; el.classList.add("pulse"); }
    }
    if (left <= 0) { R._lastBeep = null; timerEnd(); }
  }

  function timerEnd() {
    const R = S.run; const it = curItem(); const ex = byId[it.id];
    R.endAt = null;
    if (R.phase === 'rest') { beep(880, 0.25); vibrate(200); R.phase = 'work'; R.justDone = null; save(); renderPlayer(); return; }
    if (R.phase === 'switch' || R.phase === 'prep') { beep(880, 0.2); R.phase = 'work'; R.endAt = Date.now() + it.secs * 1000; save(); renderPlayer(); return; }
    if (R.phase === 'work' && ex.type === 'time') {
      beep(880, 0.3); vibrate([120, 60, 120]);
      if (ex.perSide && R.side === 0) { R.side = 1; R.phase = 'switch'; R.endAt = Date.now() + 5000; save(); renderPlayer(); return; }
      setDone();
    }
  }

  function setDone() {
    const R = S.run; const it = curItem();
    S.seen[it.id] = true;
    R.side = 0; R.endAt = null;
    if (R.set < it.sets) {
      R.set++;
      if (it.rest > 0) { R.phase = 'rest'; R.endAt = Date.now() + it.rest * 1000; }
      else R.phase = 'work';
    } else {
      if (!R.done.includes(it.id)) R.done.push(it.id);
      if (it.block === 'main') R.justDone = it.id;
      nextItem(it.block === 'main' && it.rest > 0);
      return;
    }
    save(); renderPlayer();
  }
  function nextItem(withRest) {
    const R = S.run; const it = curItem();
    if (R.i >= R.routine.items.length - 1) { finishRun(); return; }
    R.i++; R.set = 1; R.side = 0;
    if (withRest) { R.phase = 'rest'; R.endAt = Date.now() + it.rest * 1000; }
    else { R.phase = 'work'; R.endAt = null; }
    save(); renderPlayer();
    $('#player')?.scrollTo?.(0, 0); window.scrollTo(0, 0);
  }
  function finishRun() {
    const R = S.run;
    if (!R.done.length) { S.run = null; save(); location.hash = '#/hoy'; toast('No se ha guardado: no llegaste a completar ningún ejercicio.'); return; }
    R.finishedAt = Date.now(); R.endAt = null;
    // Lo que quedó sin valorar se pregunta al final: de eso depende la progresión
    R.toRate = R.routine.items.filter(x => x.block === 'main' && R.done.includes(x.id) && !(R.rates || {})[x.id]).map(x => x.id);
    save();
    location.hash = '#/fin';
  }

  // Sonido / vibración / pantalla encendida
  let actx = null;
  function beep(freq, dur) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.25, actx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur + 0.02);
    } catch { /* sin audio */ }
  }
  function unlockAudio() {
    if (!S.sound) return;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume(); } catch { }
  }
  const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch { } };
  let wake = null;
  async function requestWake() { try { wake = await navigator.wakeLock?.request('screen'); } catch { } }
  function releaseWake() { try { wake?.release(); } catch { } wake = null; }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && location.hash.startsWith('#/sesion')) requestWake(); });

  // FIN
  let finShown = null;
  function vFin() {
    const R = S.run;
    if (!R) return vHoy();
    const fb = { back: R.back || null };
    const mins = Math.max(1, Math.round((R.active || R.finishedAt - R.startedAt) / 60000));
    const nDone = R.done.length;
    const F = focusOf(R.routine.focus);
    const backs = [['nada', 'Nada'], ['leve', 'Algo leve'], ['molestia', 'Molestias']];
    const rv = Object.values(R.rates || {});
    const avg = rv.length ? rv.reduce((a, b) => a + b, 0) / rv.length : null;
    let advice = '';
    if (fb.back === 'molestia') advice = 'Gracias por decirlo. Durante unos días te propondremos sesiones más suaves y apartaremos los ejercicios que te hayan molestado. Si las molestias se repiten o van a más, consúltalo con un fisioterapeuta antes de seguir.';
    else if (fb.back === 'leve') advice = 'Lo tenemos en cuenta: la próxima vez no subiremos peso. Si se repite, te propondremos algo más suave.';
    else if (fb.back && avg !== null && avg <= 1.4) advice = 'Casi todo te ha resultado fácil: la próxima vez subiremos peso o tiempo donde toque.';
    else if (fb.back && avg !== null && avg >= 2.6) advice = 'Ha sido una sesión dura. La próxima vez mantenemos los pesos; progresar no es sufrir.';
    else if (fb.back) advice = 'Así es justo como tiene que ser. Seguimos subiendo poco a poco.';
    return `<section class="welcome fin">
      <div class="welcome-body">
        <div class="fin-badge ${finShown === R.finishedAt ? 'still' : ''}" aria-hidden="true">${icon('check')}${finShown === R.finishedAt ? '' : `<i class="burst">${[...Array(12)].map((_, k) => `<b style="--a:${k * 30}deg;--d:${k % 2 ? 46 : 62}px"></b>`).join('')}</i>`}</div>
        <p class="eyebrow">Sesión completada</p>
        <h1 class="display">¡Hecho!</h1>
        <div class="fin-stats ${finShown === R.finishedAt ? 'still' : ''}">
          <div><strong>${mins}</strong><span>${mins === 1 ? 'minuto' : 'minutos'}</span></div>
          <div><strong>${nDone}</strong><span>ejercicios</span></div>
          <div><strong>${S.history.length + 1}</strong><span>sesiones en total</span></div>
        </div>
        <p class="lead small">${F.label}. Cada sesión cuenta: la constancia gana a la intensidad.</p>
        ${R.toRate?.length ? `<h2 class="h3 mt">¿Cómo te fue con esto?</h2><p class="muted small">Con tu respuesta ajustamos el peso y el nivel.</p>
        <ul class="fin-rate">${R.toRate.map(id => `<li><span>${esc(byId[id].name)}</span><div class="seg" role="group" aria-label="${esc(byId[id].name)}">${[[1, 'Fácil'], [2, 'Justo'], [3, 'Duro']].map(([v, l]) => `<button class="seg-b ${(R.rates || {})[id] === v ? 'on' : ''}" aria-pressed="${(R.rates || {})[id] === v}" data-action="finrate" data-id="${id}" data-v="${v}">${l}</button>`).join('')}</div></li>`).join('')}</ul>` : ''}
        <h2 class="h3 mt">¿Qué tal la espalda?</h2>
        <div class="seg" role="radiogroup">${backs.map(([v, l]) => `<button role="radio" aria-checked="${fb.back === v}" class="seg-b ${fb.back === v ? 'on' : ''}" data-action="fbback" data-v="${v}">${l}</button>`).join('')}</div>
        ${advice ? `<div class="card tip">${icon('info')}<p>${advice}</p></div>` : ''}
      </div>
      ${(() => { finShown = R.finishedAt; return ''; })()}<div class="welcome-actions"><span></span><button class="btn primary lg" data-action="savefin">Guardar y terminar</button></div>
    </section>`;
  }

  // AGENDA
  let weekOff = 0;
  function vAgenda() {
    const mon = addDays(mondayOf(new Date()), weekOff * 7);
    const days = [...Array(7)].map((_, i) => addDays(mon, i));
    const t = today();
    const label = weekOff === 0 ? 'Esta semana' : weekOff === 1 ? 'La semana que viene' : weekOff === -1 ? 'La semana pasada' : `Semana del ${mon.getDate()} de ${MONTHS[mon.getMonth()]}`;
    return `<header class="page-head">
        <p class="eyebrow">Agenda</p>
        <h1>Organiza tu semana</h1>
        <p class="lead small">Toca un día para planificar una sesión. ¿No te has organizado? No pasa nada: desde <a href="#/hoy">Hoy</a> puedes entrenar cuando quieras.</p>
      </header>
      ${programCard()}
      <div class="week-nav">
        <button class="icon-btn" data-action="wprev" aria-label="Semana anterior">${icon('back')}</button>
        <strong>${label}</strong>
        <button class="icon-btn flip" data-action="wnext2" aria-label="Semana siguiente">${icon('back')}</button>
      </div>
      <ul class="week">
        ${days.map(d => {
          const k = iso(d); const p = S.plan[k]; const done = S.history.filter(h => h.date.slice(0, 10) === k);
          const past = k < t;
          return `<li><button class="day ${k === t ? 'today' : ''} ${past ? 'past' : ''}" data-action="day" data-d="${k}" ${past ? 'disabled' : ''}>
            <span class="d-name">${DAYS_S[d.getDay()]}<strong>${d.getDate()}</strong></span>
            <span class="d-body">
              ${done.length ? done.map(h => `<span class="d-done">${icon('check')} ${focusOf(h.focus).label} · ${Math.round(h.duration / 60)} min</span>`).join('') : ''}
              ${p && !done.length ? `<span class="d-plan">${focusOf(p.focus).label} · ${p.minutes} min</span>` : ''}
              ${!p && !done.length ? `<span class="d-empty">${past ? 'Descanso' : 'Libre'}</span>` : ''}
            </span>
            ${icon('chevron')}
          </button></li>`;
        }).join('')}
      </ul>
      <button class="btn secondary block" data-action="quickplan">${icon('spark')} Planificar la semana de golpe</button>
      <div class="card tip mt">${icon('info')}<p><strong>¿Cuántos días?</strong> Con 2 sesiones de cuerpo completo a la semana ya notarás cambios en un mes. 3 es ideal. Lo importante es que sea algo que puedas mantener.</p></div>`;
  }

  function programCard() {
    if (!S.program) return `<section class="card program-cta">
        <p class="eyebrow">Mi plan</p>
        <h2 class="h3">Un plan de 8 semanas, paso a paso</h2>
        <p class="muted">Tú eliges qué días entrenas; nosotros lo organizamos: dos semanas para aprender la técnica, tres para ganar fuerza, una semana suave para recuperar y dos para afianzar.</p>
        <button class="btn primary" data-action="progsheet">${icon('spark')} Empezar mi plan</button>
      </section>`;
    const w = programWeek();
    const done = S.history.filter(h => h.date.slice(0, 10) >= S.program.start).length;
    const total = S.program.days.length * 8;
    if (w > 8) return `<section class="card program">
        <p class="eyebrow">Mi plan</p><h2 class="h3">¡Plan completado!</h2>
        <p>Has hecho ${done} sesiones en 8 semanas. Eso ya es un hábito. ¿Empezamos otro un poco más exigente?</p>
        <div class="btn-row"><button class="btn primary" data-action="progrestart">${icon('spark')} Nuevo plan</button></div>
      </section>`;
    if (w < 1) return `<section class="card program">
        <p class="eyebrow">Mi plan</p><h2 class="h3">Empieza el ${esc(fmtDate(S.program.start))}</h2>
        <p>8 semanas, ${S.program.days.length} ${S.program.days.length === 1 ? 'día' : 'días'} por semana. Hasta entonces puedes entrenar cuando quieras desde Hoy.</p>
        <div class="btn-row"><button class="btn secondary" data-action="reminders">${icon('bell')} Recordatorios</button><button class="btn text" data-action="progend">Terminar plan</button></div>
      </section>`;
    const ph = phaseNow();
    return `<section class="card program">
        <div class="prog-head">
          <div><p class="eyebrow">Mi plan · semana ${ph.week} de 8</p><h2 class="h3">${ph.label}</h2></div>
          <span class="prog-n"><strong>${done}</strong> de ${total}<small>sesiones</small></span>
        </div>
        <div class="prog-weeks" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<span class="${i < ph.week ? 'past' : i === ph.week ? 'cur' : ''} ${PHASES.find(p => p.weeks.includes(i)).key}"></span>`).join('')}</div>
        <p>${ph.desc}</p>
        <div class="btn-row">
          <button class="btn secondary" data-action="reminders">${icon('bell')} Recordatorios</button>
          <button class="btn text" data-action="progend">Terminar plan</button>
        </div>
      </section>`;
  }
  let pg = null;
  function progSheet() {
    pg = pg || { days: [0, 2, 4], minutes: S.last.minutes || 30, time: '19:00' };
    const names = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    openSheet(`<h2 class="h3">Tu plan de 8 semanas</h2>
      <p class="muted">¿Qué días te viene bien entrenar? Con 2 ya notarás cambios; 3 es lo ideal.</p>
      <div class="day-pick">${names.map((nm, i) => `<button class="day-b ${pg.days.includes(i) ? 'on' : ''}" data-action="pgday" data-v="${i}" aria-pressed="${pg.days.includes(i)}">${nm}</button>`).join('')}</div>
      <div class="seg mt">${[15, 30, 45, 60].map(m => `<button class="seg-b ${pg.minutes === m ? 'on' : ''}" data-action="pgmin" data-v="${m}" aria-pressed="${pg.minutes === m}">${m}<small>min</small></button>`).join('')}</div>
      <label class="field mt"><span>¿A qué hora te aviso?</span><input type="time" id="pgtime" value="${esc(pg.time)}"></label>
      <p class="muted small">No borramos lo que ya tengas en la agenda.</p>
      <div class="sheet-actions"><button class="btn ghost" data-action="closesheet">Cancelar</button><button class="btn primary" data-action="progsave" ${pg.days.length ? '' : 'disabled'}>Crear mi plan</button></div>`);
  }
  function programICS() {
    const P = S.program; if (!P) return;
    const start = parseISO(P.start); const end = addDays(start, 56);
    const [hh, mm] = (P.time || '19:00').split(':');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const ev = [];
    P.days.forEach(d => {
      let first = addDays(start, d);
      while (iso(first) < today()) first = addDays(first, 7);
      if (first >= end) return;
      const ds = iso(first).replace(/-/g, '');
      ev.push('BEGIN:VEVENT', `UID:plan-${P.start}-${d}@tu-entreno`, `DTSTAMP:${stamp}`,
        `DTSTART:${ds}T${hh}${mm}00`, 'DURATION:PT' + P.minutes + 'M',
        `RRULE:FREQ=WEEKLY;UNTIL=${iso(addDays(end, -1)).replace(/-/g, '')}T235959`,
        'SUMMARY:Tu entreno', 'DESCRIPTION:Abre tu app de entreno: la sesión de hoy ya está preparada.',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hoy toca entrenar', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT');
    });
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tu entreno//ES', ...ev, 'END:VCALENDAR'].join('\r\n');
    saveFile('mi-plan-entreno.ics', ics, 'text/calendar');
  }

  // EJERCICIOS
  let lib = { q: '', zone: 'todas', mine: true };
  function vEjercicios() {
    return `<header class="page-head"><p class="eyebrow">Biblioteca</p><h1>Ejercicios</h1>
      <p class="lead small">Cada ejercicio con su porqué, la técnica paso a paso y cómo cuidar la espalda.</p></header>
      <div class="lib-tools">
        <label class="search">${icon('search')}<input type="search" id="q" placeholder="Buscar ejercicio" value="${esc(lib.q)}" autocomplete="off" aria-label="Buscar ejercicio"></label>
        <div class="chips scroll" role="radiogroup" aria-label="Zona">
          ${[['todas', 'Todas'], ...Object.entries(ZONES)].map(([k, v]) => `<button role="radio" aria-checked="${lib.zone === k}" class="chip btn-chip ${lib.zone === k ? 'on' : ''}" data-action="zone" data-v="${k}">${v}</button>`).join('')}
        </div>
        <label class="toggle inline"><input type="checkbox" id="mine" ${lib.mine ? 'checked' : ''}><span class="tg-box">${icon('check')}</span><span>Solo con mi material</span></label>
      </div>
      <ul class="lib" id="lib">${libItems()}</ul>`;
  }
  function libItems() {
    const q = lib.q.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    const list = EX.filter(e => (lib.zone === 'todas' || e.zones.includes(lib.zone)) && (!lib.mine || hasEquip(e)) &&
      (!q || e.name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').includes(q)));
    if (!list.length) return `<li class="empty">No hay ejercicios con esos filtros.${lib.mine ? ' Prueba a desmarcar "Solo con mi material".' : ''}</li>`;
    return list.map(e => `<li><a href="#/ejercicio/${e.id}" class="lib-item">
      <span><strong>${esc(e.name)}</strong><small>${e.zones.map(z => ZONES[z]).join(' · ')} · ${e.equip.filter(x => x !== 'cuerpo').map(x => EQUIP[x].label).join(', ') || 'Sin material'}</small></span>
      ${S.seen[e.id] ? `<span class="badge done" title="Ya lo has hecho">${icon('check')}</span>` : ''}${icon('chevron')}
    </a></li>`).join('');
  }
  function vEjercicio(id) {
    const ex = byId[id]; if (!ex) return vEjercicios();
    const variant = (k, l) => ex[k] && byId[ex[k]] ? `<a class="variant" href="#/ejercicio/${ex[k]}"><small>${l}</small><strong>${esc(byId[ex[k]].name)}</strong>${icon('chevron')}</a>` : '';
    const lv = ['', 'Básico', 'Intermedio', 'Avanzado'][ex.level];
    return `<header class="page-head row">
        <button class="icon-btn" data-action="goback" aria-label="Volver">${icon('back')}</button>
        <div><p class="eyebrow">${lv} · ${ex.equip.filter(x => x !== 'cuerpo').map(x => EQUIP[x].label).join(', ') || 'Sin material'}${ex.opt ? ` (opcional: ${ex.opt.map(x => EQUIP[x].label.toLowerCase()).join(', ')})` : ''}</p><h1>${esc(ex.name)}</h1></div>
      </header>
      <div class="chips">${ex.zones.map(z => `<span class="chip">${ZONES[z]}</span>`).join('')}</div>
      <div class="detail-media">${FIG.svg(ex.id, 'Animación de ' + ex.name)}${videoBox(ex)}</div>
      ${st(ex.id).n ? `<p class="muted small">Lo has hecho ${st(ex.id).n} ${st(ex.id).n === 1 ? 'vez' : 'veces'}${mastered(ex.id) && ex.harder && byId[ex.harder] ? ` · ya lo dominas: puedes probar <a href="#/ejercicio/${ex.harder}">${esc(byId[ex.harder].name)}</a>` : ''}.</p>` : ''}
      <article class="card detail">${explainFull(ex)}
        <div><h3>Dosis recomendada</h3><p>${presc({ ...ex, sets: ex.sets })}${ex.rest ? ` · descanso ${ex.rest} s` : ''}</p>${ex.band != null ? `<p>${S.bands[ex.id] == null ? 'Empieza con la' : 'Ahora usas la'} ${bandTag(ex)}</p>` : ''}</div>
      </article>
      ${(ex.easier || ex.harder) ? `<div class="variants">${variant('easier', 'Versión más fácil')}${variant('harder', 'Siguiente paso')}</div>` : ''}`;
  }

  // RUTINA COMPARTIDA (por enlace, sin servidor)
  const BLOCKS = ['warm', 'main', 'cool'];
  function encodeRoutine(R) {
    const o = { f: R.focus, m: R.minutes, n: R.name || undefined, i: R.items.map(it => [it.id, BLOCKS.indexOf(it.block), it.sets, byId[it.id].type === 'time' ? it.secs : it.reps]) };
    return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeRoutine(str) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/')))));
      const items = (o.i || []).filter(x => Array.isArray(x) && Object.hasOwn(byId, x[0])).slice(0, 40).map(([id, b, sets, v]) => {
        const ex = byId[id]; const block = BLOCKS[b] || 'main';
        return {
          id, block, sets: Math.max(1, Math.min(6, Math.round(+sets) || 1)),
          reps: ex.type === 'time' ? ex.reps : String(v ?? ex.reps).slice(0, 30),
          secs: ex.type === 'time' ? Math.max(5, Math.min(600, Math.round(+v) || ex.secs)) : ex.secs,
          rest: block === 'main' ? ex.rest : 0,
        };
      });
      if (!items.length) return null;
      return { focus: Object.hasOwn(FOCUS, o.f) ? o.f : 'completo', minutes: Math.max(5, Math.min(120, +o.m || 30)), name: o.n ? String(o.n).slice(0, 60) : '', items, created: Date.now(), shared: true };
    } catch { return null; }
  }
  let sharedR = null;
  const routineSrc = () => location.hash.startsWith('#/compartida') ? sharedR : S.draft;
  function vCompartida(arg) {
    let code = arg; if (!code) { try { code = sessionStorage.getItem('entreno.share'); } catch { } }
    const R = code && decodeRoutine(code);
    sharedR = R;
    if (!R) return `<header class="page-head"><p class="eyebrow">Rutina compartida</p><h1>Este enlace no funciona</h1></header>
      <div class="card"><p>El enlace está incompleto o se ha cortado al copiarlo. Pide que te lo vuelvan a enviar.</p><a class="btn primary mt" href="#/hoy">Ir a Hoy</a></div>`;
    const missing = R.items.filter(it => !hasEquip(byId[it.id]));
    return `<header class="page-head"><p class="eyebrow">Te han compartido una rutina</p><h1>${esc(R.name || focusOf(R.focus).label)}</h1>
        <p class="lead small">${R.items.length} ejercicios · unos ${Math.round(estTotal(R.items) / 60)} minutos</p></header>
      ${missing.length ? `<div class="card tip warn">${icon('alert')}<p>Incluye material que no tienes marcado en Ajustes: ${missing.map(it => esc(byId[it.id].name)).join(', ')}.</p></div>` : ''}
      <section class="block"><ol class="ex-list">${R.items.map((it, i) => exRow(it, i, false)).join('')}</ol></section>
      <div class="sticky-cta">
        <button class="btn ghost nowrap" data-action="saveroutine">${icon('heart')} Guardar</button>
        <button class="btn primary lg" data-action="useshared">${icon('play')} Usar esta rutina</button>
      </div>`;
  }

  // PROGRESO
  // Primera y última marca de cada ejercicio con peso o banda
  function gains() {
    const g = {};
    S.history.forEach(h => {
      Object.entries(h.weights || {}).forEach(([id, v]) => { (g['w' + id] = g['w' + id] || { id, k: 'w', a: v, n: 0 }).z = v; g['w' + id].n++; });
      Object.entries(h.bands || {}).forEach(([id, v]) => { (g['b' + id] = g['b' + id] || { id, k: 'b', a: v, n: 0 }).z = v; g['b' + id].n++; });
    });
    return Object.values(g).filter(x => byId[x.id] && x.n >= 2).sort((x, y) => (y.z > y.a) - (x.z > x.a) || y.n - x.n).slice(0, 8);
  }
  function gainsCard() {
    const G = gains(); if (!G.length) return '';
    const show = (x, v) => x.k === 'w' ? `${String(v).replace('.', ',')} kg` : bandTag(byId[x.id], v);
    return `<section class="card"><h2 class="h3">De dónde partías y dónde estás</h2>
      <ul class="gains">${G.map(x => `<li><strong>${esc(byId[x.id].name)}</strong><span>${x.a === x.z ? `${show(x, x.z)} <small>${x.n} sesiones</small>` : `${show(x, x.a)} <b aria-label="a">→</b> ${show(x, x.z)}`}</span></li>`).join('')}</ul></section>`;
  }
  function backCard() {
    const B = S.history.filter(h => h.back).slice(-10); if (B.length < 2) return '';
    const L = { nada: 'bien', leve: 'algo leve', molestia: 'molestias' }; const ok = B.filter(h => h.back === 'nada').length;
    return `<section class="card"><h2 class="h3">Tu espalda</h2>
      <p>Sin molestias en <strong>${ok} de tus últimas ${B.length}</strong> sesiones.</p>
      <ol class="back-dots">${B.map(h => `<li class="${h.back}" aria-label="${esc(fmtDate(h.date.slice(0, 10)))}: ${L[h.back]}"></li>`).join('')}</ol>
      <p class="back-key"><span class="nada">bien</span><span class="leve">algo leve</span><span class="molestia">molestias</span></p></section>`;
  }
  function vProgreso() {
    const H = S.history;
    if (!H.length) return `<header class="page-head"><p class="eyebrow">Progreso</p><h1>Tu progreso</h1></header>
      <div class="empty-state card">${icon('progreso')}<h2 class="h3">Aquí verás tu evolución</h2><p>Cuando completes tu primera sesión aparecerán tus estadísticas: sesiones por semana, minutos entrenados y qué zonas has trabajado.</p><a class="btn primary" href="#/hoy">Hacer mi primera sesión</a></div>`;
    const now = new Date();
    const month = H.filter(h => { const d = parseISO(h.date.slice(0, 10)); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
    const mins = Math.round(H.reduce((a, h) => a + h.duration, 0) / 60);
    const weeks = [...Array(8)].map((_, i) => {
      const m = addDays(mondayOf(now), -7 * (7 - i)); const e = addDays(m, 7);
      return { m, n: H.filter(h => { const d = parseISO(h.date.slice(0, 10)); return d >= m && d < e; }).length };
    });
    let streak = 0; for (let i = weeks.length - 1; i >= 0; i--) { if (weeks[i].n) streak++; else if (i === weeks.length - 1) continue; else break; }
    const maxW = Math.max(3, ...weeks.map(w => w.n));
    const since = addDays(now, -30);
    const zc = {}; H.filter(h => parseISO(h.date.slice(0, 10)) >= since).forEach(h => h.exercises.forEach(id => {
      const ex = byId[id]; if (ex && ex.pattern !== 'movilidad' && ex.pattern !== 'estiramiento') ex.zones.forEach(z => zc[z] = (zc[z] || 0) + 1);
    }));
    const zmax = Math.max(1, ...Object.values(zc));
    const effortL = ['', 'Muy fácil', 'Fácil', 'Justo', 'Duro', 'Durísimo'];
    const backL = { nada: 'Espalda bien', leve: 'Espalda: algo leve', molestia: 'Espalda: molestias' };
    return `<header class="page-head"><p class="eyebrow">Progreso</p><h1>Tu progreso</h1></header>
      <div class="kpis">
        <div class="kpi"><strong>${H.length}</strong><span>sesiones</span></div>
        <div class="kpi"><strong>${month}</strong><span>este mes</span></div>
        <div class="kpi"><strong>${mins}</strong><span>minutos</span></div>
        <div class="kpi"><strong>${streak}</strong><span>${streak === 1 ? 'semana seguida' : 'semanas seguidas'}</span></div>
      </div>
      <section class="card">
        <h2 class="h3">Sesiones por semana</h2>
        <div class="bars" role="img" aria-label="Sesiones de las últimas 8 semanas: ${weeks.map(w => w.n).join(', ')}">
          ${weeks.map((w, i) => `<div class="bar ${i === 7 ? 'cur' : ''}"><span class="bv">${w.n || ''}</span><span class="bf" style="height:${(w.n / maxW) * 100}%"></span><small>${w.m.getDate()}/${w.m.getMonth() + 1}</small></div>`).join('')}
        </div>
      </section>
      ${gainsCard()}${backCard()}
      ${Object.keys(zc).length ? `<section class="card">
        <h2 class="h3">Zonas trabajadas (últimos 30 días)</h2>
        <ul class="hbars">${Object.entries(zc).sort((a, b) => b[1] - a[1]).map(([z, n]) => `<li><span>${ZONES[z]}</span><span class="hb"><span style="transform:scaleX(${n / zmax})"></span></span><small>${n}</small></li>`).join('')}</ul>
      </section>` : ''}
      <section>
        <h2 class="h3">Historial</h2>
        <ul class="hist">${[...H].reverse().slice(0, 30).map(h => `<li class="card">
          <div><strong>${focusOf(h.focus).label}</strong><small>${esc(fmtDate(h.date.slice(0, 10)))} · ${Math.round(h.duration / 60)} min · ${h.exercises.length} ejercicios</small></div>
          <div class="hist-tags">${h.effort ? `<span class="chip sm">${effortL[h.effort]}</span>` : ''}${h.back ? `<span class="chip sm ${h.back === 'molestia' ? 'warn' : ''}">${backL[h.back]}</span>` : ''}</div>
        </li>`).join('')}</ul>
      </section>
      <p class="fine">Esto es solo tuyo: se guarda en tu móvil y no lo ve nadie más.</p>`;
  }

  // AJUSTES
  function vAjustes() {
    return `<header class="page-head"><p class="eyebrow">Ajustes</p><h1>A tu manera</h1></header>
      <section class="card" id="instalar">
        <h2 class="h3">${icon('phone')} Instálala en tu móvil</h2>
        ${standalone() ? '<p class="muted">Ya la tienes instalada. Tus datos se guardan en este dispositivo.</p>' : `
        <p class="muted">Así se abre como una app, a pantalla completa, y tus datos están más protegidos.</p>
        ${installEvt ? `<button class="btn primary" data-action="install">Instalar ahora</button>` : ''}
        <div class="install-steps">
          ${isAndroid ? '' : `<div><h3>iPhone</h3>${IOS_STEPS}</div>`}
          ${isIOS ? '' : `<div><h3>Android</h3>${AND_STEPS}</div>`}
        </div>
        ${isAndroid ? '' : `<p class="muted small">En iPhone, la app instalada empieza de cero: no ve lo que hayas guardado en el navegador.${S.history.length ? ' Ya tienes sesiones hechas aquí: antes de instalarla, pulsa «Descargar copia» más abajo y, en la app, «Restaurar copia».' : ''}</p>`}`}
      </section>
      <section class="card">
        <h2 class="h3">Mi material</h2>
        <p class="muted">Las rutinas solo usan lo que marques. Tu cuerpo, una silla y el sofá siempre cuentan.</p>
        <div class="toggles">${equipToggles()}</div>
        <a class="btn secondary block mt" href="#/material">${icon('info')} Qué es cada cosa y cómo se usa</a>
      </section>
      <section class="card">
        <h2 class="h3">Mi nivel</h2>
        <div class="radio-cards">${levelCards()}</div>
      </section>
      <section class="card">
        <h2 class="h3">Explicaciones durante el entreno</h2>
        <div class="seg" role="radiogroup">${[['first', 'Solo la primera vez'], ['always', 'Siempre'], ['never', 'Recogidas']].map(([k, l]) => `<button role="radio" aria-checked="${S.explain === k}" class="seg-b ${S.explain === k ? 'on' : ''}" data-action="explain" data-v="${k}">${l}</button>`).join('')}</div>
      </section>
      <section class="card">
        <label class="toggle"><input type="checkbox" id="sound" ${S.sound ? 'checked' : ''}><span class="tg-box">${icon('check')}</span><span>Avisos sonoros en temporizadores</span></label>
      </section>
      <section class="card">
        <h2 class="h3">Tus datos</h2>
        <p class="muted">Son solo tuyos: se guardan en este móvil y no los ve nadie más. Si cambias de móvil, descarga una copia aquí y restáurala en el nuevo.${S.backupN ? ` Última copia: con ${S.backupN} de tus ${S.history.length} sesiones.` : ''}</p>
        <div class="btn-row">
          <button class="btn secondary" data-action="export">Descargar copia</button>
          <label class="btn secondary">Restaurar copia<input type="file" id="import" accept="application/json" hidden></label>
        </div>
        <button class="btn text danger mt" data-action="reset">Borrar todos mis datos</button>
      </section>
      <p class="fine">Esta app es una guía de entrenamiento general y no sustituye el consejo de un profesional sanitario. Si tienes dolor persistente, consulta a un fisioterapeuta.</p>`;
  }

  // ───────────────── Hoja inferior (sheet) ─────────────────
  const sheetEl = $('#sheet');
  let sheetT = null;
  function openSheet(html) {
    clearTimeout(sheetT);
    toastEl.classList.remove('show');
    sheetEl.innerHTML = `<div class="sheet-backdrop" data-action="closesheet"></div><div class="sheet-panel" role="dialog" aria-modal="true">${html}</div>`;
    sheetEl.hidden = false;
    requestAnimationFrame(() => sheetEl.classList.add('open'));
    setTimeout(() => sheetEl.querySelector('button, a, input')?.focus(), 50);
  }
  function closeSheet(instant) {
    if (sheetEl.hidden) return;
    sheetEl.classList.remove('open');
    if (instant) { sheetEl.hidden = true; sheetEl.innerHTML = ''; return; }
    sheetT = setTimeout(() => { sheetEl.hidden = true; sheetEl.innerHTML = ''; }, 220);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  let daySel = null;
  function daySheet(d) {
    const p = S.plan[d];
    daySel = { d, focus: p?.focus || suggestFocus(), minutes: p?.minutes || S.last.minutes || 30 };
    renderDaySheet();
  }
  function renderDaySheet() {
    const { d, focus, minutes } = daySel;
    const p = S.plan[d];
    openSheet(`<h2 class="h3">${esc(fmtDate(d).replace(/^./, c => c.toUpperCase()))}</h2>
      <p class="muted">¿Qué te gustaría hacer este día?</p>
      <div class="focus-list">${Object.entries(FOCUS).map(([k, f]) => `<button class="chip btn-chip ${focus === k ? 'on' : ''}" data-action="dsfocus" data-v="${k}" aria-pressed="${focus === k}">${f.label}</button>`).join('')}</div>
      <div class="seg mt">${[15, 30, 45, 60].map(m => `<button class="seg-b ${minutes === m ? 'on' : ''}" data-action="dsmin" data-v="${m}" aria-pressed="${minutes === m}">${m}<small>min</small></button>`).join('')}</div>
      <div class="sheet-actions">
        ${p ? `<button class="btn text danger" data-action="dsdel">Quitar</button>` : '<span></span>'}
        <button class="btn primary" data-action="dssave">${p ? 'Guardar cambios' : 'Planificar'}</button>
      </div>
      ${p ? `<button class="btn text block" data-action="ics" data-d="${d}">${icon('cal')} Añadir a mi calendario</button>` : ''}
      ${d === today() ? `<button class="btn secondary block" data-action="dsnow">${icon('play')} Entrenar ahora</button>` : ''}`);
  }

  let qp = null;
  function quickPlanSheet() {
    qp = qp || { days: [0, 2, 4], minutes: S.last.minutes || 30 };
    const names = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const mon = addDays(mondayOf(new Date()), weekOff * 7);
    const future = [...qp.days].sort().filter(d => planable(iso(addDays(mon, d))));
    const n = future.length;
    const rot = autoFoci(n);
    openSheet(`<h2 class="h3">Planificar la semana</h2>
      <p class="muted">Elige qué días quieres entrenar. Repartimos las sesiones para que trabajes todo el cuerpo y descanses entre medias.</p>
      <div class="day-pick">${names.map((nm, i) => `<button class="day-b ${qp.days.includes(i) ? 'on' : ''}" data-action="qpday" data-v="${i}" aria-pressed="${qp.days.includes(i)}">${nm}</button>`).join('')}</div>
      <div class="seg mt">${[15, 30, 45, 60].map(m => `<button class="seg-b ${qp.minutes === m ? 'on' : ''}" data-action="qpmin" data-v="${m}" aria-pressed="${qp.minutes === m}">${m}<small>min</small></button>`).join('')}</div>
      ${n ? `<ul class="qp-preview">${future.map((d, i) => `<li><strong>${names[d]}</strong> ${focusOf(rot[i]).label}</li>`).join('')}</ul>` : `<p class="muted">${qp.days.length ? 'Esos días ya han pasado esta semana.' : 'Elige al menos un día.'}</p>`}
      <div class="sheet-actions"><button class="btn ghost" data-action="closesheet">Cancelar</button><button class="btn primary" data-action="qpsave" ${n ? '' : 'disabled'}>Planificar ${weekOff === 0 ? 'esta semana' : 'la semana'}</button></div>`);
  }
  // Se puede planificar a partir de hoy, salvo que hoy ya se haya entrenado
  const planable = k => k > today() || (k === today() && !doneOn(k));
  function autoFoci(n) {
    return ({ 0: [], 1: ['completo'], 2: ['completo', 'completo'], 3: ['piernas', 'superior', 'core'], 4: ['piernas', 'superior', 'core', 'completo'], 5: ['piernas', 'superior', 'core', 'completo', 'movilidad'], 6: ['piernas', 'superior', 'core', 'completo', 'movilidad', 'completo'], 7: ['piernas', 'superior', 'core', 'movilidad', 'completo', 'movilidad', 'completo'] })[n];
  }

  function painSheet() {
    const ex = byId[curItem().id];
    const easier = ex.easier && byId[ex.easier] && hasEquip(byId[ex.easier]) && !painRecent(ex.easier) ? byId[ex.easier] : null;
    openSheet(`<h2 class="h3">${icon('alert')} Vamos a parar un momento</h2>
      <div class="pain-text">
        <p><strong>Si es un pinchazo, un dolor que va a más o que baja por la pierna:</strong> no sigas con este ejercicio hoy. Haz solo la vuelta a la calma y, si se repite, consúltalo con un fisioterapeuta.</p>
        <p><strong>Si es una incomodidad leve:</strong> prueba a reducir el recorrido, bajar el peso o pasar a una versión más fácil.</p>
      </div>
      <div class="sheet-stack">
        ${easier ? `<button class="btn primary block" data-action="toeasier">Cambiar a: ${esc(easier.name)}</button>` : ''}
        <button class="btn secondary block" data-action="skipex" data-pain="1">Saltar este ejercicio</button>
        <button class="btn secondary block" data-action="tocool">Ir a la vuelta a la calma</button>
        <button class="btn ghost block" data-action="closesheet">Seguir, era cansancio</button>
      </div>`);
  }

  // ───────────────── Aviso con deshacer ─────────────────
  const toastEl = $('#toast'); let toastT = null; let undoFn = null;
  function toast(msg, undo) {
    undoFn = undo || null;
    toastEl.innerHTML = `<span>${msg}</span>${undo ? '<button class="btn text" data-action="undo">Deshacer</button>' : ''}`;
    toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.classList.remove('show'); undoFn = null; }, 4500);
  }

  // ───────────────── Acciones ─────────────────
  const A = {
    wnext() {
      if (welcomeStep < welcomeSteps().length - 1) { welcomeStep++; app.classList.remove('enter'); void app.offsetWidth; app.innerHTML = vWelcome(); app.classList.add('enter'); window.scrollTo(0, 0); return; }
      S.onboarded = true; save();
      let sh = null; try { sh = sessionStorage.getItem('entreno.share'); } catch { }
      location.hash = sh ? '#/compartida/' + sh : '#/hoy';
    },
    wback() { welcomeStep = Math.max(0, welcomeStep - 1); app.innerHTML = vWelcome(); window.scrollTo(0, 0); },
    pickmin(el) { pick.minutes = +el.dataset.v; rerender(); },
    pickfocus(el) { pick.focus = el.dataset.v; rerender(); },
    build() {
      S.last = { ...pick };
      S.draft = buildRoutine(pick.focus, pick.minutes); save();
      location.hash = '#/rutina';
    },
    rebuild() { S.draft = buildRoutine(S.draft.focus, S.draft.minutes); save(); rerender(); toast('Nueva combinación lista'); },
    swap(el) {
      const i = +el.dataset.i; const it = S.draft.items[i]; const ex = byId[it.id];
      const used = new Set(S.draft.items.map(x => x.id));
      let c = candidates(ex.pattern, used, focusOf(S.draft.focus).gentle)[0];
      if (!c) { // otro patrón de las mismas zonas
        c = EX.filter(e => !used.has(e.id) && hasEquip(e) && !painRecent(e.id) && e.level <= userLevel(focusOf(S.draft.focus).gentle) && e.pattern !== 'movilidad' && e.pattern !== 'estiramiento' && e.zones[0] === ex.zones[0])[0];
      }
      if (!c) { toast('No hay otra opción con tu material'); return; }
      S.draft.items[i] = { ...makeItem(c.id, 'main', S.draft.minutes, focusOf(S.draft.focus).gentle), sets: it.sets };
      save(); rerender(); toast(`Cambiado por ${esc(c.name)}`);
    },
    remove(el) {
      const i = +el.dataset.i; const prev = S.draft.items[i];
      S.draft.items.splice(i, 1); save(); rerender();
      toast(`${esc(byId[prev.id].name)} quitado`, () => { S.draft.items.splice(i, 0, prev); save(); rerender(); });
    },
    undo() { if (undoFn) { undoFn(); undoFn = null; toastEl.classList.remove('show'); } },
    start() {
      if (!S.introSeen) { location.hash = '#/antes'; return; }
      beginRun();
    },
    introok() { S.introSeen = true; save(); beginRun(); },
    go() { beep(520, 0.05); const R = S.run; R.phase = 'prep'; R.endAt = Date.now() + 5000; save(); renderPlayer(); },
    setdone() { vibrate(30); setDone(); },
    finishset() { const ex = byId[curItem().id]; const R = S.run; if (R.phase === 'switch' || R.phase === 'prep') { R.phase = 'work'; R.endAt = Date.now() + curItem().secs * 1000; save(); renderPlayer(); return; } if (ex.perSide && R.side === 0) { R.side = 1; R.phase = 'switch'; R.endAt = Date.now() + 5000; save(); renderPlayer(); } else setDone(); },
    addrest() { S.run.endAt += 15000; save(); tick(); },
    skiprest() { S.run.endAt = Date.now(); tick(); },
    skipex(el) { closeSheet(true); if (el?.dataset?.pain) markPain(); S.run.skipped.push(curItem().id); nextItem(false); },
    tocool() {
      closeSheet(true);
      const R = S.run; const k = R.routine.items.findIndex((x, i) => i > R.i && x.block === 'cool');
      R.pain = true; markPain();
      if (k < 0) { finishRun(); return; }
      R.i = k; R.set = 1; R.side = 0; R.phase = 'work'; R.endAt = null; save(); renderPlayer();
    },
    toeasier() {
      closeSheet(true);
      const R = S.run; const it = curItem(); const e = byId[byId[it.id].easier]; markPain();
      R.routine.items[R.i] = { ...makeItem(e.id, it.block, R.routine.minutes), sets: it.sets };
      R.set = Math.min(R.set, it.sets); R.phase = 'work'; R.endAt = null; R.side = 0; R.pain = true;
      save(); renderPlayer(); toast(`Cambiado a ${esc(e.name)}`);
    },
    pain() { painSheet(); },
    'w+'() { stepW(+1); }, 'w-'() { stepW(-1); },
    'b+'() { stepB(+1); }, 'b-'() { stepB(-1); },
    anchorhelp() { openSheet(`<h2 class="h3">Cómo montar la banda en la puerta</h2>${anchorGuide()}<button class="btn primary block mt" data-action="closesheet">Entendido</button>`); },
    matok() { S.matSeen = true; save(); location.hash = '#/hoy'; },
    quit() {
      const n = S.run.done.length;
      openSheet(`<h2 class="h3">¿Lo dejamos aquí?</h2>
        <p class="muted">${n ? `Llevas ${n} ${n === 1 ? 'ejercicio hecho' : 'ejercicios hechos'}. Una sesión corta también cuenta.` : 'Todavía no has completado ningún ejercicio.'}</p>
        <div class="sheet-stack">
          <button class="btn primary block" data-action="closesheet">Seguir entrenando</button>
          ${n ? '<button class="btn secondary block" data-action="endrun">Terminar y guardar lo hecho</button>' : ''}
          <button class="btn secondary block" data-action="pauserun">Continuar más tarde</button>
          <button class="btn text danger block" data-action="droprun">Descartar esta sesión</button>
        </div>`);
    },
    endrun() { closeSheet(true); finishRun(); },
    pauserun() { const R = S.run; R.endAt = null; R.phase = 'work'; R.justDone = null; save(); location.hash = '#/hoy'; },
    droprun() { const prev = S.run; prev.endAt = null; prev.phase = 'work'; S.run = null; save(); location.hash = '#/hoy'; setTimeout(() => toast('Sesión descartada', () => { S.run = prev; save(); rerender(); }), 50); },
    finrate(el) { const R = S.run; R.rates = R.rates || {}; R.rates[el.dataset.id] = +el.dataset.v; save(); rerender(); },
    fbback(el) { S.run.back = el.dataset.v; save(); rerender(); },
    savefin() {
      const unlocked = commitRun(); location.hash = '#/hoy';
      setTimeout(() => toast(unlocked.length ? `¡Nivel desbloqueado! Ya puedes hacer: ${esc(unlocked.join(', '))}` : 'Sesión guardada. ¡Bien hecho!'), 50);
    },
    wprev() { weekOff--; rerender(); }, wnext2() { weekOff++; rerender(); },
    day(el) { daySheet(el.dataset.d); },
    dsfocus(el) { daySel.focus = el.dataset.v; renderDaySheet(); },
    dsmin(el) { daySel.minutes = +el.dataset.v; renderDaySheet(); },
    dssave() { S.plan[daySel.d] = { focus: daySel.focus, minutes: daySel.minutes }; save(); closeSheet(); rerender(); toast('Sesión planificada'); },
    dsdel() {
      const d = daySel.d, prev = S.plan[d]; delete S.plan[d]; save(); closeSheet(); rerender();
      toast('Sesión quitada', () => { S.plan[d] = prev; save(); rerender(); });
    },
    dsnow() { pick = { focus: daySel.focus, minutes: daySel.minutes }; closeSheet(true); A.build(); },
    ics(el) { downloadICS(el.dataset.d); },
    quickplan() { quickPlanSheet(); },
    qpday(el) { const v = +el.dataset.v; qp.days = qp.days.includes(v) ? qp.days.filter(x => x !== v) : [...qp.days, v]; quickPlanSheet(); },
    qpmin(el) { qp.minutes = +el.dataset.v; quickPlanSheet(); },
    qpsave() {
      const mon = addDays(mondayOf(new Date()), weekOff * 7);
      const keys = [...qp.days].sort().map(d => iso(addDays(mon, d))).filter(planable);
      if (!keys.length) { closeSheet(); toast('Esos días ya han pasado. Prueba con la semana que viene.'); return; }
      const rot = autoFoci(keys.length);
      const prev = {}; for (let i = 0; i < 7; i++) { const k = iso(addDays(mon, i)); if (k >= today()) { prev[k] = S.plan[k]; delete S.plan[k]; } }
      keys.forEach((k, i) => { S.plan[k] = { focus: rot[i], minutes: qp.minutes }; });
      save(); closeSheet(); rerender();
      toast('Semana planificada', () => { Object.entries(prev).forEach(([k, v]) => { if (v) S.plan[k] = v; else delete S.plan[k]; }); save(); rerender(); });
    },
    closesheet() { closeSheet(); },
    video(el) {
      const ex = byId[el.dataset.id];
      openSheet(`<h2 class="h3">${esc(ex.name)}</h2>${videoBox(ex)}<div class="sheet-actions"><span></span><button class="btn primary" data-action="closesheet">Volver al ejercicio</button></div>`);
      const b = sheetEl.querySelector('.video[data-yt]'); if (b) playVideo(b);
    },
    playvideo(el) { playVideo(el.closest('.video')); },
    rate(el) { const R = S.run; if (!R.justDone) return; R.rates = R.rates || {}; R.rates[R.justDone] = +el.dataset.v; vibrate(15); save(); renderPlayer(); },
    saveroutine() {
      const src = routineSrc(); if (!src) return;
      openSheet(`<h2 class="h3">Guardar rutina</h2><p class="muted">Ponle un nombre para encontrarla rápido en Hoy.</p>
        <label class="field"><span>Nombre</span><input id="rname" maxlength="40" value="${esc(src.name || focusOf(src.focus).label + ' · ' + src.minutes + ' min')}"></label>
        <div class="sheet-actions"><button class="btn ghost" data-action="closesheet">Cancelar</button><button class="btn primary" data-action="dosave">Guardar</button></div>`);
    },
    dosave() {
      const src = routineSrc(); const name = (($('#rname')?.value || '').trim() || 'Mi rutina').slice(0, 40);
      S.saved = [{ ...structuredClone(src), name, shared: false }, ...S.saved].slice(0, 12);
      if (src === S.draft) S.draft.name = name;
      save(); closeSheet(); rerender(); toast('Guardada. La tienes en Hoy.');
    },
    async share() {
      const R = S.draft; if (!R) return;
      const url = location.href.split('#')[0] + '#/compartida/' + encodeRoutine(R);
      try { if (navigator.share) { await navigator.share({ title: R.name || 'Rutina de entreno', text: 'Te paso esta rutina de entreno:', url }); return; } }
      catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(url); toast('Enlace copiado. Pégalo en un mensaje.'); }
      catch { openSheet(`<h2 class="h3">Enlace de la rutina</h2><p class="muted">Cópialo y envíalo por mensaje.</p><textarea class="share-url" readonly rows="4">${esc(url)}</textarea><div class="sheet-actions"><span></span><button class="btn primary" data-action="closesheet">Hecho</button></div>`); }
    },
    useshared() {
      if (!sharedR) return;
      S.draft = structuredClone(sharedR); save();
      try { sessionStorage.removeItem('entreno.share'); } catch { }
      location.hash = '#/rutina';
    },
    loadsaved(el) { S.draft = { ...structuredClone(S.saved[+el.dataset.i]), created: Date.now() }; save(); location.hash = '#/rutina'; },
    delsaved(el) {
      const i = +el.dataset.i; const prev = S.saved[i]; S.saved.splice(i, 1); save(); rerender();
      toast(`${esc(prev.name)} borrada`, () => { S.saved.splice(i, 0, prev); save(); rerender(); });
    },
    hideinstall() { S.installHint = false; save(); rerender(); },
    async install() { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => { }); installEvt = null; if (location.hash.startsWith('#/bienvenida')) app.innerHTML = vWelcome(); else rerender(); },
    progsheet() { progSheet(); },
    progrestart() { S.program = null; save(); progSheet(); },
    pgday(el) { const v = +el.dataset.v; pg.time = $('#pgtime')?.value || pg.time; pg.days = pg.days.includes(v) ? pg.days.filter(x => x !== v) : [...pg.days, v].sort(); progSheet(); },
    pgmin(el) { pg.minutes = +el.dataset.v; pg.time = $('#pgtime')?.value || pg.time; progSheet(); },
    progsave() {
      pg.time = $('#pgtime')?.value || pg.time;
      const days = [...pg.days].sort(); let mon = mondayOf(new Date());
      // Si ya ha pasado más de la mitad de los días elegidos, se empieza el lunes
      const next = days.filter(d => planable(iso(addDays(mon, d)))).length < days.length / 2;
      if (next) mon = addDays(mon, 7);
      const rot = autoFoci(days.length); const prevPlan = { ...S.plan };
      for (let w = 0; w < 8; w++) days.forEach((d, j) => {
        const k = iso(addDays(mon, w * 7 + d));
        if (planable(k) && !S.plan[k]) S.plan[k] = { focus: rot[j], minutes: pg.minutes, prog: true };
      });
      S.program = { start: iso(mon), days, minutes: pg.minutes, time: pg.time };
      save(); closeSheet(); weekOff = 0; rerender();
      toast(next ? 'Plan creado: empieza el lunes' : 'Plan creado: 8 semanas en tu agenda', () => { S.program = null; S.plan = prevPlan; save(); rerender(); });
    },
    reminders() { programICS(); toast(isIOS ? 'Elige Calendario para añadir los avisos' : 'Abre el archivo descargado para añadir los avisos a tu calendario'); },
    progend() {
      if (!confirm('¿Terminar el plan? Se quitarán de la agenda las sesiones del plan que aún no has hecho. Tu historial se queda.')) return;
      Object.keys(S.plan).forEach(k => { if (S.plan[k].prog && k >= today() && !doneOn(k)) delete S.plan[k]; });
      S.program = null; save(); rerender();
    },
    zone(el) { lib.zone = el.dataset.v; rerender(); },
    goback() { history.length > 1 ? history.back() : (location.hash = '#/ejercicios'); },
    explain(el) { S.explain = el.dataset.v; save(); rerender(); },
    async export() {
      const ok = await saveFile(`mi-entreno-${today()}.json`, JSON.stringify(S, null, 2), 'application/json');
      if (ok) { S.backupN = S.backupAsk = S.history.length; save(); rerender(); }
    },
    backuplater() { S.backupAsk = S.history.length; save(); rerender(); },
    reset() {
      if (confirm('Se borrarán tu historial, tu agenda y tus ajustes de este dispositivo. No se puede deshacer. ¿Seguro?')) {
        localStorage.removeItem(KEY); S = load(); welcomeStep = 0; pick = null; location.hash = '#/bienvenida'; route();
      }
    },
  };

  function stepW(d) {
    const ex = byId[curItem().id];
    const cur = S.weights[ex.id];
    if (cur == null) S.weights[ex.id] = isDb(ex) ? 4 : 1;
    else {
      const step = cur < 4 || (d < 0 && cur <= 4) ? 0.5 : 1;
      S.weights[ex.id] = Math.max(0.5, Math.min(maxKg(ex), +(cur + d * step).toFixed(1)));
    }
    save();
    const o = $('#wval'); if (o) o.textContent = S.weights[ex.id];
  }

  function markPain() { const R = S.run; if (!R) return; R.painIds = [...new Set([...(R.painIds || []), curItem().id])]; }

  // Pasa la sesión en curso al historial y actualiza la progresión
  function commitRun() {
    const R = S.run; const unlocked = [];
    if (!R || !R.done.length) { S.run = null; save(); return unlocked; }
    const weights = {}; R.done.forEach(id => { if (S.weights[id] && usesWeight(byId[id])) weights[id] = S.weights[id]; });
    const date = iso(new Date(R.startedAt));
    const bands = {}; R.done.forEach(id => { if (byId[id].band != null && !byId[id].bandFixed) bands[id] = bandIdx(byId[id]); });
    const main = new Set(R.routine.items.filter(x => x.block === 'main').map(x => x.id));
    const rates = R.rates || {};
    R.done.forEach(id => {
      const ex = byId[id]; const was = mastered(id);
      const s2 = S.stats[id] = S.stats[id] || { n: 0, log: [] };
      s2.n++; s2.last = date;
      if (main.has(id)) s2.m = (s2.m || 0) + 1;
      const r = rates[id] || null;
      if (r || weights[id]) s2.log = [...(s2.log || []), { w: weights[id] || null, b: bands[id] ?? null, r, d: date }].slice(-6);
      if (ex.type === 'time' && r) s2.plus = Math.max(-10, Math.min(ex.secs, (s2.plus || 0) + (r === 1 ? 10 : r === 3 ? -5 : 0)));
      const h = byId[ex.harder];
      if (!was && mastered(id) && h && hasEquip(h)) unlocked.push(h.name);
    });
    (R.painIds || []).forEach(id => { (S.stats[id] = S.stats[id] || { n: 0, log: [] }).painAt = date; });
    const rv = Object.values(rates);
    S.history.push({
      id: Date.now(), date: date + 'T' + new Date(R.startedAt).toTimeString().slice(0, 5),
      focus: R.routine.focus, minutes: R.routine.minutes, duration: Math.round((R.active || (R.finishedAt || Date.now()) - R.startedAt) / 1000),
      exercises: R.done, skipped: R.skipped, rates, effort: rv.length ? Math.round(1 + (rv.reduce((x, y) => x + y, 0) / rv.length - 1) * 2) : null,
      back: R.back || null, pain: !!R.pain, weights, bands,
    });
    S.run = null; S.draft = null; pick = null; save();
    return unlocked;
  }

  function beginRun() {
    const routine = structuredClone(S.draft);
    if (S.run) { commitRun(); S.draft = routine; } // había otra a medias: lo hecho se guarda
    S.run = { routine: structuredClone(routine), i: 0, set: 1, side: 0, phase: 'work', endAt: null, startedAt: Date.now(), done: [], skipped: [] };
    save(); location.hash = '#/sesion';
  }

  async function saveFile(name, text, type) {
    const blob = new Blob([text], { type });
    if (isIOS) {
      try { const f = new File([blob], name, { type }); if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return true; } }
      catch (e) { if (e?.name === 'AbortError') return false; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return true;
  }

  function downloadICS(d) {
    const p = S.plan[d]; if (!p) return;
    const ds = d.replace(/-/g, ''); const nd = iso(addDays(parseISO(d), 1)).replace(/-/g, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tu entreno//ES', 'BEGIN:VEVENT',
      `UID:${ds}-${p.focus}@tu-entreno`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${ds}`, `DTEND;VALUE=DATE:${nd}`,
      `SUMMARY:Entreno: ${focusOf(p.focus).label} (${p.minutes} min)`,
      'DESCRIPTION:Abre tu app de entreno y pulsa Preparar mi rutina.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    saveFile(`entreno-${d}.ics`, ics, 'text/calendar');
  }

  function rerender() {
    const y = window.scrollY;
    const [, r = 'hoy', arg] = location.hash.split('/');
    const views = { hoy: vHoy, rutina: vRutina, agenda: vAgenda, ejercicios: vEjercicios, progreso: vProgreso, ajustes: vAjustes, fin: vFin, compartida: vCompartida, ejercicio: vEjercicio };
    // sin animación de entrada: es un cambio dentro de la misma pantalla
    if (views[r]) { app.classList.remove('enter'); app.innerHTML = views[r](arg); FIG.mount(app); window.scrollTo(0, y); }
  }

  // Delegación de eventos
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (S.run) unlockAudio();
    const fn = A[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.equip) { S.equip[t.dataset.equip] = t.checked; save(); }
    else if (t.name === 'level') { S.level = +t.value; save(); }
    else if (t.id === 'sound') { S.sound = t.checked; save(); }
    else if (t.id === 'mine') { lib.mine = t.checked; $('#lib').innerHTML = libItems(); }
    else if (t.id === 'import' && t.files[0]) {
      t.files[0].text().then(txt => {
        try { const d = JSON.parse(txt); if (!d || !Array.isArray(d.history)) throw 0; S = Object.assign(structuredClone(DEFAULT), d); S.backupN = S.backupAsk = S.history.length; pick = null; save(); toast('Copia restaurada'); rerender(); }
        catch { toast('Ese archivo no es una copia válida'); }
      });
    }
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') { lib.q = e.target.value; $('#lib').innerHTML = libItems(); } });

  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
})();
