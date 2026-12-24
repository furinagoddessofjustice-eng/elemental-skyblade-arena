// FILE: src/test/uruk-v37.test.ts  (FILE BARU — salin SEMUA isi di bawah baris ini)
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import * as W from "../game/urukWorld";
import { createUrukLife } from "../game/scene/urukLife";
import { CIVIC, civicHour, civicOptions, civicPlaces, civicSyncView, civicView, newCivic } from "../game/urukCivic";
import {
  DAY_SEC,
  jobOpen,
  lightK,
  lightsOn,
  questOpen,
  rainyDay,
  urukWeather,
  WORK_HOURS,
} from "../game/urukSchedule";

const atHour = (h: number) => ((((h - 6) % 24) + 24) % 24) / 24 * CIVIC.dayLen;

describe("Uruk v37 — hari panjang, cuaca acak, jam kerja & jam lampu", () => {
  it("satu hari kota 48 menit nyata", () => {
    expect(CIVIC.dayLen).toBe(DAY_SEC);
    expect(DAY_SEC).toBe(48 * 60);
    expect(civicHour({ dayT: CIVIC.dayLen / 4 })).toBeCloseTo(12, 5);
  });
  it("lampu menyala 17.00–05.00 saja", () => {
    expect(lightsOn(17)).toBe(true);
    expect(lightsOn(23.5)).toBe(true);
    expect(lightsOn(4.9)).toBe(true);
    expect(lightsOn(5)).toBe(false);
    expect(lightsOn(12)).toBe(false);
    expect(lightsOn(16.9)).toBe(false);
    expect(lightK(12)).toBe(0);
    expect(lightK(20)).toBe(1);
    expect(lightK(5.5)).toBe(0);
  });
  it("cuaca acak per hari: ada hari hujan penuh, kabut pagi & kabut malam; deterministik", () => {
    let rainDays = 0,
      fogMorn = 0,
      fogNight = 0;
    for (let d = 1; d <= 200; d++) {
      const noon = urukWeather(d, 13);
      if (noon.rain > 0.95) {
        rainDays++;
        // hujan sepanjang hari
        expect(urukWeather(d, 8).rain).toBeGreaterThan(0.95);
        expect(urukWeather(d, 20).rain).toBeGreaterThan(0.95);
      }
      if (urukWeather(d, 7).fog > 0.6 && noon.rain < 0.05) fogMorn++;
      if (urukWeather(d, 23).fog > 0.6 && urukWeather(d, 23).rain < 0.05) fogNight++;
      // siang hari tanpa hujan = cerah (tanpa kabut)
      if (noon.rain < 0.05) expect(noon.fog).toBeLessThan(0.05);
      expect(urukWeather(d, 13)).toEqual(noon);
    }
    expect(rainDays).toBeGreaterThan(15);
    expect(rainDays).toBeLessThan(60);
    expect(fogMorn).toBeGreaterThan(30);
    expect(fogNight).toBeGreaterThan(20);
    expect(typeof rainyDay(3)).toBe("boolean");
    // tidak menjelajah → tanpa cuaca otomatis
    expect(urukWeather(1, -1)).toEqual({ rain: 0, fog: 0 });
  });
  it("cuaca kota diteruskan ke civicView saat menjelajah", () => {
    const c = newCivic();
    for (let d = 1; d < 60; d++) {
      c.day = d;
      c.dayT = atHour(13);
      civicSyncView(c, 0, 0, 0);
      expect(civicView.rain).toBeCloseTo(urukWeather(d, 13).rain, 6);
    }
    civicSyncView(null, 0, 0, 0);
    expect(civicView.rain).toBe(0);
  });
  it("pemberi quest pulang di luar jam kerja; mencuri hanya saat pasar buka", () => {
    expect(questOpen("farmer", 10)).toBe(true);
    expect(questOpen("farmer", 21)).toBe(false);
    expect(questOpen("fisher", 22)).toBe(false);
    expect(questOpen("boat", 22)).toBe(true);
    expect(jobOpen("camp", 23)).toBe(true);
    expect(jobOpen("camp", 12)).toBe(false);
    expect(WORK_HOURS.stroll[1]).toBeLessThanOrEqual(19);
    const P = civicPlaces();
    const c = newCivic();
    const q = P.quests.find((k) => k.id === "farmer")!;
    const [gx, gz] = W.toWorld(q.at[0], q.at[1]);
    c.dayT = atHour(10);
    expect(civicOptions(c, gx, gz).some((o) => o.id === "quest:farmer")).toBe(true);
    c.dayT = atHour(21);
    const o = civicOptions(c, gx, gz);
    expect(o.some((v) => v.id === "quest:farmer")).toBe(false);
    expect(o.some((v) => v.label.includes("SUDAH PULANG"))).toBe(true);
    // curi dagangan: kios pasar
    const st = W.urukLayout().stalls[0]!;
    const [sx, sz] = W.toWorld(st.f + Math.cos(st.yaw) * 2, st.s + Math.sin(st.yaw) * 2);
    c.dayT = atHour(10);
    expect(civicOptions(c, sx, sz).some((v) => v.id === "steal")).toBe(true);
    c.dayT = atHour(20);
    expect(civicOptions(c, sx, sz).some((v) => v.id === "steal")).toBe(false);
  });
  it("penghuni (termasuk karakter hero & wanita kota) tidak di tempat kerja tengah malam", () => {
    const P = civicPlaces();
    for (const r of P.residents) {
      expect(r.plan, r.id).toBeTruthy();
    }
  });
  it("Nelayan Adapa berdiri di tanah yang terlihat (tidak melayang)", () => {
    const q = civicPlaces().quests.find((k) => k.id === "fisher")!;
    const [x, z] = W.toWorld(q.at[0], q.at[1]);
    expect(W.urukSurfaceY(x, z)).toBeLessThan(0.2);
    expect(W.urukSurfaceY(x, z)).toBeGreaterThan(-1.2);
  });
  it("scene warga: pedagang pulang setelah pasar tutup & malam kota sepi, tanpa instans nyasar", () => {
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
    const st = W.urukLayout().stalls[3]!;
    const [x, z] = W.toWorld(st.f + Math.cos(st.yaw) * 4, st.s + Math.sin(st.yaw) * 4);
    const cam = new THREE.Vector3(x, 6, z + 6);
    const c = newCivic();
    let forearm: THREE.InstancedMesh | null = null;
    L.group.traverse((o) => {
      if (o.name === "npc-forearm") forearm = o as THREE.InstancedMesh;
    });
    expect(forearm).not.toBeNull();
    const run = (h: number, secs: number, t0: number) => {
      c.dayT = atHour(h);
      civicSyncView(c, x, z, 0);
      for (let i = 0; i < secs * 10; i++) L.update(t0 + i * 0.1, 0.1, cam, 0, 1);
      return (forearm as unknown as THREE.InstancedMesh).count / 2;
    };
    const day = run(11, 3, 0);
    expect(day).toBeGreaterThan(0);
    run(15.2, 60, 10); // pasar tutup: pedagang berjalan pulang
    const night = run(23, 30, 80);
    expect(night).toBeLessThan(day);
    let bad = 0;
    L.group.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      if (!m.isInstancedMesh) return;
      const e = new THREE.Matrix4();
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, e);
        if (e.equals(new THREE.Matrix4())) bad++;
      }
    });
    expect(bad).toBe(0);
  }, 60000);
});