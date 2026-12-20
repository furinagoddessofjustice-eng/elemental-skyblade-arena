// REVISI LOBBY — PENAMPIL DETAIL HERO: lihat hero 3D dari dekat (perdekat sampai wajah), putar 360°,
// ganti pose (diam / berjalan / menyerang), dan baca skill. Dibuat dengan renderer three.js terpisah yang hanya
// hidup selama panel terbuka (tidak memakai useFrame — game loop tetap satu-satunya di Game.tsx).
import { useEffect, useRef, useState } from "react";
import { L } from "./i18nGame";
import { useSettings } from "./settings";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ChevronLeft, ChevronRight, Footprints, Pause, Play, RotateCw, Swords, User, UserRound, X, ScanFace } from "lucide-react";
import { HEROES } from "./rules";
import { game } from "./Game";
import { buildHeroView, type Anim, type HeroView } from "./scene/heroes";

/** Warna aksen per elemen untuk cahaya latar panggung. */
const ACCENT: Record<string, number> = {
  Cryo: 0x8fd8ff, Holy: 0xffe08a, Obsidian: 0x9aa3c8, Electro: 0xc58bff, Sovereign: 0xffc85a, Wind: 0x6ff0b0,
  Arwah: 0xd0d6e4, Tanah: 0xf0c070, Dendro: 0x8fdc3a, Air: 0x5cbcff, Pyro: 0xff8a3a,
};
const cache = new Map<number, HeroView>();
const viewOf = (i: number) => { let v = cache.get(i); if (!v) { v = buildHeroView(i); cache.set(i, v); } return v; };

type Framing = "full" | "half" | "face";
type Pose = "idle" | "walk" | "attack";

