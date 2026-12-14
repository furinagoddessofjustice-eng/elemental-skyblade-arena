// Procedural Web Audio synthesizer: every sound is generated, no audio files.
import { useSettings } from "./settings";
import { mobZone } from "./rules";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** 0..1 dari slider Volume (Pengaturan). 0.8 ≈ volume lama (0.5). */
let masterVol = 0.8;
/** REVISI v9: sedikit di bawah versi lama (0.62) agar limiter jarang bekerja keras (sumber distorsi "pecah"). */
const MASTER_GAIN = 0.56;
export function setMasterVolume(v: number) {
  masterVol = Math.min(1, Math.max(0, v));
  if (master && ctx) master.gain.setTargetAtTime(MASTER_GAIN * masterVol, ctx.currentTime, 0.05);
}
let noiseBuf: AudioBuffer | null = null;
const last: Record<string, number> = {};
/** REVISI v8: musik bisa dimatikan dari Pengaturan (efek suara tetap jalan). */
let musicEnabled = useSettings.getState().music;
export function setMusicEnabled(on: boolean) {
  musicEnabled = on;
  if (!on) { stopMusic(0.4); stopLobbyMusic(0.4); }
}
export function isMusicEnabled() { return musicEnabled; }
/** REVISI v8 (anti kresek): batasi jumlah efek suara yang dimulai per frame & suara yang aktif bersamaan. */
let sfxFrame = 0;
let sfxFrameT = -1;
let liveVoices = 0;
/** REVISI v9 (anti kresek Sedang/Tinggi): HP punya batas suara lebih rendah karena GPU & audio berebut CPU yang sama. */
const IS_MOBILE = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const MAX_VOICES = IS_MOBILE ? 18 : 26;
/** REVISI v9: lama bunyi (detik) untuk SFX panjang — slot suara baru dibebaskan setelah bunyinya benar-benar selesai. */
const SOUND_LEN: Record<string, number> = {
  ea_spin: 2.3, king_laser: 3.5, ea_boom: 2.9, pillar: 1.7, holy_q: 2.1, qin_gong: 2.7, persia_horn: 1.9, ice_boom: 0.8,
  boss: 1.6, king_portal: 1.2, king_chain: 0.8, gil_gate: 1.1, ascend: 1.4, over: 1.4, thunder: 1.0, chain: 0.8, obs_boom: 0.7,
  ice_e: 0.8, holy_e: 0.9, chariot_roll: 0.6, break: 0.6, gamelan_gong: 3.2, stone_fall: 0.7, teppo: 0.5, taiko: 0.6,
};

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return;
  }
  const AC = window.AudioContext;
  if (!AC) return;
  // REVISI v8: buffer audio "balanced" (lebih besar dari default "interactive") → tidak putus-putus/kresek
  // saat frame game berat, terutama di HP. Delay tambahannya kecil (~beberapa puluh ms).
  // REVISI v9: di HP pakai buffer "playback" (paling besar) — saat grafis Sedang/Tinggi membuat frame berat,
  // audio thread tetap punya cadangan sampel sehingga tidak "kresek". Di PC tetap "balanced" (delay kecil).
  try { ctx = new AC({ latencyHint: IS_MOBILE ? "playback" : "balanced" }); } catch { ctx = new AC(); }
  master = ctx.createGain();
  master.gain.value = MASTER_GAIN * masterVol;
  // kompresor + limiter lembut supaya tumpukan musik & SFX tidak clipping (sumber bunyi "pecah")
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.005; comp.release.value = 0.25;
  const lim = ctx.createDynamicsCompressor();
  // REVISI v9: limiter lebih lembut (attack 3 ms, knee 2) — attack 1 ms dulu memotong gelombang terlalu tajam → bunyi kresek
  lim.threshold.value = -2.5; lim.knee.value = 2; lim.ratio.value = 16; lim.attack.value = 0.003; lim.release.value = 0.12;
  master.connect(comp).connect(lim).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, to = freq, delay = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur: number, vol: number, type: BiquadFilterType, freq: number, to = freq, q = 1, delay = 0) {
  if (!ctx || !master || !noiseBuf) return;
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to !== freq) f.frequency.exponentialRampToValueAtTime(Math.max(to, 10), t + dur);
  const g = ctx.createGain();
  // REVISI v9: naik 4 ms (bukan langsung penuh) — lonjakan instan dari 0 ke volume penuh = bunyi "klik/kresek"
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.004, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}

