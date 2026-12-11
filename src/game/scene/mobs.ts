// Zone-themed flyer, heavy and caster mobs. Each zone gets its own silhouette, not a tint.
// Zones: 0 frost, 1 fire, 2 electro/void, 3 celestial.
import { PB, box, cone, crystal, cyl, gem, shard, sph, tor, type V3 } from "./builders";
import { taper } from "./heroKit";

const PI = Math.PI;
const TAU = PI * 2;
const Z: V3 = [0, 0, 0];

/** Flyers: frost bat, ember phoenix, electro wisp, seraph scout. */
export function flyerGeo(zone: number) {
  const pb = new PB();
  if (zone === 1) {
    const R = 0xd8341a, O = 0xff8a1e, Y = 0xffd34a, D = 0x3a120c;
    pb.add(sph(0.3, 9, 7), R, Z, Z, [0.9, 0.85, 1.3]).add(sph(0.2, 8, 6), O, [0, 0.14, 0.32])
      .aim(cone(0.07, 0.24, 4), Y, [0, 0.12, 0.54], [0, -0.2, 1])
      .add(sph(0.04, 4, 3), D, [0.08, 0.2, 0.46]).add(sph(0.04, 4, 3), D, [-0.08, 0.2, 0.46]);
    for (let i = 0; i < 3; i++) pb.aim(crystal(0.07, 0.45 + i * 0.1, 4, 0.25), i % 2 ? Y : O, [0, 0.32, 0.22 - i * 0.1], [0, 1, -0.6 - i * 0.3], 1, "glow");
    for (let i = 0; i < 4; i++) pb.aim(shard(0.12, 0.7 - i * 0.1), i % 2 ? Y : O, [0, 0, -0.35], [(i - 1.5) * 0.25, -0.1, -1], 1, "glow");
    for (const s of [1, -1]) for (let i = 0; i < 4; i++)
      pb.aim(crystal(0.16, 1 - i * 0.15, 4, 0.25, 0.12), i % 2 ? O : R, [s * 0.2, 0.06, -0.02], [s, 0.6 - i * 0.4, -0.15 * i]);
  } else if (zone === 2) {
    const V = 0x2a1446, E = 0xb46cff, N = 0xf0d8ff, Yl = 0xfff07a;
    pb.add(gem(0.3, 0.8, 0.9), V, Z).add(gem(0.18, 0.5, 0.5), E, [0, 0, 0.05], Z, 1, "glow")
      .add(sph(0.06, 5, 4), N, [0.1, 0.12, 0.25], Z, 1, "glow").add(sph(0.06, 5, 4), N, [-0.1, 0.12, 0.25], Z, 1, "glow")
      .add(tor(0.5, 0.03, TAU, 16), E, Z, [PI / 2, 0, 0], 1, "glow");
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; pb.aim(shard(0.06, 0.55), i % 2 ? Yl : E, [Math.cos(a) * 0.3, -0.1, Math.sin(a) * 0.3], [Math.cos(a), -0.9, Math.sin(a)], 1, "glow"); }
  } else if (zone === 3) {
    const W = 0xfaf6ea, G = 0xf2c248, G2 = 0xb88a2a, S = 0xe9dfc8;
    pb.add(cyl(0.16, 0.26, 0.6, 8), W, [0, -0.05, 0]).add(box(0.3, 0.22, 0.2), G, [0, 0.12, 0.02])
      .add(sph(0.16, 8, 6), S, [0, 0.42, 0]).add(box(0.2, 0.06, 0.18), G, [0, 0.44, 0.06])
      .add(tor(0.2, 0.025, TAU, 14), G, [0, 0.72, -0.04], [PI / 2, 0, 0], 1, "glow")
      .add(cyl(0.025, 0.025, 1.3, 5), G2, [0.28, 0.1, 0.2], [0.5, 0, 0])
      .aim(crystal(0.08, 0.4, 4, 0.2), 0xfff3b0, [0.28, 0.6, 0.55], [0, 0.6, 1], 1, "glow");
    for (const s of [1, -1]) for (let i = 0; i < 5; i++)
      pb.aim(crystal(0.12, 0.95 - i * 0.12, 4, 0.25, 0.15), i % 2 ? G : W, [s * 0.14, 0.24, -0.12], [s, 0.9 - i * 0.35, -0.3]);
  } else {
    const B = 0x9cc8e0, W = 0xdff4ff, I = 0x5ec8ff, D = 0x1d3448;
    pb.add(sph(0.32, 9, 7), B, Z, Z, [1, 0.9, 1.25]).add(sph(0.22, 8, 6), W, [0, 0.08, 0.28])
      .aim(crystal(0.06, 0.3, 4, 0.2), W, [0.12, 0.26, 0.24], [0.3, 1, -0.1]).aim(crystal(0.06, 0.3, 4, 0.2), W, [-0.12, 0.26, 0.24], [-0.3, 1, -0.1])
      .add(sph(0.05, 5, 4), I, [0.1, 0.1, 0.46], Z, 1, "glow").add(sph(0.05, 5, 4), I, [-0.1, 0.1, 0.46], Z, 1, "glow")
      .aim(cone(0.03, 0.14, 4), D, [0.05, -0.08, 0.42], [0, -1, 0.2]).aim(cone(0.03, 0.14, 4), D, [-0.05, -0.08, 0.42], [0, -1, 0.2]);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++)
      pb.aim(crystal(0.17, 0.95 - i * 0.14, 4, 0.25, 0.12), i % 2 ? W : I, [s * 0.2, 0.06, -0.02], [s, 0.5 - i * 0.45, -0.1 * i], 1, i % 2 ? "lit" : "ice");
  }
  return pb.geometry("lit")!;
}

