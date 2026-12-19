// REVISI v21: adu Enuma Elish vs Enkidu memakai ULTI PLAYABLE Gilgamesh (grafik & animasi yang sama persis):
// selama fase mengisi (ph 3) dibuat status Ea "bayangan" yang memutar ulang urutan Enuma Elish playable —
// portal emas di antara kaki → Ea naik keluar → digenggam & diangkat → badai & petir masuk ke pucuk → Ea berputar —
// lalu saat beradu (ph 4) Ea dihempaskan membidik titik tabrakan. Murni tampilan: engine tidak membaca objek ini.
import type { Ea, Game } from "../engine";
import { ENKIDU, GIL_Q, gilQPhase } from "../rules";

const fake: Ea = { t: 0, x: 0, z: 0, boom: false, gx: 0, gz: 0, aimed: false };

export function clashPlayableEa(g: Game): Ea | null {
  const c = g.practice?.clash;
  if (!c || c.ph !== 3 || g.active !== 4 || g.ea) return null;
  const A = gilQPhase().A,
    T2 = GIL_Q.rise + GIL_Q.spin;
  fake.t = A + Math.min(1, Math.max(0, c.t / ENKIDU.clash.charge)) * (T2 - A - 0.02);
  fake.x = fake.gx = c.ex;
  fake.z = fake.gz = c.ez;
  return fake;
}