const SOUNDS: Record<string, () => void> = {
  impact: () => { tone(62,.18,"sine",.3,26);noise(.08,.14,"lowpass",1200,160); },
  break: () => { noise(.45,.24,"bandpass",1800,280,2);tone(90,.5,"triangle",.2,32); },
  reaction: () => { tone(1047,.18,"triangle",.1,523);noise(.16,.09,"highpass",2800,800); },
  gil_shot: () => { tone(1800, 0.12, "triangle", 0.06, 700); noise(0.12, 0.08, "highpass", 3000, 6000, 1); },
  gil_hit: () => {tone(1250,.18,"triangle",.06,900);tone(2500,.08,"sine",.035,1700);noise(.05,.07,"bandpass",4200,1600,2);},
  gil_gate: () => [523, 784, 1047, 1568].forEach((f,i) => tone(f,0.9,"sine",0.1,f*1.01,i*0.07)),
  chain: () => { for(let i=0;i<8;i++) tone(1400+Math.random()*900,0.08,"square",0.04,1000,i*0.05); noise(0.5,0.12,"bandpass",2500,900,3); },
  ea_spin: () => { tone(220,2.2,"sawtooth",0.08,1800); tone(330,2.2,"square",0.04,2600,0.1); noise(2.2,0.1,"bandpass",800,6000,6); },
  // Secret Final Boss Gilgamesh
  /** Dentingan rantai emas Enkidu: gemerincing logam berlapis + tarikan berat */
  king_chain: () => { for (let i = 0; i < 14; i++) { const f = 1800 + Math.random() * 1600; tone(f, 0.12, "square", 0.035, f * 0.7, i * 0.035); tone(f * 1.51, 0.18, "sine", 0.03, f * 1.2, i * 0.035 + 0.01); } noise(0.7, 0.14, "bandpass", 3200, 1200, 4); tone(110, 0.5, "sawtooth", 0.08, 55, 0.05); },
  /** Desingan portal senjata GOB: dengung emas naik + desis udara */
  king_portal: () => { [392, 587, 784, 1175].forEach((f, i) => tone(f, 1.1, "sine", 0.07, f * 1.5, i * 0.05)); noise(1.0, 0.12, "bandpass", 600, 5200, 3); tone(2400, 0.6, "triangle", 0.03, 4800, 0.2); },
  /** Dentuman laser bass berat Enuma Elish */
  king_laser: () => { tone(48, 3.2, "sawtooth", 0.28, 30); tone(36, 3.4, "sine", 0.45, 22, 0.02); tone(96, 2.6, "square", 0.08, 40, 0.1); noise(3, 0.22, "lowpass", 400, 60, 2); },
  ea_boom: () => { tone(70,2.4,"sine",0.5,24); tone(45,2.8,"sine",0.4,18,0.05); noise(2.2,0.45,"lowpass",900,60,1); noise(0.6,0.25,"highpass",2000,400,1); },
  // Cryo: high crystal chimes and crisp ice bursts
  ice_shot: () => {
    tone(1900, 0.12, "sine", 0.18, 2600);
    noise(0.06, 0.08, "highpass", 5000);
  },
  ice_big: () => {
    tone(1400, 0.2, "triangle", 0.2, 2800);
    tone(2800, 0.25, "sine", 0.1, 3600);
    noise(0.12, 0.12, "highpass", 4000);
  },
  ice_hit: () => {
    tone(2300 + Math.random() * 600, 0.14, "sine", 0.14);
    tone(3500, 0.1, "sine", 0.06);
    noise(0.07, 0.1, "highpass", 6000);
  },
  ice_e: () => {
    [1320, 1760, 2090, 2640].forEach((f, i) => tone(f, 0.5, "sine", 0.14, f, i * 0.07));
    noise(0.5, 0.08, "highpass", 3000, 7000);
  },
  ice_boom: () => {
    tone(90, 0.7, "sine", 0.6, 30);
    noise(0.5, 0.35, "highpass", 2500, 6000);
    [2640, 3140, 3520, 4180].forEach((f, i) => tone(f, 0.4, "sine", 0.1, f, i * 0.05));
  },
  // Holy: bell chimes, wing flaps, heavenly hum
  holy_shot: () => {
    tone(880, 0.3, "sine", 0.14);
    tone(1320, 0.25, "sine", 0.08);
    tone(2640, 0.15, "sine", 0.04);
  },
  holy_e: () => [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.6, "sine", 0.13, f, i * 0.09)),
  holy_q: () => {
    [220, 330, 440, 554].forEach((f) => tone(f, 2, "sine", 0.1));
    [0, 0.25, 0.5, 0.75].forEach((d) => noise(0.2, 0.2, "lowpass", 900, 200, 1, d));
    tone(1760, 1.2, "sine", 0.08, 1760, 0.2);
  },
  holy_boom: () => {
    tone(90, 0.5, "sine", 0.45, 40);
    noise(0.3, 0.3, "lowpass", 1800, 200);
    [880, 1320, 1760].forEach((f, i) => tone(f, 0.5, "sine", 0.09, f, i * 0.04));
  },
  wing: () => {
    noise(0.22, 0.22, "lowpass", 1000, 200);
    tone(990, 0.2, "sine", 0.06);
  },
  // Obsidian: heavy rumbling slashes and cracking ice-rock
  obs_slash: () => {
    noise(0.25, 0.3, "lowpass", 1400, 200);
    tone(110, 0.25, "sawtooth", 0.14, 50);
  },
  obs_boom: () => {
    tone(70, 0.6, "sine", 0.6, 28);
    noise(0.45, 0.4, "lowpass", 500, 80);
    noise(0.12, 0.15, "bandpass", 2400, 1200, 3, 0.05);
  },
  // Electro: high-voltage crackle and dark thunder
  elec_shot: () => {
    noise(0.14, 0.2, "bandpass", 3500, 1500, 6);
    tone(240, 0.12, "sawtooth", 0.1, 1400);
    tone(1900, 0.05, "square", 0.05, 600, 0.04);
  },
  thunder: () => {
    noise(0.07, 0.3, "highpass", 3000);
    noise(0.9, 0.4, "lowpass", 260, 60);
    tone(55, 0.7, "sawtooth", 0.2, 30);
  },
  pillar: () => {
    noise(1.6, 0.5, "lowpass", 400, 50);
    noise(0.3, 0.3, "bandpass", 4000, 800, 4);
    tone(45, 1.5, "sawtooth", 0.35, 25);
  },
  dash: () => noise(0.18, 0.18, "bandpass", 600, 3000, 2),
  hurt: () => {
    tone(220, 0.2, "sawtooth", 0.2, 90);
    noise(0.1, 0.15, "lowpass", 800);
  },
  pickup: () => tone(900, 0.15, "sine", 0.15, 1500),
  kill: () => {
    tone(320, 0.12, "triangle", 0.14, 120);
    noise(0.08, 0.1, "lowpass", 1200);
  },
  switch: () => {
    tone(520, 0.1, "triangle", 0.14, 1040);
    noise(0.1, 0.06, "highpass", 3000);
  },
  wave: () => [392, 523].forEach((f, i) => tone(f, 0.4, "triangle", 0.14, f, i * 0.15)),
  boss: () => {
    [110, 104, 98].forEach((f, i) => tone(f, 0.7, "sawtooth", 0.2, f, i * 0.3));
    noise(1, 0.2, "lowpass", 200);
  },
  tele: () => tone(180, 0.5, "square", 0.07, 420),
  boom: () => {
    tone(80, 0.4, "sine", 0.5, 35);
    noise(0.3, 0.3, "lowpass", 700, 100);
  },
  ascend: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.7, "triangle", 0.16, f, i * 0.1)),
  over: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, "triangle", 0.18, f, i * 0.2)),

  // ---------------------------------------------------------------- SFX TEMATIK PERADABAN BARU
  /** 1. qin_gong: Dentang gong perunggu kekaisaran (fundamental 196Hz + harmonik inharmonic gong 392, 615, 874, 1190Hz berdegup lambat) */
  qin_gong: () => {
    if (!ctx || !master) return;
    const t0 = ctx.currentTime;
    [196, 392, 615, 874, 1190].forEach((f, i) => {
      tone(f, 2.6 - i * 0.35, "sine", 0.16 / (i + 1), f * 0.995);
    });
    // Sentuhan awal pukulan kayu pada perunggu
    noise(0.14, 0.18, "bandpass", 1400, 400, 3);
    tone(98, 0.8, "triangle", 0.12, 65);
  },

  /** 2. qin_sword: Desingan pedang angkasa Tiongkok membelah udara dengan nada tinggi tajam */
  qin_sword: () => {
    tone(2400, 0.38, "sine", 0.15, 3400);
    tone(3600, 0.28, "triangle", 0.08, 4800);
    noise(0.32, 0.16, "highpass", 3200, 7200, 2);
  },

  /** 3. persia_horn: Tiupan terompet tanduk perang Persia kuno saat Cyrus the Great memasuki fase mengamuk (Enrage) */
  persia_horn: () => {
    if (!ctx || !master) return;
    // Nada tanduk perang ganda bergetar (D3 146.8Hz & A3 220Hz sedikit vibrato)
    const t0 = ctx.currentTime;
    [146.8, 220, 293.7].forEach((f, i) => {
      tone(f, 1.8, "sawtooth", 0.13 / (i + 1), f * 1.02, 0);
    });
    tone(73.4, 1.6, "triangle", 0.15, 73.4, 0.02);
    noise(1.2, 0.12, "bandpass", 950, 450, 2);
  },

  /** 4. chariot_roll: Gemerincing derap roda besi kereta perang bergigi saat Cyrus meluncur menerjang arena */
  chariot_roll: () => {
    // Serangkaian gerigi roda berputar cepat + derap gemuruh tanah
    for (let i = 0; i < 6; i++) {
      tone(850 + Math.random() * 400, 0.06, "square", 0.035, 400, i * 0.04);
      noise(0.08, 0.12, "bandpass", 1600, 700, 4, i * 0.04);
    }
    tone(65, 0.45, "triangle", 0.22, 38);
    noise(0.42, 0.22, "lowpass", 420, 90, 1.5);
  },

  /** 5. wind_slash: Desis tebasan angin tajam terkompresi untuk Invisible Air & Excalibur Proto milik Arthur */
  wind_slash: () => {
    noise(0.24, 0.28, "bandpass", 1800, 4800, 2);
    noise(0.12, 0.18, "highpass", 4500, 8500);
    tone(580, 0.18, "sine", 0.12, 1400);
    tone(1160, 0.14, "triangle", 0.06, 2600);
  },

  // ---------------------------------------------------------------- REGION BARU: NUSANTARA & JEPANG
  /** 6. gamelan_gong: gong ageng Jawa — dengung rendah panjang berdenyut (ombak) + bonang kecil di atas */
  gamelan_gong: () => {
    tone(82, 3.2, "sine", 0.22, 81); tone(84.5, 3.2, "sine", 0.14, 83.5);
    tone(164, 2.2, "sine", 0.06, 163); tone(247, 1.4, "triangle", 0.035, 246);
    [659, 784].forEach((f, i) => tone(f, 0.5, "triangle", 0.035, f, 0.05 + i * 0.12));
    noise(0.12, 0.12, "lowpass", 700, 200, 1);
  },
  /** 7. keris_slash: desis keris berluk — dua nada logam berombak + desau pendek */
  keris_slash: () => {
    tone(1500, 0.25, "triangle", 0.09, 2300); tone(1720, 0.2, "sine", 0.06, 2600, 0.03);
    noise(0.2, 0.18, "bandpass", 2600, 5200, 3);
  },
  /** 8. stone_fall: batu candi jatuh menghantam tanah */
  stone_fall: () => { tone(55, 0.7, "sine", 0.35, 30); noise(0.5, 0.28, "lowpass", 600, 80, 1); noise(0.15, 0.12, "bandpass", 1200, 300, 2, 0.05); },
  /** 9. teppo: letusan senapan matchlock Tanegashima — dentum pendek + asap mendesis */
  teppo: () => { noise(0.09, 0.4, "highpass", 900, 300, 1); tone(140, 0.22, "square", 0.12, 50); noise(0.5, 0.08, "bandpass", 700, 300, 2, 0.06); },
  /** 10. katana: tebasan katana — desing tipis bersih bernada tinggi */
  katana: () => { noise(0.18, 0.22, "highpass", 3800, 9000, 1); tone(3200, 0.16, "sine", 0.06, 4200); tone(1600, 0.1, "triangle", 0.04, 2400); },
  /** 11. taiko: dentum taiko perang */
  taiko: () => { tone(70, 0.6, "sine", 0.4, 42); noise(0.12, 0.2, "lowpass", 400, 120, 1); tone(140, 0.2, "triangle", 0.08, 90); },
};

