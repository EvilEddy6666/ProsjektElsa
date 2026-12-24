// Spillflyt: meny, nedtelling, kjøring, mål og reprise. Styring fra tastatur, håndkontroll og berøring.
(() => {
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], kropp = document.body;
  const FORERE = { aksel: { navn: 'Aksel', nr: 26, bilde: GRAFIKK.r26, farge: '#844C82' }, jakob: { navn: 'Jakob', nr: 28, bilde: GRAFIKK.r28, farge: '#2F72AA' } };
  const BANER = {
    is: { navn: 'Isbanen', ting: 'Lysglimt', alle: 'Lysglimtene', medalje: [[150000, 'Gull'], [90000, 'Sølv'], [35000, 'Bronse']] },
    jul: { navn: 'Julebanen', ting: 'Sukkerstenger', alle: 'sukkerstengene', medalje: [[170000, 'Gull'], [100000, 'Sølv'], [40000, 'Bronse']] }
  };
  const lagre = { hent() { try { return JSON.parse(localStorage.getItem('elsa-spill')) || {}; } catch { return {}; } }, sett(o) { try { localStorage.setItem('elsa-spill', JSON.stringify(o)); } catch { } } };
  const L = Object.assign({ forer: Math.random() < .5 ? 'aksel' : 'jakob', modus: 'runde', lys: 'skumring', lyd: 'alt', kam: 0, rekord: {} }, lagre.hent());
  if (!BANER[L.bane]) { L.bane = 'jul'; L.lys = 'natt'; } // julebanen om natta er det første man møter
  Bane.velg(L.bane); const rk = f => L.bane === 'is' ? f : L.bane + ':' + f; // rekorder per bane og fører
  const tall = n => Math.round(n).toLocaleString('nb-NO'), klokke = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
  const beroring = matchMedia('(pointer:coarse)').matches; if (beroring) kropp.classList.add('touch');
  const kval = +(new URLSearchParams(location.search).get('kval') ?? (beroring ? 1 : 2));

  let ren; const lerret = $('#lerret');
  try { ren = new THREE.WebGLRenderer({ canvas: lerret, antialias: true, powerPreference: 'high-performance' }); }
  catch { $('#feil').hidden = false; $('#feil').textContent = 'Nettleseren får ikke startet 3D-grafikk (WebGL). Prøv en annen nettleser, eller slå på maskinvareakselerasjon.'; return; }
  // Demper bare høylys, så lakkfargene beholder tonen sin i skyggen.
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 c ) { c*=toneMappingExposure; float p=max(c.r,max(c.g,c.b)); if(p<.74) return c; float n=1.-.0676/(p+.26-.74); c*=n/p; return mix(vec3(n),c,1./(.12*(p-n)+1.)); }');
  ren.toneMapping = THREE.CustomToneMapping; ren.toneMappingExposure = 1; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  let scene = new THREE.Scene(); const kam = new THREE.PerspectiveCamera(60, 1, .15, 3200);
  let verden = Verden.lag(scene, ren, kval); const bil = Bil.lag(kval), eff = Effekter.lag(kval, verden.stjerne), kamera = Kamera.lag(kam); eff.stjerne(verden.stjerne); scene.add(bil.g, eff.g);
  let pr = Math.min(devicePixelRatio || 1, beroring ? 1.75 : 2), H = 1;
  function storrelse() { const w = innerWidth, h = innerHeight; ren.setPixelRatio(pr); ren.setSize(w, h, false); H = h * pr; kam.aspect = w / h; kam.fov += .02; kam.updateProjectionMatrix(); }
  addEventListener('resize', storrelse); storrelse();
  function settLys(n) { L.lys = n; verden.settLys(n); eff.lys(n, scene.fog.color, scene.fog.density); bil.u.uLys.value = n === 'natt' ? 1 : .35; bil.lys.sett(n === 'natt' ? 150 : 0); }

  // --- lyd (modulen fra Codex; spillet virker også uten) ---
  let lyd = null, actx = null;
  function lydStart() {
    if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
    if (typeof window.createElsaAudio !== 'function') return;
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); lyd = window.createElsaAudio(actx); musikk(); lyd.start(); lydValg(L.lyd); } catch (e) { console.warn('Lyd:', e); lyd = null; }
  }
  const lydKall = (f, ...a) => { try { if (lyd && lyd[f]) lyd[f](...a); } catch (e) { console.warn('Lyd:', e); } };
  // hver bane har sin egen musikk. Den lages første gang den trengs.
  const spor = {}; function musikk() { if (lyd) lydKall('setMusic', L.lyd === 'alt', spor[L.bane] ||= window.createElsaAudio.musikk[L.bane](actx)); }
  function lydValg(v) { L.lyd = v; lydKall('setMuted', v === 'av'); lydKall('setMusic', v === 'alt'); trykk('#lydvalg', v); lagre.sett(L); }

  // --- styring ---
  const ned = new Set(), inn = { styr: 0, gass: 0, brems: 0, hb: false }, ber = { styr: 0, gass: 0, brems: 0, hb: 0, id: null, x0: 0 };
  const TAST = { ArrowLeft: 'v', KeyA: 'v', ArrowRight: 'h', KeyD: 'h', ArrowUp: 'g', KeyW: 'g', ArrowDown: 'b', KeyS: 'b', Space: 'hb', ShiftLeft: 'hb' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey) return;
    if (TAST[e.code] && (til === 'kjor' || til === 'ned')) { ned.add(TAST[e.code]); e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (til === 'kjor') pause(true); else if (til === 'pause') pause(false); else if (til === 'maal') meny(); }
    if (e.code === 'KeyC' && til === 'kjor') { L.kam = (L.kam + 1) % 3; kamera.hopp(b); rop(kamera.NAVN[L.kam], '', 1); lagre.sett(L); }
    if (e.code === 'KeyR' && til === 'kjor') tilbake();
    if (e.code === 'KeyM') { lydStart(); lydValg({ alt: 'lyd', lyd: 'av', av: 'alt' }[L.lyd]); rop({ alt: 'Lyd og musikk', lyd: 'Bare lyd', av: 'Lyd av' }[L.lyd], '', 1); }
    if (e.code === 'Enter' && !/BUTTON/.test(document.activeElement?.tagName) && (til === 'meny' || til === 'maal')) start();
  });
  addEventListener('keyup', e => ned.delete(TAST[e.code])); addEventListener('blur', () => { ned.clear(); if (til === 'kjor') pause(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && til === 'kjor') pause(true); if (actx) document.hidden ? actx.suspend() : actx.resume(); });
  const sf = $('#styrflate'), spak = $('#spak');
  sf.addEventListener('pointerdown', e => { ber.id = e.pointerId; ber.x0 = e.clientX; try { sf.setPointerCapture(e.pointerId); } catch { } sf.classList.add('brukt'); spak.style.cssText = `opacity:1;left:${e.clientX}px;top:${e.clientY - sf.getBoundingClientRect().top}px`; });
  sf.addEventListener('pointermove', e => { if (e.pointerId !== ber.id) return; const d = Math.max(-1, Math.min(1, (e.clientX - ber.x0) / 48)); ber.styr = -Math.sign(d) * Math.abs(d) ** 1.25; spak.style.setProperty('--x', d * 46 + 'px'); });
  for (const n of ['pointerup', 'pointercancel']) sf.addEventListener(n, e => { if (e.pointerId === ber.id) { ber.id = null; ber.styr = 0; spak.style.opacity = 0; } });
  for (const [id, k] of [['#mGa', 'gass'], ['#mBr', 'brems'], ['#mHb', 'hb']]) { const e = $(id); e.addEventListener('pointerdown', q => { try { e.setPointerCapture(q.pointerId); } catch { } ber[k] = 1; e.classList.add('nede'); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { ber[k] = 0; e.classList.remove('nede'); }); }
  addEventListener('contextmenu', e => e.preventDefault());
  let pad0 = {};
  function lesStyring(dt) {
    const m = (ned.has('v') ? 1 : 0) - (ned.has('h') ? 1 : 0), gp = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected); let ps = 0, pg = 0, pb = 0, ph = false;
    if (gp) { const x = gp.axes[0] || 0; ps = Math.abs(x) > .1 ? -Math.sign(x) * ((Math.abs(x) - .1) / .9) ** 1.4 : 0; const k = i => gp.buttons[i]?.value || 0; pg = k(7); pb = k(6); ph = k(0) > .5 || k(5) > .5; const trykket = i => { const v = k(i) > .5, r = v && !pad0[i]; pad0[i] = v; return r; }; if (trykket(9)) til === 'kjor' ? pause(true) : til === 'pause' ? pause(false) : start(); if (trykket(3) && til === 'kjor') { L.kam = (L.kam + 1) % 3; kamera.hopp(b); } if (trykket(1) && til === 'kjor') tilbake(); }
    const mal = m || ps || ber.styr, rask = m ? (Math.sign(mal) !== Math.sign(inn.styr) ? 9.5 : 5.4) : ber.id !== null || ps ? 14 : 8; // tastene får myk ratt-bevegelse
    inn.styr += Math.max(-dt * rask, Math.min(dt * rask, mal - inn.styr)); inn.gass = Math.max(ned.has('g') ? 1 : 0, pg, ber.gass); inn.brems = Math.max(ned.has('b') ? 1 : 0, pb, ber.brems); inn.hb = ned.has('hb') || ph || ber.hb > 0;
  }

  // --- tilstand ---
  let til = '', b = Fysikk.ny(), p = Poeng.ny(), tid = 0, kjort = 0, sistS = 0, akk = 0, nedT = 0, nedN = -1, jubel = 0, feilvei = 0, fast = 0, kort = 1;
  const F = { x: 0, z: 0, yaw: 0 }; // forrige steg, til mykt bilde
  const FELT = ['x', 'z', 'yaw', 'vx', 'vz', 'r', 'styr', 'gass', 'brems', 'hb', 'slip', 'vinkel', 'fart', 'spinn', 'treff', 's', 'd', 'a', 'al', 'rpm']; let opptak = [], opT = 0, repT = 0, treffMaks = 0;
  const vis = {}; // tilstanden som tegnes
  function plasser(s) { b = Fysikk.ny(); const q = Bane.punkt(s); b.x = q.x; b.z = q.z; b.yaw = Math.atan2(q.tx, q.tz); b.s = (s + Bane.LENGDE) % Bane.LENGDE; b.i = -1; Object.assign(F, { x: b.x, z: b.z, yaw: b.yaw }); }
  function tilbake() { const s = b.s; Poeng.bank(p, b); plasser(s); sistS = b.s; kamera.hopp(b); eff.nullstill(); fast = 0; }
  function sett(t) { til = t; kropp.classList.toggle('imeny', t === 'meny'); kropp.classList.toggle('kjorer', t === 'kjor' || t === 'ned'); $('#pause').hidden = t !== 'pause'; $('#maal').hidden = t !== 'maal'; if (t !== 'kjor' && t !== 'ned') ned.clear(); if (t === 'meny' || t === 'maal') kropp.classList.remove('boost', 'tiner'); }
  function meny() { plasser(40); b.vx = Math.sin(b.yaw) * 14; b.vz = Math.cos(b.yaw) * 14; verden.nullstill(); eff.nullstill(); kamera.hopp(b); tegnForere(); maalMeny(); $('#rop').className = ''; sett('meny'); lydKall('setIntensity', 0); }
  function start() { lydStart(); document.activeElement?.blur(); L.modus === 'fri' && (nedT = 0); plasser(0); p = Poeng.ny(); tid = kjort = 0; sistS = 0; akk = 0; opptak = []; opT = 0; jubel = 0; verden.nullstill(); eff.nullstill(); kamera.hopp(b); nedT = 3.2; nedN = -1; kropp.style.setProperty('--for', FORERE[L.forer].farge); $('#rop').className = ''; hudNull(); sett('ned'); lagre.sett(L); }
  function pause(på) { if (på) { sett('pause'); lydKall('update', { rpm: 0, throttle: 0, slip: 0, speed: 0 }); lydKall('setMuted', true); trykk('#lydvalg', L.lyd); } else { sett('kjor'); lydKall('setMuted', L.lyd === 'av'); } }
  function ferdig() {
    Poeng.bank(p, b); hendelser(); const f = FORERE[L.forer], lys = verden.lysglimt.filter(l => l.tatt).length, bonus = lys === verden.lysglimt.length ? 10000 : 0; p.sum += bonus;
    const med = BANER[L.bane].medalje.find(m => p.sum >= m[0]), r = L.rekord[rk(L.forer)] || 0, ny = p.sum > r; if (ny) L.rekord[rk(L.forer)] = p.sum; lagre.sett(L);
    $('#medalje').textContent = med ? med[1] : `${tall(BANER[L.bane].medalje[2][0] - p.sum)} poeng fra bronse`; $('#res h2').textContent = tall(p.sum);
    $('#res dl').innerHTML = [['Rundetid', klokke(tid)], [BANER[L.bane].ting, `${lys} av ${verden.lysglimt.length}`], ['Beste slepp', tall(p.storst)], ['Lengste slepp', p.lengst.toFixed(1).replace('.', ',') + ' s'], ['Største vinkel', Math.round(p.vinkel) + '°'], ['Snøkant', p.krasj + (p.krasj === 1 ? ' treff' : ' treff')]].map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join('');
    const an = L.forer === 'aksel' ? 'jakob' : 'aksel', ra = L.rekord[rk(an)] || 0; $('#rekord').textContent = (ny ? `Ny rekord for ${f.navn}! ` : r ? `Rekorden til ${f.navn} er ${tall(r)}. ` : '') + (bonus ? `Alle ${BANER[L.bane].alle} ga 10 000 ekstra. ` : '') + (ra ? `${FORERE[an].navn} har ${tall(ra)}.` : `${FORERE[an].navn} har ikke kjørt ennå.`);
    $('[data-g=bytt]').textContent = `La ${FORERE[an].navn} kjøre`; repT = 0; jubel = 6; lydKall('event', 'maal', 1); lydKall('setIntensity', .3); verden.nullstill(); eff.nullstill(); sett('maal'); Object.assign(vis, ramme(0)); kamera.hopp(vis);
  }
  function ramme(t) { const n = opptak.length / FELT.length | 0, f = Math.min(n - 1.001, Math.max(0, t * 30)), i = f | 0, k = f - i, o = {}; FELT.forEach((q, j) => { const u = opptak[i * FELT.length + j], v = opptak[(i + 1) * FELT.length + j]; o[q] = q === 's' || q === 'treff' ? u : u + (v - u) * k; }); return o; }

  // --- HUD ---
  const el = { tid: $('#tid b'), lys: $('#lys b'), sum: $('#poeng b'), enhet: $('#poeng span'), fart: $('#fart b'), dr: $('#drift'), dv: $('#drift b'), dk: $('#drift i'), f1: $('#drift .fyll'), f2: $('#drift .fyll2'), rop: $('#rop'), tel: $('#teller') }, sk = {};
  const skriv = (k, v) => { if (sk[k] !== v) { sk[k] = v; el[k].textContent = v; } }; let visSum = 0;
  // Frostrammen tegnes på nytt når skjermen skifter form, og tiner det siste sekundet.
  const frost = $('#frost'); let fForm = '';
  function visBoost() {
    const paa = p.boost > 0 && (til === 'kjor' || til === 'pause'); if (paa && fForm !== innerWidth + 'x' + innerHeight) { fForm = innerWidth + 'x' + innerHeight; frost.replaceChildren(Snomann.frost(innerWidth, innerHeight)); }
    kropp.classList.toggle('boost', paa); kropp.classList.toggle('boostrop', paa && p.boost > Snomann.TID - 1.4); kropp.classList.toggle('tiner', paa && p.boost < 2.2); skriv('enhet', paa ? `${Snomann.GANGER}× poeng i ${Math.ceil(p.boost)} s` : 'poeng');
  }
  function hudNull() { visBoost(); visSum = 0; skriv('sum', '0'); skriv('tid', '0:00,0'); el.dr.classList.remove('paa'); hudLys(); }
  function hudLys() { skriv('lys', String(verden.lysglimt.filter(l => l.tatt).length)); }
  // «+1 000» spretter opp der Lysglimtet ble tatt, og flyr til telleren øverst.
  const pop = [0, 1, 2, 3].map(() => { const e = document.createElement('b'); $('#glimt').append(e); return e; }), pv = new THREE.Vector3(); let popN = 0;
  function visGlimt(l, poeng) {
    const e = pop[popN++ % pop.length], w = innerWidth, h = innerHeight; pv.set(l.x, 1.5, l.z).project(kam); const bak = pv.z > 1;
    const x = bak ? w / 2 : Math.max(w * .22, Math.min(w * .78, (pv.x + 1) / 2 * w)), y = bak ? h * .5 : Math.max(h * .5, Math.min(h * .62, (1 - pv.y) / 2 * h)), t = $('#lys').getBoundingClientRect(), til = (a, b, s) => `translate(${a}px,${b}px) translate(-50%,-50%) scale(${s})`;
    e.textContent = '+' + tall(poeng);
    e.animate([{ transform: til(x, y, .3), opacity: 0 }, { transform: til(x, y - 20, 1.25), opacity: 1, offset: .14 }, { transform: til(x, y - 26, 1), opacity: 1, offset: .26 }, { transform: til(x, y - 40, 1), opacity: 1, offset: .62, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: til(t.left + t.width / 2, t.top + t.height / 2, .3), opacity: .2 }], 1050);
    $('#lys').animate([{ transform: 'none' }, { transform: 'scale(1.45)', offset: .3 }, { transform: 'none' }], { duration: 420, delay: 960 });
  }
  function rop(t, u = '', kortv = 0, tap = 0) { el.rop.innerHTML = ''; el.rop.append(t); if (u) { const s = document.createElement('small'); s.textContent = u; el.rop.append(s); } el.rop.className = ''; void el.rop.offsetWidth; el.rop.className = 'vis' + (tap ? ' tap' : ''); }
  const kart = $('#kart'), kg = kart.getContext('2d'); let kb, sti; const lagKart = () => { kb = (() => { let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (const q of Bane.P) { a = Math.min(a, q.x); d = Math.max(d, q.x); c = Math.min(c, q.z); e = Math.max(e, q.z); } const s = Math.min(236 / (d - a), 176 / (e - c)); return q => [130 + (q.x - (a + d) / 2) * s, 100 + (q.z - (c + e) / 2) * s]; })();
    sti = new Path2D(); Bane.P.forEach((q, i) => { const [x, y] = kb(q); i ? sti.lineTo(x, y) : sti.moveTo(x, y); }); sti.closePath(); };
  function baneTekst() { lagKart(); $('#lys span').textContent = `av ${verden.lysglimt.length}`; $('#lys img').src = verden.stjerne.image.toDataURL(); $('#ingress').textContent = `Legg henne bredt på isen, hold sleppet og samle alle ${BANER[L.bane].alle}.`; }
  // Ny bane: bygg ny verden, flytt over bil og effekter, og rydd bort den gamle.
  function byttBane(id) {
    if (id === L.bane) return; trykk('#banevalg', id); kropp.classList.add('laster');
    setTimeout(() => {
      L.bane = id; if (id === 'jul') { L.lys = 'natt'; trykk('#lysvalg', L.lys); } lagre.sett(L); Bane.velg(id); const gml = verden; scene = new THREE.Scene(); verden = Verden.lag(scene, ren, kval); scene.add(bil.g, eff.g); eff.stjerne(verden.stjerne); gml.fjern();
      settLys(L.lys); baneTekst(); musikk(); meny(); ren.compile(scene, kam); kropp.classList.remove('laster');
    }, 60);
  }
  function tegnKart() { kg.clearRect(0, 0, 260, 200); kg.lineJoin = 'round'; kg.strokeStyle = '#0b1a3066'; kg.lineWidth = 13; kg.stroke(sti); kg.strokeStyle = '#F5F6F3'; kg.lineWidth = 7; kg.stroke(sti); kg.fillStyle = '#F9A800'; for (const l of verden.lysglimt) if (!l.tatt) { const [x, y] = kb(l); kg.beginPath(); kg.arc(x, y, 3.4, 0, 7); kg.fill(); } if (!verden.snomann.tatt) { const [x, y] = kb(verden.snomann); kg.beginPath(); kg.arc(x, y, 7, 0, 7); kg.fillStyle = '#8fd0ff'; kg.fill(); kg.lineWidth = 3; kg.strokeStyle = '#0b1a30'; kg.stroke(); } const [x, y] = kb(b); kg.beginPath(); kg.arc(x, y, 9, 0, 7); kg.fillStyle = FORERE[L.forer].farge; kg.fill(); kg.lineWidth = 3.5; kg.strokeStyle = '#fff'; kg.stroke(); }
  function hendelser() { for (const h of p.hendelser) { if (h.type === 'bank' && h.o) rop(h.o, '+' + tall(h.v)); else if (h.type === 'tapt') rop('Snøkant', `mistet ${tall(h.v)}`, 0, 1); if (h.type === 'krasj') { kamera.ryst(Math.min(.5, h.v * .05)); lydKall('event', 'krasj', Math.min(1, h.v / 12)); try { navigator.vibrate?.(40); } catch { } } if (h.type === 'kombo') { el.dk.animate?.([{ transform: 'scale(1.7)' }, { transform: 'none' }], 250); lydKall('event', 'kombo', h.v / 5); } } p.hendelser.length = 0; }
  function hud(dt) {
    visBoost();
    skriv('tid', klokke(tid)); visSum += (p.sum - visSum) * Math.min(1, dt * 9); skriv('sum', tall(p.sum - visSum < 6 ? p.sum : Math.round(visSum / 10) * 10)); skriv('fart', String(Math.round(b.fart * 3.6)));
    const paa = p.bank > 60; el.dr.classList.toggle('paa', paa); if (paa) { skriv('dv', tall(Math.round(p.bank / 10) * 10)); skriv('dk', p.kombo > 1 ? `× ${p.kombo}` : Math.round(Math.abs(b.vinkel * 57.3)) + '°'); const g = Math.min(100, Math.abs(b.vinkel) * 57.3 / .7); (b.vinkel < 0 ? el.f1 : el.f2).style.strokeDasharray = `${g} 200`; (b.vinkel < 0 ? el.f2 : el.f1).style.strokeDasharray = '0 200'; }
  }

  // --- et steg i kjøringen (120 Hz) ---
  const DT = 1 / 120;
  function steg() {
    F.x = b.x; F.z = b.z; F.yaw = b.yaw; Fysikk.steg(b, inn, DT, Bane); Poeng.steg(p, b, DT); treffMaks = Math.max(treffMaks, b.treff);
    let ds = b.s - sistS; if (ds > Bane.LENGDE / 2) ds -= Bane.LENGDE; if (ds < -Bane.LENGDE / 2) ds += Bane.LENGDE; if (Math.abs(ds) < 60) kjort += ds; sistS = b.s; tid += DT;
    for (const l of verden.lysglimt) if (!l.tatt && (l.x - b.x) ** 2 + (l.z - b.z) ** 2 < 8.4) { l.tatt = true; const v = p.boost > 0 ? 1000 * Snomann.GANGER : 1000; p.sum += v; eff.glimt(l.x, l.z, b.vx, b.vz); visGlimt(l, v); lydKall('event', 'lysglimt', 1); hudLys(); if (p.tid > 0) p.tid += .7; }
    const sm = verden.snomann, tr = sm.sjekk(b, DT);
    if (tr === 'bak') { sm.smell(b.vx, b.vz); eff.sno(sm.x, sm.z, b.vx, b.vz); p.boost = Snomann.TID; rop(`${Snomann.GANGER}× poeng!`, `i ${Snomann.TID} sekunder`); lydKall('event', 'boost', 1); kamera.ryst(.18); try { navigator.vibrate?.(60); } catch { } }
    else if (tr === 'feil') rop('Bruk rumpa!', 'Ta snømannen med hekken i en sladd', 0, 1);
    opT += DT; if (opT >= 1 / 30 - 1e-6 && opptak.length < 30 * 420 * FELT.length) { opT -= 1 / 30; const tr = b.treff; b.treff = treffMaks; for (const f of FELT) opptak.push(b[f]); b.treff = tr; treffMaks = 0; }
    const q = Math.sin(b.yaw) * Math.sin(Math.atan2(b.vx, b.vz)); feilvei = ds < -.02 && b.fart > 5 ? feilvei + DT : 0; if (feilvei > 1.6) { feilvei = -3; rop('Feil vei', beroring ? '' : 'R setter deg tilbake', 0, 1); }
    fast = b.fart < .8 && inn.gass > .5 && b.ute ? fast + DT : 0; if (fast > 1.6) tilbake();
    if (L.modus === 'runde' && kjort > Bane.LENGDE + 12) return ferdig();
    if (L.modus === 'fri' && kjort > Bane.LENGDE + 12) { kjort -= Bane.LENGDE; rop(klokke(tid), 'rundetid'); tid = 0; verden.nullstill(); hudLys(); }
  }
  let T = 0, bilder = 0, sum = 0, robT = 0, treffVis = 0;
  function bilde(dt) {
    T += dt; let v = b; lesStyring(dt);
    if (til === 'ned') { nedT -= dt; const n = Math.ceil(nedT - .2); if (n !== nedN && n >= 0 && n <= 3) { nedN = n; el.tel.textContent = n || 'Kjør!'; el.tel.style.fontSize = n ? '' : 'min(24vw,36vh)'; el.tel.className = ''; void el.tel.offsetWidth; el.tel.className = 'vis'; verden.lampe.forEach((m, i) => { const paa = n ? i < 4 - n : true; m.color.set(paa ? (n ? 0xff3b30 : 0x35d07f) : 0x222222); m.emissive.set(paa ? (n ? 0xff2a1f : 0x27c56f) : 0); m.emissiveIntensity = 2; }); lydKall('event', n ? 'nedtelling' : 'start', 1); if (!n) { sett('kjor'); akk = 0; } } b.gass = inn.gass; b.rpm += (.15 + inn.gass * .7 - b.rpm) * dt * 6; b.spinn = 0; }
    if (til === 'kjor') {
      akk += dt; while (akk >= DT && til === 'kjor') { steg(); akk -= DT; } if (til === 'maal') return bilde(0);
      const k = akk / DT, m = (u, w) => u + (w - u) * k; v = Object.assign(vis, b, { x: m(F.x, b.x), z: m(F.z, b.z), yaw: m(F.yaw, b.yaw) }); v.treff = treffMaks > treffVis ? treffMaks : 0; treffVis = treffMaks; hendelser(); hud(dt); if (++kort % 3 === 0) tegnKart();
    } else if (til === 'ned') { if (++kort % 6 === 0) tegnKart(); }
    else if (til === 'meny') { akk += dt; while (akk >= DT) { if (!(robT++ % 4)) Object.assign(rob, Fysikk.robot(b, Bane, 1.3)); Fysikk.steg(b, rob, DT, Bane); akk -= DT; } }
    else if (til === 'maal') { repT += dt; const slutt = opptak.length / FELT.length / 30; if (repT > slutt - .1) { repT = 0; verden.nullstill(); eff.nullstill(); } v = Object.assign(vis, ramme(repT)); for (const l of verden.lysglimt) if (!l.tatt && (l.x - v.x) ** 2 + (l.z - v.z) ** 2 < 12) { l.tatt = true; eff.glimt(l.x, l.z, v.vx, v.vz); } const sm = verden.snomann; if (sm.sjekk(v, dt) === 'bak') { sm.smell(v.vx, v.vz); eff.sno(sm.x, sm.z, v.vx, v.vz); } }
    if (til !== 'pause') { bil.sett(v, dt); if (dt) eff.bil(v, dt); jubel = Math.max(0, jubel - dt); verden.oppdater(T, dt, v, kam, jubel > 0 || Math.hypot(v.x - Bane.P[4].x, v.z - Bane.P[4].z) < 70, H); eff.oppdater(dt, T, kam, H);
      if (til === 'meny' || til === 'maal') kamera.film(v, dt, til === 'meny'); else kamera.kjor(v, dt, til === 'ned' ? 0 : L.kam);
      if (til !== 'meny') { lydKall('update', { rpm: v.rpm, throttle: v.gass, slip: v.slip, speed: Math.min(1, v.fart / 38) }); if (til === 'kjor') lydKall('setIntensity', p.bank > 60 ? Math.min(1, .3 + p.kombo * .14) : .15); } else lydKall('update', { rpm: .1, throttle: 0, slip: 0, speed: 0 }); }
    kam.updateMatrixWorld(); skjov();
  }
  const rob = { styr: 0, gass: 0, brems: 0, hb: false };
  // I menyen dekker panelet venstre side: flytt bildet så bilen står i det åpne feltet.
  let menyH = 0; const maalMeny = () => { menyH = $('#meny').offsetHeight; }; addEventListener('resize', maalMeny); document.fonts?.ready.then(maalMeny);
  function skjov() { const w = innerWidth, h = innerHeight; if (til === 'meny') { if (w > h) kam.setViewOffset(w, h, -Math.min(560, w) * .42, 0, w, h); else kam.setViewOffset(w, h, 0, menyH / 2, w, h); } else if (til === 'maal') kam.setViewOffset(w, h, 0, h * .12, w, h); else if (kam.view?.enabled) kam.clearViewOffset(); }
  let sistT = 0;
  function lokke(t) {
    requestAnimationFrame(lokke); const dt = Math.min(.05, (t - sistT) / 1000 || .016); sistT = t; bilde(dt); ren.render(scene, kam);
    if (til !== 'pause') { sum += dt; if (++bilder === 60) { const f = 60 / sum; bilder = sum = 0; SPILL.fps = f; if (f < 46 && pr > .8) { pr = Math.max(.8, pr * .85); storrelse(); } } }
  }

  // --- meny ---
  const trykk = (q, v) => $$(q + ' button').forEach(k => k.setAttribute('aria-pressed', k.dataset.v === v));
  function tegnForere() { $('#forere').innerHTML = Object.entries(FORERE).map(([k, f]) => `<button data-f="${k}" aria-pressed="${L.forer === k}"><img src="${f.bilde}" alt="Startnummer ${f.nr}"><span class="navn">${f.navn}</span><small>${L.rekord[rk(k)] ? 'Rekord ' + tall(L.rekord[rk(k)]) : 'Ingen rekord ennå'}</small></button>`).join(''); }
  $('#logo').src = $('#logoTopp').src = GRAFIKK.logo;
  $('#forere').addEventListener('click', e => { const k = e.target.closest('[data-f]'); if (k) { L.forer = k.dataset.f; $$('#forere button').forEach(q => q.setAttribute('aria-pressed', q.dataset.f === L.forer)); lagre.sett(L); } });
  $('#modus').addEventListener('click', e => { if (e.target.dataset.v) { trykk('#modus', L.modus = e.target.dataset.v); lagre.sett(L); } });
  $('#lysvalg').addEventListener('click', e => { if (e.target.dataset.v) { settLys(e.target.dataset.v); trykk('#lysvalg', L.lys); lagre.sett(L); } });
  $('#lydvalg').addEventListener('click', e => { if (e.target.dataset.v) { lydStart(); lydValg(e.target.dataset.v); lydKall('setMuted', true); } });
  $('#start').addEventListener('click', start); $('#pauseknapp').addEventListener('click', () => til === 'kjor' && pause(true));
  addEventListener('click', e => { const g = e.target.dataset?.g; if (!g) return; if (g === 'fortsett') pause(false); else if (g === 'meny') { lydKall('setMuted', L.lyd === 'av'); meny(); } else { if (g === 'bytt') L.forer = L.forer === 'aksel' ? 'jakob' : 'aksel'; lydKall('setMuted', L.lyd === 'av'); start(); } });
  trykk('#modus', L.modus); trykk('#lysvalg', L.lys);

  baneTekst(); trykk('#banevalg', L.bane); $('#banevalg').addEventListener('click', e => { if (e.target.dataset.v) byttBane(e.target.dataset.v); });
  window.SPILL = { fps: 0, bilde, ren, get scene() { return scene; }, kam, bil, get verden() { return verden; }, byttBane, inn, start, meny, ferdig, get til() { return til; }, get b() { return b; }, get p() { return p; }, L, tegn: () => ren.render(scene, kam), kval, steg, rob };
  settLys(L.lys); meny();
  if (!/test/.test(location.search)) requestAnimationFrame(t => { sistT = t; ren.compile(scene, kam); kropp.classList.remove('laster'); lokke(t); }); else kropp.classList.remove('laster');
})();
