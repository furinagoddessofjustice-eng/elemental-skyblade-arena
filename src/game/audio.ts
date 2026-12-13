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
    if (ctx.state === "suspended") void ctx.resume();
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
};

export function play(name: string) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (now - (last[name] ?? -1) < 0.05) return;
  last[name] = now;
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
  while (lobbyNext < ctx.currentTime + LOBBY_BAR) {
    if (lobbyNext < ctx.currentTime) lobbyNext = ctx.currentTime + 0.05;
    lobbyScheduleBar(lobbyNext, lobbyBarIdx++);
    lobbyNext += LOBBY_BAR;
  }
}

export function startLobbyMusic() {
  initAudio();
  if (!ctx || !master) return;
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
  lobbyTimer = setInterval(lobbyTick, 400);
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
// SISTEM MUSIK LATAR & AMBIEN PROSEDURAL PER CHAPTER (0 KB)
// ================================================================
let currentChapterIdx = -1; // 0..4
let currentIsWorldBoss = false;
let ambientBus: GainNode | null = null;
let ambientTimer: ReturnType<typeof setInterval> | null = null;
let ambientWindSrc: AudioBufferSourceNode | null = null;
let ambientWindFilt: BiquadFilterNode | null = null;
let ambientWindLfo: OscillatorNode | null = null;
let ambientWindGain: GainNode | null = null;
let ambientNextBar = 0;
let ambientStepIdx = 0;

// Sub-bass magma rumble untuk Chapter II
let magmaOsc1: OscillatorNode | null = null;
let magmaOsc2: OscillatorNode | null = null;
let magmaGain: GainNode | null = null;

// Drum Tempur World Boss (135 BPM)
const BOSS_BPM = 135;
const BOSS_BEAT = 60 / BOSS_BPM; // ~0.444s
let bossDrumBus: GainNode | null = null;
let bossDrumTimer: ReturnType<typeof setInterval> | null = null;
let bossNextBeat = 0;
let bossStepIdx = 0;
let bossActive = false;

function cleanAmbientGenerators() {
  if (ambientTimer) { clearInterval(ambientTimer); ambientTimer = null; }
  try { ambientWindSrc?.stop(); ambientWindSrc?.disconnect(); } catch {}
  try { ambientWindFilt?.disconnect(); } catch {}
  try { ambientWindLfo?.stop(); ambientWindLfo?.disconnect(); } catch {}
  try { ambientWindGain?.disconnect(); } catch {}
  ambientWindSrc = null; ambientWindFilt = null; ambientWindLfo = null; ambientWindGain = null;

  try { magmaOsc1?.stop(); magmaOsc1?.disconnect(); } catch {}
  try { magmaOsc2?.stop(); magmaOsc2?.disconnect(); } catch {}
  try { magmaGain?.disconnect(); } catch {}
  magmaOsc1 = null; magmaOsc2 = null; magmaGain = null;
}

function stopAmbient(fade = 1.0) {
  if (!ambientBus || !ctx) { cleanAmbientGenerators(); return; }
  const bus = ambientBus;
  ambientBus = null;
  cleanAmbientGenerators();
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
  bus.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.05, fade));
  setTimeout(() => {
    try { bus.disconnect(); } catch {}
  }, Math.max(0.05, fade) * 1000 + 400);
}

function startAmbientBus(): GainNode | null {
  if (!ctx || !master) return null;
  stopAmbient(0.3);
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 1.2);
  bus.connect(master);
  ambientBus = bus;
  return bus;
}