export function play(name: string) {
  if (!ctx || ctx.state !== "running") return;
  const now = ctx.currentTime;
  if (now - (last[name] ?? -1) < 0.06) return;
  // REVISI v8: maksimal 6 SFX baru per frame audio & batas suara aktif → audio thread tidak kewalahan
  if (now !== sfxFrameT) { sfxFrameT = now; sfxFrame = 0; }
  if (sfxFrame >= 6 || liveVoices >= MAX_VOICES) return;
  sfxFrame++;
  last[name] = now;
  liveVoices++;
  setTimeout(() => { liveVoices = Math.max(0, liveVoices - 1); }, (SOUND_LEN[name] ?? 0.45) * 1000);
  SOUNDS[name]?.();
}

// ---------------------------------------------------------------- MUSIK LOBBY (prosedural, 0 KB)
const LOBBY_BAR = 3.2;
const LOBBY_CHORDS: number[][] = [
  [48, 55, 59, 64, 67], // Cmaj7
  [41, 53, 57, 60, 64], // Fmaj7
  [45, 52, 55, 60, 64], // Am7
  [43, 50, 55, 59, 62], // G
];
const LOBBY_ARP = [0, 2, 3, 4, 3, 2, 1, 2];
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
let lobbyBus: GainNode | null = null;
let lobbyFilter: BiquadFilterNode | null = null;
let lobbyTimer: ReturnType<typeof setInterval> | null = null;
let lobbyNext = 0;
let lobbyBarIdx = 0;
let lobbyOn = false;

function lobbyVoice(freq: number, type: OscillatorType, t: number, dur: number, vol: number, attack: number, release: number, detune = 0) {
  if (!ctx || !lobbyFilter) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (detune) o.detune.setValueAtTime(detune, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.setValueAtTime(vol, t + Math.max(attack, dur - release));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(lobbyFilter);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function lobbyScheduleBar(t: number, idx: number) {
  const chord = LOBBY_CHORDS[idx % LOBBY_CHORDS.length]!;
  const padDur = LOBBY_BAR + 1.4;
  chord.forEach((n, i) => {
    const f = midi(n);
    const v = i === 0 ? 0.05 : 0.032;
    lobbyVoice(f, "sine", t, padDur, v, 1.1, 1.3);
    lobbyVoice(f, "triangle", t, padDur, v * 0.45, 1.3, 1.3, i % 2 ? 6 : -6);
  });
  lobbyVoice(midi(chord[0]! - 12), "sine", t, LOBBY_BAR, 0.05, 0.25, 1.0);
  const step = LOBBY_BAR / LOBBY_ARP.length;
  LOBBY_ARP.forEach((k, j) => {
    const n = chord[Math.min(chord.length - 1, k + 1)]! + 12;
    const tt = t + j * step + (j % 2 ? 0.012 : 0);
    lobbyVoice(midi(n), "triangle", tt, 0.9, j === 0 ? 0.05 : 0.034, 0.006, 0.8);
    lobbyVoice(midi(n) * 2, "sine", tt, 0.5, 0.008, 0.004, 0.45);
  });
  if (idx % 2 === 1) lobbyVoice(midi(chord[4]! + 24), "sine", t + LOBBY_BAR - step, 1.6, 0.012, 0.01, 1.5);
}

function lobbyTick() {
  if (!ctx || !lobbyOn) return;
  if (ctx.state !== "running") return;
  while (lobbyNext < ctx.currentTime + LOBBY_BAR) {
    if (lobbyNext < ctx.currentTime) lobbyNext = ctx.currentTime + 0.05;
    lobbyScheduleBar(lobbyNext, lobbyBarIdx++);
    lobbyNext += LOBBY_BAR;
  }
}

export function startLobbyMusic() {
  initAudio();
  if (!ctx || !master || !musicEnabled) return;
  if (ctx.state === "suspended") void ctx.resume();
  if (lobbyOn && lobbyBus) {
    lobbyBus.gain.cancelScheduledValues(ctx.currentTime);
    lobbyBus.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
    return;
  }
  lobbyOn = true;
  lobbyFilter = ctx.createBiquadFilter();
  lobbyFilter.type = "lowpass";
  lobbyFilter.frequency.value = 1500;
  lobbyFilter.Q.value = 0.4;
  lobbyBus = ctx.createGain();
  lobbyBus.gain.setValueAtTime(0.0001, ctx.currentTime);
  lobbyBus.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.0);
  lobbyFilter.connect(lobbyBus).connect(master);
  lobbyBarIdx = 0;
  lobbyNext = ctx.currentTime + 0.1;
  lobbyTick();
  lobbyTimer = setInterval(lobbyTick, 250);
}

export function stopLobbyMusic(fade = 0.8) {
  if (!lobbyOn) return;
  lobbyOn = false;
  if (lobbyTimer) { clearInterval(lobbyTimer); lobbyTimer = null; }
  const bus = lobbyBus, filt = lobbyFilter;
  lobbyBus = null; lobbyFilter = null;
  if (!ctx || !bus) return;
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
  bus.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.05, fade));
  setTimeout(() => {
    try { bus.disconnect(); filt?.disconnect(); } catch { /* sudah terputus */ }
  }, Math.max(0.05, fade) * 1000 + 2500);
}

export function isLobbyMusicPlaying() {
  return lobbyOn && !!ctx && ctx.state === "running";
}

