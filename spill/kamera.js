// Kamera: jaktkamera til kjøring, og filmatiske klipp til meny og reprise.
const Kamera = (() => {
  const w = v => Math.atan2(Math.sin(v), Math.cos(v));
  function lag(kam) {
    let yaw = 0, avst = 6.6, ryst = 0, kl = null, klTid = 0, nr = 0; const se = new THREE.Vector3(), p = new THREE.Vector3();
    const NAVN = ['Jaktkamera', 'Panser', 'Drone'];
    const fov = v => { const smal = kam.aspect < 1; const f = smal ? Math.min(96, v * 1.42) : v; if (Math.abs(kam.fov - f) > .01) { kam.fov = f; kam.updateProjectionMatrix(); } };
    return {
      NAVN, ryst(v) { ryst = Math.max(ryst, v); }, hopp(b) { yaw = b.yaw; se.set(b.x, .8, b.z); kl = null; },
      kjor(b, dt, valg) {
        const smal = kam.aspect < 1, far = b.fart > 3 && !b.bak ? Math.atan2(b.vx, b.vz) : b.yaw, mal = b.yaw + w(far - b.yaw) * .62; yaw += w(mal - yaw) * Math.min(1, dt * 5.2);
        const si = Math.sin(yaw), co = Math.cos(yaw); ryst *= Math.exp(-dt * 6); const rx = (Math.random() - .5) * ryst, ry = (Math.random() - .5) * ryst;
        if (valg === 1) { const a = Math.sin(b.yaw), c = Math.cos(b.yaw); kam.position.set(b.x + a * .5, 1.42 + ry * .4, b.z + c * .5); kam.lookAt(b.x + a * 12 + rx, .75, b.z + c * 12); fov(66 + b.fart * .3); return; }
        if (valg === 2) { p.set(b.x - si * 11, 21, b.z - co * 11); kam.position.lerp(p, kam.position.distanceTo(p) > 60 ? 1 : Math.min(1, dt * 4)); se.lerp(p.set(b.x + b.vx * .3, 0, b.z + b.vz * .3), Math.min(1, dt * 7)); kam.lookAt(se); fov(50); return; }
        avst += ((smal ? 7.6 : 6.3) + b.fart * .035 - avst) * Math.min(1, dt * 3);
        kam.position.set(b.x - si * avst + rx, 2.25 + b.fart * .008 + ry, b.z - co * avst); se.set(b.x + si * 3.2, .95, b.z + co * 3.2); kam.lookAt(se); fov(58 + b.fart * .42);
      },
      // filmklipp: velger ny vinkel hvert 4.–6. sekund
      film(b, dt, meny) {
        klTid -= dt; const d = kl && kl.p ? Math.hypot(kl.p.x - b.x, kl.p.z - b.z) : 0;
        if (!kl || klTid <= 0 || (kl.type === 'side' && d > 75)) {
          const typer = meny && kam.aspect < 1 ? ['sving', 'drone', 'lav', 'sving'] : meny ? ['side', 'sving', 'lav', 'side', 'drone'] : ['side', 'lav', 'side', 'drone', 'hjul', 'side', 'sving', 'panser']; const type = typer[nr++ % typer.length]; klTid = type === 'side' ? 6 : 4.2; kl = { type, t: 0, s: nr % 2 ? 1 : -1 };
          if (type === 'side') { const q = Bane.punkt(b.s + Math.max(24, b.fart * 2)), ut = Math.abs(q.k) > .006 ? -Math.sign(q.k) : kl.s; const v = Bane.punkt(b.s + Math.max(24, b.fart * 2), ut * (Bane.HALV + 2.6)); kl.p = { x: v.x, y: 1.5 + (nr % 3) * .9, z: v.z }; }
          se.set(b.x, .7, b.z);
        }
        kl.t += dt; const si = Math.sin(b.yaw), co = Math.cos(b.yaw), t = kl.t, L = (x, y, z) => p.set(b.x + co * x + si * z, y, b.z - si * x + co * z);
        const far = b.fart > 2 ? Math.atan2(b.vx, b.vz) : b.yaw, fs = Math.sin(far), fc = Math.cos(far), V = (x, y, z) => p.set(b.x + fc * x + fs * z, y, b.z - fs * x + fc * z);
        switch (kl.type) {
          case 'side': kam.position.set(kl.p.x, kl.p.y, kl.p.z); se.lerp(p.set(b.x, .75, b.z), Math.min(1, dt * 12)); kam.lookAt(se); fov(Math.max(13, Math.min(52, 880 / Math.max(10, d)))); break;
          case 'sving': kam.position.copy(V(kl.s * (4.6 - t * .3), 1.1 + t * .16, 4.4 - t * 1.1)); kam.lookAt(b.x, .75, b.z); fov(46); break;
          case 'lav': kam.position.copy(V(kl.s * 2.6, .42, -5.4 + t * .55)); kam.lookAt(b.x, .7, b.z); fov(50); break;
          case 'drone': kam.position.copy(V(kl.s * (6 - t), 9 + t * 1.3, -12 + t * 2)); kam.lookAt(b.x + fs * 3, 0, b.z + fc * 3); fov(44); break;
          case 'hjul': kam.position.copy(L(kl.s * 1.75, .5, -3.1)); kam.lookAt(L(kl.s * .5, .55, 1.6)); fov(56); break;
          case 'panser': kam.position.copy(L(0, 1.3, 5.6 - t * .2)); kam.lookAt(L(0, .8, 0)); fov(40); break;
        }
      }
    };
  }
  return { lag };
})();