/** Heavies: furred yeti, fire bull, void serpent, paladin cavalry. Body faces +Z, ground at y=0. */
export function heavyGeo(zone: number) {
  const pb = new PB();
  if (zone === 1) {
    // Fire bull: four-legged, horned, molten seams
    const H = 0x3a1a12, H2 = 0x5a2416, L = 0xff5a1a, Y = 0xffc04a, BN = 0xe8d6b0;
    pb.add(sph(0.7, 10, 8), H, [0, 1.15, 0], Z, [1, 0.9, 1.5]).add(sph(0.55, 9, 7), H2, [0, 1.35, 0.55], Z, [1.1, 1, 1])
      .add(sph(0.36, 9, 7), H, [0, 1.2, 1.2], Z, [0.9, 0.85, 1.1]).add(box(0.36, 0.22, 0.3), H2, [0, 1.05, 1.5])
      .add(sph(0.05, 5, 4), Y, [0.16, 1.32, 1.42], Z, 1, "glow").add(sph(0.05, 5, 4), Y, [-0.16, 1.32, 1.42], Z, 1, "glow")
      .add(tor(0.09, 0.025, TAU, 8), Y, [0, 1.0, 1.66], [0, 0, 0])
      .add(gem(0.3, 0.9, 0.3), L, [0, 1.72, 0.1], [PI / 2, 0, 0], 1, "glow");
    for (let i = 0; i < 4; i++) pb.aim(crystal(0.08, 0.36, 4, 0.2), L, [0, 1.95 - i * 0.05, 0.5 - i * 0.35], [0, 1, -0.3], 1, "glow");
    for (const s of [1, -1]) {
      pb.aim(cone(0.1, 0.6, 6), BN, [s * 0.3, 1.45, 1.25], [s, 0.4, 0.3]).aim(cone(0.06, 0.32, 5), BN, [s * 0.72, 1.62, 1.35], [0.1, 1, 0.3]);
      for (const zz of [0.55, -0.55]) pb.add(cyl(0.16, 0.12, 0.9, 6), H2, [s * 0.42, 0.45, zz]).add(box(0.24, 0.12, 0.28), 0x120806, [s * 0.42, 0.04, zz + 0.03])
        .add(tor(0.15, 0.03, TAU, 10), L, [s * 0.42, 0.62, zz], [PI / 2, 0, 0], 1, "glow");
    }
    pb.aim(cyl(0.05, 0.02, 0.8, 5), H, [0, 1.15, -1.05], [0, -0.6, -1]);
  } else if (zone === 2) {
    // Void serpent (kobra void): badan melingkar di tanah yang meruncing ke ekor, leher melengkung-S yang condong ke depan,
    // tudung lebar pipih bercorak, kepala segitiga bertaring — bukan tiang tegak berkepala bulat.
    const V = 0x1c1030, V2 = 0x34205a, E = 0xb46cff, BL = 0x8c78b8, N = 0xf0d8ff;
    const coil: V3[] = [];
    for (let i = 0; i <= 16; i++) { const u = i / 16, a = PI * 0.5 + u * PI * 3.1, r = 0.55 + u * 0.45; coil.push([Math.cos(a) * r, 0.24 - u * 0.12, Math.sin(a) * r - 0.15]); }
    pb.add(taper(coil, 0.3, 0.05, 40, 12), V)
      .add(taper([[0, 0.24, 0.4], [0, 0.55, 0.78], [0, 1.0, 0.42], [0, 1.45, 0.34], [0, 1.88, 0.66]], 0.29, 0.19, 24, 12), V2)
      .add(taper([[0, 0.3, 0.6], [0, 0.58, 0.98], [0, 1.0, 0.62], [0, 1.45, 0.52]], 0.14, 0.1, 20, 10), BL);
    // sisik bercahaya di sepanjang punggung lingkaran
    for (let i = 1; i < 15; i += 2) { const q = coil[i]!; pb.add(gem(0.07, 0.18, 0.5), E, [q[0], q[1] + 0.24 - i * 0.008, q[2]], [0, 0, 0]); }
    // tudung kobra: lebar & pipih, dengan corak mata void
    pb.add(sph(0.5, 18, 12), V, [0, 1.62, 0.42], [-0.22, 0, 0], [1.3, 1.15, 0.16])
      .add(sph(0.4, 18, 12), V2, [0, 1.6, 0.48], [-0.22, 0, 0], [1.2, 1.05, 0.1]);
    for (const sx of [1, -1]) pb.add(sph(0.1, 12, 8), E, [sx * 0.24, 1.7, 0.53], [-0.22, 0, 0], [1, 1.3, 0.3]).add(sph(0.045, 10, 8), N, [sx * 0.24, 1.7, 0.56], Z, [1, 1.2, 0.4]);
    // kepala segitiga, alis bertulang, taring & lidah bercabang
    pb.add(sph(0.2, 16, 12), V2, [0, 1.95, 0.82], [0.15, 0, 0], [1.05, 0.6, 1.45])
      .aim(cone(0.15, 0.32, 10), V, [0, 1.92, 1.1], [0, -0.15, 1], [1.1, 1, 0.55])
      .aim(cone(0.05, 0.22, 6), V, [0.1, 2.06, 0.82], [0.4, 0.4, -0.6]).aim(cone(0.05, 0.22, 6), V, [-0.1, 2.06, 0.82], [-0.4, 0.4, -0.6])
      .add(sph(0.045, 10, 8), N, [0.12, 2.0, 0.98], Z, [1, 0.7, 1]).add(sph(0.045, 10, 8), N, [-0.12, 2.0, 0.98], Z, [1, 0.7, 1])
      .aim(cone(0.02, 0.14, 6), 0xffffff, [0.06, 1.84, 1.12], [0, -1, 0.15]).aim(cone(0.02, 0.14, 6), 0xffffff, [-0.06, 1.84, 1.12], [0, -1, 0.15])
      .add(taper([[0, 1.86, 1.2], [0, 1.84, 1.34], [0.04, 1.85, 1.42]], 0.012, 0.004, 6, 5), 0xff4d8a)
      .add(taper([[0, 1.86, 1.2], [0, 1.84, 1.34], [-0.04, 1.85, 1.42]], 0.012, 0.004, 6, 5), 0xff4d8a);
  } else if (zone === 3) {
    // Paladin cavalry: armoured horse with a lance-bearing rider
    const W = 0xf4efe2, G = 0xe7b744, G2 = 0xa8781e, S = 0xd9dde6, BL = 0x2c3b66;
    pb.add(sph(0.55, 10, 8), W, [0, 1.05, 0], Z, [0.85, 0.85, 1.6]).add(box(0.9, 0.14, 1.2), BL, [0, 1.36, 0])
      .add(box(0.95, 0.5, 0.18), G, [0, 1.0, 0.85]).aim(cyl(0.16, 0.24, 0.8, 8), W, [0, 1.4, 0.95], [0, 1, 0.8])
      .add(box(0.24, 0.26, 0.6), S, [0, 1.75, 1.35], [0.35, 0, 0]).add(cone(0.05, 0.3, 4), G, [0, 2.0, 1.25]);
    for (const s of [1, -1]) for (const zz of [0.6, -0.6]) pb.add(cyl(0.09, 0.07, 0.95, 6), W, [s * 0.28, 0.46, zz]).add(cyl(0.11, 0.11, 0.12, 6), G, [s * 0.28, 0.05, zz]);
    pb.add(box(0.44, 0.55, 0.3), S, [0, 1.85, 0]).add(box(0.46, 0.14, 0.32), G, [0, 1.95, 0])
      .add(sph(0.2, 9, 7), S, [0, 2.32, 0.02]).add(box(0.22, 0.05, 0.1), G, [0, 2.33, 0.17])
      .aim(crystal(0.05, 0.4, 4, 0.2), G, [0, 2.5, -0.05], [0, 1, -0.5])
      .add(box(0.08, 0.7, 0.5), G, [0.32, 1.75, 0.1]).add(gem(0.1, 0.3, 0.5), 0xffffff, [0.38, 1.75, 0.1], Z, 1, "glow")
      .aim(cyl(0.035, 0.05, 2.6, 6), G2, [-0.3, 1.85, 0.9], [0, 0.05, 1]).aim(crystal(0.09, 0.5, 4, 0.2), 0xfff3b0, [-0.3, 1.92, 2.25], [0, 0.05, 1], 1, "glow");
    pb.aim(cyl(0.06, 0.02, 0.7, 5), 0xf6e7b0, [0, 1.1, -0.95], [0, -0.7, -1]);
  } else {
    // Yeti: thick white fur, blue ice horns and fists
    const F = 0xeef6ff, F2 = 0xc4d8e8, SK = 0x5b7c96, I = 0x6fd4ff;
    pb.add(sph(0.8, 11, 9), F, [0, 1.3, 0], Z, [1.15, 1.05, 0.95]).add(sph(0.55, 9, 7), F2, [0, 0.66, 0], Z, [1.1, 0.8, 0.9])
      .add(sph(0.36, 9, 7), F, [0, 2.0, 0.24]).add(box(0.34, 0.24, 0.12), SK, [0, 1.95, 0.55])
      .add(sph(0.05, 5, 4), I, [0.1, 2.05, 0.6], Z, 1, "glow").add(sph(0.05, 5, 4), I, [-0.1, 2.05, 0.6], Z, 1, "glow");
    for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; pb.aim(cone(0.12, 0.35, 4), i % 2 ? F2 : F, [Math.cos(a) * 0.78, 1.3 + Math.sin(i * 2.1) * 0.3, Math.sin(a) * 0.7], [Math.cos(a), -0.4, Math.sin(a)]); }
    for (const s of [1, -1]) {
      pb.aim(crystal(0.1, 0.55, 5, 0.2), I, [s * 0.24, 2.2, 0.2], [s * 0.7, 1, -0.2], 1, "ice")
        .aim(cyl(0.22, 0.26, 1.0, 7), F2, [s * 1.0, 1.15, 0.1], [s * 0.2, -1, 0.2]).add(sph(0.3, 8, 6), SK, [s * 1.12, 0.6, 0.22])
        .aim(crystal(0.09, 0.35, 4, 0.2), I, [s * 1.12, 0.6, 0.48], [0, 0, 1], 1, "ice")
        .add(cyl(0.24, 0.28, 0.6, 7), F, [s * 0.36, 0.3, 0]);
    }
  }
  return pb.geometry("lit")!;
}

