// Pooled cinematic World Boss ultimates. Only the active boss rig is visible.
import * as THREE from "three";
import type { Game } from "../engine";
import { PB, crystal, glowSprite, tor, box, cyl, gem, mats } from "./builders";

const TAU = Math.PI * 2;
function material(color: number, opacity = 0.5, additive = true) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
}
function flat(geometry: THREE.BufferGeometry) { geometry.rotateX(-Math.PI / 2); return geometry; }

function warningBase(color: number) {
  const root = new THREE.Group();
  const disc = new THREE.Mesh(flat(new THREE.CircleGeometry(1, 64)), material(color, 0.1));
  disc.position.y = 0.035;
  const ring = new THREE.Mesh(flat(new THREE.RingGeometry(0.965, 1, 64)), material(color, 0.9));
  ring.position.y = 0.065;
  root.add(disc, ring);
  const safe = Array.from({ length: 3 }, () => {
    const group = new THREE.Group();
    const fill = new THREE.Mesh(flat(new THREE.CircleGeometry(1, 40)), material(color, 0.16));
    fill.position.y = 0.085;
    const edge = new THREE.Mesh(flat(new THREE.RingGeometry(0.9, 1, 40)), material(0xffffff, 0.95));
    edge.position.y = 0.1;
    group.add(fill, edge);
    root.add(group);
    return group;
  });
  return { root, disc, ring, safe };
}