export function HeroViewer({ start, allowed, onClose }: { start: number; allowed: (i: number) => boolean; onClose: () => void }) {
  useSettings((st) => st.lang); // REVISI v5: render ulang saat bahasa diganti
  const host = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(start);
  const [framing, setFraming] = useState<Framing>("full");
  const [pose, setPose] = useState<Pose>("idle");
  const [spin, setSpin] = useState(false);
  const live = useRef({ idx, framing, pose, spin, refocus: true });
  live.current.idx = idx; live.current.pose = pose; live.current.spin = spin;
  useEffect(() => { live.current.framing = framing; live.current.refocus = true; }, [framing]);
  useEffect(() => { live.current.refocus = true; }, [idx]);

  useEffect(() => {
    const el = host.current; if (!el) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "none";
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.02, 60);
    cam.position.set(0, 1.2, 5.4);
    // panggung studio: cahaya utama hangat, isi lembut, cahaya tepi berwarna elemen dari belakang
    scene.add(new THREE.HemisphereLight(0xeef6ff, 0x6a7088, 1.55));
    const key = new THREE.DirectionalLight(0xfff4e6, 2.1); key.position.set(2.5, 4, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(-2.5, 2.5, -4); scene.add(rim);
    const floorMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
    const fc = document.createElement("canvas"); fc.width = fc.height = 256;
    { const x = fc.getContext("2d")!, gr = x.createRadialGradient(128, 128, 10, 128, 128, 128);
      gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.45, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = "rgba(255,255,255,0.8)"; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 92, 0, Math.PI * 2); x.stroke();
      x.lineWidth = 1.5; x.beginPath(); x.arc(128, 128, 104, 0, Math.PI * 2); x.stroke(); }
    floorMat.map = new THREE.CanvasTexture(fc);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.4, 64), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.005; scene.add(floor);
    const controls = new OrbitControls(cam, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
    controls.minDistance = 0.32; controls.maxDistance = 7.5; controls.zoomSpeed = 0.9; controls.rotateSpeed = 0.7;
    controls.minPolarAngle = 0.15; controls.maxPolarAngle = Math.PI * 0.62;
    controls.target.set(0, 1, 0);

    let cur: HeroView | null = null, curI = -1, raf = 0, last = performance.now(), t = 0;
    const anim: Anim = { walk: 0, mv: 0, k: -1, step: 0, t: 0, dt: 1 / 60, cast: 0 };
    const headW = new THREE.Vector3(), goalT = new THREE.Vector3(0, 1, 0), goalC = new THREE.Vector3(0, 1.2, 5.4);
    let fly = 0;
    const noEmit = () => {};
    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false); renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%";
      cam.aspect = w / h; cam.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(1 / 20, Math.max(1 / 240, (now - last) / 1000)); last = now; t += dt;
      const L = live.current;
      if (L.idx !== curI) {
        if (cur) scene.remove(cur.root);
        cur = viewOf(L.idx); curI = L.idx;
        cur.root.position.set(0, 0, 0); cur.root.rotation.set(0, 0, 0); cur.root.visible = true; cur.root.scale.setScalar(1);
        scene.add(cur.root);
        const acc = ACCENT[HEROES[L.idx]?.element ?? ""] ?? 0xffffff;
        rim.color.setHex(acc); floorMat.color.setHex(acc);
      }
      if (!cur) return;
      // pose demo
      anim.t = t; anim.dt = dt;
      if (L.pose === "walk") { anim.mv = 0.7; anim.walk += dt * 7.5; anim.k = -1; }
      else if (L.pose === "attack") { anim.mv = 0; const cyc = (t * 1.1) % 4; anim.step = Math.floor(cyc); anim.k = cyc - Math.floor(cyc); }
      else { anim.mv = 0; anim.k = -1; }
      try { cur.update(game, anim, noEmit); } catch { /* pose demo aman walau state game belum siap */ }
      if (L.spin) cur.root.rotation.y += dt * 0.6;
      cur.root.updateMatrixWorld(true);
      // bingkai kamera: seluruh badan / setengah badan / wajah (zoom bebas tetap bisa dengan cubit / roda mouse)
      const head = cur.root.getObjectByName("hero-head");
      if (head) head.getWorldPosition(headW); else headW.set(0, 1.6, 0);
      if (L.refocus) {
        L.refocus = false; fly = 1;
        const dir = cam.position.clone().sub(controls.target); dir.y = 0;
        if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1);
        dir.normalize();
        if (L.framing === "face") { goalT.set(headW.x, headW.y + 0.02, headW.z); goalC.copy(goalT).addScaledVector(dir, 0.82).add(new THREE.Vector3(0, 0.03, 0)); }
        else if (L.framing === "half") { goalT.set(headW.x, headW.y - 0.32, headW.z); goalC.copy(goalT).addScaledVector(dir, 1.75).add(new THREE.Vector3(0, 0.08, 0)); }
        else { goalT.set(0, headW.y * 0.52, 0); goalC.copy(goalT).addScaledVector(dir, headW.y * 2.9 + 0.6).add(new THREE.Vector3(0, 0.25, 0)); }
      }
      if (fly > 0) {
        const a = 1 - Math.exp(-6 * dt);
        controls.target.lerp(goalT, a); cam.position.lerp(goalC, a);
        fly -= dt * 0.9;
      } else if (L.framing === "face") {
        // ikuti kepala yang bergerak halus agar wajah tetap di tengah saat diperdekat
        const off = headW.clone().setY(headW.y + 0.02).sub(controls.target).multiplyScalar(1 - Math.exp(-4 * dt));
        controls.target.add(off); cam.position.add(off);
      }
      controls.update();
      renderer.render(scene, cam);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      if (cur) scene.remove(cur.root);
      floor.geometry.dispose(); floorMat.map?.dispose(); floorMat.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  const step = (d: number) => {
    const n = HEROES.length;
    for (let k = 1; k <= n; k++) { const j = (idx + d * k + n * 4) % n; if (allowed(j)) { setIdx(j); return; } }
  };
  const h = HEROES[idx]!;
  const skills: [string, string, number | undefined][] = [
    ["E", h.eName, h.eCd], ["Q", h.qName, h.qCd],
    ...(h.rName ? [["R", h.rName, h.rCd] as [string, string, number | undefined]] : []),
    ...(h.tName ? [["T", h.tName, h.tCd] as [string, string, number | undefined]] : []),
  ];
  const btn = (on: boolean) => `flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold tracking-wider active:scale-95 ${on ? "border-holy bg-holy text-ink" : "border-primary-foreground/25 bg-ink/70 text-primary-foreground/85"}`;
  // portal ke <body>: panel lobby memakai backdrop-blur (membuat containing block), jadi overlay dipasang di luar
  return createPortal(
    <div className="pointer-events-auto fixed inset-0 z-[60] bg-[radial-gradient(ellipse_at_center,#1d2b3a_0%,#0b1018_75%)] text-primary-foreground" role="dialog" aria-label={`Detail hero ${h.name}`}>
      <div ref={host} className="absolute inset-0" />
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
        <div className="pointer-events-auto rounded-2xl border border-holy/30 bg-ink/75 px-4 py-2.5 backdrop-blur-md">
          <p className="text-[9px] font-bold tracking-[0.3em] text-holy uppercase">{h.element}</p>
          <h2 className="font-display text-xl font-black tracking-wider">{h.name}</h2>
          <ul className="mt-1.5 flex flex-col gap-0.5 text-[10px] text-primary-foreground/80">
            {skills.map(([k, n, cd]) => (
              <li key={k}><span className="mr-1.5 inline-block w-4 rounded bg-holy/20 text-center font-black text-holy">{k}</span>{n}{cd !== undefined ? <span className="text-primary-foreground/50"> · CD {cd} {L("dtk")}</span> : null}</li>
            ))}
          </ul>
        </div>
        <button type="button" onClick={onClose} aria-label={L("Tutup detail hero")} className="pointer-events-auto flex size-9 items-center justify-center rounded-full border border-primary-foreground/30 bg-ink/80 active:scale-95">
          <X className="size-5" />
        </button>
      </header>
      <button type="button" onClick={() => step(-1)} aria-label={L("Hero sebelumnya")} className="absolute top-1/2 left-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-primary-foreground/25 bg-ink/70 active:scale-95"><ChevronLeft className="size-5" /></button>
      <button type="button" onClick={() => step(1)} aria-label={L("Hero berikutnya")} className="absolute top-1/2 right-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-primary-foreground/25 bg-ink/70 active:scale-95"><ChevronRight className="size-5" /></button>
      <footer className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3">
        <div className="flex flex-wrap justify-center gap-1.5">
          <button type="button" className={btn(framing === "full")} onClick={() => setFraming("full")}><User className="size-3.5" />{L("Seluruh Badan")}</button>
          <button type="button" className={btn(framing === "half")} onClick={() => setFraming("half")}><UserRound className="size-3.5" />{L("Setengah Badan")}</button>
          <button type="button" className={btn(framing === "face")} onClick={() => setFraming("face")}><ScanFace className="size-3.5" />{L("Wajah")}</button>
        </div>
        <div className="flex flex-wrap justify-center gap-1.5">
          <button type="button" className={btn(pose === "idle")} onClick={() => setPose("idle")}><Pause className="size-3.5" />{L("Diam")}</button>
          <button type="button" className={btn(pose === "walk")} onClick={() => setPose("walk")}><Footprints className="size-3.5" />{L("Berjalan")}</button>
          <button type="button" className={btn(pose === "attack")} onClick={() => setPose("attack")}><Swords className="size-3.5" />{L("Menyerang")}</button>
          <button type="button" className={btn(spin)} onClick={() => setSpin(!spin)}>{spin ? <RotateCw className="size-3.5" /> : <Play className="size-3.5" />}{L("Putar")}</button>
        </div>
        <p className="text-[10px] text-primary-foreground/55">{L("Geser untuk memutar · cubit / roda mouse untuk perdekat")}</p>
      </footer>
    </div>,
    document.body,
  );
}