// Procedural Web Audio synthesizer: every sound is generated, no audio files.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** 0..1 dari slider Volume (Pengaturan). 0.8 ≈ volume lama (0.5). */
let masterVol = 0.8;
export function setMasterVolume(v: number) {
  masterVol = Math.min(1, Math.max(0, v));
  if (master && ctx) master.gain.setTargetAtTime(0.62 * masterVol, ctx.currentTime, 0.05);
}
let noiseBuf: AudioBuffer | null = null;
const last: Record<string, number> = {};

export function initAudio() {
  if (ctx) {
    void ctx.resume();
    return;
  }
  const AC = window.AudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.62 * masterVol;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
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
  g.gain.setValueAtTime(vol, t);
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
};

export function play(name: string) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (now - (last[name] ?? -1) < 0.06) return;
  last[name] = now;
  SOUNDS[name]?.();
}
// ---------------------------------------------------------------- MUSIK LOBBY (prosedural, 0 KB)
// Pad kord fantasi hangat (Cmaj7 → Fmaj7 → Am7 → G) + petikan arpeggio lembut ala kecapi.
// Oscillator sine & triangle melewati low-pass hangat; keluaran lewat `master`, jadi ikut volume pengaturan game.
const LOBBY_BAR = 3.2; // detik per akord
const LOBBY_CHORDS: number[][] = [
  [48, 55, 59, 64, 67], // Cmaj7  (C3 G3 B3 E4 G4)
  [41, 53, 57, 60, 64], // Fmaj7  (F2 F3 A3 C4 E4)
  [45, 52, 55, 60, 64], // Am7    (A2 E3 G3 C4 E4)
  [43, 50, 55, 59, 62], // G      (G2 D3 G3 B3 D4)
];
const LOBBY_ARP = [0, 2, 3, 4, 3, 2, 1, 2]; // urutan nada petikan dalam satu akord
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
let lobbyBus: GainNode | null = null;
let lobbyFilter: BiquadFilterNode | null = null;
let lobbyTimer: ReturnType<typeof setInterval> | null = null;
let lobbyNext = 0; // waktu AudioContext untuk bar berikutnya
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
  // PAD: tiap nada = sine + triangle sedikit didetune (hangat & lebar), attack & release panjang saling bertumpuk
  const padDur = LOBBY_BAR + 1.4;
  chord.forEach((n, i) => {
    const f = midi(n);
    const v = i === 0 ? 0.05 : 0.032;
    lobbyVoice(f, "sine", t, padDur, v, 1.1, 1.3);
    lobbyVoice(f, "triangle", t, padDur, v * 0.45, 1.3, 1.3, i % 2 ? 6 : -6);
  });
  // BASS lembut di awal bar
  lobbyVoice(midi(chord[0]! - 12), "sine", t, LOBBY_BAR, 0.05, 0.25, 1.0);
  // ARPEGGIO petikan kecapi: triangle, attack cepat, decay pendek, satu oktaf di atas pad
  const step = LOBBY_BAR / LOBBY_ARP.length;
  LOBBY_ARP.forEach((k, j) => {
    const n = chord[Math.min(chord.length - 1, k + 1)]! + 12;
    const tt = t + j * step + (j % 2 ? 0.012 : 0); // sedikit "humanize"
    lobbyVoice(midi(n), "triangle", tt, 0.9, j === 0 ? 0.05 : 0.034, 0.006, 0.8);
    lobbyVoice(midi(n) * 2, "sine", tt, 0.5, 0.008, 0.004, 0.45); // kilau harmonik petikan
  });
  // kilau lonceng halus di akhir tiap 2 bar
  if (idx % 2 === 1) lobbyVoice(midi(chord[4]! + 24), "sine", t + LOBBY_BAR - step, 1.6, 0.012, 0.01, 1.5);
}

function lobbyTick() {
  if (!ctx || !lobbyOn) return;
  // jadwalkan bar ke depan (lookahead ±1 bar) agar mulus walau tab sempat lambat
  while (lobbyNext < ctx.currentTime + LOBBY_BAR) {
    if (lobbyNext < ctx.currentTime) lobbyNext = ctx.currentTime + 0.05;
    lobbyScheduleBar(lobbyNext, lobbyBarIdx++);
    lobbyNext += LOBBY_BAR;
  }
}

/** Mulai musik lobby (idempoten). Bila AudioContext tertahan autoplay policy, panggil lagi saat klik/sentuhan pertama. */
export function startLobbyMusic() {
  initAudio();
  if (!ctx || !master) return;
  if (ctx.state === "suspended") void ctx.resume();
  if (lobbyOn && lobbyBus) {
    // sedang fade-out / sudah main → kembalikan ke volume penuh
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
  lobbyBus.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.0); // fade-in 2 detik
  lobbyFilter.connect(lobbyBus).connect(master);
  lobbyBarIdx = 0;
  lobbyNext = ctx.currentTime + 0.1;
  lobbyTick();
  lobbyTimer = setInterval(lobbyTick, 400);
}

/** Hentikan musik lobby dengan fade-out halus (default 0.8 detik) — dipakai saat masuk gameplay. */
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
  }, Math.max(0.05, fade) * 1000 + 2500); // tunggu nada pad yang sudah terjadwal selesai
}

/** True selama musik lobby aktif (tidak sedang/selesai fade-out). */
export function isLobbyMusicPlaying() {
  return lobbyOn && !!ctx && ctx.state === "running";
}