export function createUltimates() {
  const root = new THREE.Group();
  const bases = [0x79ddff, 0xff5b1f, 0xa55cff, 0xffdf78].map(warningBase);
  bases.forEach((base) => { base.root.visible = false; root.add(base.root); });

  // Ice: a vast freezing dome and a crown of glacier spears.
  const ice = new THREE.Group();
  const iceDome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 14, 0, TAU, 0, Math.PI / 2), material(0x8eeaff, 0.16));
  ice.add(iceDome);
  const iceSpikes = new PB();
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    iceSpikes.aim(crystal(0.35, 4 + i % 3, 5, 0.2), i % 2 ? 0xdffaff : 0x76d8ff, [Math.cos(a) * 8, 0, Math.sin(a) * 8], [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35], 1, i % 2 ? "ice" : "glow");
  }
  iceSpikes.build(ice);
  bases[0]!.root.add(ice);

  // Lava: an erupting caldera, expanding molten rings and physical falling meteors.
  const lava = new THREE.Group();
  const lavaColumn = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 4, 32, 16, 1, true), material(0xff5a17, 0.45));
  lavaColumn.position.y = 16;
  lava.add(lavaColumn);
  const lavaRings = [0, 1, 2].map((i) => {
    const ring = new THREE.Mesh(flat(new THREE.RingGeometry(0.82, 1, 48)), material(i === 1 ? 0xffc04a : 0xff4b12, 0.8));
    ring.position.y = 0.12 + i * 0.02;
    lava.add(ring);
    return ring;
  });
  const meteors = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.8, 0), material(0xff7b24, 0.95, false), 18);
  meteors.frustumCulled = false;
  lava.add(meteors);
  bases[1]!.root.add(lava);

  // Void: a black event horizon surrounded by tilted violet accretion discs.
  const cosmic = new THREE.Group();
  const hole = new THREE.Mesh(new THREE.SphereGeometry(2.1, 24, 16), new THREE.MeshBasicMaterial({ color: 0x030106, fog: false }));
  hole.position.y = 3;
  cosmic.add(hole);
  const discs = [0, 1, 2].map((i) => {
    const ring = new THREE.Mesh(tor(3 + i * 0.8, 0.12 - i * 0.02, TAU, 48), material(i === 1 ? 0xf0c8ff : 0x9b45ff, 0.85));
    ring.position.y = 3;
    ring.rotation.set(Math.PI / 2 + i * 0.35, i * 0.6, 0);
    cosmic.add(ring);
    return ring;
  });
  const holeGlow = glowSprite(0xa34fff, 12, 0.65);
  holeGlow.position.y = 3;
  cosmic.add(holeGlow);
  bases[2]!.root.add(cosmic);

  // Celestial: an opaque eclipsed sun and an orbit of physical black-gold execution swords.
  const holy = new THREE.Group();
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.1,32,20),new THREE.MeshBasicMaterial({color:0x121018,fog:false}));
  sun.position.y=14;holy.add(sun);
  const halos=[0,1,2].map(i=>{
    const ring=new THREE.Mesh(tor(3.35+i*.7,.07,TAU,56),material(i===1?0xc49a3c:0xeac868,.9,false));
    ring.position.y=14;ring.rotation.set(i*.65,0,i*.35);holy.add(ring);return ring;
  });
  const swordPb=new PB().aim(crystal(.38,5,6,.25,.28),0xc49a3c,[0,0,0],[0,-1,0])
    .aim(crystal(.22,4.6,6,.25,.22),0x17151c,[0,-.15,.07],[0,-1,0])
    .add(box(1.2,.15,.25),0xeac868,[0,.1,0]).add(cyl(.08,.09,1.3,10),0xc49a3c,[0,.7,0])
    .add(gem(.15,.4,.5),0x17151c,[0,1.4,0]);
  const swordGeo=swordPb.geometry("lit");
  const swords=swordGeo?new THREE.InstancedMesh(swordGeo,mats().lit,12):null;
  if(swords){swords.frustumCulled=false;holy.add(swords);}
  bases[3]?.root.add(holy);

  const o = new THREE.Object3D();
  function update(g: Game, time: number) {
    const n = g.bossNuke;
    bases.forEach((base) => { base.root.visible = false; });
    if (!n) return;
    const index = n.boss - 3;
    const base = bases[index];
    if (!base) return;
    base.root.visible = true;
    base.root.position.set(n.x, 0, n.z);
    const charge = Math.min(1, n.t / n.dur);
    const after = n.done ? Math.min(1, (n.t - n.dur) / 1.25) : 0;
    const fade = n.done ? 1 - after : 1;
    base.disc.scale.setScalar(n.radius);
    base.ring.scale.setScalar(n.radius);
    (base.disc.material as THREE.MeshBasicMaterial).opacity = (0.07 + charge * 0.14) * fade;
    (base.ring.material as THREE.MeshBasicMaterial).opacity = (0.55 + Math.sin(time * 8) * 0.2) * fade;
    base.safe.forEach((zone, i) => {
      const safe = n.safe[i];
      zone.visible = !!safe;
      if (!safe) return;
      zone.position.set(safe.x, 0, safe.z);
      zone.scale.setScalar(safe.r * (1 + Math.sin(time * 5 + i) * 0.025));
    });

    if (index === 0) {
      const scale = 0.35 + charge * 0.65 + after * 0.35;
      ice.scale.setScalar(scale);
      ice.rotation.y = time * 0.12;
      (iceDome.material as THREE.MeshBasicMaterial).opacity = (0.08 + charge * 0.18) * fade;
    } else if (index === 1) {
      lavaColumn.scale.set(0.3 + charge * 0.7, 1, 0.3 + charge * 0.7);
      (lavaColumn.material as THREE.MeshBasicMaterial).opacity = (0.18 + charge * 0.42) * fade;
      lavaRings.forEach((ring, i) => {
        const progress = (charge * 2.4 + i / 3) % 1;
        ring.scale.setScalar(2 + progress * 13);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.75 * fade;
      });
      for (let i = 0; i < 18; i++) {
        const a = i * 2.39996, r = 3 + (i % 6) * 2;
        const fall = (n.t * 0.65 + i * 0.137) % 1;
        o.position.set(Math.cos(a) * r, 28 * (1 - fall), Math.sin(a) * r);
        o.rotation.set(time * 2 + i, a, time + i);
        o.scale.setScalar(0.5 + i % 3 * 0.22);
        o.updateMatrix();
        meteors.setMatrixAt(i, o.matrix);
      }
      meteors.instanceMatrix.needsUpdate = true;
    } else if (index === 2) {
      const scale = 0.45 + charge * 0.8 + after * 0.6;
      cosmic.scale.setScalar(scale);
      hole.scale.setScalar(0.8 + charge * 0.4);
      discs.forEach((ring, i) => { ring.rotation.z = time * (0.7 + i * 0.4) * (i % 2 ? -1 : 1); });
      holeGlow.scale.setScalar(12 * (0.8 + charge * 0.4));
    } else {
      sun.scale.setScalar(.55+charge*.45+after*.25);
      halos.forEach((ring,i)=>{ring.rotation.z=time*(.3+i*.22);ring.scale.setScalar(.65+charge*.35+after*.4);});
      if(swords) {
        for(let i=0;i<12;i++){
          const a=i*TAU/12+time*.12;
          const fall=n.done?after*after:0;
          o.position.set(Math.cos(a)*12,11+charge*6-fall*15,Math.sin(a)*12);
          o.rotation.set(0,-a,0);o.scale.setScalar((.55+charge*.45)*fade);o.updateMatrix();swords.setMatrixAt(i,o.matrix);
        }
        swords.instanceMatrix.needsUpdate=true;
      }
    }
  }
  return { root, update };
}