// ================================================================
// REVISI v7: MUSIK PROSEDURAL BERSTRUKTUR (0 KB)
// 5 tema chapter + 5 tema World Boss KHUSUS (melodi, akor, bass, ostinato & perkusi sendiri — bukan ambien + drum).
// Semua nada di rentang yang terdengar di speaker HP (bass ≥ ~80 Hz + harmonik), volume musik di bawah efek suara.
// ================================================================
/** REVISI v9: instrumen khas Nusantara (gamelan saron, bonang, suling) & Jepang (koto, shakuhachi). */
type Inst = "pad" | "choir" | "bell" | "pluck" | "oud" | "lead" | "erhu" | "brass" | "flute" | "gamelan" | "bonang" | "suling" | "koto" | "shaku";
interface Theme {
  bpm: number;
  /** Akor per birama: nada pertama = akar (dimainkan bass), sisanya untuk pad & ostinato. */
  chords: number[][];
  /** Bass 8 langkah: "0"-"3" = indeks nada akor, "." = diam. */
  bass: string;
  bassType: OscillatorType;
  bassVol: number;
  /** Melodi per birama: 8 token (nama nada, "." = tahan, "-" = diam). */
  melody: string[];
  lead: Inst;
  leadVol: number;
  /** Ostinato 8 langkah (indeks nada akor, "-" = diam), dimainkan 1 oktaf di atas nada akor. */
  arp?: string;
  arpInst?: Inst;
  arpVol?: number;
  pad: Inst;
  padVol: number;
  /** Perkusi 8 langkah: x = pukul, X = aksen, . = diam. d: D = doum, T = tek (darbuka). */
  drums: { k?: string; s?: string; h?: string; t?: string; d?: string; timp?: string };
  /** Isian perkusi di birama terakhir tiap 4 birama. */
  fill?: { k?: string; s?: string; t?: string; d?: string };
  /** Gong di awal birama tiap N birama. */
  gongEvery?: number;
}
const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteMidi(tok: string) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(tok);
  if (!m) return -1;
  return 12 * (Number(m[3]) + 1) + NOTE[m[1]!]! + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
}
/** Ubah satu birama melodi menjadi daftar [langkah, nada, panjang]. */
function parseBar(bar: string): [number, number, number][] {
  const toks = bar.trim().split(/\s+/);
  const out: [number, number, number][] = [];
  toks.forEach((tk, i) => {
    if (tk === ".") { if (out.length) out[out.length - 1]![2]++; return; }
    if (tk === "-") return;
    const n = noteMidi(tk);
    if (n >= 0) out.push([i, n, 1]);
  });
  return out;
}

// ---------------------------------------------------------------- tema chapter
const Dm = [50, 62, 65, 69], Bb = [46, 62, 65, 70], F_ = [53, 60, 65, 69], C_ = [48, 60, 64, 67], Gm = [43, 62, 67, 70], A_ = [45, 61, 64, 69];
const Em = [52, 64, 67, 71], Fm7 = [53, 65, 69, 72], Dmaj = [50, 62, 66, 69], Cmaj = [48, 64, 67, 72], Bmaj = [47, 63, 66, 71];
const Am = [45, 60, 64, 69], Fq = [41, 60, 65, 69], Gq = [43, 62, 67, 71], Emq = [40, 59, 64, 67], Eq = [40, 59, 64, 68];
const Dh = [50, 62, 66, 69], Ebh = [51, 63, 67, 70], Cmh = [48, 60, 63, 67], Bbh = [46, 62, 65, 70];
const Cmu = [48, 60, 63, 67], Abu = [44, 60, 63, 68], Ebu = [51, 63, 67, 70], Bbu = [46, 62, 65, 70], Fmu = [41, 60, 65, 68], Gu = [43, 62, 67, 71];
// REVISI v9: laras pelog (pendekatan E-F-G-B-C) untuk Nusantara & tangga nada "in" (D-Eb-G-A-Bb) untuk Jepang
const Np1 = [52, 64, 67, 71], Np2 = [48, 64, 67, 72], Np3 = [45, 60, 64, 69], Np4 = [53, 65, 69, 72];
const Jd = [50, 62, 65, 69], Jbb = [46, 62, 65, 70], Jg = [43, 62, 67, 70], Ja = [45, 60, 64, 69], Jeb = [51, 63, 67, 70];

const CHAPTER_THEMES: Theme[] = [
  // I · Hutan Salju Abadi — D minor tenang, lonceng kristal & petikan harpa
  {
    bpm: 80, chords: [Dm, Bb, F_, C_, Dm, Bb, Gm, A_], bass: "0...0...", bassType: "triangle", bassVol: 0.07,
    melody: ["A5 . . . F5 . D5 .", "F5 . . . D5 . Bb4 .", "C6 . A5 . F5 . . .", "E5 . . . G5 . . .",
             "D6 . . C6 A5 . . .", "Bb5 . . A5 F5 . . .", "A5 . G5 . F5 . E5 .", "E5 . . . - . . ."],
    lead: "bell", leadVol: 0.05, arp: "0-1-2-1-", arpInst: "pluck", arpVol: 0.025, pad: "pad", padVol: 0.018,
    drums: { h: "..x...x." },
  },
  // II · Kaldera Gunung Api — E frigia, genderang taiko & brass rendah
  {
    bpm: 96, chords: [Em, Fm7, Em, Dmaj, Cmaj, Dmaj, Bmaj, Bmaj], bass: "0..0.0..", bassType: "sawtooth", bassVol: 0.06,
    melody: ["E4 . . G4 F4 . E4 .", "F4 . A4 . G4 F4 E4 .", "B4 . . A4 G4 . F4 .", "E4 . . . D4 . F#4 .",
             "E5 . . D5 C5 . B4 .", "C5 . . B4 A4 . G4 .", "F#4 . G4 . A4 . B4 .", "B4 . . . - . . ."],
    lead: "brass", leadVol: 0.05, pad: "choir", padVol: 0.016,
    drums: { t: "X..x.x..", k: "x...x...", h: "x.x.x.x." }, fill: { t: "X.x.xxxx" },
  },
  // III · Kekaisaran Qin — pentatonik, erhu & guzheng, gong perunggu
  {
    bpm: 88, chords: [Am, Fq, Gq, Emq, Am, Fq, Gq, Am], bass: "0...0.1.", bassType: "triangle", bassVol: 0.07,
    melody: ["E5 . . . D5 C5 A4 .", "C5 . . D5 . . . .", "D5 . E5 . G5 . E5 D5", "E5 . . . . . - .",
             "A5 . G5 . E5 . D5 .", "C5 . D5 . E5 . . .", "G4 . A4 . C5 . D5 C5", "A4 . . . . . - ."],
    lead: "erhu", leadVol: 0.05, arp: "0-2-1-3-", arpInst: "pluck", arpVol: 0.03, pad: "pad", padVol: 0.014,
    drums: { t: "X.......", h: "..x...x." }, gongEvery: 4,
  },
  // IV · Kekaisaran Persia — skala hijaz, seruling ney, oud & darbuka
  {
    bpm: 100, chords: [Dh, Ebh, Dh, Cmh, Dh, Ebh, Cmh, Dh], bass: "0..0..0.", bassType: "triangle", bassVol: 0.07,
    melody: ["D5 . Eb5 . F#5 . G5 .", "A5 . . G5 F#5 . Eb5 .", "D5 . . C5 Bb4 . A4 .", "D5 . . . - . . .",
             "A5 . Bb5 . A5 G5 F#5 .", "G5 . F#5 . Eb5 . D5 .", "C5 . Bb4 . A4 . Bb4 .", "A4 . . . - . . ."],
    lead: "flute", leadVol: 0.05, arp: "0-1-2-1-", arpInst: "oud", arpVol: 0.035, pad: "pad", padVol: 0.012,
    drums: { d: "D..T.TD." }, fill: { d: "D.TTD.TT" },
  },
  // V · Malam Uruk — kord sakral C minor, korus & lonceng
  {
    bpm: 72, chords: [Cmu, Abu, Ebu, Bbu, Cmu, Fmu, Abu, Gu], bass: "0.......", bassType: "triangle", bassVol: 0.07,
    melody: ["G5 . . . . . Eb5 .", "C5 . . . . . . .", "Bb4 . . . Eb5 . . .", "D5 . . . . . - .",
             "G5 . . . Ab5 . G5 .", "F5 . . . C5 . . .", "Eb5 . . . C5 . Ab4 .", "B4 . . . D5 . . ."],
    lead: "flute", leadVol: 0.045, arp: "0---2---", arpInst: "bell", arpVol: 0.03, pad: "choir", padVol: 0.02,
    drums: { timp: "x......." },
  },
  // VI · Nusantara (Lantai 21-30) — laras pelog: suling bambu, saron & bonang bersahutan (kotekan), kendang & gong ageng
  {
    bpm: 84, chords: [Np1, Np2, Np3, Np1, Np4, Np2, Np3, Np1], bass: "0...0.1.", bassType: "triangle", bassVol: 0.065,
    melody: ["E5 . G5 . F5 E5 . .", "C5 . B4 . G4 . . .", "E5 F5 G5 . B5 . G5 .", "F5 . E5 . - . . .",
             "B5 . C6 . B5 G5 . .", "F5 . G5 . E5 . . .", "C5 . E5 . F5 . G5 F5", "E5 . . . - . . ."],
    lead: "suling", leadVol: 0.05, arp: "01210121", arpInst: "bonang", arpVol: 0.028, pad: "pad", padVol: 0.011,
    drums: { d: "D..TD.T." }, fill: { d: "D.TTD.TT" }, gongEvery: 4,
  },
  // VII · Jepang (Lantai 31-40) — REVISI: KOTO memimpin melodi (tangga nada "in", nuansa Sakura Sakura) dengan petikan
  //  koto lembut sebagai iringan, sentuhan shakuhachi tipis di pad, taiko pelan di pesisir sakura
  {
    bpm: 70, chords: [Jd, Jbb, Jg, Ja, Jd, Jeb, Jg, Jd], bass: "0...0...", bassType: "triangle", bassVol: 0.055,
    melody: ["A4 . A4 . Bb4 . . .", "A4 . A4 . Bb4 . . .", "A4 Bb4 D5 Bb4 A4 . G4 .", "D4 . Eb4 . D4 . . .",
             "D5 . Eb5 . G5 . A5 .", "Bb5 A5 G5 . Eb5 . D5 .", "Bb4 . A4 . G4 A4 Bb4 .", "D5 . . . - . . ."],
    lead: "koto", leadVol: 0.075, arp: "0-2-1-3-", arpInst: "koto", arpVol: 0.026, pad: "pad", padVol: 0.011,
    drums: { t: "X.......", h: "....x..." },
  },
];

