// Spillflyt: meny, nedtelling, kjøring, mål og reprise. Styring fra tastatur, håndkontroll og berøring.
(() => {
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], kropp = document.body;
  const VERSJON = '0.7';
  const FORERE = { aksel: { navn: 'Aksel', nr: 26, bilde: GRAFIKK.r26, farge: '#844C82' }, jakob: { navn: 'Jakob', nr: 28, bilde: GRAFIKK.r28, farge: '#2F72AA' } };
  const BANER = {
    is: { navn: 'Hebbes', ting: 'Lysglimt', alle: 'Lysglimtene', musikk: 'is', medalje: [[140000, 'Gull'], [75000, 'Sølv'], [35000, 'Bronse']] },
    jul: { navn: 'Julebanen', ting: 'Sukkerstenger', alle: 'sukkerstengene', musikk: 'jul', medalje: [[130000, 'Gull'], [75000, 'Sølv'], [35000, 'Bronse']] },
    verksted: { navn: 'Santas Workshop', ting: 'Gaver', alle: 'gavene', musikk: 'jul', medalje: [[100000, 'Gull'], [45000, 'Sølv'], [18000, 'Bronse']] },
    grotte: { navn: 'Isgrotta', ting: 'Iskrystaller', alle: 'iskrystallene', musikk: 'is', medalje: [[85000, 'Gull'], [35000, 'Sølv'], [12000, 'Bronse']] },
    plass: { navn: 'Isplassen', ting: 'Lysglimt', alle: 'Lysglimtene', musikk: 'is', medalje: [[1e9, ''], [1e9, ''], [1e9, '']] }
  };
  const lagre = { hent() { try { return JSON.parse(localStorage.getItem('elsa-spill')) || {}; } catch { return {}; } }, sett(o) { try { localStorage.setItem('elsa-spill', JSON.stringify(o)); } catch { } } };
  const L = Object.assign({ forer: Math.random() < .5 ? 'aksel' : 'jakob', modus: 'runde', lys: 'skumring', lyd: 'alt', kam: 0, rekord: {} }, lagre.hent()); if (L.rv !== 7) { if (Object.keys(L.rekord).length) L.rekordGml = L.rekord; L.rekord = {}; L.rv = 7; } // ny styring i v0.7: rekordene starter på nytt, de gamle tas vare på
  if (!BANER[L.bane] || L.bane === 'plass') { L.bane = 'jul'; L.lys = 'natt'; } // julebanen om natta er det første man møter
  if (!['runde', 'fri', 'skole'].includes(L.modus)) L.modus = 'runde';
  const aktiv = () => L.modus === 'runde' ? L.bane : 'plass'; // frikjøring og kjøreskole holder til på Isplassen
  Bane.velg(aktiv()); const rk = f => L.bane === 'is' ? f : L.bane + ':' + f; // rekorder per bane og fører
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
  const etter = Etter.lag(ren, kval); etter.settPaa(kval > 0 && new URLSearchParams(location.search).get('glod') !== '0');
  let pr = Math.min(devicePixelRatio || 1, beroring ? 1.75 : 2), H = 1;
  function storrelse() { const w = innerWidth, h = innerHeight; ren.setPixelRatio(pr); ren.setSize(w, h, false); etter.storrelse(w * pr, h * pr); H = h * pr; kam.aspect = w / h; kam.fov += .02; kam.updateProjectionMatrix(); }
  addEventListener('resize', storrelse); storrelse();
  function settLys(n) { L.lys = n; etter.lys(n === 'natt' || Bane.inne); verden.settLys(n); eff.lys(n, scene.fog.color, scene.fog.density); const natt = n === 'natt' || Bane.inne; bil.u.uLys.value = natt ? 1 : .35; bil.lys.sett(natt ? 78 : 0); }

  // --- lyd (modulen fra Codex; spillet virker også uten) ---
  let lyd = null, actx = null;
  function lydStart() {
    if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
    if (typeof window.createElsaAudio !== 'function') return;
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); lyd = window.createElsaAudio(actx); musikk(); lyd.start(); lydValg(L.lyd); } catch (e) { console.warn('Lyd:', e); lyd = null; }
  }
  const lydKall = (f, ...a) => { try { if (lyd && lyd[f]) lyd[f](...a); } catch (e) { console.warn('Lyd:', e); } };
  // hver bane har sin egen musikk. Den lages første gang den trengs.
  const spor = {}; function musikk() { if (lyd) lydKall('setMusic', L.lyd === 'alt', spor[BANER[L.bane].musikk] ||= window.createElsaAudio.musikk[BANER[L.bane].musikk](actx)); }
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
    if (e.code === 'Enter' && skole.kort && til === 'kjor') { skole.knapp(skEl.kort.querySelector('[data-sk]').dataset.sk); return; }
    if (e.code === 'Enter' && !/BUTTON/.test(document.activeElement?.tagName) && (til === 'meny' || til === 'maal')) start();
  });
  addEventListener('keyup', e => ned.delete(TAST[e.code])); addEventListener('blur', () => { ned.clear(); if (til === 'kjor' && !skole.kort) pause(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && til === 'kjor' && !skole.kort) pause(true); if (actx) document.hidden ? actx.suspend() : actx.resume(); });
  const sf = $('#styrflate'), spak = $('#spak');
  sf.addEventListener('pointerdown', e => { ber.id = e.pointerId; ber.x0 = e.clientX; try { sf.setPointerCapture(e.pointerId); } catch { } sf.classList.add('brukt'); spak.style.cssText = `opacity:1;left:${e.clientX}px;top:${e.clientY - sf.getBoundingClientRect().top}px`; });
  sf.addEventListener('pointermove', e => { if (e.pointerId !== ber.id) return; const R = 68, x = e.clientX - ber.x0; if (Math.abs(x) > R) ber.x0 += x - Math.sign(x) * R; /* midten følger med, så ratt andre veien svarer med en gang */ const d = Math.max(-1, Math.min(1, x / R)); ber.styr = -Math.sign(d) * Math.max(0, (Math.abs(d) - .06) / .94) ** 1.15; spak.style.setProperty('--x', d * 46 + 'px'); });
  for (const n of ['pointerup', 'pointercancel']) sf.addEventListener(n, e => { if (e.pointerId === ber.id) { ber.id = null; ber.styr = 0; spak.style.opacity = 0; } });
  for (const [id, k] of [['#mGa', 'gass'], ['#mBr', 'brems'], ['#mHb', 'hb']]) { const e = $(id); e.addEventListener('pointerdown', q => { try { e.setPointerCapture(q.pointerId); } catch { } ber[k] = 1; e.classList.add('nede'); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { ber[k] = 0; e.classList.remove('nede'); }); }
  addEventListener('contextmenu', e => e.preventDefault());
  let pad0 = {};
  function lesStyring(dt) {
    const m = (ned.has('v') ? 1 : 0) - (ned.has('h') ? 1 : 0), gp = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected); let ps = 0, pg = 0, pb = 0, ph = false;
    if (gp) { const x = gp.axes[0] || 0; ps = Math.abs(x) > .1 ? -Math.sign(x) * ((Math.abs(x) - .1) / .9) ** 1.4 : 0; const k = i => gp.buttons[i]?.value || 0; pg = k(7); pb = k(6); ph = k(0) > .5 || k(5) > .5; const trykket = i => { const v = k(i) > .5, r = v && !pad0[i]; pad0[i] = v; return r; }; if (trykket(9)) til === 'kjor' ? pause(true) : til === 'pause' ? pause(false) : start(); if (trykket(3) && til === 'kjor') { L.kam = (L.kam + 1) % 3; kamera.hopp(b); } if (trykket(1) && til === 'kjor') tilbake(); }
    const mal = m || ps || ber.styr, mot = mal * inn.styr < 0 || Math.abs(mal) < Math.abs(inn.styr), rask = m ? (mot ? 14 : 6) : mot ? 13 : ps ? 11 : 7.5; // rolig ut, raskt tilbake og over i kontra
    inn.styr += Math.max(-dt * rask, Math.min(dt * rask, mal - inn.styr)); inn.gass = Math.max(ned.has('g') ? 1 : 0, pg, ber.gass); inn.brems = Math.max(ned.has('b') ? 1 : 0, pb, ber.brems); inn.hb = ned.has('hb') || ph || ber.hb > 0;
  }

  // --- tilstand ---
  let til = '', b = Fysikk.ny(), p = Poeng.ny(), tid = 0, kjort = 0, sistS = 0, akk = 0, nedT = 0, nedN = -1, jubel = 0, feilvei = 0, fast = 0, kort = 1;
  const F = { x: 0, z: 0, yaw: 0 }; // forrige steg, til mykt bilde
  const FELT = ['x', 'z', 'yaw', 'vx', 'vz', 'r', 'styr', 'gass', 'brems', 'hb', 'slip', 'vinkel', 'fart', 'spinn', 'treff', 's', 'd', 'a', 'al', 'rpm']; let opptak = [], opT = 0, repT = 0, treffMaks = 0;
  const vis = {}; // tilstanden som tegnes
  const fri = { n: 0, rad: 0, rot: 0, ro: 0 }; // donuts: i alt, på rad, vinkel så langt, tid uten sladd
  // Kjøreskolen: teori først, så øvelse. Hver øvelse gir framdrift 0–1, og noen må klares flere ganger.
  // Etter bestått velger man selv: øve mer eller gå videre.
  const g = () => Math.abs(b.vinkel) * 57.3, kmt = () => b.fart * 3.6, sladd = (v = 18, f = 2) => g() > v && b.fart > f && !b.bak;
  // [navn, oppgave, sjekk, ganger, teori (ekte kjøreteori), slik gjør du det i spillet, tips etter bestått]
  const LEKS = [
    ['Gass og brems', 'Gi gass til du er over 50 km/t. Brems så helt ned til stopp.', S => { if (!S.fase) { if (kmt() > 50) S.fase = 1; return Math.min(.5, kmt() / 100); } return b.fart < .6 ? 1 : .5 + .49 * (1 - Math.min(1, b.fart / 14)); }, 1,
      ['Is gir omtrent en tidel av grepet du har på tørr asfalt. Alt tar lengre tid: å få fart, å svinge og å stoppe.', 'Når du bremser, flytter vekta seg fram på forhjulene. Når du gir gass, flytter den seg bak. Det kalles vektoverføring, og er grunnlaget for all sladding.', 'Brems alltid ferdig før svingen, mens bilen går rett.'],
      'Gass og brems er knappene til høyre, eller pil opp og ned.', 'Kjente du hvor lang bremsestrekningen var? Det er derfor rallyførere bremser tidlig.'],
    ['Slipp hekken', 'Sving og gi full gass samtidig, så bakhjulene slipper taket. Få henne på skrå tre ganger.', S => { S.t = sladd() ? S.t + DT : 0; return S.t / .8; }, 3,
      ['Elsa har bakhjulsdrift. Gir du mer gass enn bakhjulene har grep til, spinner de, og hekken skyver seg ut. Det heter overstyring.', 'Å starte en sladd med gassen kalles en kraftsladd. Det er den enkleste måten å få bilen på tvers.', 'Vinkelen mellom dit bilen peker og dit den faktisk går, kalles driftvinkel.'],
      'Sving og hold gassen inne. Tallet midt på skjermen viser driftvinkelen.', 'Det du kjente nå, er overstyring. Resten av kjøreskolen handler om å styre den.'],
    ['Hold sladden', 'Hold bredsida i fem sekunder uten å rette opp.', S => { S.t = sladd() ? S.t + DT : Math.max(0, S.t - DT * 3); return S.t / 5; }, 1,
      ['En sladd holdes i balanse med to ting: motstyring og gass. I en ekte bil styrer du forhjulene dit du vil, altså mot sladden, og holder hekken ute med gassen.', 'Se dit du vil kjøre, ikke dit bilen peker. Hendene følger blikket.', 'Slipper du gassen brått, får bakhjulene grep igjen, og bilen retter seg opp med et rykk.'],
      'I spillet tar Elsa seg av motstyringen. Du holder rattet inn i svingen og holder sladden i live med gassen. Slipper du rattet, retter hun seg opp.', 'Balansen mellom ratt og gass er hele kunsten. Nå skal du lære å stille på den.'],
    ['Liten og stor vinkel', 'Hold mellom 15 og 35 grader i tre sekunder. Ta så mer fart, og hold over 45 grader i to.', S => { if (!S.fase) { S.t = g() > 15 && g() < 35 && b.fart > 2 && !b.bak ? S.t + DT : Math.max(0, S.t - DT * 2); if (S.t >= 3) { S.fase = 1; S.t = 0; rop('Nå stor vinkel', 'Mer fart, og over 45 grader', 0, 1); } return S.t / 6; } S.t = sladd(45, 3) ? S.t + DT : Math.max(0, S.t - DT * 2); return .5 + S.t / 4; }, 1,
      ['Driftvinkelen bestemmer du selv. Liten vinkel gir høy fart og god kontroll. Stor vinkel ser best ut, men bremser bilen, fordi dekkene skrubber sidelengs.', 'Mer gass og mer ratt gir større vinkel. Mindre gass lar hekken komme inn igjen.', 'Gode driftere endrer vinkelen hele tiden med små bevegelser. Store rykk gir spinn.'],
      'Tallet på skjermen viser vinkelen. På mobil: dra halvveis til siden for liten vinkel, og helt ut for stor. På tastatur: trykk pila i korte rykk for liten vinkel.', 'Dommere i drifting gir poeng for både vinkel og fart. Derfor øver førerne på å holde stor vinkel uten å miste farten.'],
    ['Den lange svingen', 'Få fart rett fram. Legg henne i sladd, og hold den en hel runde i over 30 km/t.', S => { const dy = Math.atan2(Math.sin(b.yaw - (S.y ?? b.yaw)), Math.cos(b.yaw - (S.y ?? b.yaw))); S.y = b.yaw; if (sladd(15, 8.3)) { S.r += dy; S.ute = 0; } else if ((S.ute = (S.ute || 0) + DT) > .7) S.r = 0; return Math.abs(S.r || 0) / 6.283; }, 1,
      ['I en lang sving skal sladden stå stille: samme vinkel, samme fart og samme bue hele veien. Det kalles en stabil sladd.', 'Du styrer buen med gassen. Litt mer gass skyver bilen utover i en større bue. Litt mindre gass trekker den innover.', 'Vær tidlig ute. Merker du at buen blir for stor, er det for sent å rette med et rykk. Små justeringer hele tiden.', 'Se langt fram, mot der svingen slutter.'],
      'Svinger du med fullt ratt fra stillestående, blir det donut. Få opp farten først. Hold så jevnt rattutslag og jobb med gassen. Slipper du sladden i mer enn et øyeblikk, starter tellingen på nytt.', 'Dette er den viktigste øvelsen for banene. De lange svingene på Hebbes kjøres akkurat slik.'],
    ['Håndbrekket', 'Kom opp i 45 km/t. Sving, og rykk i håndbrekket et øyeblikk. To ganger.', S => { if (!S.fase) { if (kmt() > 45) S.fase = 1; return Math.min(.4, kmt() / 112); } if (S.fase === 1) { if (inn.hb && b.fart > 8) { S.fase = 2; S.t = 0; } else if (kmt() < 30) S.fase = 0; return .4; } S.t += DT; if (g() > 30) return 1; if (S.t > 2.5) S.fase = 0; return .7; }, 2,
      ['Håndbrekket låser bakhjulene. Hjul som ikke ruller, har nesten ikke sidegrep, så hekken sklir ut med en gang.', 'Det brukes i krappe svinger og når farten er for lav til en kraftsladd.', 'Bare et kort rykk. Holder du brekket for lenge, mister du farten og snurrer rundt. Gi gass igjen straks hekken er ute.'],
      'Håndbrekket er knappen til venstre, eller mellomrom.', 'Rallyførere bruker akkurat dette i hårnålssvinger.'],
    ['Bytt side', 'Legg henne i sladd den ene veien, og kast henne over til den andre. To ganger.', S => { if (!S.fase) { if (sladd(22, 2.5)) { S.fase = Math.sign(b.vinkel); S.t = 0; } return Math.min(.5, g() / 44); } S.t += DT; if (Math.sign(b.vinkel) === -S.fase && g() > 22) return 1; if (S.t > 5) S.fase = 0; return .5 + Math.min(.45, S.t / 10); }, 2,
      ['Når to svinger kommer etter hverandre, bruker du pendelen: bilen svinger som en pendel fra den ene siden til den andre.', 'Slipp gassen et øyeblikk. Da får bakhjulene litt grep, og hekken svinger tilbake. Styr over til den andre siden, og gi gass igjen akkurat når hun passerer midten.', 'Den samme bevegelsen brukes til å starte en sladd før en sving. Det kalles skandinavisk flikk, etter nordiske rallyførere.'],
      'Slipp gassen kort, sving den andre veien, og gi gass igjen.', 'Timingen er alt. For tidlig gass gir spinn, for sen gass retter henne opp.'],
    ['Donut', 'Nesten stille, fullt ratt og full gass. Kjør to hele runder rundt.', S => { if (!S.fase) { S.fase = 1; S.n = fri.n; } return (fri.n - S.n) / 2 + Math.min(.49, Math.abs(fri.rot) / 12.6); }, 1,
      ['I en donut spinner bakhjulene i ring rundt forhjulene. Forhjulene står nesten stille og er sentrum i sirkelen.', 'Gassen bestemmer størrelsen: mer gass gir større ring, mindre gass gir tettere ring.'],
      'Stå nesten stille, fullt ratt og full gass.', 'I frikjøringen gir donuts poeng. Flere på rad gir mer.'],
    ['Rumpa først', 'Snømannen står i kanten av isflata. Legg henne i sladd i god tid, og ta den med hekken.', S => verden.snomann.tatt ? 1 : Math.max(0, .9 - Math.hypot(verden.snomann.x - b.x, verden.snomann.z - b.z) / 90), 1,
      ['I en sladd går hekken i en større bue enn fronten. Driftere bruker det til å legge bakenden helt inntil kanten. Det kalles å treffe en ytre sone.', 'Start sladden tidlig. Bilen fortsetter rett fram en stund etter at du har svingt.'],
      'På banene gir snømannen tredoble poeng i ti sekunder, men bare når hekken treffer.', 'Den presisjonen gir mest poeng på banene.'],
    ['Slynga', 'Kjør en hel runde på slynga rundt isflata. Minst en firedel av runden skal være i sladd.', S => { let ds = b.s - (S.s ?? b.s); if (ds > Bane.LENGDE / 2) ds -= Bane.LENGDE; if (ds < -Bane.LENGDE / 2) ds += Bane.LENGDE; S.s = b.s; if (Math.abs(b.d) < Bane.HALV + 3 && ds > 0 && ds < 5) { S.d = (S.d || 0) + ds; if (sladd(15, 4)) S.dr = (S.dr || 0) + ds; } if (S.d >= Bane.LENGDE) { if (S.dr >= Bane.LENGDE / 4) return 1; rop('For lite sladd', 'Prøv en runde til', 0, 1); S.d = S.dr = 0; } return Math.min(.99, (S.d || 0) / Bane.LENGDE); }, 1,
      ['Linjevalg: gå bredt inn i svingen, kom nær innsiden sent, og la bilen gli bredt ut igjen. Da blir buen størst mulig og farten høyest.', 'Start sladden før svingen, ikke i den. Bilen skal allerede stå på skrå når svingen begynner.', 'Mellom svingene: liten vinkel og mye gass. I svingene: større vinkel.'],
      'Følg isbanen ut fra midten og rundt. Det er ingen klokke.', 'Nå kan du alt som trengs. Resten er mengdetrening, akkurat som på ekte.']
  ];
  const skEl = { boks: $('#skole'), nr: $('#skole small'), navn: $('#skole b'), tekst: $('#skole p'), strek: $('#skole u'), kort: $('#skolekort') };
  const skole = { i: 0, S: null, vent: 0, pr: 0, n: 0, kort: '', velg: null,
    ny() { this.S = { fase: 0, t: 0, r: 0 }; },
    sett(i) { this.i = i; this.ny(); this.vent = 0; this.pr = 0; this.n = 0; this.hvil = false; const l = LEKS[i]; skEl.nr.textContent = `Leksjon ${i + 1} av ${LEKS.length}`; skEl.navn.textContent = l[0]; skEl.tekst.textContent = l[1]; skEl.boks.classList.remove('ok'); skEl.strek.style.transform = 'scaleX(0)'; this.midten(i * 1.9); if (l[0] === 'Rumpa først') verden.snomann.nullstill(); for (const l of verden.lysglimt) { l.tatt = true; l.m.visible = false; } this.vis('teori'); },
    midten(v) { plasser(0); if (LEKS[this.i][0] !== 'Slynga') { b.yaw = v; F.yaw = v; } fri.rot = 0; sistS = b.s; kamera.hopp(b); eff.nullstill(); this.borte = 0; },
    // Kortet stopper bilen. «teori» vises før øvelsen, «ok» etter bestått.
    vis(k) { this.kort = k; skEl.kort.hidden = !k; kropp.classList.toggle('skolekort', !!k); if (!k) return; const l = LEKS[this.i], siste = this.i + 1 === LEKS.length; lydKall('update', { rpm: .1, throttle: 0, slip: 0, speed: 0 });
      skEl.kort.innerHTML = k === 'teori' ? `<small>Leksjon ${this.i + 1} av ${LEKS.length} · Teori</small><h2>${l[0]}</h2><ul>${l[4].map(t => `<li>${t}</li>`).join('')}</ul><p class="spill"><b>I spillet</b>${l[5]}</p><p class="opp"><b>Øvelsen</b>${l[1]}</p><div class="rad"><button data-sk="prov">Prøv selv</button></div>`
        : `<small>Leksjon ${this.i + 1} av ${LEKS.length}</small><h2>${siste ? 'Førerkort på is!' : 'Bestått!'}</h2><p class="tips">${l[6]}</p><div class="rad"><button data-sk="${siste ? 'ferdig' : 'videre'}">${siste ? 'Ferdig' : 'Gå videre'}</button><button data-sk="mer">Øv mer</button><button data-sk="teori">Les teorien igjen</button></div>`; },
    knapp(k) { if (k === 'prov') this.vis(''); else if (k === 'teori') this.sett(this.i); /* nullstiller øvelsen og viser teorien */ else if (k === 'mer') { const i = this.i; this.sett(i); this.vis(''); } else if (k === 'videre') this.sett(this.i + 1); else { this.vis(''); skEl.boks.hidden = true; meny(); } },
    start() { this.vis(''); skEl.boks.hidden = L.modus !== 'skole'; if (L.modus === 'skole') { this.sett(this.velg ?? ((L.skole || 0) >= LEKS.length ? 0 : L.skole || 0)); this.velg = null; } },
    steg() {
      if (this.vent > 0) { if ((this.vent -= DT) <= 0) this.vis('ok'); return; }
      this.borte = b.sno > .9 && LEKS[this.i][0] !== 'Slynga' ? (this.borte || 0) + DT : 0; if (this.borte > 2.5) { this.midten(b.yaw + 3.14); this.ny(); rop('Tilbake på isen', '', 0, 1); }
      const l = LEKS[this.i]; if (this.hvil) { if (g() < 10 || b.fart < 1.5) { this.hvil = false; this.ny(); } return; } // rett opp mellom hver gang
      const pr = Math.min(1, l[2](this.S)); this.pr = (this.n + pr) / l[3]; skEl.strek.style.transform = `scaleX(${this.pr})`;
      if (pr >= 1 && ++this.n < l[3]) { this.hvil = true; rop(`${this.n} av ${l[3]}`, 'Rett opp, og gjør det igjen', 0, 1); lydKall('event', 'lysglimt', 1); return; }
      if (pr >= 1) { const siste = this.i + 1 === LEKS.length; L.skole = Math.max(L.skole || 0, this.i + 1); lagre.sett(L); skEl.boks.classList.add('ok'); rop(siste ? 'Førerkort på is!' : 'Bestått!', l[0]); lydKall('event', siste ? 'maal' : 'boost', 1); this.vent = 1.6; }
    } };
  function plasser(s) { b = Fysikk.ny(); const q = Bane.punkt(s); b.x = q.x; b.z = q.z; b.yaw = Math.atan2(q.tx, q.tz); b.s = (s + Bane.LENGDE) % Bane.LENGDE; b.i = -1; Object.assign(F, { x: b.x, z: b.z, yaw: b.yaw }); }
  function tilbake() { const s = b.s; Poeng.bank(p, b); plasser(s); sistS = b.s; kamera.hopp(b); eff.nullstill(); fast = 0; }
  function sett(t) { til = t; kropp.classList.toggle('imeny', t === 'meny'); kropp.classList.toggle('kjorer', t === 'kjor' || t === 'ned'); $('#pause').hidden = t !== 'pause'; $('#maal').hidden = t !== 'maal'; if (t !== 'kjor' && t !== 'ned') ned.clear(); if (t === 'meny' || t === 'maal') kropp.classList.remove('boost', 'tiner'); }
  function meny() { skole.vis(''); kle(); plasser(40); b.vx = Math.sin(b.yaw) * 14; b.vz = Math.cos(b.yaw) * 14; verden.nullstill(); eff.nullstill(); kamera.hopp(b); tegnMeny(); maalMeny(); skEl.boks.hidden = true; $('#rop').className = ''; sett('meny'); lydKall('setIntensity', 0); }
  function start() { if (!gar.hidden) garasje(false); kle(); provd[L.modus === 'runde' ? L.bane : L.modus] = 1; provd.v = VERSJON; lydStart(); document.activeElement?.blur(); plasser(0); p = Poeng.ny(); tid = kjort = 0; sistS = 0; akk = 0; opptak = []; opT = 0; jubel = 0; verden.nullstill(); eff.nullstill(); kamera.hopp(b); nedT = 3.2; nedN = -1; kropp.style.setProperty('--for', FORERE[L.forer].farge); $('#rop').className = ''; hudNull(); lagre.sett(L); fri.n = fri.rad = fri.rot = fri.ro = 0; skole.start(); kropp.dataset.modus = L.modus; if (L.modus === 'runde') sett('ned'); else { sett('kjor'); rop(L.modus === 'fri' ? 'Fri is!' : 'Kjøreskolen', L.modus === 'fri' ? 'Ingen klokke. Lek deg.' : ''); } }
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
  function hudLys() { skriv('lys', String(L.modus === 'runde' ? verden.lysglimt.filter(l => l.tatt).length : fri.n)); }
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
  const kart = $('#kart'), kg = kart.getContext('2d'); let kb, sti, flate; const lagKart = () => { kb = (() => { let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (const q of Bane.P) { a = Math.min(a, q.x); d = Math.max(d, q.x); c = Math.min(c, q.z); e = Math.max(e, q.z); } const A = Bane.aapen; if (A) { a = Math.min(a, A.x - A.r); d = Math.max(d, A.x + A.r); c = Math.min(c, A.z - A.r); e = Math.max(e, A.z + A.r); } const s = Math.min(236 / (d - a), 176 / (e - c)), f = q => [130 + (q.x - (a + d) / 2) * s, 100 + (q.z - (c + e) / 2) * s]; f.s = s; return f; })();
    sti = new Path2D(); Bane.P.forEach((q, i) => { const [x, y] = kb(q); i ? sti.lineTo(x, y) : sti.moveTo(x, y); }); sti.closePath(); flate = null; if (Bane.aapen) { flate = new Path2D(); const [x, y] = kb(Bane.aapen); flate.arc(x, y, Bane.aapen.r * kb.s, 0, 7); } };
  function baneTekst() { lagKart(); const r = L.modus === 'runde'; $('#lys span').textContent = r ? `av ${verden.lysglimt.length}` : 'donuts'; $('#lys img').src = verden.stjerne.image.toDataURL(); $('#lys img').hidden = !r; }
  // Ny bane: bygg ny verden, flytt over bil og effekter, og rydd bort den gamle.
  function last() {
    const id = aktiv(); tegnMeny(); if (id === Bane.id) { baneTekst(); return; } kropp.classList.add('laster');
    setTimeout(() => {
      Bane.velg(id); const gml = verden; scene = new THREE.Scene(); verden = Verden.lag(scene, ren, kval); scene.add(bil.g, eff.g); eff.stjerne(verden.stjerne); gml.fjern();
      settLys(L.lys); baneTekst(); musikk(); meny(); ren.compile(scene, kam); kropp.classList.remove('laster');
    }, 60);
  }
  function byttBane(id) { if (id === 'plass') L.modus = 'fri'; else { if (id !== L.bane && Bane.DEF[id].tema === 'jul') L.lys = 'natt'; L.bane = id; L.modus = 'runde'; } lagre.sett(L); last(); }
  function byttModus(m) { L.modus = m; lagre.sett(L); last(); }
  function tegnKart() { kg.clearRect(0, 0, 260, 200); kg.lineJoin = 'round'; if (flate) { kg.fillStyle = '#F5F6F3'; kg.strokeStyle = '#0b1a3066'; kg.lineWidth = 3; kg.fill(flate); kg.stroke(flate); } kg.strokeStyle = '#0b1a3066'; kg.lineWidth = 13; kg.stroke(sti); kg.strokeStyle = '#F5F6F3'; kg.lineWidth = 7; kg.stroke(sti); kg.fillStyle = '#F9A800'; for (const l of verden.lysglimt) if (!l.tatt) { const [x, y] = kb(l); kg.beginPath(); kg.arc(x, y, 3.4, 0, 7); kg.fill(); } if (!verden.snomann.tatt) { const [x, y] = kb(verden.snomann); kg.beginPath(); kg.arc(x, y, 7, 0, 7); kg.fillStyle = '#8fd0ff'; kg.fill(); kg.lineWidth = 3; kg.strokeStyle = '#0b1a30'; kg.stroke(); } const [x, y] = kb(b); kg.beginPath(); kg.arc(x, y, 9, 0, 7); kg.fillStyle = FORERE[L.forer].farge; kg.fill(); kg.lineWidth = 3.5; kg.strokeStyle = '#fff'; kg.stroke(); }
  function hendelser() { for (const h of p.hendelser) { if (h.type === 'bank' && h.o && L.modus !== 'skole') rop(h.o, '+' + tall(h.v)); else if (h.type === 'tapt') rop('Snøkant', `mistet ${tall(h.v)}`, 0, 1); if (h.type === 'krasj') { kamera.ryst(Math.min(.5, h.v * .05)); lydKall('event', 'krasj', Math.min(1, h.v / 12)); try { navigator.vibrate?.(40); } catch { } } if (h.type === 'kombo') { el.dk.animate?.([{ transform: 'scale(1.7)' }, { transform: 'none' }], 250); lydKall('event', 'kombo', h.v / 5); } } p.hendelser.length = 0; }
  function hud(dt) {
    visBoost();
    skriv('tid', klokke(tid)); visSum += (p.sum - visSum) * Math.min(1, dt * 9); skriv('sum', tall(p.sum - visSum < 6 ? p.sum : Math.round(visSum / 10) * 10)); skriv('fart', String(Math.round(b.fart * 3.6)));
    const lær = L.modus === 'skole', paa = lær ? Math.abs(b.vinkel) > .14 && b.fart > 2 && !b.bak : p.bank > 60; el.dr.classList.toggle('paa', paa); if (paa) { skriv('dv', lær ? Math.round(Math.abs(b.vinkel * 57.3)) + '°' : tall(Math.round(p.bank / 10) * 10)); skriv('dk', lær ? '' : p.kombo > 1 ? `× ${p.kombo}` : Math.round(Math.abs(b.vinkel * 57.3)) + '°'); const g = Math.min(100, Math.abs(b.vinkel) * 57.3 / .7); (b.vinkel < 0 ? el.f1 : el.f2).style.strokeDasharray = `${g} 200`; (b.vinkel < 0 ? el.f2 : el.f1).style.strokeDasharray = '0 200'; }
  }

  // --- et steg i kjøringen (120 Hz) ---
  const DT = 1 / 120;
  function steg() {
    if (skole.kort) return; // teorikortet står oppe: bilen venter
    F.x = b.x; F.z = b.z; F.yaw = b.yaw; Fysikk.steg(b, inn, DT, Bane); Poeng.steg(p, b, DT); treffMaks = Math.max(treffMaks, b.treff);
    let ds = b.s - sistS; if (ds > Bane.LENGDE / 2) ds -= Bane.LENGDE; if (ds < -Bane.LENGDE / 2) ds += Bane.LENGDE; if (Math.abs(ds) < 60) kjort += ds; sistS = b.s; tid += DT;
    for (const l of verden.lysglimt) if (!l.tatt && (l.x - b.x) ** 2 + (l.z - b.z) ** 2 < 8.4) { l.tatt = true; const v = p.boost > 0 ? 1000 * Snomann.GANGER : 1000; p.sum += v; eff.glimt(l.x, l.z, b.vx, b.vz); visGlimt(l, v); lydKall('event', 'lysglimt', 1); hudLys(); if (p.tid > 0) p.tid += .7; }
    const sm = verden.snomann; let tr = sm.sjekk(b, DT); if (L.modus === 'skole') { if (tr === 'feil' && (skole.bom = (skole.bom || 0) + 1) >= 3) tr = 'bak'; if (tr === 'bak') skole.bom = 0; } // kjøreskolen: tredje forsøk teller uansett
    if (tr === 'bak') { sm.smell(b.vx, b.vz); eff.sno(sm.x, sm.z, b.vx, b.vz); p.boost = Snomann.TID; rop(`${Snomann.GANGER}× poeng!`, `i ${Snomann.TID} sekunder`); lydKall('event', 'boost', 1); kamera.ryst(.18); try { navigator.vibrate?.(60); } catch { } }
    else if (tr === 'feil') rop('Bruk rumpa!', `Ta ${Bane.id === 'verksted' ? 'tinnsoldaten' : 'snømannen'} med hekken i en sladd`, 0, 1);
    opT += DT; if (opT >= 1 / 30 - 1e-6 && opptak.length < 30 * 420 * FELT.length) { opT -= 1 / 30; const tr = b.treff; b.treff = treffMaks; for (const f of FELT) opptak.push(b[f]); b.treff = tr; treffMaks = 0; }
    const q = Math.sin(b.yaw) * Math.sin(Math.atan2(b.vx, b.vz)); feilvei = ds < -.02 && b.fart > 5 && L.modus === 'runde' ? feilvei + DT : 0; if (feilvei > 1.6) { feilvei = -3; rop('Feil vei', beroring ? '' : 'R setter deg tilbake', 0, 1); }
    fast = b.fart < .8 && inn.gass > .5 && b.ute ? fast + DT : 0; if (fast > 1.6) tilbake();
    if (L.modus === 'runde') { if (kjort > Bane.LENGDE + 12) return ferdig(); return; }
    // Isplassen: alt kommer tilbake etter en stund, og donuts telles
    if (L.modus === 'fri') for (const l of verden.lysglimt) if (l.tatt && (l.igjen = (l.igjen || 0) + DT) > 20) { l.igjen = 0; l.tatt = false; l.m.visible = true; l.m.material.opacity = 1; l.m.scale.setScalar(2.3); }
    if (sm.tatt && (sm.igjen = (sm.igjen || 0) + DT) > 9 && (sm.x - b.x) ** 2 + (sm.z - b.z) ** 2 > 400) { sm.igjen = 0; sm.nullstill(); }
    const sladd = Math.abs(b.vinkel) > .3 && b.fart > 2.5 && !b.bak;
    if (sladd) { fri.rot += b.r * DT; fri.ro = 0; if (Math.abs(fri.rot) >= 6.283) { fri.rot -= Math.sign(fri.rot) * 6.283; fri.n++; fri.rad++; if (L.modus === 'fri') { const v = 2000 * Math.min(fri.rad, 5); p.sum += v; rop(fri.rad > 1 ? `Donut × ${fri.rad}` : 'Donut!', '+' + tall(v)); lydKall('event', 'kombo', Math.min(1, fri.rad / 5)); hudLys(); } } }
    else if ((fri.ro += DT) > 1.2) { fri.rot = 0; fri.rad = 0; }
    if (L.modus === 'skole') skole.steg();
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
      if (til === 'meny' || til === 'maal') kropp.classList.contains('igarasje') ? kamera.garasje(v, dt) : kamera.film(v, dt, til === 'meny'); else kamera.kjor(v, dt, til === 'ned' ? 0 : L.kam);
      if (til !== 'meny') { lydKall('update', { rpm: v.rpm, throttle: v.gass, slip: v.slip, speed: Math.min(1, v.fart / 38) }); if (til === 'kjor') lydKall('setIntensity', p.bank > 60 ? Math.min(1, .3 + p.kombo * .14) : .15); } else lydKall('update', { rpm: .1, throttle: 0, slip: 0, speed: 0 }); }
    kam.updateMatrixWorld(); skjov();
  }
  const rob = { styr: 0, gass: 0, brems: 0, hb: false };
  // I menyen dekker panelet venstre side: flytt bildet så bilen står i det åpne feltet.
  let menyH = 0; const maalMeny = () => { menyH = $('#meny').offsetHeight; }; addEventListener('resize', maalMeny); document.fonts?.ready.then(maalMeny);
  function skjov() { const w = innerWidth, h = innerHeight; if (til === 'meny') { if (w > h) kam.setViewOffset(w, h, -Math.min(560, w) * .42, 0, w, h); else kam.setViewOffset(w, h, 0, menyH / 2, w, h); } else if (til === 'maal') kam.setViewOffset(w, h, 0, h * .12, w, h); else if (kam.view?.enabled) kam.clearViewOffset(); }
  let sistT = 0, treg = 0, fpsEl = null; // ?fps=1 viser bilder per sekund nederst
  if (new URLSearchParams(location.search).get('fps')) { fpsEl = document.createElement('div'); fpsEl.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);font:600 12px Barlow,sans-serif;color:#fff;background:#0b1a3099;padding:2px 8px;border-radius:9px;z-index:9;pointer-events:none'; document.body.append(fpsEl); }
  function tegnAlt(t = 0) { etter.fart(kval > 1 && til === 'kjor' ? Math.min(1, Math.max(0, (b.fart - 14) / 20)) : 0); etter.tegn(scene, kam, t); }
  function lokke(t) {
    requestAnimationFrame(lokke); const dt = Math.min(.05, (t - sistT) / 1000 || .016); sistT = t; bilde(dt); tegnAlt(t / 1000);
    if (til !== 'pause') { sum += dt; if (++bilder === 60) { const f = 60 / sum; bilder = sum = 0; SPILL.fps = f; if (fpsEl) fpsEl.textContent = `${Math.round(f)} b/s · glød ${etter.paa ? 'på' : 'av'} · ${Math.round(innerWidth * pr)}×${Math.round(innerHeight * pr)}`; if (++treg > 2) { if (etter.paa && f < 52) etter.settPaa(false); else if (f < 46 && pr > .8) { pr = Math.max(.8, pr * .85); storrelse(); } } } } // de to første målingene teller ikke: da lastes det }
  }

  // --- meny ---
  const trykk = (q, v) => $$(q + ' button').forEach(k => k.setAttribute('aria-pressed', k.dataset.v === v));
  function tegnForere() { $('#forere').innerHTML = Object.entries(FORERE).map(([k, f]) => `<button data-f="${k}" aria-pressed="${L.forer === k}"><img src="${f.bilde}" alt="Startnummer ${f.nr}"><span class="navn">${f.navn}</span><small>${L.modus !== 'runde' ? 'Nr. ' + f.nr : L.rekord[rk(k)] ? 'Rekord ' + tall(L.rekord[rk(k)]) : 'Ingen rekord ennå'}</small></button>`).join(''); }
  // Banekort: omrisset av banen på en liten stemningsflate, med lengde og beste medalje.
  const KORT = { jul: ['#0c1d3d', '#1f6b55', '#ff5a4d'], is: ['#35598f', '#f2b891', '#F9A800'], verksted: ['#3a0d1c', '#a3222e', '#ffc23d'], grotte: ['#03101f', '#0f5d86', '#7fe6ff'] };
  function kortBilde(id) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 150; const g = c.getContext('2d'), [f1, f2, f3] = KORT[id], P = Bane.form(id).P, gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, f1); gr.addColorStop(1, f2); g.fillStyle = gr; g.fillRect(0, 0, 320, 150);
    let fr = id.length * 977; const R = () => (fr = fr * 16807 % 2147483647) / 2147483647;
    if (id === 'jul' || id === 'verksted') for (let i = 0; i < 46; i++) { g.fillStyle = ['#ff5a4d', '#ffc23d', '#3fd77e', '#58b0ff', '#fff'][i % 5]; g.globalAlpha = .25 + R() * .6; g.beginPath(); g.arc(R() * 320, R() * 150, 1 + R() * 2.4, 0, 7); g.fill(); }
    if (id === 'is') { g.globalAlpha = .5; g.fillStyle = '#1d3355'; for (let x = -6; x < 330; x += 13) { const h = 26 + R() * 30; g.beginPath(); g.moveTo(x, 150); g.lineTo(x + 8, 150 - h * .8); g.lineTo(x + 16, 150); g.fill(); } }
    if (id === 'grotte') for (let i = 0; i < 16; i++) { const x = R() * 320, h = 18 + R() * 46, o = i % 2; g.globalAlpha = .3 + R() * .4; g.fillStyle = o ? '#7fe6ff' : '#0a3552'; g.beginPath(); g.moveTo(x - 7, o ? 150 : 0); g.lineTo(x, o ? 150 - h : h); g.lineTo(x + 7, o ? 150 : 0); g.fill(); }
    g.globalAlpha = 1; let a = 1e9, c2 = 1e9, d = -1e9, e = -1e9; for (const q of P) { a = Math.min(a, q.x); d = Math.max(d, q.x); c2 = Math.min(c2, q.z); e = Math.max(e, q.z); } const s = Math.min(262 / (d - a), 118 / (e - c2)), sti = new Path2D(); P.forEach((q, i) => { const x = 160 + (q.x - (a + d) / 2) * s, y = 75 + (q.z - (c2 + e) / 2) * s; i ? sti.lineTo(x, y) : sti.moveTo(x, y); }); sti.closePath();
    g.lineJoin = 'round'; g.strokeStyle = '#0b1a3088'; g.lineWidth = 11; g.stroke(sti); g.strokeStyle = '#F5F6F3'; g.lineWidth = 5.5; g.stroke(sti); g.fillStyle = f3; g.beginPath(); g.arc(160 + (P[0].x - (a + d) / 2) * s, 75 + (P[0].z - (c2 + e) / 2) * s, 6.5, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#0b1a30'; g.stroke();
    return c.toDataURL('image/jpeg', .85);
  }
  const kortSrc = {}, REKKE = ['jul', 'is', 'verksted', 'grotte'], NYE = ['verksted', 'grotte', 'fri', 'skole'], provd = L.sett ||= {}; // «NY» til man har prøvd det
  const INFO = { fri: 'Isplassen. En stor, åpen isflate for donuts, en slynge rundt, og snø du kan kjøre i. Ingen klokke.', skole: 'Ti leksjoner på Isplassen. Først litt ekte kjøreteori, så øver du til det sitter: vektoverføring, driftvinkel, lange svinger, håndbrekk og pendel.' };
  function tegnMeny() {
    trykk('#modus', L.modus); trykk('#lysvalg', L.lys); $$('#modus button').forEach(k => k.classList.toggle('ny', NYE.includes(k.dataset.v) && !provd[k.dataset.v])); $('#garasjeknapp').classList.toggle('ny', !provd.garasje);
    $('#nytt').hidden = provd.v === VERSJON; if (!$('#nytt').hidden) $('#nytt').innerHTML = '<b>Nytt!</b>To nye baner, frikjøring med donuts, kjøreskole og garasje.'; kropp.dataset.modus = L.modus; const r = L.modus === 'runde';
    $('#baner').hidden = !r; $('#modusinfo').hidden = r;
    if (r) $('#baner').innerHTML = REKKE.map(id => { const B = BANER[id], best = Math.max(L.rekord[(id === 'is' ? '' : id + ':') + 'aksel'] || 0, L.rekord[(id === 'is' ? '' : id + ':') + 'jakob'] || 0), med = B.medalje.find(m => best >= m[0]); return `<button data-b="${id}" aria-pressed="${L.bane === id}" class="${NYE.includes(id) && !provd[id] ? 'ny' : ''}"><img src="${kortSrc[id] ||= kortBilde(id)}" alt=""><b>${B.navn}</b><small>${(Bane.form(id).LENGDE / 1000).toFixed(1).replace('.', ',')} km${med ? ` · <i class="m${med[1][0]}"></i>${med[1]}` : ''}</small></button>`; }).join('');
    else if (L.modus === 'fri') $('#modusinfo').textContent = INFO.fri;
    else { const n = Math.min(L.skole || 0, LEKS.length), v = skole.velg ?? (n >= LEKS.length ? 0 : n); $('#modusinfo').innerHTML = INFO.skole + `<span class="merker">${LEKS.map((l, i) => `<button data-l="${i}" class="${i < n ? 'ok' : ''}" aria-pressed="${i === v}" ${i > n ? 'disabled' : ''} aria-label="Leksjon ${i + 1}: ${l[0]}">${i + 1}</button>`).join('')}</span><b class="lnavn">${n === LEKS.length && skole.velg == null ? 'Førerkort på is! Velg en leksjon for å øve.' : `Leksjon ${v + 1}: ${LEKS[v][0]}`}</b>`; }
    $('#ingress').textContent = r ? `Legg henne bredt på isen, hold sleppet og samle alle ${BANER[L.bane].alle}.` : L.modus === 'fri' ? 'Fri is. Ingen regler, bare sladd.' : 'Lær å danse med Elsa.';
    $('#start').textContent = r ? 'Kjør' : L.modus === 'fri' ? 'Kjør fritt' : skole.velg != null ? 'Start leksjon ' + (skole.velg + 1) : (L.skole || 0) >= LEKS.length ? 'Ta kjøreskolen på nytt' : L.skole ? 'Fortsett kjøreskolen' : 'Start kjøreskolen'; tegnForere();
  }
  // --- garasje: hver fører har sitt eget oppsett ---
  // Bare fargene fra designmanualen: hvit, frost, blå, lilla, gul, grå og sort.
  const GF = { lakk: [0xffffff, 0xa7c7e1, 0x3b83bd, 0x844c82, 0x5a5f61, 0x0b0b0b], front: [0xa7c7e1, 0x3b83bd, 0x844c82, 0xf5f6f3, 0x5a5f61, 0x0b0b0b], striper: [0x844c82, 0x3b83bd, 0xf9a800, 0xf5f6f3, 0x0b0b0b], felgfarge: [null, 0xf9a800, 0xf5f6f3, 0x844c82, 0x3b83bd, 0x0b0b0b] };
  // ferdige kombinasjoner som ser bra ut, til «Overrask meg»
  const GSETT = [[0xffffff, 0xa7c7e1, 0x844c82, null], [0xffffff, 0x3b83bd, 0x3b83bd, 0xf9a800], [0x844c82, 0xa7c7e1, 0xf5f6f3, 0xf5f6f3], [0x3b83bd, 0xf5f6f3, 0xf5f6f3, 0xf9a800], [0x0b0b0b, 0x844c82, 0x844c82, 0x844c82], [0x0b0b0b, 0x3b83bd, 0xf9a800, 0xf9a800], [0xa7c7e1, 0x3b83bd, 0x844c82, 0xf5f6f3], [0x5a5f61, 0xa7c7e1, 0xf9a800, 0x0b0b0b], [0xffffff, 0x844c82, 0x844c82, 0x844c82], [0x844c82, 0x0b0b0b, 0xf9a800, 0xf9a800]];
  const GSTD = { lakk: 0xffffff, front: 0xa7c7e1, striper: 0x844c82, felgtype: 'standard', felgfarge: null, lue: false, istapper: false, kabriolet: false, hette: false, hjelmlue: false }, gar = $('#garasje'); L.bygg ||= {};
  for (const f in L.bygg) if (['lakk', 'striper', 'felgfarge'].some(k => L.bygg[f][k] !== undefined && !GF[k].includes(L.bygg[f][k]))) delete L.bygg[f]; // gamle farger utenfor paletten
  const bygg = () => Object.assign({}, GSTD, L.bygg[L.forer]);
  function kle() { const g = bygg(); bil.tilpass?.({ forer: L.forer, lakk: g.lakk, front: g.front, striper: g.striper, felg: { type: g.felgtype, farge: g.felgfarge }, lue: g.lue || (L.modus === 'runde' && L.bane === 'verksted'), istapper: g.istapper, kabriolet: g.kabriolet, drakt: g.hette ? 'hettegenser' : 'kjoredress', hjelmlue: g.hjelmlue }); }
  const hex = f => '#' + f.toString(16).padStart(6, '0');
  function tegnGarasje() { const g = bygg(); gar.querySelectorAll('[data-gf]').forEach(q => q.setAttribute('aria-pressed', q.dataset.gf === L.forer));
    for (const k in GF) gar.querySelector(`[data-k=${k}]`).innerHTML = GF[k].map((f, i) => `<button data-i="${i}" aria-pressed="${g[k] === f}" aria-label="Farge ${i + 1}" style="--f:${f === null ? 'conic-gradient(#888,#eee,#888,#eee,#888)' : hex(f)}"></button>`).join('');
    gar.querySelectorAll('[data-k=felgtype] button').forEach(q => q.setAttribute('aria-pressed', q.dataset.v === g.felgtype)); gar.querySelectorAll('[data-t]').forEach(q => q.setAttribute('aria-pressed', !!g[q.dataset.t])); }
  function gSett(e) { L.bygg[L.forer] = Object.assign(bygg(), e); lagre.sett(L); kle(); tegnGarasje(); }
  function garasje(paa) { gar.hidden = !paa; kropp.classList.toggle('igarasje', paa); if (paa) { provd.garasje = 1; tegnGarasje(); } maalMeny(); }
  gar.addEventListener('click', e => { const k = e.target.closest('button'); if (!k) return; const gr = k.parentElement.dataset.k; if (k.dataset.gf) { L.forer = k.dataset.gf; lagre.sett(L); kle(); tegnGarasje(); return; }
    if (gr === 'felgtype') gSett({ felgtype: k.dataset.v }); else if (gr) gSett({ [gr]: GF[gr][+k.dataset.i] }); else if (k.dataset.t) gSett({ [k.dataset.t]: !bygg()[k.dataset.t] });
    else if (k.id === 'gNull') gSett(GSTD); else if (k.id === 'gFerdig') { garasje(false); tegnMeny(); }
    else if (k.id === 'gTerning') { const v = a => a[Math.random() * a.length | 0]; const s = v(GSETT); gSett({ lakk: s[0], front: s[1], striper: s[2], felgfarge: s[3], felgtype: v(['standard', 'eiker', 'turbin']), lue: Math.random() < .25, istapper: Math.random() < .35, kabriolet: Math.random() < .2, hette: Math.random() < .5, hjelmlue: Math.random() < .3 }); } });
  $('#garasjeknapp').addEventListener('click', () => garasje(true));
  $('#modusinfo').addEventListener('click', e => { const k = e.target.closest('[data-l]'); if (k) { skole.velg = +k.dataset.l; tegnMeny(); } });
  skEl.kort.addEventListener('click', e => { const k = e.target.closest('[data-sk]'); if (k) { k.blur(); skole.knapp(k.dataset.sk); } });
  $('#logo').src = $('#logoTopp').src = GRAFIKK.logo;
  $('#forere').addEventListener('click', e => { const k = e.target.closest('[data-f]'); if (k) { L.forer = k.dataset.f; $$('#forere button').forEach(q => q.setAttribute('aria-pressed', q.dataset.f === L.forer)); lagre.sett(L); kle(); } });
  $('#modus').addEventListener('click', e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v && v !== L.modus) byttModus(v); });
  $('#lysvalg').addEventListener('click', e => { if (e.target.dataset.v) { settLys(e.target.dataset.v); trykk('#lysvalg', L.lys); lagre.sett(L); } });
  $('#lydvalg').addEventListener('click', e => { if (e.target.dataset.v) { lydStart(); lydValg(e.target.dataset.v); lydKall('setMuted', true); } });
  $('#nytt').addEventListener('click', () => { provd.v = VERSJON; lagre.sett(L); $('#nytt').hidden = true; maalMeny(); });
  $('#start').addEventListener('click', start); $('#pauseknapp').addEventListener('click', () => til === 'kjor' && pause(true));
  addEventListener('click', e => { const g = e.target.dataset?.g; if (!g) return; if (g === 'fortsett') pause(false); else if (g === 'meny') { lydKall('setMuted', L.lyd === 'av'); meny(); } else { if (g === 'bytt') L.forer = L.forer === 'aksel' ? 'jakob' : 'aksel'; lydKall('setMuted', L.lyd === 'av'); start(); } });


  $('#baner').addEventListener('click', e => { const k = e.target.closest('[data-b]'); if (k) byttBane(k.dataset.b); });
  tegnMeny(); baneTekst(); kle();
  window.SPILL = { fps: 0, bilde, ren, get scene() { return scene; }, kam, bil, get verden() { return verden; }, byttBane, inn, start, meny, ferdig, get til() { return til; }, get b() { return b; }, get p() { return p; }, L, etter, tegn: tegnAlt, kval, steg, rob };
  settLys(L.lys); meny();
  if (!/test/.test(location.search)) requestAnimationFrame(t => { sistT = t; ren.compile(scene, kam); kropp.classList.remove('laster'); lokke(t); }); else kropp.classList.remove('laster');
})();