// 1. Chapter I: Hutan Salju Abadi (Desau angin kutub low-pass 350Hz bergelombang + petikan nada kristal D minor)
const CH1_NOTES = [62, 65, 69, 72, 74, 77]; // D4, F4, A4, C5, D5, F5
function initChapter1(bus: GainNode) {
  if (!ctx || !noiseBuf) return;
  // Desau angin kutub: pinkish noise melalui low-pass 350Hz dimodulasi LFO lembut 0.15Hz (bergelombang lambat)
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;

  const filt = ctx.createBiquadFilter();
  filt.type = "lowpass";
  filt.frequency.value = 350;
  filt.Q.value = 1.2;

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.15; // getaran ombak angin lambat
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 120; // ayunkan frekuensi antara 230-470 Hz
  lfo.connect(filt.frequency);
  lfo.start();

  const wGain = ctx.createGain();
  wGain.gain.value = 0.085;
  src.connect(filt).connect(wGain).connect(bus);
  src.start();

  ambientWindSrc = src; ambientWindFilt = filt; ambientWindLfo = lfo; ambientWindGain = wGain;

  // Petikan kristal es berkilau lembut tiap ~2.4 detik
  ambientNextBar = ctx.currentTime + 0.3;
  ambientStepIdx = 0;
  ambientTimer = setInterval(() => {
    if (!ctx || !ambientBus) return;
    while (ambientNextBar < ctx.currentTime + 1.5) {
      const t = ambientNextBar;
      const note = CH1_NOTES[ambientStepIdx % CH1_NOTES.length]!;
      const f = midi(note);
      // Bell/kristal es: sine murni dengan perpaduan harmonik tinggi, decay panjang
      const o1 = ctx.createOscillator();
      const g1 = ctx.createGain();
      o1.type = "sine";
      o1.frequency.setValueAtTime(f, t);
      g1.gain.setValueAtTime(0.0001, t);
      g1.gain.linearRampToValueAtTime(0.045, t + 0.04);
      g1.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o1.connect(g1).connect(bus);
      o1.start(t); o1.stop(t + 2.3);

      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = "triangle";
      o2.frequency.setValueAtTime(f * 2, t);
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.linearRampToValueAtTime(0.018, t + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      o2.connect(g2).connect(bus);
      o2.start(t); o2.stop(t + 1.5);

      ambientStepIdx++;
      ambientNextBar += 2.2 + Math.random() * 0.8;
    }
  }, 400);
}

// 2. Chapter II: Kaldera Gunung Api (Gemuruh magma sub-bass 45-60Hz hangat + ritme drum batu vulkanik tiap 2 detik)
function initChapter2(bus: GainNode) {
  if (!ctx) return;
  // Sub-bass magma hangat (48Hz dan 56Hz sine yang saling mengalun interferensi)
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  const mG = ctx.createGain();
  o1.type = "sine"; o1.frequency.value = 48;
  o2.type = "sine"; o2.frequency.value = 54;
  mG.gain.value = 0.16;
  o1.connect(mG); o2.connect(mG); mG.connect(bus);
  o1.start(); o2.start();
  magmaOsc1 = o1; magmaOsc2 = o2; magmaGain = mG;

  // Ritme drum batu vulkanik tiap 2.0 detik
  ambientNextBar = ctx.currentTime + 0.4;
  ambientStepIdx = 0;
  ambientTimer = setInterval(() => {
    if (!ctx || !ambientBus) return;
    while (ambientNextBar < ctx.currentTime + 1.5) {
      const t = ambientNextBar;
      // Tabuhan batu vulkanik: pukulan lowpass noise tebal + dentum 80Hz turun ke 35Hz
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(82, t);
      o.frequency.exponentialRampToValueAtTime(32, t + 0.4);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + 0.65);

      if (noiseBuf) {
        const s = ctx.createBufferSource();
        s.buffer = noiseBuf;
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.setValueAtTime(380, t);
        f.frequency.exponentialRampToValueAtTime(90, t + 0.4);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.14, t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        s.connect(f).connect(ng).connect(bus);
        s.start(t, Math.random() * 0.5); s.stop(t + 0.5);
      }

      ambientStepIdx++;
      ambientNextBar += 2.0;
    }
  }, 400);
}

// 3. Chapter III: Kekaisaran Qin (Melodi pentatonik kuno Gong/Shang C4, D4, E4, G4, A4 seperti seruling/guzheng + tabuhan genderang perunggu)
const CH3_NOTES = [60, 62, 64, 67, 69, 72, 74]; // C4, D4, E4, G4, A4, C5, D5
const CH3_PAT = [0, 2, 3, 4, 2, 3, 1, 0, 4, 3, 2, 1];
function initChapter3(bus: GainNode) {
  if (!ctx) return;
  ambientNextBar = ctx.currentTime + 0.3;
  ambientStepIdx = 0;
  ambientTimer = setInterval(() => {
    if (!ctx || !ambientBus) return;
    while (ambientNextBar < ctx.currentTime + 1.6) {
      const t = ambientNextBar;
      const step = ambientStepIdx % CH3_PAT.length;
      const noteIdx = CH3_PAT[step]!;
      const note = CH3_NOTES[noteIdx % CH3_NOTES.length]!;
      const f = midi(note);

      // Melodi seruling bambu / guzheng: gelombang triangle lembut dengan attack halus
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + 1.0);

      // Lapis harmonik desau seruling
      if (noiseBuf && step % 2 === 0) {
        const s = ctx.createBufferSource();
        s.buffer = noiseBuf;
        const fF = ctx.createBiquadFilter();
        fF.type = "bandpass";
        fF.frequency.value = f * 2;
        fF.Q.value = 4;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(0.016, t + 0.08);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        s.connect(fF).connect(ng).connect(bus);
        s.start(t, Math.random() * 0.5); s.stop(t + 0.65);
      }

      // Genderang perang perunggu tiap 4 langkah (sekitar 2.4 detik)
      if (step % 4 === 0) {
        const dO = ctx.createOscillator();
        const dG = ctx.createGain();
        dO.type = "sine";
        dO.frequency.setValueAtTime(110, t);
        dO.frequency.exponentialRampToValueAtTime(45, t + 0.35);
        dG.gain.setValueAtTime(0.0001, t);
        dG.gain.linearRampToValueAtTime(0.12, t + 0.01);
        dG.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        dO.connect(dG).connect(bus);
        dO.start(t); dO.stop(t + 0.55);
      }

      ambientStepIdx++;
      ambientNextBar += 0.6; // tempo santai bergulir
    }
  }, 350);
}