// ---------------------------------------------------------------- tema World Boss (masing-masing punya identitas)
const BOSS_THEMES: Theme[] = [
  // Lantai 10 · Cerberus Glasial — D minor mencekam, ostinato lonceng es & korus
  {
    bpm: 126, chords: [Dm, Bb, Gm, A_, Dm, Bb, Gm, A_], bass: "00.00.0.", bassType: "sawtooth", bassVol: 0.06,
    melody: ["D5 . . . A4 . D5 E5", "F5 . . . E5 . D5 .", "G5 . . . F5 . E5 D5", "C#5 . . . E5 . A4 .",
             "A5 . . . G5 . F5 E5", "F5 . . . D5 . Bb4 .", "G5 . F5 . E5 . D5 .", "E5 . . . C#5 . . ."],
    lead: "brass", leadVol: 0.055, arp: "01213121", arpInst: "bell", arpVol: 0.022, pad: "choir", padVol: 0.02,
    drums: { k: "x..x..x.", s: "....x...", h: "x.x.x.x." }, fill: { s: "....x.xx", t: "..x.x.xx" },
  },
  // Lantai 20 · Agni Penjaga Kaldera — E frigia, taiko perang & riff brass berat
  {
    bpm: 132, chords: [Em, Fm7, Em, Dmaj, Cmaj, Dmaj, Bmaj, Bmaj], bass: "0.00.00.", bassType: "sawtooth", bassVol: 0.065,
    melody: ["E4 . E4 F4 G4 . F4 E4", "F4 . . . A4 . G4 F4", "E4 . B4 . A4 G4 F4 E4", "D4 . . . F#4 . A4 .",
             "C5 . . B4 A4 . G4 .", "A4 . . G4 F#4 . D4 .", "B4 . . . D#5 . F#5 .", "B4 . . . - . . ."],
    lead: "brass", leadVol: 0.06, pad: "choir", padVol: 0.02,
    drums: { t: "X.x.X.x.", k: "x...x..x", s: "....x...", h: ".x.x.x.x" }, fill: { t: "X.xxX.xx", s: "....x.xx" },
  },
  // Lantai 50 · Qin Shi Huang — pentatonik kekaisaran, erhu, guzheng & gong
  {
    bpm: 128, chords: [Am, Fq, Gq, Emq, Am, Fq, Gq, Eq], bass: "0..0..0.", bassType: "sawtooth", bassVol: 0.06,
    melody: ["A4 . C5 . D5 . E5 .", "G5 . . E5 D5 . C5 .", "D5 . E5 . G5 . A5 .", "E5 . . . . . - .",
             "A5 . G5 . E5 . D5 .", "C5 . D5 . E5 . G5 E5", "D5 . C5 . A4 . G4 .", "G#4 . . . B4 . E5 ."],
    lead: "erhu", leadVol: 0.055, arp: "02130213", arpInst: "pluck", arpVol: 0.026, pad: "pad", padVol: 0.016,
    drums: { t: "X..x..x.", k: "x.......", s: "....X...", h: "x.x.x.x." }, fill: { t: "X.x.xxxx" }, gongEvery: 4,
  },
  // Lantai 60 · Cyrus the Great — hijaz megah, brass kerajaan, oud & darbuka cepat
  {
    bpm: 136, chords: [Dh, Ebh, Dh, Cmh, Bbh, Cmh, Ebh, Dh], bass: "0..0.0..", bassType: "sawtooth", bassVol: 0.06,
    melody: ["D5 . Eb5 F#5 G5 . A5 .", "Bb5 . A5 . G5 . F#5 .", "G5 . F#5 . Eb5 . D5 .", "C5 . Eb5 . D5 . . .",
             "A5 . Bb5 . A5 . G5 .", "F5 . Eb5 . D5 . C5 .", "Eb5 . D5 . C5 . Bb4 .", "A4 . . . D5 . . ."],
    lead: "brass", leadVol: 0.055, arp: "0-1-2-1-", arpInst: "oud", arpVol: 0.03, pad: "pad", padVol: 0.014,
    drums: { d: "D.TTD.T.", k: "x...x...", s: "....x..." }, fill: { d: "D.TTDTTT", t: "....x.xx" },
  },
  // Lantai 61 · Gilgamesh — fanfare C minor, korus agung, timpani & lonceng emas
  {
    bpm: 140, chords: [Cmu, Abu, Ebu, Bbu, Fmu, Abu, Gu, Gu], bass: "0.00.0.0", bassType: "sawtooth", bassVol: 0.06,
    melody: ["C5 . . G4 C5 . Eb5 .", "Eb5 . . D5 C5 . Ab4 .", "G4 . Bb4 . Eb5 . G5 .", "F5 . . . D5 . Bb4 .",
             "C5 . . Eb5 F5 . Ab5 .", "G5 . F5 . Eb5 . C5 .", "D5 . . . G4 . B4 .", "D5 . . . G5 . . ."],
    lead: "brass", leadVol: 0.06, arp: "02123212", arpInst: "bell", arpVol: 0.02, pad: "choir", padVol: 0.022,
    drums: { timp: "X...x...", k: "x..x..x.", s: "....x...", h: "xxxxxxxx" }, fill: { s: "..x.xxxx", t: "x.x.x.xx" }, gongEvery: 8,
  },
  // Lantai 30 · Gajah Mada — gamelan perang: saron memimpin, bonang kotekan cepat, kendang & taiko, gong tiap 2 birama
  {
    bpm: 130, chords: [Np1, Np4, Np2, Np1, Np3, Np4, Np2, Np1], bass: "0.00.0.0", bassType: "sawtooth", bassVol: 0.058,
    melody: ["E5 . E5 F5 G5 . B5 .", "C6 . B5 . G5 . F5 .", "E5 . G5 . F5 . E5 C5", "B4 . . . E5 . . .",
             "G5 . F5 . E5 . C5 .", "F5 . E5 . C5 . B4 .", "C5 . E5 . F5 . G5 .", "E5 . . . - . . ."],
    lead: "gamelan", leadVol: 0.06, arp: "01213121", arpInst: "bonang", arpVol: 0.03, pad: "choir", padVol: 0.014,
    drums: { t: "X..x.x..", d: "D.TTD.T.", k: "x...x..." }, fill: { d: "D.TTDTTT", t: "X.x.xxxx" }, gongEvery: 2,
  },
  // Lantai 40 · Oda Nobunaga — REVISI: koto berlari cepat memimpin (megah & indah, bukan sekadar seram), dibalas
  //  shakuhachi, di atas taiko perang
  {
    bpm: 132, chords: [Jd, Jbb, Jg, Ja, Jd, Jeb, Jg, Jd], bass: "0..0.0..", bassType: "triangle", bassVol: 0.06,
    melody: ["D5 Eb5 G5 A5 Bb5 . A5 G5", "A5 . G5 Eb5 D5 . . .", "Bb4 D5 Eb5 G5 A5 . G5 .", "D5 . . . A4 . D5 .",
             "D6 . Bb5 A5 G5 . A5 .", "Eb5 . G5 . D5 Eb5 D5 .", "Bb4 . D5 . Eb5 G5 A5 .", "D5 . . . - . . ."],
    lead: "koto", leadVol: 0.08, arp: "01230123", arpInst: "koto", arpVol: 0.024, pad: "choir", padVol: 0.012,
    drums: { t: "X.xX.x.x", k: "x...x..." }, fill: { t: "XxXxX.xx" },
  },
];

