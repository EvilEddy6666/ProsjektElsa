// Kamera: jaktkamera til kjøring, og filmatiske klipp til meny og reprise.
const Kamera = (() => {
  const w = v => Math.atan2(Math.sin(v), Math.cos(v));
  function lag(kam) {
    let yaw = 0, avst = 6.6, rull = 0, vf = 58, sy = 0, ryst = 0, kl = null, klTid = 0, nr = 0; const se = new THREE.Vector3(), p = new THREE.Vector3();
    const NAVN = ['Jaktkamera', 'Panser', 'Drone'], kq = {};
    const fov = v => { const smal = kam.aspect < 1; const f = smal ? Math.min(96, v * 1.42) : v; if (Math.abs(kam.fov - f) > .01) { kam.fov = f; kam.updateProjectionMatrix(); } };
    return {
      NAVN, ryst(v) { ryst = Math.max(ryst, v); }, hopp(b) { yaw = b.yaw; rull = sy = 0; vf = 58; se.set(b.x, .8, b.z); kl = null; },
      kjor(b, dt, valg) {
        const smal = kam.aspect < 1, far = b.fart > 3 && !b.bak ? Math.atan2(b.vx, b.vz) : b.yaw, mal = b.yaw + w(far - b.yaw) * .74; yaw += w(mal - yaw) * Math.min(1, dt * 6); // ser mest dit bilen er på vei, så horisonten holder seg rolig i sladd
        const si = Math.sin(yaw), co = Math.cos(yaw); ryst *= Math.exp(-dt * 6); const rx = (Math.random() - .5) * ryst, ry = (Math.random() - .5) * ryst;
        if (valg === 1) { const a = Math.sin(b.yaw), c = Math.cos(b.yaw); kam.position.set(b.x + a * .5, 1.42 + ry * .4, b.z + c * .5); kam.lookAt(b.x + a * 12 + rx, .75, b.z + c * 12); fov(66 + b.fart * .3); return; }
        if (valg === 2) { p.set(b.x - si * 11, Bane.tema === 'grotte' ? 11 : 21, b.z - co * 11); kam.position.lerp(p, kam.position.distanceTo(p) > 60 ? 1 : Math.min(1, dt * 4)); se.lerp(p.set(b.x + b.vx * .3, 0, b.z + b.vz * .3), Math.min(1, dt * 7)); kam.lookAt(se); fov(50); return; }
        const f = Math.min(1, b.fart / 34), sk = Math.max(-1, Math.min(1, w(b.yaw - far))) * Math.min(1, b.fart / 8), tr = Math.max(-1, Math.min(1, (b.a || 0) / 7));
        avst += ((smal ? 7.6 : 6.2) + f * 1 + tr * .35 - avst) * Math.min(1, dt * 3); sy += (sk - sy) * Math.min(1, dt * 4); rull += (-sk * .045 * f - rull) * Math.min(1, dt * 3.5); vf += (56 + f * f * 9 + f * 9 + Math.max(0, tr) * 2 - vf) * Math.min(1, dt * 4);
        kam.position.set(b.x - si * avst + rx, 2.35 - f * .3 + ry, b.z - co * avst); se.set(b.x + si * 3.6 + co * sy * .5, .98, b.z + co * 3.6 - si * sy * .5); if (Bane.tema === 'grotte') { Bane.finn(kam.position.x, kam.position.z, b.i, kq); const g = Bane.HALV + 3.6; if (Math.abs(kq.d) > g) { const q = Bane.punkt(kq.s, Math.sign(kq.d) * g); kam.position.x = q.x; kam.position.z = q.z; kam.position.y += Math.min(1.6, (Math.abs(kq.d) - g) * .5); } } // aldri gjennom isveggen
        kam.lookAt(se); kam.rotateZ(rull); fov(vf);
      },
      garasje(b, dt) { kl = null; sy += dt * .32; const a = b.yaw + 2.5 + sy, smal = kam.aspect < 1; kam.position.set(b.x + Math.sin(a) * (smal ? 8.2 : 6.4), 1.75 + Math.sin(sy * .7) * .5, b.z + Math.cos(a) * (smal ? 8.2 : 6.4)); kam.lookAt(b.x, .8, b.z); fov(40); },
      // filmklipp: velger ny vinkel hvert 4.–6. sekund
      film(b, dt, meny) {
        klTid -= dt; const d = kl && kl.p ? Math.hypot(kl.p.x - b.x, kl.p.z - b.z) : 0;
        if (!kl || klTid <= 0 || (kl.type === 'side' && d > (Bane.tema === 'grotte' ? 38 : 75))) {
          const typer = meny && kam.aspect < 1 ? ['sving', 'drone', 'lav', 'sving'] : meny ? ['side', 'sving', 'lav', 'side', 'drone'] : ['side', 'lav', 'side', 'drone', 'hjul', 'side', 'sving', 'panser']; const type = typer[nr++ % typer.length]; klTid = type === 'side' ? 6 : 4.2; kl = { type, t: 0, s: nr % 2 ? 1 : -1 };
          if (type === 'side') { const q = Bane.punkt(b.s + Math.max(24, Bane.tema === 'grotte' ? Math.min(28, b.fart * 2) : b.fart * 2)), ut = Math.abs(q.k) > .006 ? -Math.sign(q.k) : kl.s; const v = Bane.punkt(b.s + Math.max(24, Bane.tema === 'grotte' ? Math.min(28, b.fart * 2) : b.fart * 2), ut * (Bane.HALV + 1.9)); kl.p = { x: v.x, y: 2.6 + (nr % 3) * .8, z: v.z }; } // på toppen av snøkanten, foran brøytestikkene
          se.set(b.x, .7, b.z);
        }
        kl.t += dt; const si = Math.sin(b.yaw), co = Math.cos(b.yaw), t = kl.t, L = (x, y, z) => p.set(b.x + co * x + si * z, y, b.z - si * x + co * z);
        const far = b.fart > 2 ? Math.atan2(b.vx, b.vz) : b.yaw, fs = Math.sin(far), fc = Math.cos(far), V = (x, y, z) => p.set(b.x + fc * x + fs * z, y, b.z - fs * x + fc * z);
        switch (kl.type) {
          case 'side': kam.position.set(kl.p.x, kl.p.y, kl.p.z); se.lerp(p.set(b.x, .75, b.z), Math.min(1, dt * 12)); kam.lookAt(se); fov(Math.max(13, Math.min(52, 880 / Math.max(10, d)))); break;
          case 'sving': kam.position.copy(V(kl.s * (4.6 - t * .3), 1.1 + t * .16, 4.4 - t * 1.1)); kam.lookAt(b.x, .75, b.z); fov(46); break;
          case 'lav': kam.position.copy(V(kl.s * 2.6, .42, -5.4 + t * .55)); kam.lookAt(b.x, .7, b.z); fov(50); break;
          case 'drone': kam.position.copy(V(kl.s * (6 - t), 9 + t * 1.3, -12 + t * 2)); if (Bane.tema === 'grotte') { kam.position.y = Math.min(9.8, kam.position.y); Bane.finn(kam.position.x, kam.position.z, b.i, kq); const g = Bane.HALV + 2; if (Math.abs(kq.d) > g) { const q = Bane.punkt(kq.s, Math.sign(kq.d) * g); kam.position.x = q.x; kam.position.z = q.z; } } /* under taket og innenfor isveggen */ kam.lookAt(b.x + fs * 3, 0, b.z + fc * 3); fov(44); break;
          case 'hjul': kam.position.copy(L(kl.s * 1.75, .5, -3.1)); kam.lookAt(L(kl.s * .5, .55, 1.6)); fov(56); break;
          case 'panser': kam.position.copy(L(0, 1.3, 5.6 - t * .2)); kam.lookAt(L(0, .8, 0)); fov(40); break;
        }
        // Kamera som følger bilen, skal ikke ned i snøkanten.
        if (kl.type !== 'side' && kl.type !== 'drone' && !Bane.aapen) { Bane.finn(kam.position.x, kam.position.z, b.i, kq); const inn = Math.abs(kq.d) - (Bane.HALV - .6); if (inn > 0) { kam.position.y = Math.max(kam.position.y, Math.min(2.4, .5 + inn * 2.2)); kam.lookAt(b.x, .75, b.z); } }
      }
    };
  }
  return { lag };
})();