// 4. Chapter IV: Kekaisaran Persia (Skala Phrygian Dominant/Hijaz: D, Eb, F#, G, A, Bb, C pad & dengungan gurun)
const CH4_NOTES = [50, 51, 54, 55, 57, 58, 60, 62]; // D3, Eb3, F#3, G3, A3, Bb3, C4, D4
const CH4_ARPS = [0, 2, 4, 3, 2, 1, 0, 3, 4, 6, 7, 5];
function initChapter4(bus: GainNode) {
  if (!ctx) return;
  // Pad mistis padang pasir (Dengungan drone D2 73.4Hz + A2 110Hz eksotis)
  const drone1 = ctx.createOscillator();
  const drone2 = ctx.createOscillator();
  const dG = ctx.createGain();
  drone1.type = "sawtooth"; drone1.frequency.value = 73.4;
  drone2.type = "triangle"; drone2.frequency.value = 110;
  const dFilt = ctx.createBiquadFilter();
  dFilt.type = "lowpass"; dFilt.frequency.value = 280;
  dG.gain.value = 0.065;
  drone1.connect(dFilt); drone2.connect(dFilt); dFilt.connect(dG).connect(bus);
  drone1.start(); drone2.start();
  magmaOsc1 = drone1; magmaOsc2 = drone2; magmaGain = dG;

  // Petikan nada Hijaz berulang mistis
  ambientNextBar = ctx.currentTime + 0.3;
  ambientStepIdx = 0;
  ambientTimer = setInterval(() => {
    if (!ctx || !ambientBus) return;
    while (ambientNextBar < ctx.currentTime + 1.5) {
      const t = ambientNextBar;
      const note = CH4_NOTES[CH4_ARPS[ambientStepIdx % CH4_ARPS.length]!]! + 12; // oktaf 4
      const f = midi(note);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + 1.15);

      ambientStepIdx++;
      ambientNextBar += 0.55;
    }
  }, 350);
}

// 5. Chapter V: Senja Babylonia Uruk (Pad korus sakral megah bertingkat menyambut kehadiran Gilgamesh)
const CH5_CHORDS = [
  [48, 55, 60, 63, 67], // C minor sakral
  [46, 53, 58, 62, 65], // Bb major
  [44, 51, 56, 60, 63], // Ab major
  [43, 50, 55, 59, 62], // G dominant
];
function initChapter5(bus: GainNode) {
  if (!ctx) return;
  const audioCtx = ctx;
  ambientNextBar = audioCtx.currentTime + 0.2;
  ambientStepIdx = 0;
  ambientTimer = setInterval(() => {
    if (!ambientBus || !ctx) return;
    const c = ctx;
    while (ambientNextBar < ctx.currentTime + 2.5) {
      const t = ambientNextBar;
      const chord = CH5_CHORDS[ambientStepIdx % CH5_CHORDS.length]!;
      const dur = 3.6;
      // Pad korus megah: kombinasi sine dan sawtooth lembut bertingkat
      chord.forEach((n, i) => {
        const f = midi(n);
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = i === 0 ? "triangle" : "sine";
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.045 / (i === 0 ? 1 : 1.3), t + 0.9);
        g.gain.setValueAtTime(0.045 / (i === 0 ? 1 : 1.3), t + dur - 0.8);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(bus);
        o.start(t); o.stop(t + dur + 0.05);
      });
      ambientStepIdx++;
      ambientNextBar += 3.2; // kord bertumpuk lembut
    }
  }, 500);
}

