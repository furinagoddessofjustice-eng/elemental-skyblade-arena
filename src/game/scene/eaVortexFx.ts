// REVISI — Efek "Ea: Terjangan Pusaran Badai" (R Gilgamesh setelah Raungan Ea).
// Gaya pusaran E Arthur (WINDDRILL): corong topan merah-hitam runcing di UJUNG Ea, melebar KE BELAKANG sepanjang jalur terjangan,
// cincin tekanan angin, puing angin berputar, petir MERAH & HITAM menyambar di sekeliling topan, ledakan di tiap ujung terjangan.
// Murni membaca g.gilMero.dash (ea = true); pool tetap, tanpa alokasi per frame.
import * as THREE from "three";
import type { Game } from "../engine";
import { GIL_EA_SK } from "../rules";
import { glowSprite } from "./builders";
import { eaBasicGrip, eaBasicTip } from "./eaStrikeFx";
import { createLightningHD, funnelGeometry, vortexMaterial, type VortexMat } from "./eaHD";

const PI = Math.PI,
  TAU = PI * 2;
const add = (color: number, opacity = 0) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });

export function createEaVortexFx() {
  const root = new THREE.Group();
  root.name = "ea-vortex-fx";
  root.visible = false;
  type Layer = { me: THREE.Mesh; m: VortexMat; w: number; op: number };
  const layers: Layer[] = [
    {
      m: vortexMaterial({
        color: 0x0a0004,
        color2: 0x000000,
        bands: 3,
        twist: 5,
        speed: -2.6,
        flow: 3,
        rim: 0.25,
        dark: true,
        hard: 0.85,
      }),
      w: 1.15,
      op: 0.8,
    },
    {
      m: vortexMaterial({
        color: 0xff1408,
        color2: 0x6a0006,
        bands: 4,
        twist: 6,
        speed: 4.2,
        flow: 3.5,
        rim: 0.6,
        hard: 0.9,
        gain: 1.5,
      }),
      w: 1,
      op: 1,
    },
    {
      m: vortexMaterial({
        color: 0x1a0008,
        color2: 0x000000,
        bands: 6,
        twist: 9,
        speed: 5.5,
        flow: 4,
        rim: 0.3,
        dark: true,
        hard: 0.9,
      }),
      w: 0.82,
      op: 0.55,
    },
    {
      m: vortexMaterial({
        color: 0xff6a30,
        color2: 0xff1a08,
        bands: 8,
        twist: 12,
        speed: 7,
        flow: 5,
        rim: 0.5,
        gain: 1.3,
      }),
      w: 0.6,
      op: 0.8,
    },
    {
      m: vortexMaterial({
        color: 0xfff0e0,
        color2: 0xff5030,
        bands: 2,
        twist: 3,
        speed: 9,
        flow: 7,
        rim: 0.12,
        hard: 0.15,
        gain: 1.2,
      }),
      w: 0.22,
      op: 0.85,
    },
  ].map((d, i) => {
    const me = new THREE.Mesh(funnelGeometry(0.22, 0.7, 48, 32), d.m);
    me.renderOrder = 7 + i;
    me.frustumCulled = false;
    me.visible = false;
    me.userData["noOutline"] = true;
    root.add(me);
    return { me, m: d.m, w: d.w, op: d.op };
  });
  const RINGS = 10;
  const rings = new THREE.InstancedMesh(
    new THREE.TorusGeometry(1, 0.035, 4, 48),
    add(0xff3a24, 0.5),
    RINGS,
  );
  rings.frustumCulled = false;
  rings.count = 0;
  root.add(rings);
  const DEB = 60;
  const debris = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.03, 0.09, 1, 4).rotateX(PI / 2),
    add(0xff4a22, 0.5),
    DEB,
  );
  debris.frustumCulled = false;
  debris.count = 0;
  root.add(debris);
  const debrisDark = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.04, 0.12, 1, 4).rotateX(PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x080002,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      fog: false,
    }),
    DEB,
  );
  debrisDark.frustumCulled = false;
  debrisDark.count = 0;
  root.add(debrisDark);
  const ground = new THREE.Mesh(new THREE.RingGeometry(0.3, 1, 64).rotateX(-PI / 2), add(0xff2412));
  ground.renderOrder = 3;
  root.add(ground);
  // REVISI v21: AURA merah menyelubungi Gilgamesh & mengalir sepanjang Ea sampai ke PUCUK (ujung tusukan)
  const NA = 14,
    aura = Array.from({ length: NA }, (_, i) => {
      const sp = glowSprite(i % 4 === 3 ? 0x200406 : i % 2 ? 0xff2a14 : 0xff5a2a, 1, 0);
      sp.renderOrder = 7;
      return sp;
    });
  const auraBody = glowSprite(0xff2412, 1, 0),
    auraBody2 = glowSprite(0x7a0608, 1, 0);
  const glow = glowSprite(0xff2412, 9, 0),
    core = glowSprite(0xfff0e0, 3, 0);
  root.add(glow, core, auraBody, auraBody2, ...aura);
  const burst = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64).rotateX(-PI / 2), add(0xffa080));
    m.visible = false;
    root.add(m);
    return { m, x: 0, z: 0, t: 9 };
  });
  const red = createLightningHD(48, 0xff1608, 0xffd6c8);
  root.add(red.mesh);
  const black = createLightningHD(40, 0x52000a, 0x040001);
  root.add(black.mesh);
  (black.mesh.material as THREE.ShaderMaterial).blending = THREE.NormalBlending;
  black.mesh.renderOrder = 12;
  const o = new THREE.Object3D(),
    v = new THREE.Vector3();
  let on = 0,
    boltT = 0,
    lastN = -1,
    lx = 0,
    lz = 0,
    bi = 0,
    lux = 0,
    luz = 1,
    lsx = 0,
    lsz = 0,
    sFwd = 1.3,
    sH = 1.3;
  return {
    root,
    update(g: Game, t: number, dt: number, cam: THREE.Camera) {
      const d = g.active === 4 ? (g.gilMero?.dash ?? null) : null,
        ea = !!d?.ea,
        p = g.p;
      on = Math.max(0, Math.min(1, on + (ea ? dt * 7 : -dt * 3.5)));
      // ledakan cincin di ujung tiap terjangan
      if (ea && d!.n !== lastN) {
        if (lastN >= 0) {
          const B = burst[bi++ % burst.length]!;
          B.x = lx;
          B.z = lz;
          B.t = 0;
        }
        lastN = d!.n;
      }
      if (!ea && lastN >= 0) {
        const B = burst[bi++ % burst.length]!;
        B.x = p.x;
        B.z = p.z;
        B.t = 0;
        lastN = -1;
      }
      lx = p.x;
      lz = p.z;
      let anyBurst = false;
      for (const B of burst) {
        B.t += dt;
        const k = B.t / 0.55;
        B.m.visible = k < 1;
        if (k < 1) {
          anyBurst = true;
          B.m.position.set(B.x, 0.12, B.z);
          B.m.scale.setScalar(1.5 + k * 9);
          (B.m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * (1 - k) * 0.9;
        }
      }
      if (on <= 0.01 && !anyBurst) {
        if (root.visible) {
          red.clear();
          black.clear();
        }
        root.visible = false;
        return;
      }
      root.visible = true;
      // REVISI (persis pusaran E Arthur): ujung RUNCING corong menempel di ujung Ea (depan), badan corong MELEBAR KE BELAKANG
      // sampai titik awal terjangan — pusaran tertinggal di belakang Gilgamesh, bukan menjulur di depannya.
      const K = GIL_EA_SK.r;
      let fx = d ? d.dx : Math.sin(p.yaw),
        fz = d ? d.dz : Math.cos(p.yaw);
      const fl = Math.hypot(fx, fz) || 1;
      fx /= fl;
      fz /= fl;
      if (d) {
        lux = fx;
        luz = fz;
        lsx = d.sx;
        lsz = d.sz;
      } else {
        fx = lux;
        fz = luz;
      }
      // REVISI: drill LURUS & LEMBUT — pangkal corong dikunci pada GARIS LURUS arah terjangan (jarak pucuk Ea diproyeksikan
      // ke sumbu terjangan & dihaluskan), jadi ayunan tangan/animasi tidak membuat corong berbelok-belok.
      const tip = eaBasicTip.ok && ea;
      const fwdT = tip ? Math.max(1.3, Math.min(4.6, (eaBasicTip.x - p.x) * fx + (eaBasicTip.z - p.z) * fz)) : 1.3,
        hT = tip ? Math.max(0.9, Math.min(p.y + 2.2, eaBasicTip.y)) : Math.max(0.9, p.y + 1.3);
      const kS = on < 0.05 ? 1 : 1 - Math.exp(-11 * dt);
      sFwd += (fwdT - sFwd) * kS;
      sH += (hT - sH) * kS;
      const ox = p.x + fx * sFwd,
        oy = sH,
        oz = p.z + fz * sFwd;
      // arah gambar = KE BELAKANG (menuju titik awal terjangan)
      const ux = -fx,
        uz = -fz;
      const back = Math.max(0, (ox - lsx) * fx + (oz - lsz) * fz);
      const R = K.w * 1.05 * (0.6 + 0.4 * on),
        L = Math.max(3.2, Math.min(K.len * 1.25, back + 2.4)) * (0.5 + 0.5 * on);
      const sx = -uz,
        sz = ux;
      layers.forEach((l, i) => {
        l.me.visible = on > 0.01;
        l.me.position.set(ox, oy, oz);
        v.set(ox + ux, oy, oz + uz);
        l.me.lookAt(v);
        l.me.rotateZ(t * (i % 2 ? -3 : 4));
        l.me.scale.set(R * l.w, R * l.w * 0.92, L * (1 - i * 0.04));
        l.m.uniforms.uTime.value = t;
        l.m.uniforms.uOp.value = l.op * on * (i === 1 ? 0.85 + Math.sin(t * 30) * 0.15 : 1);
        l.m.uniforms.uEnd.value = 1;
        l.m.uniforms.uStart.value = 0;
      });
      const rAt = (f: number) => R * (0.22 + 0.78 * Math.pow(f, 0.7));
      const along = (f: number, a: number, rr: number) => {
        const c = Math.cos(a) * rr,
          s2 = Math.sin(a) * rr;
        return [
          ox + ux * L * f + sx * c,
          Math.max(0.15, oy + s2),
          oz + uz * L * f + sz * c,
        ] as const;
      };
      let n = 0;
      for (let i = 0; i < RINGS; i++) {
        const f = (t * 1.6 + i / RINGS) % 1;
        o.position.set(ox + ux * L * f, oy, oz + uz * L * f);
        v.set(o.position.x + ux, oy, o.position.z + uz);
        o.lookAt(v);
        o.rotateZ(t * 6 + i);
        const rr = rAt(f) * 1.02;
        o.scale.set(rr, rr, rr);
        o.updateMatrix();
        rings.setMatrixAt(n++, o.matrix);
      }
      rings.count = on > 0.01 ? n : 0;
      rings.instanceMatrix.needsUpdate = true;
      (rings.material as THREE.MeshBasicMaterial).opacity = 0.5 * on;
      for (let i = 0; i < DEB; i++) {
        const f = (i * 0.618 + t * 0.9) % 1,
          a = i * 2.4 + t * (7 + (i % 3)),
          rr = rAt(f) * (0.8 + (i % 4) * 0.12);
        const q0 = along(f, a, rr),
          q1 = along(Math.min(1, f + 0.02), a + 0.35, rr);
        o.position.set(q0[0], q0[1], q0[2]);
        v.set(q1[0], q1[1], q1[2]);
        o.lookAt(v);
        o.scale.set(1, 1, 0.8 + f * 2.2);
        o.updateMatrix();
        debris.setMatrixAt(i, o.matrix);
        debrisDark.setMatrixAt(i, o.matrix);
      }
      debris.count = debrisDark.count = on > 0.01 ? DEB : 0;
      debris.instanceMatrix.needsUpdate = debrisDark.instanceMatrix.needsUpdate = true;
      (debris.material as THREE.MeshBasicMaterial).opacity = 0.55 * on;
      (debrisDark.material as THREE.MeshBasicMaterial).opacity = 0.5 * on;
      ground.position.set(p.x + ux * L * 0.45, 0.1, p.z + uz * L * 0.45);
      ground.rotation.y = t * 5;
      ground.scale.setScalar(R * 1.3);
      (ground.material as THREE.MeshBasicMaterial).opacity = 0.32 * on;
      glow.position.set(ox + ux * L * 0.45, oy, oz + uz * L * 0.45);
      glow.material.opacity = 0.45 * on;
      glow.scale.setScalar(R * 3 + Math.sin(t * 20) * 0.4);
      core.position.set(ox, oy, oz);
      // REVISI: ujung drill BIASA saja — hanya pendar lembut mengikuti aura (tanpa kerucut/mata bor tebal)
      core.material.opacity = 0.5 * on;
      // petir merah & hitam menyambar di sepanjang topan mendatar
      boltT -= dt;
      while (boltT <= 0 && on > 0.3) {
        boltT += 0.025 + Math.random() * 0.03;
        const f0 = Math.random() * 0.7,
          f1 = Math.min(1, f0 + 0.15 + Math.random() * 0.3),
          a0 = Math.random() * TAU,
          a1 = a0 + (Math.random() - 0.5) * 2.4;
        const q0 = along(f0, a0, rAt(f0) * (1 + Math.random() * 0.35)),
          q1 = along(f1, a1, rAt(f1) * (1 + Math.random() * 0.35)),
          dark = Math.random() < 0.45;
        (dark ? black : red).strike(
          q0[0],
          q0[1],
          q0[2],
          q1[0],
          q1[1],
          q1[2],
          dark ? 0.32 : 0.24,
          0.12,
          1,
          0.14,
        );
        if (Math.random() < 0.12) {
          const a = Math.random() * TAU,
            q2 = along(1, a, R * (1.4 + Math.random()));
          red.strike(ox, oy, oz, q2[0], q2[1], q2[2], 0.3, 0.2, 2, 0.12);
        }
      }
      {
        const tOk = eaBasicTip.ok && eaBasicGrip.ok && on > 0.01;
        const bx = p.x,
          by = p.y + 1.25,
          bz = p.z,
          gx = tOk ? eaBasicGrip.x : ox - fx * 1.2,
          gy = tOk ? eaBasicGrip.y : oy,
          gz = tOk ? eaBasicGrip.z : oz - fz * 1.2,
          tx = tOk ? eaBasicTip.x : ox,
          ty = tOk ? eaBasicTip.y : oy,
          tz = tOk ? eaBasicTip.z : oz;
        auraBody.position.set(bx, by, bz);
        auraBody.scale.setScalar(4.6 + Math.sin(t * 13) * 0.4);
        auraBody.material.opacity = 0.42 * on;
        auraBody2.position.set(bx, by - 0.2, bz);
        auraBody2.scale.setScalar(3.4 + Math.sin(t * 9 + 1) * 0.3);
        auraBody2.material.opacity = 0.35 * on;
        for (let i = 0; i < NA; i++) {
          const sp = aura[i]!,
            f = (i + ((t * 3.5) % 1)) / NA, // mengalir dari badan → pangkal → pucuk Ea
            seg = f < 0.25 ? 0 : 1,
            u = seg ? (f - 0.25) / 0.75 : f / 0.25;
          const x = seg ? gx + (tx - gx) * u : bx + (gx - bx) * u,
            y = seg ? gy + (ty - gy) * u : by + (gy - by) * u,
            z = seg ? gz + (tz - gz) * u : bz + (gz - bz) * u;
          const jit = 0.12 + (1 - f) * 0.2;
          sp.position.set(x + Math.sin(t * 21 + i) * jit, y + Math.cos(t * 17 + i * 2) * jit, z + Math.sin(t * 19 + i * 3) * jit);
          sp.scale.setScalar((seg ? 1.5 - u * 0.5 : 2.4 - u * 0.8) * (0.85 + Math.sin(t * 25 + i) * 0.15));
          sp.material.opacity = on * (i % 4 === 3 ? 0.45 : 0.6) * Math.min(1, f * 6) * (1 - Math.max(0, f - 0.92) * 8);
        }
      }
      red.update(dt, cam, 1);
      black.update(dt, cam, 1);
    },
  };
}