// ---------------------------------------------------------------- instrumen
function env(g: GainNode, t: number, vol: number, a: number, hold: number, r: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  if (hold > a) g.gain.setValueAtTime(vol, t + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(hold, a) + r);
}
function osc(bus: AudioNode, type: OscillatorType, f: number, t: number, end: number, detune = 0) {
  const o = ctx!.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  o.connect(bus); o.start(t); o.stop(end + 0.05);
  return o;
}
function vibrato(o: OscillatorNode, t: number, end: number, rate: number, cents: number, delay: number) {
  const l = ctx!.createOscillator(), lg = ctx!.createGain();
  l.frequency.value = rate; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(cents, t + delay);
  l.connect(lg).connect(o.detune); l.start(t); l.stop(end + 0.05);
}
function playInst(bus: AudioNode, inst: Inst, n: number, t: number, dur: number, vol: number) {
  if (!ctx) return;
  const f = midi(n), g = ctx.createGain();
  if (inst === "bell") {
    env(g, t, vol, 0.005, 0.01, 1.6); g.connect(bus);
    osc(g, "sine", f, t, t + 1.7);
    const g2 = ctx.createGain(); env(g2, t, vol * 0.35, 0.005, 0.01, 0.7); g2.connect(bus); osc(g2, "sine", f * 2.76, t, t + 0.8);
  } else if (inst === "pluck" || inst === "oud") {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
    fl.frequency.setValueAtTime(inst === "oud" ? 2600 : 3800, t); fl.frequency.exponentialRampToValueAtTime(inst === "oud" ? 500 : 700, t + 0.35);
    env(g, t, vol, 0.004, 0.01, inst === "oud" ? 0.45 : 0.7); fl.connect(g).connect(bus);
    const o = osc(fl, inst === "oud" ? "sawtooth" : "triangle", f, t, t + 0.8);
    if (inst === "oud") { o.frequency.setValueAtTime(f * 0.985, t); o.frequency.linearRampToValueAtTime(f, t + 0.03); }
  } else if (inst === "pad" || inst === "choir") {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = inst === "choir" ? 1100 : 1500; fl.Q.value = 0.7;
    env(g, t, vol, Math.min(0.4, dur * 0.3), dur * 0.85, 0.5); fl.connect(g).connect(bus);
    // REVISI v8: 2 osilator saja (dulu 3 + LFO per suara) — suara tetap tebal, beban audio jauh lebih ringan
    for (const dt of inst === "choir" ? [-8, 8] : [-6, 6]) osc(fl, inst === "choir" ? "triangle" : "sawtooth", f, t, t + dur + 0.6, dt);
  } else if (inst === "erhu") {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 1900; fl.Q.value = 1.5;
    env(g, t, vol, 0.07, dur * 0.9, 0.18); fl.connect(g).connect(bus);
    const o = osc(fl, "sawtooth", f, t, t + dur + 0.2);
    o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    vibrato(o, t, t + dur + 0.2, 6, 14, Math.min(0.3, dur * 0.5));
  } else if (inst === "brass") {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
    fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(2400, t + 0.06); fl.frequency.exponentialRampToValueAtTime(1300, t + 0.3);
    env(g, t, vol, 0.035, dur * 0.9, 0.15); fl.connect(g).connect(bus);
    // REVISI v8: 3 osilator (dulu 4 + LFO) dengan vibrato hanya pada not panjang
    const o1 = osc(fl, "sawtooth", f, t, t + dur + 0.2, -5); osc(fl, "sawtooth", f, t, t + dur + 0.2, 5);
    osc(fl, "square", f / 2, t, t + dur + 0.2);
    if (dur > 0.45) vibrato(o1, t, t + dur + 0.2, 5, 8, 0.3);
  } else if (inst === "flute") {
    env(g, t, vol, 0.06, dur * 0.9, 0.2); g.connect(bus);
    const o = osc(g, "sine", f, t, t + dur + 0.25); if (dur > 0.45) vibrato(o, t, t + dur + 0.25, 5.2, 12, 0.25);
    const g2 = ctx.createGain(); g2.gain.value = 0.25; g2.connect(g); osc(g2, "triangle", f * 2, t, t + dur + 0.25);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * 2; bp.Q.value = 3;
      const ng = ctx.createGain(); env(ng, t, vol * 0.25, 0.04, 0.08, 0.15);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + 0.35);
    }
  } else if (inst === "gamelan") {
    // Saron/gender: bilah perunggu — nada dasar + dua parsial inharmonik + "ombak" (dua nada sedikit beda → berdenyut)
    env(g, t, vol, 0.004, 0.01, 1.1); g.connect(bus);
    osc(g, "sine", f, t, t + 1.2); osc(g, "sine", f * 1.0045, t, t + 1.2);
    const g2 = ctx.createGain(); env(g2, t, vol * 0.28, 0.003, 0.01, 0.35); g2.connect(bus); osc(g2, "sine", f * 2.76, t, t + 0.4);
  } else if (inst === "bonang") {
    // Bonang: gong pencon kecil, dengung lebih pendek & bulat
    env(g, t, vol, 0.004, 0.01, 0.65); g.connect(bus);
    osc(g, "sine", f, t, t + 0.7);
    const g2 = ctx.createGain(); env(g2, t, vol * 0.22, 0.003, 0.01, 0.25); g2.connect(bus); osc(g2, "triangle", f * 2.01, t, t + 0.3);
  } else if (inst === "suling" || inst === "shaku") {
    // Suling bambu (Nusantara) / shakuhachi (Jepang): nada "menyendok" naik di awal + desah napas; shakuhachi lebih berat & bernapas
    const shaku = inst === "shaku";
    env(g, t, vol, shaku ? 0.09 : 0.05, dur * 0.9, shaku ? 0.28 : 0.2); g.connect(bus);
    const o = osc(g, "sine", f, t, t + dur + 0.3);
    o.frequency.setValueAtTime(f * (shaku ? 0.94 : 0.97), t); o.frequency.exponentialRampToValueAtTime(f, t + (shaku ? 0.14 : 0.07));
    if (dur > 0.4) vibrato(o, t, t + dur + 0.3, shaku ? 4.6 : 5.6, shaku ? 18 : 10, shaku ? 0.35 : 0.22);
    const g2 = ctx.createGain(); g2.gain.value = shaku ? 0.18 : 0.3; g2.connect(g); osc(g2, "triangle", f * 2, t, t + dur + 0.3);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * (shaku ? 1.5 : 2.2); bp.Q.value = shaku ? 1.6 : 3;
      const ng = ctx.createGain(); env(ng, t, vol * (shaku ? 0.45 : 0.22), 0.05, shaku ? 0.18 : 0.08, 0.2);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + (shaku ? 0.5 : 0.35));
    }
  } else if (inst === "koto") {
    // REVISI: koto (kecapi Jepang) lebih INDAH — senar sutra dipetik kuku (tsume): transien petikan, harmonik berlapis yang
    //  meredup tidak serempak (harmonik atas lebih cepat), resonansi badan kayu kiri, gema panjang, dan tekukan nada
    //  oshide yang lembut pada nada panjang (ciri khas permainan koto).
    const sus = Math.min(2.4, 1.2 + dur * 0.7);
    const body = ctx.createBiquadFilter(); body.type = "peaking"; body.frequency.value = 380; body.Q.value = 1.1; body.gain.value = 5;
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
    fl.frequency.setValueAtTime(7000, t); fl.frequency.exponentialRampToValueAtTime(1500, t + sus * 0.55);
    env(g, t, vol * 1.15, 0.002, 0.01, sus); fl.connect(body).connect(g).connect(bus);
    const parts: [number, number, OscillatorType][] = [[1, 1, "triangle"], [2, 0.42, "sine"], [3, 0.24, "sine"], [4.01, 0.12, "sine"], [5.03, 0.07, "sine"]];
    for (const [h, a2, type] of parts) {
      const hg = ctx.createGain(); hg.gain.setValueAtTime(a2, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + sus / (0.6 + h * 0.6)); hg.connect(fl);
      const o = osc(hg, type, f * h, t, t + sus, h === 1 ? 0 : 3);
      if (dur > 0.45) { o.frequency.setValueAtTime(f * h, t + 0.22); o.frequency.linearRampToValueAtTime(f * h * 1.028, t + 0.42); o.frequency.linearRampToValueAtTime(f * h, t + 0.7); }
    }
    if (noiseBuf) {
      const s2 = ctx.createBufferSource(); s2.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(9000, f * 4); bp.Q.value = 2.5;
      const ng = ctx.createGain(); env(ng, t, vol * 0.5, 0.001, 0.005, 0.04);
      s2.connect(bp).connect(ng).connect(bus); s2.start(t, Math.random() * 0.5); s2.stop(t + 0.08);
    }
  } else {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 2200;
    env(g, t, vol, 0.02, dur * 0.9, 0.15); fl.connect(g).connect(bus);
    vibrato(osc(fl, "square", f, t, t + dur + 0.2), t, t + dur + 0.2, 5, 10, 0.2);
  }
}
function playBass(bus: AudioNode, type: OscillatorType, n: number, t: number, dur: number, vol: number) {
  if (!ctx) return;
  const f = midi(n), g = ctx.createGain(), fl = ctx.createBiquadFilter();
  fl.type = "lowpass"; fl.frequency.setValueAtTime(type === "sawtooth" ? 1400 : 2000, t); fl.frequency.exponentialRampToValueAtTime(380, t + dur);
  env(g, t, vol, 0.008, dur * 0.7, 0.1); fl.connect(g).connect(bus);
  osc(fl, type, f, t, t + dur + 0.15);
}
function noiseHit(bus: AudioNode, t: number, type: BiquadFilterType, f: number, q: number, vol: number, dur: number, f2 = f) {
  if (!ctx || !noiseBuf) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2 !== f) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  // REVISI v9: serangan 3 ms untuk perkusi noise (anti klik)
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.003, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function thump(bus: AudioNode, t: number, f0: number, f1: number, vol: number, dur: number, type: OscillatorType = "sine") {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  env(g, t, vol, 0.004, 0.01, dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function drum(bus: AudioNode, kind: string, t: number, acc: boolean) {
  const a = acc ? 1.35 : 1;
  if (kind === "k") { thump(bus, t, 130, 48, 0.26 * a, 0.3); noiseHit(bus, t, "highpass", 2500, 0.7, 0.05 * a, 0.02); }
  else if (kind === "s") { noiseHit(bus, t, "bandpass", 1900, 1.2, 0.13 * a, 0.17); thump(bus, t, 230, 160, 0.06 * a, 0.1, "triangle"); }
  else if (kind === "h") noiseHit(bus, t, "highpass", 7000, 0.8, 0.025 * a, 0.045);
  else if (kind === "t") { thump(bus, t, 105, 55, 0.24 * a, 0.45); thump(bus, t, 190, 120, 0.07 * a, 0.25, "triangle"); noiseHit(bus, t, "lowpass", 900, 0.8, 0.09 * a, 0.12, 200); }
  else if (kind === "D") { thump(bus, t, 150, 85, 0.18 * a, 0.3); thump(bus, t, 300, 170, 0.04 * a, 0.12, "triangle"); }
  else if (kind === "T") noiseHit(bus, t, "bandpass", 3600, 2.5, 0.08 * a, 0.05);
  else if (kind === "timp") { thump(bus, t, 98, 92, 0.2 * a, 0.9); thump(bus, t, 196, 186, 0.05 * a, 0.6, "triangle"); noiseHit(bus, t, "lowpass", 600, 0.7, 0.05 * a, 0.08); }
  else if (kind === "gong" && ctx) {
    for (const [fr, v] of [[110, 0.07], [163, 0.05], [231, 0.035], [347, 0.02]] as const) {
      const g = ctx.createGain(); env(g, t, v, 0.01, 0.05, 3.2); g.connect(bus);
      osc(g, "sine", fr, t, t + 3.3);
    }
    noiseHit(bus, t, "bandpass", 1200, 0.8, 0.05, 0.5, 400);
  }
}

// ---------------------------------------------------------------- sequencer
let musicBus: GainNode | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicTheme: Theme | null = null;
let musicKey = "";
let musicNext = 0;
let musicStep = 0;
let melodyCache: [number, number, number][][] = [];

function fadeOutBus(bus: GainNode, fade: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
  bus.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.05, fade));
  setTimeout(() => { try { bus.disconnect(); } catch {} }, Math.max(0.05, fade) * 1000 + 500);
}
let musicSrc: AudioBufferSourceNode | null = null;
function stopMusic(fade = 1) {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (musicBus) fadeOutBus(musicBus, fade);
  if (musicSrc && ctx) { try { musicSrc.stop(ctx.currentTime + Math.max(0.05, fade) + 0.1); } catch {} }
  musicSrc = null;
  musicBus = null; musicTheme = null; musicKey = "";
}

