import { it, expect } from "vitest";
import * as THREE from "three";
import { createUrukLife } from "../game/scene/urukLife";
import { civicSyncView, newCivic, civicOffense } from "../game/urukCivic";
import { toWorld } from "../game/urukWorld";
it("REVISI v26: scene warga + hukuman kota dibangun tanpa error & tanpa instans nyasar di (0,0,0)", () => {
  const ctx = new Proxy(
    {},
    {
      get: (_t, k) =>
        k === "createRadialGradient" || k === "createLinearGradient"
          ? () => ({ addColorStop() {} })
          : k === "getImageData"
            ? () => ({ data: new Uint8ClampedArray(4) })
            : () => {},
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
  const L = createUrukLife(1);
  const [x, z] = toWorld(120, 0);
  const cam = new THREE.Vector3(x, 5, z + 8);
  const c = newCivic();
  civicSyncView(c, x, z, 0);
  for (let i = 0; i < 5; i++) L.update(i * 0.1, 0.1, cam, 0, 1);
  civicOffense(c, "assault", x, z);
  civicSyncView(c, x, z, 0);
  L.update(1, 0.1, cam, 0, 1);
  for (let k = 0; k < 3; k++) {
    c.escT = 5;
    civicOffense(c, "assault", x, z);
  }
  civicSyncView(c, x, z, 0);
  L.update(1.2, 0.1, cam, 0, 1);
  c.escT = 5;
  civicOffense(c, "assault", x, z);
  expect(c.punish?.by).toBe("gilgamesh");
  c.punish!.t = 2;
  civicSyncView(c, x, z, 0);
  L.update(1.4, 0.1, cam, 0, 1);
  let n = 0,
    bad = 0;
  L.group.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (m.isInstancedMesh) {
      n++;
      const e = new THREE.Matrix4();
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, e);
        if (e.equals(new THREE.Matrix4())) bad++;
      }
    }
  });
  expect(n).toBeGreaterThan(5);
  expect(bad).toBe(0);
}, 20000);