// ----------------------------------------------------------------
// 2. DRUM TEMPUR WORLD BOSS (Tempo ±135 BPM)
// ----------------------------------------------------------------
function startBossDrums() {
  if (!ctx || !master || bossActive) return;
  bossActive = true;
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.6); // fade-in cepat
  bus.connect(master);
  bossDrumBus = bus;

  bossNextBeat = ctx.currentTime + 0.1;
  bossStepIdx = 0;

  bossDrumTimer = setInterval(() => {
    if (!ctx || !bossDrumBus || !bossActive) return;
    while (bossNextBeat < ctx.currentTime + 1.2) {
      const t = bossNextBeat;
      const step = bossStepIdx % 8; // Bar 8-langkah (135 BPM)

      // KICK BASS RENDAH 65Hz: Ketuk pada langkah 0, 2, 4, 6 (dengan aksen di 0 dan 4)
      if (step === 0 || step === 2 || step === 4 || step === 6) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(step === 0 ? 72 : 65, t);
        o.frequency.exponentialRampToValueAtTime(28, t + 0.22);
        const v = step === 0 ? 0.32 : 0.22;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.connect(g).connect(bus);
        o.start(t); o.stop(t + 0.28);
      }

      // SNARE PERUNGGU BERFREKUENSI TAJAM: Ketuk pada langkah 2 dan 6 (backbeat) + syncopation di 7
      if (step === 2 || step === 6 || (step === 7 && Math.random() < 0.6)) {
        if (noiseBuf) {
          const s = ctx.createBufferSource();
          s.buffer = noiseBuf;
          const f = ctx.createBiquadFilter();
          f.type = "bandpass";
          f.frequency.setValueAtTime(2200, t);
          f.Q.value = 2.5;
          const g = ctx.createGain();
          const v = step === 7 ? 0.12 : 0.22;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(v, t + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          s.connect(f).connect(g).connect(bus);
          s.start(t, Math.random() * 0.5); s.stop(t + 0.22);
        }
        // Lapisan nada benturan logam pendek
        const oM = ctx.createOscillator();
        const gM = ctx.createGain();
        oM.type = "triangle";
        oM.frequency.setValueAtTime(340, t);
        oM.frequency.exponentialRampToValueAtTime(110, t + 0.12);
        gM.gain.setValueAtTime(0.12, t);
        gM.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        oM.connect(gM).connect(bus);
        oM.start(t); oM.stop(t + 0.16);
      }

      // HI-HAT / RUMPUTAN PERANG: ketukan tiap beat (0, 1, 2, 3...)
      if (noiseBuf && (step % 2 === 1)) {
        const s = ctx.createBufferSource();
        s.buffer = noiseBuf;
        const f = ctx.createBiquadFilter();
        f.type = "highpass";
        f.frequency.value = 5500;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        s.connect(f).connect(g).connect(bus);
        s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
      }

      bossStepIdx++;
      bossNextBeat += BOSS_BEAT;
    }
  }, 250);
}

function stopBossDrums(fade = 1.2) {
  if (!bossActive && !bossDrumBus) return;
  bossActive = false;
  if (bossDrumTimer) { clearInterval(bossDrumTimer); bossDrumTimer = null; }
  const bus = bossDrumBus;
  bossDrumBus = null;
  if (!ctx || !bus) return;
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
  bus.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.05, fade));
  setTimeout(() => {
    try { bus.disconnect(); } catch {}
  }, Math.max(0.05, fade) * 1000 + 300);
}

/**
 * Update musik latar per chapter & drum boss saat wave / stage berubah.
 * @param wave Nomor lantai permainan (1..41+)
 * @param isBoss True jika saat ini melawan World Boss aktif
 */
export function updateChapterBgm(wave: number, isBoss: boolean) {
  initAudio();
  if (!ctx || !master) return;
  if (ctx.state === "suspended") void ctx.resume();

  // Tentukan chapter index:
  // 1-10: Chapter I (0)
  // 11-20: Chapter II (1)
  // 21-30: Chapter III (2)
  // 31-40: Chapter IV (3)
  // 41+: Chapter V (4)
  let chIdx = 0;
  if (wave <= 10) chIdx = 0;
  else if (wave <= 20) chIdx = 1;
  else if (wave <= 30) chIdx = 2;
  else if (wave <= 40) chIdx = 3;
  else chIdx = 4;

  // Ganti ambien bila berganti chapter
  if (chIdx !== currentChapterIdx || !ambientBus) {
    currentChapterIdx = chIdx;
    const bus = startAmbientBus();
    if (!ctx) return;
    if (bus) {
      if (chIdx === 0) initChapter1(bus);
      else if (chIdx === 1) initChapter2(bus);
      else if (chIdx === 2) initChapter3(bus);
      else if (chIdx === 3) initChapter4(bus);
      else initChapter5(bus);
    }
  }

  // Atur drum boss
  if (isBoss !== currentIsWorldBoss) {
    currentIsWorldBoss = isBoss;
    if (isBoss) {
      startBossDrums();
    } else {
      stopBossDrums(1.2); // fade-out 1.2 detik saat boss tumbang
    }
  }
}

/** Hentikan seluruh musik gameplay (ambien & drum boss) saat keluar ke lobby atau pause */
export function stopGameplayMusic(fade = 0.8) {
  currentChapterIdx = -1;
  currentIsWorldBoss = false;
  stopAmbient(fade);
  stopBossDrums(fade);
}