/** Casters: frost shaman, fire orc shaman, ghost stalker, angel archer. */
export function casterGeo(zone: number) {
  const pb = new PB();
  if (zone === 1) {
    const SK = 0x6b3a22, AR = 0x2a1612, L = 0xff5414, Y = 0xffc444, BN = 0xe8d6b0;
    pb.add(box(0.62, 0.66, 0.42), AR, [0, 0.82, 0]).add(sph(0.34, 9, 7), SK, [0, 1.38, 0.04]).add(box(0.34, 0.12, 0.22), SK, [0, 1.25, 0.24])
      .aim(cone(0.04, 0.14, 4), BN, [0.1, 1.22, 0.34], [0, 1, 0.3]).aim(cone(0.04, 0.14, 4), BN, [-0.1, 1.22, 0.34], [0, 1, 0.3])
      .add(sph(0.045, 4, 3), Y, [0.12, 1.42, 0.32], Z, 1, "glow").add(sph(0.045, 4, 3), Y, [-0.12, 1.42, 0.32], Z, 1, "glow")
      .add(cyl(0.12, 0.1, 0.55, 6), AR, [0.18, 0.28, 0]).add(cyl(0.12, 0.1, 0.55, 6), AR, [-0.18, 0.28, 0])
      .add(cyl(0.04, 0.04, 2.0, 5), 0x2a1a12, [0.48, 1.0, 0.2]).add(sph(0.18, 7, 6), L, [0.48, 2.05, 0.2], Z, 1, "glow")
      .add(tor(0.26, 0.03, TAU, 10), Y, [0.48, 2.05, 0.2], [0, 0, 0.6], 1, "glow");
    for (const s of [1, -1]) pb.aim(crystal(0.08, 0.4, 4, 0.2), BN, [s * 0.38, 1.25, 0], [s, 0.6, 0]).aim(cyl(0.09, 0.07, 0.55, 5), SK, [s * 0.4, 0.9, 0.1], [s * 0.3, -1, 0.3]);
  } else if (zone === 2) {
    const C = 0x180c28, C2 = 0x2e1a4a, E = 0xb46cff, N = 0xf0d8ff;
    pb.add(cone(0.5, 1.3, 9), C, [0, 0.8, 0]).add(sph(0.3, 9, 7), C2, [0, 1.5, 0]).add(sph(0.2, 8, 6), 0x050208, [0, 1.46, 0.12])
      .add(sph(0.05, 5, 4), N, [0.08, 1.48, 0.28], Z, 1, "glow").add(sph(0.05, 5, 4), N, [-0.08, 1.48, 0.28], Z, 1, "glow");
    for (let i = 0; i < 6; i++) pb.aim(shard(0.1, 0.5), C2, [(i - 2.5) * 0.15, 0.25, -0.1], [(i - 2.5) * 0.3, -1, -0.4]);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) pb.aim(crystal(0.03, 0.55, 4, 0.15), E, [s * 0.4, 1.0 - i * 0.04, 0.3 + i * 0.05], [s * (0.2 + i * 0.25), -0.4, 1], 1, "glow");
  } else if (zone === 3) {
    const W = 0xfaf6ea, G = 0xe7b744, S = 0xece2c8, BL = 0x3a4a78;
    pb.add(cyl(0.22, 0.46, 1.0, 9), W, [0, 0.55, 0]).add(box(0.44, 0.4, 0.3), G, [0, 1.12, 0]).add(box(0.46, 0.08, 0.32), BL, [0, 0.95, 0])
      .add(sph(0.24, 9, 7), S, [0, 1.52, 0.02]).add(box(0.3, 0.1, 0.26), G, [0, 1.62, 0.02])
      .add(tor(0.22, 0.025, TAU, 14), G, [0, 1.9, -0.04], [PI / 2, 0, 0], 1, "glow")
      .add(tor(0.6, 0.03, PI, 14), G, [-0.42, 1.2, 0.3], [0, PI / 2, PI / 2]).add(cyl(0.008, 0.008, 1.2, 3), 0xffffff, [-0.42, 1.2, 0.3], Z, 1, "glow")
      .aim(cyl(0.02, 0.02, 0.9, 4), 0xfff3b0, [-0.2, 1.2, 0.35], [-1, 0, 0], 1, "glow");
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) pb.aim(crystal(0.13, 1.1 - i * 0.14, 4, 0.25, 0.15), i % 2 ? G : W, [s * 0.18, 1.3, -0.18], [s, 0.85 - i * 0.35, -0.35]);
  } else {
    const R = 0x3a5a7a, R2 = 0x203448, BN = 0xe8f2fa, I = 0x6fd4ff, WD = 0x6a7e90;
    pb.add(cyl(0.22, 0.48, 0.96, 8), R, [0, 0.48, 0]).add(tor(0.32, 0.05, TAU, 10), R2, [0, 0.52, 0], [PI / 2, 0, 0])
      .add(sph(0.3, 8, 6), BN, [0, 1.2, 0.05]).add(sph(0.32, 8, 6), R2, [0, 1.25, -0.08])
      .add(sph(0.04, 4, 3), I, [0.1, 1.2, 0.32], Z, 1, "glow").add(sph(0.04, 4, 3), I, [-0.1, 1.2, 0.32], Z, 1, "glow")
      .add(cyl(0.035, 0.035, 1.9, 5), WD, [0.42, 0.92, 0.22]).aim(crystal(0.14, 0.55, 6, 0.25), I, [0.42, 1.9, 0.22], [0, 1, 0], 1, "ice");
    for (const s of [1, -1]) pb.aim(crystal(0.06, 0.5, 4, 0.2), BN, [s * 0.22, 1.45, 0], [s * 0.6, 1, -0.2]);
  }
  return pb.geometry("lit")!;
}
