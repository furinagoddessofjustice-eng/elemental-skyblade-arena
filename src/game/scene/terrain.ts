// Four thematic World Boss floors. Organic outlines are shared with the simulation.
import * as THREE from "three";
import { organicArenaRadius } from "../rules";
import { PB, box, crystal, cyl, sph, tor, type V3 } from "./builders";

const THEMES = [
  { base: "#6b9eb4", high: "#c4edf5", low: "#315a73", rock: 0x35596c, trim: 0xb6e7ef, light: 0x68d8f4 },
  { base: "#29252a", high: "#55464a", low: "#151217", rock: 0x373039, trim: 0x665b63, light: 0xff6a24 },
  { base: "#252238", high: "#5a4b78", low: "#100d20", rock: 0x38354e, trim: 0x88849f, light: 0xb06cff },
  { base: "#d9d5c8", high: "#fff9e9", low: "#8e91a5", rock: 0xb7b4ad, trim: 0xe8c96d, light: 0xffe6a0 },
] as const;

function randomSource(seed: number) {
  let n = seed >>> 0;
  return () => { n += 0x6d2b79f5; let t = n; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Painted ice fractures, magma veins, nebula stone and marble—never a checkerboard. */
function surfaceTexture(theme: (typeof THEMES)[number], index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  const rnd = randomSource(710 + index * 97);
  const gradient = ctx.createRadialGradient(430, 390, 40, 512, 512, 710);
  gradient.addColorStop(0, theme.high);
  gradient.addColorStop(0.48, theme.base);
  gradient.addColorStop(1, theme.low);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 720; i++) {
    const x = rnd() * 1024, y = rnd() * 1024, r = 2 + rnd() * (index === 3 ? 34 : 18);
    ctx.globalAlpha = 0.025 + rnd() * 0.09;
    ctx.fillStyle = rnd() > 0.48 ? theme.high : theme.low;
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1 + rnd() * 2), r, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const cracks = index === 1 ? 58 : index === 0 ? 46 : 30;
  for (let i = 0; i < cracks; i++) {
    let x = rnd() * 1024, y = rnd() * 1024;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const angle = rnd() * Math.PI * 2;
    for (let j = 0; j < 7; j++) {
      const a = angle + (rnd() - 0.5) * 1.4;
      x += Math.cos(a) * (18 + rnd() * 42);
      y += Math.sin(a) * (18 + rnd() * 42);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = index === 1 ? (i % 3 ? "#ff4b12" : "#ffc04c") : index === 0 ? "rgba(220,250,255,.72)" : index === 2 ? "rgba(179,107,255,.38)" : "rgba(183,138,45,.38)";
    ctx.lineWidth = index === 1 ? 2 + rnd() * 5 : 0.7 + rnd() * 2;
    if (index === 1) { ctx.shadowColor = "#ff5a19"; ctx.shadowBlur = 10; }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (index === 2) {
    // A cloudy violet galaxy embedded in the asteroid's polished dust.
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 90; i++) {
      const a = i * 0.19, r = i * 3.4;
      ctx.globalAlpha = 0.025 + rnd() * 0.08;
      ctx.fillStyle = i % 2 ? "#a35cff" : "#68bfe8";
      ctx.beginPath();
      ctx.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r * 0.45, 10 + rnd() * 35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function outlinePoints(index: number): V3[] {
  const stage = [25, 50, 75, 100][index] ?? 25;
  return Array.from({ length: 64 }, (_, i) => {
    const a = i * Math.PI * 2 / 64;
    const r = organicArenaRadius(stage, a);
    return [Math.cos(a) * r, 0, Math.sin(a) * r] as V3;
  });
}

export function createBossTerrain() {
  return THEMES.map((theme, index) => {
    const root = new THREE.Group();
    root.name = `boss-terrain-${index}`;
    root.visible = false;
    const points = outlinePoints(index);
    const shape = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], -p[2])));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false, steps: 1 });
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 23) / 46, (uv.getY(i) + 23) / 46);
    const texture = surfaceTexture(theme, index);
    const floor = new THREE.Mesh(geometry, new THREE.MeshToonMaterial({ map: texture, emissiveMap: texture, emissive: theme.light, emissiveIntensity: index === 1 ? 0.28 : index === 3 ? 0.1 : 0.04 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.6;
    root.add(floor);
    const pb = new PB();

    if (index === 0 || index === 2) {
      // Jagged ice floes or drifting asteroid shelves, with no straight arena edging.
      for (let i = 0; i < 34; i++) {
        const a = i * Math.PI * 2 / 34;
        const stage = index === 0 ? 25 : 75;
        const r = organicArenaRadius(stage, a);
        const x = Math.cos(a) * (r + 0.8), z = Math.sin(a) * (r + 0.8);
        if (index === 0) {
          pb.aim(crystal(0.65 + i % 3 * 0.22, 2.8 + i % 5 * 1.1, 5, 0.24), i % 2 ? theme.rock : theme.trim, [x, -0.8, z], [Math.cos(a) * 0.24, 1, Math.sin(a) * 0.24]);
          if (i % 3 === 0) pb.aim(crystal(0.3, 2.2, 5, 0.2), theme.light, [x * 0.94, 0, z * 0.94], [0, 1, 0], 1, "glow");
        } else {
          pb.add(new THREE.IcosahedronGeometry(1, 0), i % 2 ? theme.rock : theme.trim, [x, -1.2 - i % 3 * 0.5, z], [i * 0.2, a, i * 0.14], [1.8 + i % 3, 1.1 + i % 2, 1.4]);
          if (i % 4 === 0) pb.add(tor(0.7, 0.035, Math.PI * 2, 16), theme.light, [x * 0.9, 0.04, z * 0.9], [-Math.PI / 2, 0, a], 1, "glow");
        }
      }
    } else if (index === 1) {
      // Molten annulus follows the playable caldera without rectangular lava strips.
      const outer = new THREE.Shape(Array.from({length:64},(_,i)=>{const a=i*Math.PI*2/64,r=organicArenaRadius(50,a)+7;return new THREE.Vector2(Math.cos(a)*r,-Math.sin(a)*r);}));
      outer.holes.push(new THREE.Path(points.map(p=>new THREE.Vector2(p[0],-p[2]))));
      const lava = new THREE.Mesh(new THREE.ShapeGeometry(outer),new THREE.MeshBasicMaterial({color:theme.light}));
      lava.rotation.x=-Math.PI/2;lava.position.y=-1.7;root.add(lava);
      for(let i=0;i<30;i++){
        const a=i*Math.PI*2/30,r=organicArenaRadius(50,a)+1.5;
        pb.add(cyl(.8,1.5,2.5+i%4,6),theme.rock,[Math.cos(a)*r,-.5,Math.sin(a)*r],[.1,i*.5,.1]);
      }
      // A truncated volcano with incandescent lava pouring from its crater.
      pb.add(cyl(4.5, 10, 13, 9), theme.rock, [0, 3.8, -37]);
      pb.add(cyl(3.7, 3.7, 0.3, 24), theme.light, [0, 10.35, -37], [0, 0, 0], 1, "glow");
      for (const side of [-1, 1]) {
        pb.add(box(1.1, 0.18, 16), theme.light, [side * 2.7, 5.8, -31.5], [0.52, side * 0.08, 0], 1, "glow");
        for (let i = 0; i < 6; i++) pb.add(cyl(2, 3.2, 7 + i % 4, 6), theme.rock, [(i - 2.5) * 8, -1, -30 - (i % 2) * 4], [0, i * 0.7, 0]);
      }
    } else {
      // Ivory-and-gold sanctuary, soft cloud banks and luminous concentric inlays.
      for (const radius of [5.5, 11, 17]) pb.add(tor(radius, 0.045, Math.PI * 2, 64), theme.trim, [0, 0.05, 0], [-Math.PI / 2, 0, 0], 1, "glow");
      for (let i = 0; i < 18; i++) {
        const a = i * Math.PI * 2 / 18, r = 21.5 + (i % 3);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pb.add(cyl(0.65, 0.9, 6 + i % 3, 10), theme.rock, [x, 1.7, z])
          .add(cyl(1.25, 1.25, 0.35, 10), theme.trim, [x, -1.2, z])
          .add(cyl(1.1, 1.1, 0.35, 10), theme.trim, [x, 4.8 + i % 3, z]);
        for (let j = 0; j < 3; j++) pb.add(sph(2.2 + j * 0.4, 8, 6), 0xf4f1e8, [x + (j - 1) * 2.1, -2.4 - j * 0.35, z], [0, 0, 0], [1.5, 0.55, 1]);
      }
    }
    pb.build(root);
    return root;
  });
}