// ---------------------------------------------------------------- REVISI v10 ANTI KRESEK: musik di-render sekali → diputar sebagai loop
// Dulu setiap not musik dibuat langsung (puluhan osilator + filter per detik) di tengah game HD yang berat, sehingga
// thread audio kekurangan waktu → "kresek"/patah. Sekarang tiap lagu di-render SEKALI di latar (OfflineAudioContext,
// tidak memblok game) dengan synth & aransemen yang SAMA persis, lalu diputar sebagai satu buffer loop → beban audio ~nol.
// Selama proses render (sekitar 1 detik), sequencer langsung tetap memutar lagu; lalu diganti mulus ke buffer
// tepat di ketukan yang sama.
const TAIL = 3.5;                      // ekor gema/gong yang dilipat ke awal loop agar sambungan loop mulus
const MAX_CACHE = 4;
const renderCache = new Map<string, { buf: AudioBuffer; steps: number }>();
const rendering = new Map<string, Promise<{ buf: AudioBuffer; steps: number } | null>>();
function gcd(a: number, b: number): number { return b ? gcd(b, a % b) : a; }
function lcm(a: number, b: number) { return (a * b) / gcd(a, b); }
function renderTheme(th: Theme, key: string): Promise<{ buf: AudioBuffer; steps: number } | null> {
  const hit = renderCache.get(key); if (hit) return Promise.resolve(hit);
  const busy = rendering.get(key); if (busy) return busy;
  const W = window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
  const Off = W.OfflineAudioContext ?? W.webkitOfflineAudioContext;
  if (!ctx || !Off) return Promise.resolve(null);
  const live = ctx, sr = live.sampleRate, sd = 60 / th.bpm / 2, bars = th.chords.length;
  let loopBars = lcm(bars, 4); if (th.gongEvery) loopBars = lcm(loopBars, th.gongEvery);
  if (loopBars * 8 * sd > 48) loopBars = bars;              // batas memori: maks ~48 dtk per lagu
  const steps = loopBars * 8, len = steps * sd, loopN = Math.round(len * sr);
  let off: OfflineAudioContext;
  try { off = new Off(2, loopN + Math.ceil(TAIL * sr), sr); } catch { return Promise.resolve(null); }
  const prevCtx = ctx, prevCache = melodyCache;
  try {
    ctx = off as unknown as AudioContext; melodyCache = th.melody.map(parseBar);
    const bus = off.createGain(); bus.gain.value = 1; bus.connect(off.destination);
    for (let s = 0; s < steps; s++) scheduleStep(th, bus, s * sd + 0.001, s);
  } catch { ctx = prevCtx; melodyCache = prevCache; return Promise.resolve(null); }
  finally { ctx = prevCtx; melodyCache = prevCache; }
  const p = off.startRendering().then((full) => {
    if (!ctx) return null;
    const out = ctx.createBuffer(2, loopN, sr);
    for (let ch = 0; ch < 2; ch++) {
      const src = full.getChannelData(Math.min(ch, full.numberOfChannels - 1)), dst = out.getChannelData(ch);
      dst.set(src.subarray(0, loopN));
      for (let i = loopN; i < src.length; i++) dst[(i - loopN) % loopN] = dst[(i - loopN) % loopN]! + src[i]!;
    }
    const v = { buf: out, steps };
    renderCache.set(key, v);
    while (renderCache.size > MAX_CACHE) { const k0 = renderCache.keys().next().value as string; if (k0 === key) break; renderCache.delete(k0); }
    return v;
  }).catch(() => null).finally(() => { rendering.delete(key); });
  rendering.set(key, p);
  return p;
}
/** Ganti sequencer langsung → loop buffer, tepat di langkah berikutnya yang belum dijadwalkan. */
function swapToBuffer(key: string, r: { buf: AudioBuffer; steps: number }) {
  if (!ctx || !musicBus || !musicTheme || musicKey !== key || musicSrc) return;
  const sd = 60 / musicTheme.bpm / 2;
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  const now = ctx.currentTime;
  if (musicNext < now + 0.05) { const skip = Math.ceil((now + 0.08 - musicNext) / sd); musicStep += skip; musicNext += skip * sd; }
  const src = ctx.createBufferSource(); src.buffer = r.buf; src.loop = true;
  src.connect(musicBus);
  src.start(musicNext, ((musicStep % r.steps) * sd) % r.buf.duration);
  musicSrc = src;
}
function scheduleStep(th: Theme, bus: GainNode, t: number, step: number) {
  const sd = 60 / th.bpm / 2;
  const bars = th.chords.length;
  const bar = Math.floor(step / 8) % bars, i = step % 8;
  const chord = th.chords[bar]!;
  const lastOf4 = bar % 4 === 3;
  if (i === 0) {
    for (let k = 1; k < chord.length; k++) playInst(bus, th.pad, chord[k]! - 12, t, sd * 8, th.padVol);
    if (th.gongEvery && bar % th.gongEvery === 0) drum(bus, "gong", t, false);
  }
  const bc = th.bass[i];
  if (bc && bc !== "." && bc !== "-") {
    const idx = Number(bc), n = idx === 0 ? chord[0]! : chord[Math.min(chord.length - 1, idx)]! - 12;
    playBass(bus, th.bassType, n, t, sd * 0.95, th.bassVol);
  }
  if (th.arp && th.arpInst) {
    const ac = th.arp[i];
    if (ac && ac !== "-" && ac !== ".") {
      const idx = 1 + (Number(ac) % (chord.length - 1));
      playInst(bus, th.arpInst, chord[idx]! + (th.arpInst === "bell" ? 12 : 0), t, sd, th.arpVol ?? 0.03);
    }
  }
  for (const [st, n, len] of melodyCache[bar] ?? []) if (st === i) playInst(bus, th.lead, n, t, sd * len, th.leadVol);
  const lanes: (keyof Theme["drums"])[] = ["k", "s", "h", "t", "d", "timp"];
  for (const ln of lanes) {
    const pat = (lastOf4 && th.fill && (th.fill as Record<string, string | undefined>)[ln]) || th.drums[ln];
    const c = pat?.[i];
    if (!c || c === ".") continue;
    if (ln === "d") drum(bus, c === "D" ? "D" : "T", t, false);
    else drum(bus, ln, t, c === "X");
  }
}
function startMusic(th: Theme, key: string) {
  if (!ctx || !master || !musicEnabled) return;
  if (musicKey === key && musicBus) return;
  stopMusic(1.2);
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 1.5);
  bus.connect(master);
  musicBus = bus; musicTheme = th; musicKey = key;
  melodyCache = th.melody.map(parseBar);
  musicNext = ctx.currentTime + 0.2; musicStep = 0;
  // REVISI v10: lagu yang sudah pernah di-render langsung diputar sebagai loop (tanpa sequencer sama sekali)
  const cached = renderCache.get(key);
  if (cached) { swapToBuffer(key, cached); return; }
  void renderTheme(th, key).then((r) => { if (r) swapToBuffer(key, r); });
  // REVISI v8 (anti patah-patah): lookahead 1.2 dtk & timer 100 ms → musik tetap mulus walau frame game tersendat.
  // Langkah yang sudah lewat (tab/HP sempat macet) DILEWATI, tidak dimainkan sekaligus (dulu jadi bunyi "kresek" menumpuk).
  musicTimer = setInterval(() => {
    if (!ctx || !musicBus || !musicTheme || ctx.state !== "running") return;
    const sd = 60 / musicTheme.bpm / 2;
    const now = ctx.currentTime;
    if (musicNext < now + 0.02) {
      const skip = Math.ceil((now + 0.05 - musicNext) / sd);
      musicStep += skip; musicNext += skip * sd;
    }
    let n = 0;
    while (musicNext < now + 1.2 && n < 16) {
      scheduleStep(musicTheme, musicBus, musicNext, musicStep);
      musicStep++; musicNext += sd; n++;
    }
  }, 100);
}

/** Indeks tema dari zona lantai (rules.mobZone): 0 Es, 1 Lava, 2 Tiongkok, 3 Persia, 4 Uruk, 5 Nusantara, 6 Jepang. */
function chapterIdx(wave: number) { const z = mobZone(wave); return z >= 0 && z < CHAPTER_THEMES.length ? z : 0; }

/**
 * Musik gameplay: tema chapter di lantai biasa, tema World Boss khusus saat World Boss hidup.
 * Aman dipanggil tiap frame (hanya ganti lagu saat kuncinya berubah).
 */
export function updateChapterBgm(wave: number, isBoss: boolean) {
  initAudio();
  if (!ctx || !master || !musicEnabled) return;
  if (ctx.state === "suspended") void ctx.resume();
  const ch = chapterIdx(wave);
  const key = isBoss ? `boss${ch}` : `ch${ch}`;
  if (key !== musicKey || !musicBus) startMusic(isBoss ? BOSS_THEMES[ch]! : CHAPTER_THEMES[ch]!, key);
}

/** Hentikan seluruh musik gameplay saat keluar ke lobby atau pause */
export function stopGameplayMusic(fade = 0.8) {
  if (musicBus || musicTimer) stopMusic(fade);
}