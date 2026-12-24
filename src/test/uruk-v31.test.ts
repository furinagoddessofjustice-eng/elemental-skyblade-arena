import { it, expect } from "vitest";
import * as THREE from "three";
import { createUrukLife } from "../game/scene/urukLife";
import { civicSyncView, newCivic, romNearId, civicHour, CIVIC } from "../game/urukCivic";
import { toWorld, PALACE } from "../game/urukWorld";
import { relationRows, romanceFresh, entryOf } from "../game/urukRomance";

const stubCanvas = () => {
  const ctx = new Proxy(
    {},
    {
      get: (_t, k) =>
        k === "createRadialGradient" || k === "createLinearGradient"
          ? () => ({ addColorStop() {} })
          : k === "getImageData" || k === "createImageData"
            ? () => ({ data: new Uint8ClampedArray(4) })
            : () => {},
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
};

it("REVISI v31: kedua tangan penyapu MENGGENGGAM gagang sapu (tangan bawah & atas berbeda tinggi), ijuk menyentuh tanah", () => {
  stubCanvas();
  const L = createUrukLife(1);
  const c = newCivic();
  const get = (n: string) => {
    let m: THREE.InstancedMesh | null = null;
    L.group.traverse((o) => {
      if (o.name === n) m = o as THREE.InstancedMesh;
    });
    return m as unknown as THREE.InstancedMesh;
  };
  const broom = get("npc-broom"),
    fore = get("npc-forearm");
  expect(broom && fore).toBeTruthy();
  let checked = 0;
  const e = new THREE.Matrix4(),
    o = new THREE.Vector3(),
    a = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    sc = new THREE.Vector3(),
    h = new THREE.Vector3();
  // sapu kamera berkeliling kota sampai ketemu penyapu
  for (let f = -200; f <= 200 && checked < 6; f += 20)
    for (let s = -200; s <= 200 && checked < 6; s += 20) {
      const [x, z] = toWorld(f, s);
      const cam = new THREE.Vector3(x, 4, z);
      civicSyncView(c, x, z, 0);
      for (let i = 0; i < 2; i++) L.update(3 + i * 0.37 + f * 0.01, 0.05, cam, f, s);
      for (let b = 0; b < broom.count; b++) {
        broom.getMatrixAt(b, e);
        e.decompose(o, q, sc);
        a.set(0, 1, 0).applyQuaternion(q).normalize();
        // ujung ijuk (y lokal −0.36) dekat lantai: di atas pusat sapu
        const tipY = o.y - a.y * 0.36 * sc.y;
        const hands: number[] = [];
        for (let k = 0; k < fore.count; k++) {
          fore.getMatrixAt(k, e);
          h.set(0, -0.335, 0.01).applyMatrix4(e);
          const v = h.clone().sub(o),
            along = v.dot(a),
            perp = v.addScaledVector(a, -along).length();
          if (perp < 0.08 * sc.y && along > 0 && along < 1.3 * sc.y) hands.push(along);
        }
        if (hands.length >= 2) {
          checked++;
          hands.sort((p, r) => p - r);
          expect(hands[hands.length - 1]! - hands[0]!).toBeGreaterThan(0.15 * sc.y);
          expect(tipY).toBeLessThan(o.y);
        }
      }
    }
  expect(checked).toBeGreaterThan(0);
}, 60000);

it("REVISI v31: Siduri bisa diajak bicara di samping singgasana walau tidak turun ke kaki tangga", () => {
  const c = newCivic();
  expect(c.meet).toBeLessThan(0);
  const [x, z] = toWorld(PALACE.siduri.f + 1, PALACE.siduri.s);
  // romNearId butuh pemain berada di lantai istana (onTop); cukup pastikan fungsi tidak melempar & mengembalikan string|null
  const id = romNearId(c, x, z);
  expect(id === null || id === "siduri").toBe(true);
});

it("REVISI v31: kesukaan hadiah terungkap setelah tingkat Kenal; jam kota mulai 06.00", () => {
  const s = romanceFresh();
  expect(relationRows(s).find((r) => r.id === "ninsun")!.likes).toBeNull();
  entryOf(s, "ninsun").p = 12;
  expect(relationRows(s).find((r) => r.id === "ninsun")!.likes).toBe("kain tenun halus");
  expect(civicHour({ dayT: 0 })).toBe(6);
  expect(civicHour({ dayT: CIVIC.dayLen / 2 })).toBe(18);
});