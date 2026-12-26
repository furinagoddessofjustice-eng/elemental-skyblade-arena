// Source path: src/game/audio.ts

// FILE: src/game/audio.ts  (hapus SEMUA isi file lama, lalu tempel seluruh isi ini)
// Procedural Web Audio synthesizer: every sound is generated, no audio files.
import { useSettings } from "./settings";
import { FIRMAN_SHADOW, mobZone } from "./rules";
import { LOBBY_TRACK_COUNT, LOBBY_TRACK_INFO, LOBBY_TRACK_SECONDS, sceneOfTrack, useLobby } from "./lobby";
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
let sfxFrameT = -1;   // indeks frame layar (performance.now / 16 ms)
let liveVoices = 0;
/** REVISI v9 (anti kresek Sedang/Tinggi): HP punya batas suara lebih rendah karena GPU & audio berebut CPU yang sama. */
const IS_MOBILE = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const MAX_VOICES = IS_MOBILE ? 18 : 26;
/** REVISI v9: lama bunyi (detik) untuk SFX panjang — slot suara baru dibebaskan setelah bunyinya benar-benar selesai. */
const SOUND_LEN: Record<string, number> = {
  ea_spin: 0.95, king_laser: 3.5, ea_charge_t: 3.6, ea_roar: 3.5, ea_gather: 3.1, ea_thunder_big: 3.0, ea_spinup: 1.5, ea_fire: 3.9, ea_beam: 3.1, ea_sky: 1.5, ea_pillar: 1.1, ea_drill: 0.95, ea_crack: 0.7, gil_mero: 0.9, gil_hit: 0.55, gil_shot: 0.4, gil_sword: 0.45, gil_spear: 0.45, gil_keris: 0.4, gil_axe: 0.7, gil_bow: 0.6, gil_grab: 1.0, gil_unlock: 1.4, ea_boom: 3.3, pillar: 1.7, holy_q: 2.1, qin_gong: 2.7, persia_horn: 1.9, ice_boom: 0.8,
  boss: 1.6, king_portal: 1.2, king_chain: 0.8, gil_gate: 0.7, ascend: 1.4, over: 1.4, thunder: 1.0, chain: 0.8, obs_boom: 0.7,
  ice_e: 0.8, holy_e: 0.9, chariot_roll: 0.6, break: 0.6, gamelan_gong: 3.2, stone_fall: 0.7, teppo: 0.6, taiko: 0.6,
  arthur_holy_boom: 0.8, arthur_air: 0.7, arthur_air_burst: 0.8, arthur_seal: 0.9, arthur_seal_break: 1.0, excal_unseal: 2.0, excal_charge: 1.8,
  excal_beam: 1.3, excal_shine: 1.0, excal_boom: 3.0, ghost_heavy: 0.8, ghost_wail: 1.4, ghost_curse: 2.3, ghost_blood_burst: 1.1, ghost_swap: 0.5,
  ali_heavy: 0.8, ana_e: 0.9, ana_q: 2.1, rinne_e: 1.0, rinne_q: 2.2, cap_e: 0.9, cap_q: 2.1, pierro_e: 1.0, pierro_q: 2.4, gil_e: 0.9, gil_q: 2.2, ghost_haunt: 1.3, ali_shield: 1.0, ali_roar: 1.3, rukkha_e: 1.7, rukkha_q: 3.4, rukkha_creak: 0.6, rukkha_root: 0.7, rukkha_needle: 0.7, rukkha_chime: 1.0, rukkha_grove: 2.2, rukkha_chain: 0.5, rukkha_grass: 1.6, lunar_bloom: 1.4, firman_page: 2.2, firman_jet: 2.4, firman_chain: 1.2, firman_draw: 1.0, firman_pierce: 0.9, firman_spout: 0.9, xbal_aura: 1.1, xbal_beam: 2.0, xbal_crack: 0.6, xbal_boom: 0.9, xbal_launch: 1.2, xbal_meteor: 2.1, xbal_nuke: 2.4, xbal_heavy: 0.5, xbal_dash: 0.4, xbal_flame: 2.6, xbal_dive: 1.4, xbal_inferno: 3.6, herc_slam: 0.9, herc_roar: 1.2, herc_mad: 1.6, herc_bellow: 2.3, herc_war: 1.0, herc_ram: 1.0, herc_blink: 0.2, herc_rage: 1.4, herc_nine: 0.9, herc_nine_fin: 2.2, herc_revive: 1.8, shadow_slash: 0.3, shadow_heavy: 0.5, shadow_blink: 0.2, shadow_stab: 0.2, shadow_thread: 0.8, shadow_pierce: 0.6, shadow_sovereign: 1.5, shadow_barrier: FIRMAN_SHADOW.ult.dome + 0.35, shadow_nuke: FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail + 2.0, shadow_spike_pool: 0.6, shadow_spike: 1.25, shadow_spike2: 0.85, enk_weave: 1.4, enk_forge: 1.4, enk_tip: 1.0, oda_volley: 1.3, oda_blast: 1.0, oda_iai: 0.8, oda_rift: 0.7, honnoji: 3.0,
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
  prewarmSfx();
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

/** HERO BARU Rukkhadevata: "kretek-kretek" kayu & ranting patah — klik pendek band-pass acak (bunyi serat kayu meregang). */
function crackle(n: number, span: number, vol: number, lo = 500, hi = 1500, delay = 0) {
  for (let i = 0; i < n; i++) {
    const f = lo + Math.random() * (hi - lo), d = delay + Math.random() * span;
    noise(0.018 + Math.random() * 0.02, vol * (0.6 + Math.random() * 0.4), "bandpass", f, f * 0.7, 7, d);
  }
}
/** Erangan batang pohon yang tumbuh/melengkung: noise band-pass sempit dengan nada bergeser pelan. */
function creak(dur: number, vol: number, f0: number, f1: number, delay = 0) {
  noise(dur, vol, "bandpass", f0, f1, 16, delay);
  noise(dur * 0.8, vol * 0.5, "bandpass", f0 * 1.9, f1 * 1.7, 20, delay + 0.04);
}
// ================================================================
// REVISI SFX GILGAMESH: synth berlapis (osilator → distorsi lembut → filter bergerak → amplop + tremolo)
// supaya suara Ea terdengar BERAT, MENGERIKAN & MEGAH — satu bunyi panjang yang mengalir, bukan bunyi pendek diulang-ulang.
// ================================================================
const driveCache = new Map<number, Float32Array>();
function driveCurve(k: number) {
  let c = driveCache.get(k);
  if (!c) { c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } driveCache.set(k, c); }
  return c;
}
interface VoiceOpt { f: number; f2?: number; dur: number; type?: OscillatorType; vol: number; delay?: number; filt?: BiquadFilterType; ff?: number; ff2?: number; q?: number; drive?: number; trem?: number; trem2?: number; depth?: number; att?: number; rel?: number; det?: number }
/** Osilator berlapis dengan distorsi, filter bergerak, serangan/rilis lembut & tremolo (putaran/geraman). */
function voice(o: VoiceOpt) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + (o.delay ?? 0), end = t + o.dur, att = Math.min(o.att ?? 0.02, o.dur * 0.6), rel = Math.min(o.rel ?? o.dur * 0.4, o.dur - att);
  const osc = ctx.createOscillator(); osc.type = o.type ?? "sawtooth";
  osc.frequency.setValueAtTime(o.f, t); if (o.f2 !== undefined && o.f2 !== o.f) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), end);
  if (o.det) osc.detune.value = o.det;
  let node: AudioNode = osc;
  if (o.drive) { const ws = ctx.createWaveShaper(); ws.curve = driveCurve(o.drive) as Float32Array<ArrayBuffer>; node.connect(ws); node = ws; }
  const f = ctx.createBiquadFilter(); f.type = o.filt ?? "lowpass"; f.Q.value = o.q ?? 0.8;
  f.frequency.setValueAtTime(o.ff ?? 2400, t); if (o.ff2 !== undefined && o.ff2 !== o.ff) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.ff2), end);
  node.connect(f);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + att);
  g.gain.setValueAtTime(o.vol, Math.max(t + att, end - rel)); g.gain.exponentialRampToValueAtTime(0.0001, end);
  f.connect(g);
  if (o.trem) {
    const d = o.depth ?? 0.5, lfo = ctx.createOscillator(), lg = ctx.createGain(), tg = ctx.createGain();
    lfo.frequency.setValueAtTime(o.trem, t); if (o.trem2 !== undefined) lfo.frequency.linearRampToValueAtTime(o.trem2, end);
    lg.gain.value = d * 0.5; tg.gain.value = 1 - d * 0.5;
    lfo.connect(lg).connect(tg.gain); g.connect(tg).connect(master);
    lfo.start(t); lfo.stop(end + 0.05);
  } else g.connect(master);
  osc.start(t); osc.stop(end + 0.05);
}
interface NzOpt { dur: number; vol: number; type?: BiquadFilterType; f: number; f2?: number; q?: number; delay?: number; att?: number; rel?: number; trem?: number; trem2?: number; depth?: number }
/** Noise berfilter dengan amplop naik pelan (swell), rilis panjang & tremolo (angin berputar). */
function nz(o: NzOpt) {
  if (!ctx || !master || !noiseBuf) return;
  const t = ctx.currentTime + (o.delay ?? 0), end = t + o.dur, att = Math.min(o.att ?? 0.01, o.dur * 0.7), rel = Math.min(o.rel ?? o.dur * 0.5, o.dur - att);
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = o.type ?? "bandpass"; f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(o.f, t); if (o.f2 !== undefined && o.f2 !== o.f) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), end);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + att);
  g.gain.setValueAtTime(o.vol, Math.max(t + att, end - rel)); g.gain.exponentialRampToValueAtTime(0.0001, end);
  s.connect(f).connect(g);
  if (o.trem) {
    const d = o.depth ?? 0.5, lfo = ctx.createOscillator(), lg = ctx.createGain(), tg = ctx.createGain();
    lfo.frequency.setValueAtTime(o.trem, t); if (o.trem2 !== undefined) lfo.frequency.linearRampToValueAtTime(o.trem2, end);
    lg.gain.value = d * 0.5; tg.gain.value = 1 - d * 0.5;
    lfo.connect(lg).connect(tg.gain); g.connect(tg).connect(master);
    lfo.start(t); lfo.stop(end + 0.05);
  } else g.connect(master);
  s.start(t, Math.random() * 0.5); s.stop(end + 0.05);
}
/** Kilat merah: retakan tajam berlapis + desis listrik. */
function zap(n: number, span: number, vol: number, delay = 0) {
  for (let i = 0; i < n; i++) {
    const d = delay + Math.random() * span, f = 2500 + Math.random() * 4500;
    noise(0.03 + Math.random() * 0.05, vol * (0.6 + Math.random() * 0.4), "highpass", f, f * 1.3, 0.7, d);
    if (i % 3 === 0) tone(900 + Math.random() * 1600, 0.06, "square", vol * 0.12, 200, d);
  }
}
/** Petir menggelegar: retakan + gemuruh panjang bergulung. */
function thunderRoll(vol: number, dur: number, delay = 0) {
  noise(0.12, vol, "highpass", 1800, 6500, 0.8, delay);
  noise(0.25, vol * 0.8, "bandpass", 1200, 300, 0.9, delay + 0.03);
  nz({ dur, vol: vol * 0.9, type: "lowpass", f: 900, f2: 70, q: 0.7, delay: delay + 0.05, att: 0.04, rel: dur * 0.75, trem: 7, trem2: 2, depth: 0.55 });
  voice({ f: 52, f2: 26, dur: dur * 0.8, type: "sine", vol: vol * 1.1, delay: delay + 0.04, ff: 400, att: 0.03, rel: dur * 0.6 });
}
/** REVISI Berserker: raungan buas Mad Enhancement — pita suara serak (gergaji + distorsi) lewat dua formant vokal "AAA",
 *  getaran parau cepat (tremolo 30 Hz), napas berdesis & gemuruh dada. Nada turun pelan = raungan panjang yang berat. */
function beastRoar(dur: number, vol: number, f0: number, f1: number, delay = 0) {
  voice({ f: f0, f2: f1, dur, type: "sawtooth", vol, delay, drive: 4, filt: "bandpass", ff: 680, ff2: 520, q: 1.6, trem: 31, trem2: 24, depth: 0.38, att: 0.07, rel: dur * 0.5 });
  voice({ f: f0 * 1.5, f2: f1 * 1.45, dur: dur * 0.95, type: "sawtooth", vol: vol * 0.55, delay: delay + 0.02, drive: 3, filt: "bandpass", ff: 1180, ff2: 900, q: 2.2, trem: 27, depth: 0.3, att: 0.08, rel: dur * 0.5, det: 12 });
  voice({ f: f0 * 0.5, f2: f1 * 0.5, dur, type: "square", vol: vol * 0.45, delay, filt: "lowpass", ff: 320, ff2: 180, att: 0.05, rel: dur * 0.5 });
  nz({ dur: dur * 1.05, vol: vol * 0.55, type: "bandpass", f: 950, f2: 480, q: 1.2, delay, att: 0.05, rel: dur * 0.6, trem: 33, depth: 0.45 });
  tone(42, dur, "sine", vol * 1.4, 30, delay);
}
const SOUNDS: Record<string, () => void> = {
  // ===== REVISI AUDIO: suara khas skill & ultimate hero =====
  // Anastasya — es kristal: denting kristal tinggi + retakan es + desir dingin
  ana_e: () => { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.7, "sine", 0.05, f * 1.003, i * 0.05)); noise(0.25, 0.12, "highpass", 5000, 9000, 2); noise(0.9, 0.08, "bandpass", 3000, 1200, 3, 0.1); },
  ana_q: () => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 1.6, "sine", 0.045, f * 0.995, i * 0.08)); noise(1.8, 0.12, "bandpass", 2400, 6000, 2); noise(0.18, 0.2, "highpass", 4000, 8000, 1, 0.5); tone(220, 1.2, "triangle", 0.12, 110, 0.5); },
  // Rinnedottir — cahaya suci: kilau naik + paduan nada terang
  rinne_e: () => { [880, 1109, 1319, 1760].forEach((f, i) => tone(f, 0.9, "sine", 0.06, f * 1.5, i * 0.06)); noise(0.6, 0.05, "highpass", 6000, 10000, 1); },
  rinne_q: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, 2.0, "sine", 0.06, f, i * 0.1); tone(f * 2, 1.6, "triangle", 0.02, f * 2, i * 0.1 + 0.03); }); noise(2.0, 0.07, "bandpass", 4000, 9000, 1); tone(130, 1.6, "sine", 0.18, 260, 0.2); },
  // Il Capitano — es dengan bass berat: hantaman rendah + retak es
  cap_e: () => { tone(55, 0.9, "sine", 0.5, 30); tone(110, 0.5, "triangle", 0.15, 55); noise(0.4, 0.18, "bandpass", 1800, 500, 2); noise(0.2, 0.1, "highpass", 4000, 7000, 1, 0.05); },
  cap_q: () => { tone(48, 2.0, "sine", 0.55, 22); tone(72, 1.6, "sawtooth", 0.07, 36, 0.05); noise(1.6, 0.3, "lowpass", 700, 60, 1); noise(0.6, 0.12, "highpass", 3500, 7000, 2, 0.15); [784, 1047].forEach((f, i) => tone(f, 1.0, "sine", 0.03, f, 0.2 + i * 0.1)); },
  // Pierro — dentuman petir: sambaran tajam lalu gemuruh panjang
  pierro_e: () => { noise(0.08, 0.35, "highpass", 2500, 6000, 1); noise(0.9, 0.3, "lowpass", 1400, 120, 1, 0.04); tone(80, 0.8, "sine", 0.35, 35, 0.03); },
  pierro_q: () => { noise(0.1, 0.4, "highpass", 2000, 7000, 1); noise(0.1, 0.35, "highpass", 2500, 6000, 1, 0.35); noise(2.2, 0.4, "lowpass", 1200, 50, 1, 0.08); tone(60, 2.0, "sine", 0.5, 24, 0.08); tone(1200, 0.3, "sawtooth", 0.04, 200, 0.05); },
  // Gilgamesh — percikan senjata Gate of Babylon: denting logam beruntun + desing portal
  gil_e: () => { [523, 784, 1175, 1568].forEach((f, i) => tone(f, 0.6, "sine", 0.05, f * 1.5, i * 0.03)); nz({ dur: 0.8, vol: 0.12, type: "bandpass", f: 900, f2: 6000, q: 1.6, att: 0.15 }); voice({ f: 98, f2: 196, dur: 0.7, type: "triangle", vol: 0.16, ff: 1400, att: 0.05 }); },
  gil_q: () => { voice({ f: 65, f2: 49, dur: 2.0, type: "sine", vol: 0.38, ff: 600, att: 0.01, rel: 1.6 }); [262, 392, 523, 784, 1047, 1568].forEach((f, i) => voice({ f, dur: 1.9 - i * 0.12, type: "sine", vol: 0.05, ff: 5000, att: 0.01, delay: i * 0.05, trem: 5.5, depth: 0.25 })); nz({ dur: 1.6, vol: 0.1, type: "bandpass", f: 3000, f2: 9000, q: 2, att: 0.3 }); zap(10, 1.2, 0.12, 0.1); },
  // Ghost — rintihan hantu (diulang sepanjang ulti)
  ghost_haunt: () => { tone(420, 1.2, "sine", 0.07, 300); tone(436, 1.2, "sine", 0.05, 290, 0.05); tone(630, 1.0, "triangle", 0.025, 420, 0.15); noise(1.2, 0.06, "bandpass", 900, 500, 6); },
  impact: () => { tone(62,.18,"sine",.3,26);noise(.08,.14,"lowpass",1200,160); },
  break: () => { noise(.45,.24,"bandpass",1800,280,2);tone(90,.5,"triangle",.2,32); },
  reaction: () => { tone(1047,.18,"triangle",.1,523);noise(.16,.09,"highpass",2800,800); },
  gil_shot: () => { nz({ dur: 0.26, vol: 0.18, type: "bandpass", f: 1400, f2: 6500, q: 1.4, att: 0.015, rel: 0.2 }); tone(2400, 0.14, "triangle", 0.04, 1200, 0.02); tone(110, 0.12, "sine", 0.12, 60); },
  gil_hit: () => { tone(95, 0.28, "sine", 0.34, 38); noise(0.09, 0.2, "lowpass", 3200, 380, 1); [1870, 2950, 4130].forEach((f, i) => tone(f, 0.4 - i * 0.08, "sine", 0.028, f * 0.985, 0.005)); },
  // REVISI v19 Gilgamesh: suara tiap senjata combo Raja Pahlawan + genggam Ea + kunci Enuma Elish terbuka
  gil_sword: () => { nz({ dur: 0.3, vol: 0.24, type: "bandpass", f: 900, f2: 6200, q: 1.8, att: 0.03, rel: 0.2 }); [1568, 2349].forEach((f, i) => tone(f, 0.32, "sine", 0.04, f * 0.98, 0.05 + i * 0.02)); tone(130, 0.18, "sine", 0.18, 70, 0.05); },
  gil_spear: () => { nz({ dur: 0.28, vol: 0.26, type: "bandpass", f: 600, f2: 4800, q: 1.2, att: 0.02, rel: 0.16 }); voice({ f: 220, f2: 880, dur: 0.22, type: "sawtooth", vol: 0.05, ff: 3000 }); tone(1318, 0.35, "sine", 0.045, 1318, 0.08); tone(100, 0.2, "sine", 0.22, 50, 0.06); },
  gil_axe: () => { nz({ dur: 0.35, vol: 0.2, type: "bandpass", f: 400, f2: 1800, q: 1, att: 0.15, rel: 0.1 }); voice({ f: 70, f2: 30, dur: 0.7, type: "sine", vol: 0.5, ff: 500, delay: 0.3, att: 0.005, rel: 0.55 }); noise(0.4, 0.34, "lowpass", 2200, 140, 1, 0.3); noise(0.15, 0.16, "bandpass", 3400, 900, 1.4, 0.3); [659, 988].forEach((f) => tone(f, 0.5, "sine", 0.035, f * 0.98, 0.32)); },
  gil_keris: () => { nz({ dur: 0.24, vol: 0.2, type: "bandpass", f: 2400, f2: 8000, q: 2.2, att: 0.02, rel: 0.15 }); tone(1175, 0.25, "triangle", 0.045, 2349); tone(3136, 0.2, "sine", 0.02, 3136, 0.06); },
  gil_bow: () => { voice({ f: 180, f2: 120, dur: 0.25, type: "triangle", vol: 0.16, ff: 1600, att: 0.004 }); nz({ dur: 0.45, vol: 0.18, type: "highpass", f: 2500, f2: 9000, q: 0.8, att: 0.02, delay: 0.04 }); voice({ f: 1760, f2: 880, dur: 0.5, type: "sine", vol: 0.06, ff: 6000, delay: 0.04 }); tone(90, 0.35, "sine", 0.28, 45, 0.05); [1568, 2093, 2637].forEach((f, i) => tone(f, 0.5, "sine", 0.022, f, 0.1 + i * 0.03)); },
  gil_grab: () => { voice({ f: 82, f2: 55, dur: 1.0, type: "sawtooth", vol: 0.16, ff: 500, ff2: 220, drive: 2, att: 0.02, rel: 0.7 }); voice({ f: 41, dur: 0.9, type: "sine", vol: 0.36, ff: 300, att: 0.01 }); nz({ dur: 0.7, vol: 0.18, type: "lowpass", f: 1400, f2: 120, att: 0.01 }); [392, 523, 659].forEach((f, i) => tone(f, 0.8, "sine", 0.035, f, i * 0.05)); },
  gil_unlock: () => { noise(0.1, 0.28, "bandpass", 3400, 900, 2); voice({ f: 98, f2: 65, dur: 1.4, type: "sine", vol: 0.42, ff: 500, att: 0.005, rel: 1.1 }); [523, 784, 1046, 1568, 2093].forEach((f, i) => voice({ f, dur: 1.2, type: "sine", vol: 0.045, ff: 6000, delay: 0.05 + i * 0.06, trem: 6, depth: 0.3 })); zap(8, 0.6, 0.1, 0.05); },
  gil_gate: () => { [784, 1175, 1568].forEach((f, i) => tone(f, 0.45, "sine", 0.045, f * 1.4, i * 0.025)); nz({ dur: 0.45, vol: 0.09, type: "bandpass", f: 1600, f2: 7000, q: 2, att: 0.06, rel: 0.3 }); tone(196, 0.35, "triangle", 0.07, 392); },
  chain: () => { for (let i = 0; i < 12; i++) { const f = 1600 + Math.random() * 2200, d = i * 0.035 + Math.random() * 0.015; noise(0.03, 0.12, "bandpass", f, f * 0.8, 6, d); tone(f * 0.9, 0.07, "triangle", 0.022, f * 0.7, d); } nz({ dur: 0.6, vol: 0.14, type: "bandpass", f: 700, f2: 2600, q: 1.5, att: 0.03 }); voice({ f: 110, f2: 70, dur: 0.5, type: "sawtooth", vol: 0.08, ff: 700, drive: 2 }); },
  ea_spin: () => { voice({ f: 70, f2: 140, dur: 0.85, type: "sawtooth", vol: 0.14, ff: 900, ff2: 2400, drive: 2.5, trem: 24, depth: 0.6, att: 0.03 }); nz({ dur: 0.85, vol: 0.16, type: "bandpass", f: 500, f2: 2600, q: 1.5, trem: 18, trem2: 30, depth: 0.6, att: 0.05 }); voice({ f: 500, f2: 1600, dur: 0.6, type: "sine", vol: 0.03, ff: 4000 }); zap(5, 0.6, 0.08); },
  // Secret Final Boss Gilgamesh
  /** Dentingan rantai emas Enkidu: gemerincing logam berlapis + tarikan berat */
  king_chain: () => { for (let i = 0; i < 16; i++) { const f = 1500 + Math.random() * 2400, d = i * 0.03 + Math.random() * 0.015; noise(0.035, 0.12, "bandpass", f, f * 0.8, 6, d); tone(f * 1.2, 0.09, "triangle", 0.02, f * 0.8, d); } nz({ dur: 0.75, vol: 0.16, type: "bandpass", f: 600, f2: 3000, q: 1.4, att: 0.04 }); voice({ f: 98, f2: 55, dur: 0.7, type: "sawtooth", vol: 0.1, ff: 600, drive: 3 }); },
  /** Desingan portal senjata GOB: dengung emas naik + desis udara */
  king_portal: () => { [294, 440, 587, 880].forEach((f, i) => voice({ f, f2: f * 1.5, dur: 1.1, type: "sine", vol: 0.05, ff: 5000, delay: i * 0.05, trem: 7, depth: 0.25 })); nz({ dur: 1.1, vol: 0.14, type: "bandpass", f: 300, f2: 4200, q: 1.8, att: 0.2, trem: 5, depth: 0.4 }); voice({ f: 55, f2: 82, dur: 1.0, type: "sine", vol: 0.22, ff: 300, att: 0.1 }); },
  /** Dentuman laser bass berat Enuma Elish */
  king_laser: () => { tone(48, 3.2, "sawtooth", 0.28, 30); tone(36, 3.4, "sine", 0.45, 22, 0.02); tone(96, 2.6, "square", 0.08, 40, 0.1); noise(3, 0.22, "lowpass", 400, 60, 2); },
  ea_boom: () => { noise(0.18, 0.4, "highpass", 1500, 6000, 0.7); voice({ f: 72, f2: 20, dur: 3.1, type: "sine", vol: 0.6, ff: 500, att: 0.004, rel: 2.6 }); voice({ f: 46, f2: 24, dur: 3.0, type: "sawtooth", vol: 0.22, ff: 380, ff2: 80, drive: 4, att: 0.01, rel: 2.4 }); nz({ dur: 3.0, vol: 0.5, type: "lowpass", f: 1600, f2: 60, q: 0.7, att: 0.01, rel: 2.5, trem: 9, trem2: 2, depth: 0.45 }); nz({ dur: 1.4, vol: 0.2, type: "bandpass", f: 2400, f2: 500, q: 1.2, delay: 0.05 }); zap(18, 2.2, 0.12, 0.1); },
  /** RAUNGAN EA (T) — Ea diangkat: SATU bunyi panjang mengalir (badai mengumpul, bor berputar makin cepat, listrik makin rapat, dengung naik). */
  ea_charge_t: () => { nz({ dur: 3.5, vol: 0.3, type: "lowpass", f: 180, f2: 1100, q: 0.9, att: 2.6, rel: 0.5, trem: 3, trem2: 14, depth: 0.5 }); voice({ f: 38, f2: 92, dur: 3.5, type: "sawtooth", vol: 0.2, ff: 300, ff2: 1800, drive: 3, trem: 5, trem2: 26, depth: 0.7, att: 2.4, rel: 0.4 }); voice({ f: 220, f2: 1400, dur: 3.4, type: "sine", vol: 0.045, ff: 5000, att: 2.8, rel: 0.3 }); voice({ f: 30, f2: 44, dur: 3.5, type: "sine", vol: 0.35, ff: 200, att: 2.2, rel: 0.6 }); for (let i = 0; i < 6; i++) zap(4 + i * 3, 0.5, 0.05 + i * 0.022, 0.4 + i * 0.5); },
  /** RAUNGAN EA dilepas — raungan purba yang SERAM & MEGAH: geraman berlapis berdistorsi + formant teriakan + sub-bass + pusaran angin. */
  ea_roar: () => { [55, 82.4, 110, 164.8].forEach((f, i) => voice({ f, f2: f * 0.72, dur: 3.3 - i * 0.2, type: "sawtooth", vol: 0.15 - i * 0.025, filt: "bandpass", ff: 700 - i * 60, ff2: 260, q: 2.2, drive: 4.5, trem: 11 + i * 1.5, depth: 0.45, att: 0.05, rel: 2.2, det: (i % 2 ? 9 : -9) })); voice({ f: 233, f2: 150, dur: 2.6, type: "sawtooth", vol: 0.06, filt: "bandpass", ff: 1900, ff2: 1100, q: 5, drive: 3, trem: 14, depth: 0.5, att: 0.08, rel: 1.8 }); voice({ f: 36, f2: 24, dur: 3.4, type: "sine", vol: 0.55, ff: 200, att: 0.02, rel: 2.6 }); nz({ dur: 3.4, vol: 0.34, type: "bandpass", f: 300, f2: 1600, q: 1, att: 0.05, rel: 2.4, trem: 4, trem2: 9, depth: 0.6 }); nz({ dur: 1.0, vol: 0.32, type: "lowpass", f: 2600, f2: 200, q: 0.7 }); noise(0.15, 0.32, "highpass", 1500, 5000, 0.7); zap(22, 2.6, 0.1, 0.1); },
  /** ENUMA ELISH — badai langit mengalir masuk ke pucuk Ea (satu bunyi panjang yang menebal). */
  ea_gather: () => { nz({ dur: 3.0, vol: 0.32, type: "lowpass", f: 200, f2: 1400, q: 0.8, att: 2.4, rel: 0.4, trem: 2, trem2: 9, depth: 0.5 }); nz({ dur: 3.0, vol: 0.14, type: "bandpass", f: 4000, f2: 900, q: 1.6, att: 2.2, rel: 0.5 }); voice({ f: 41, f2: 58, dur: 3.0, type: "sine", vol: 0.32, ff: 200, att: 2.0, rel: 0.5 }); voice({ f: 330, f2: 990, dur: 2.9, type: "triangle", vol: 0.035, ff: 4000, att: 2.4, rel: 0.3, trem: 6, depth: 0.3 }); for (let i = 0; i < 5; i++) zap(3 + i * 3, 0.55, 0.05 + i * 0.025, 0.3 + i * 0.55); },
  /** Pusaran emas diam → PETIR MENGGELEGAR, langit langsung mendung. */
  ea_thunder_big: () => { thunderRoll(0.5, 2.8); thunderRoll(0.3, 2.2, 0.35); zap(16, 1.0, 0.16, 0.02); },
  /** Ea berputar makin cepat sebelum ditembakkan (bor dimensi). */
  ea_spinup: () => { voice({ f: 40, f2: 210, dur: 1.45, type: "sawtooth", vol: 0.2, ff: 300, ff2: 3200, drive: 3, trem: 6, trem2: 40, depth: 0.7, att: 0.2, rel: 0.15 }); nz({ dur: 1.45, vol: 0.2, type: "bandpass", f: 300, f2: 3600, q: 1.4, att: 0.4, rel: 0.15, trem: 5, trem2: 34, depth: 0.6 }); voice({ f: 400, f2: 2400, dur: 1.4, type: "sine", vol: 0.04, ff: 6000, att: 0.6, rel: 0.1 }); zap(14, 1.3, 0.1, 0.1); },
  /** TEMBAKAN ENUMA ELISH — retakan ruang, sub-drop, raungan berkas dan dengung laser bergetar panjang. */
  ea_fire: () => { noise(0.2, 0.45, "highpass", 1200, 7000, 0.7); voice({ f: 80, f2: 22, dur: 3.7, type: "sine", vol: 0.6, ff: 400, att: 0.004, rel: 2.8 }); voice({ f: 49, f2: 31, dur: 3.6, type: "sawtooth", vol: 0.22, ff: 900, ff2: 160, drive: 5, trem: 17, trem2: 8, depth: 0.5, att: 0.01, rel: 2.4 }); voice({ f: 98, f2: 62, dur: 3.2, type: "square", vol: 0.06, filt: "bandpass", ff: 1300, ff2: 500, q: 2, trem: 22, depth: 0.5, att: 0.02, rel: 2 }); nz({ dur: 3.6, vol: 0.42, type: "bandpass", f: 2200, f2: 260, q: 0.8, att: 0.01, rel: 2.6, trem: 12, trem2: 4, depth: 0.5 }); nz({ dur: 1.2, vol: 0.3, type: "lowpass", f: 3000, f2: 300, q: 0.7, delay: 0.02 }); zap(26, 3.0, 0.11, 0.05); },
  /** E Ea "Sumbu Badai": bor laser spiral tanpa putus. */
  ea_beam: () => { /* REVISI: bukan lagi dengung gergaji (sawtooth bergetar cepat) — kini dentuman pembuka + raungan berkas energi yang dalam & megah */ noise(0.12, 0.42, "highpass", 1600, 7000, 0.7); voice({ f: 70, f2: 28, dur: 1.4, type: "sine", vol: 0.55, ff: 300, att: 0.004, rel: 1.1 }); voice({ f: 46, f2: 52, dur: 3.0, type: "sine", vol: 0.34, ff: 180, att: 0.15, rel: 0.7 }); voice({ f: 92, f2: 104, dur: 3.0, type: "triangle", vol: 0.1, ff: 600, att: 0.2, rel: 0.7, trem: 3, depth: 0.25, det: 7 }); voice({ f: 138, f2: 156, dur: 2.9, type: "triangle", vol: 0.045, ff: 900, att: 0.3, rel: 0.6, det: -9 }); nz({ dur: 3.0, vol: 0.3, type: "lowpass", f: 700, f2: 1100, q: 0.6, att: 0.08, rel: 0.7, trem: 2.2, trem2: 3.4, depth: 0.35 }); nz({ dur: 2.9, vol: 0.1, type: "bandpass", f: 2600, f2: 3400, q: 0.9, att: 0.25, rel: 0.6, trem: 1.6, depth: 0.4 }); voice({ f: 880, f2: 1320, dur: 2.8, type: "sine", vol: 0.018, ff: 5000, att: 0.6, rel: 0.6 }); thunderRoll(0.22, 2.4, 0.15); zap(8, 2.6, 0.07, 0.2); },
  /** F Ea "Pilar Pemisah Langit": langit robek, gemuruh turun. */
  ea_sky: () => { voice({ f: 1400, f2: 180, dur: 1.4, type: "sawtooth", vol: 0.05, filt: "bandpass", ff: 2600, ff2: 500, q: 3, drive: 2, att: 0.05 }); nz({ dur: 1.4, vol: 0.3, type: "lowpass", f: 2200, f2: 150, q: 0.8, att: 0.06, trem: 8, trem2: 3, depth: 0.5 }); voice({ f: 44, f2: 30, dur: 1.4, type: "sine", vol: 0.38, ff: 220, att: 0.05 }); zap(10, 1.0, 0.12, 0.05); },
  ea_pillar: () => { noise(0.1, 0.34, "highpass", 1800, 6000, 0.7); voice({ f: 66, f2: 26, dur: 1.0, type: "sine", vol: 0.5, ff: 400, att: 0.004, rel: 0.85 }); nz({ dur: 1.0, vol: 0.32, type: "lowpass", f: 1500, f2: 90, q: 0.8, rel: 0.85, trem: 10, depth: 0.4 }); zap(8, 0.6, 0.1, 0.02); },
  /** R Ea "Bor Dimensi": terjangan bor ruang. */
  ea_drill: () => { /* REVISI: terjangan Ea = desir topan menderu + dentum (tanpa bunyi gergaji) */ noise(0.08, 0.32, "highpass", 1800, 6000, 0.7); nz({ dur: 0.9, vol: 0.34, type: "bandpass", f: 300, f2: 1800, q: 0.7, att: 0.05, rel: 0.5, trem: 4, depth: 0.3 }); nz({ dur: 0.7, vol: 0.12, type: "highpass", f: 2500, f2: 5200, q: 0.6, att: 0.1, rel: 0.3 }); voice({ f: 58, f2: 34, dur: 0.8, type: "sine", vol: 0.42, ff: 260, att: 0.01, rel: 0.6 }); voice({ f: 116, f2: 170, dur: 0.7, type: "triangle", vol: 0.06, ff: 900, att: 0.06, rel: 0.4 }); zap(4, 0.5, 0.08, 0.05); },
  /** Retakan petir merah pendek (pengganti bunyi "thunder" yang diulang). */
  ea_crack: () => { zap(9, 0.25, 0.14); nz({ dur: 0.6, vol: 0.14, type: "lowpass", f: 900, f2: 120, q: 0.7, delay: 0.03 }); },
  /** Merodach: cabut & terjang — desing suci + hantaman berat. */
  gil_mero: () => { nz({ dur: 0.5, vol: 0.26, type: "bandpass", f: 700, f2: 5200, q: 1.3, att: 0.02, rel: 0.35 }); [1046, 1568, 2093].forEach((f, i) => voice({ f, dur: 0.7, type: "sine", vol: 0.04, ff: 6000, delay: 0.02 + i * 0.03, trem: 8, depth: 0.3 })); voice({ f: 70, f2: 35, dur: 0.6, type: "sine", vol: 0.34, ff: 300, att: 0.005 }); },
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
  // REVISI ANTI KRESEK: desis highpass keras & gelombang kotak diganti dentum lowpass + segitiga (tidak "pecah" saat beruntun)
  // REVISI ODA: bass mesiu menggelegar (dentum sub 70→30 Hz) — tetap lowpass supaya tidak kresek saat beruntun
  teppo: () => { noise(0.1, 0.26, "lowpass", 2600, 500, 1); tone(75, 0.45, "sine", 0.38, 30); tone(140, 0.22, "triangle", 0.12, 50); noise(0.55, 0.08, "lowpass", 600, 150, 1, 0.06); },
  /** 10. katana: tebasan katana — desing tipis bersih bernada tinggi */
  // REVISI ANTI KRESEK: desing di 2–5 kHz (dulu desis 3.8–9 kHz yang terdengar seperti kresek saat tebasan beruntun)
  katana: () => { noise(0.16, 0.13, "bandpass", 2400, 5200, 1.2); tone(2400, 0.14, "sine", 0.045, 3200); tone(1200, 0.1, "triangle", 0.03, 1800); },
  /** 11. taiko: dentum taiko perang */
  taiko: () => { tone(70, 0.6, "sine", 0.4, 42); noise(0.12, 0.2, "lowpass", 400, 120, 1); tone(140, 0.2, "triangle", 0.08, 90); },
  // ---------------------------------------------------------------- REVISI SFX HERO: TIAP HERO PUNYA SUARA SENDIRI
  // ARTHUR — angin terkompresi + baja suci; Excalibur menggelegar
  arthur_slash: () => { noise(0.2, 0.24, "bandpass", 1400, 4200, 1.6); tone(900, 0.14, "triangle", 0.06, 1700); tone(2600, 0.1, "sine", 0.03, 3400, 0.02); },
  arthur_holy_slash: () => { noise(0.2, 0.2, "bandpass", 1800, 4600, 1.6); [1046, 1568].forEach((f, i) => tone(f, 0.35, "sine", 0.06, f * 1.01, i * 0.03)); tone(520, 0.2, "triangle", 0.07, 900); },
  arthur_finisher: () => { noise(0.35, 0.3, "bandpass", 900, 3600, 1.2); tone(160, 0.35, "sine", 0.3, 60); noise(0.25, 0.18, "lowpass", 900, 150, 1, 0.05); },
  arthur_holy_boom: () => { tone(110, 0.6, "sine", 0.38, 45); noise(0.35, 0.25, "lowpass", 1600, 160); [784, 1175, 1568].forEach((f, i) => tone(f, 0.7, "sine", 0.06, f, 0.04 + i * 0.05)); },
  arthur_air: () => { noise(0.6, 0.3, "bandpass", 300, 3800, 1.4); noise(0.4, 0.16, "highpass", 2000, 6000, 1, 0.1); tone(140, 0.5, "sine", 0.18, 260); },
  arthur_dash_slash: () => { noise(0.32, 0.32, "bandpass", 700, 5200, 1.5); tone(1300, 0.18, "triangle", 0.06, 2600, 0.08); tone(90, 0.3, "sine", 0.22, 50, 0.1); },
  arthur_air_burst: () => { tone(70, 0.7, "sine", 0.42, 30); noise(0.6, 0.34, "bandpass", 2400, 300, 1); noise(0.3, 0.14, "highpass", 3000, 7000, 1, 0.05); },
  arthur_seal: () => { [523, 784, 1046].forEach((f, i) => tone(f, 0.8, "sine", 0.07, f, i * 0.06)); tone(262, 0.6, "triangle", 0.08, 262); noise(0.3, 0.1, "highpass", 3500, 7000, 1); },
  arthur_seal_break: () => { for (let i = 0; i < 5; i++) tone(1400 + i * 260, 0.25, "triangle", 0.045, 900, i * 0.04); tone(196, 0.9, "sine", 0.22, 98); noise(0.5, 0.2, "bandpass", 2600, 700, 2); },
  excal_unseal: () => { [196, 294, 392, 587, 784].forEach((f, i) => tone(f, 1.6, "sine", 0.08, f * 1.005, i * 0.12)); tone(98, 1.6, "sine", 0.2, 98); noise(1.4, 0.12, "bandpass", 400, 4000, 2); },
  /** Excalibur — pengisian: angin berputar makin tinggi + paduan suara suci */
  excal_charge: () => { noise(1.5, 0.22, "bandpass", 200, 3200, 2); tone(110, 1.5, "sawtooth", 0.06, 440); [440, 554, 659, 880].forEach((f, i) => tone(f, 1.6, "sine", 0.06, f * 1.5, 0.1 + i * 0.12)); tone(55, 1.5, "sine", 0.25, 80); },
  excal_beam: () => { noise(1.2, 0.3, "bandpass", 1200, 300, 0.8); tone(220, 1.2, "sawtooth", 0.08, 110); tone(880, 1.0, "sine", 0.07, 1320); tone(62, 1.2, "sine", 0.35, 40); },
  excal_shine: () => { [1318, 1760, 2637].forEach((f, i) => tone(f, 0.9, "sine", 0.05, f, i * 0.05)); },
  /** Excalibur — LEDAKAN: dentum sub-bass berlapis + retakan + gemuruh panjang + kilau suci */
  excal_boom: () => {
    tone(55, 2.6, "sine", 0.6, 22); tone(38, 2.9, "sine", 0.5, 18, 0.04); tone(110, 0.9, "triangle", 0.2, 40);
    noise(0.12, 0.4, "lowpass", 4000, 900, 1); noise(2.6, 0.42, "lowpass", 700, 50, 1, 0.04); noise(1.2, 0.18, "bandpass", 1800, 300, 1.5, 0.1);
    [523, 784, 1046, 1568].forEach((f, i) => tone(f, 1.6, "sine", 0.05, f, 0.15 + i * 0.06));
  },
  // GHOST — suara hantu: ratapan bergetar, bisikan, desau dingin
  ghost_slash: () => { noise(0.28, 0.2, "bandpass", 500, 2200, 2); tone(620, 0.3, "sine", 0.06, 360); tone(930, 0.25, "sine", 0.035, 520, 0.03); },
  ghost_thrust: () => { noise(0.22, 0.22, "bandpass", 300, 1800, 2.5); tone(300, 0.25, "sine", 0.08, 700); },
  ghost_heavy: () => { tone(90, 0.7, "sine", 0.4, 36); noise(0.5, 0.26, "lowpass", 900, 90, 1); tone(440, 0.7, "sine", 0.06, 220, 0.05); tone(466, 0.7, "sine", 0.05, 233, 0.05); },
  ghost_arrow: () => { noise(0.25, 0.14, "bandpass", 900, 2800, 3); tone(760, 0.35, "sine", 0.05, 500); },
  ghost_arrow_cursed: () => { noise(0.3, 0.16, "bandpass", 700, 2600, 3); tone(520, 0.45, "sawtooth", 0.035, 260); tone(554, 0.45, "sine", 0.05, 277); },
  ghost_swap: () => { noise(0.4, 0.12, "bandpass", 2400, 900, 4); tone(880, 0.4, "sine", 0.05, 660); tone(932, 0.4, "sine", 0.04, 698, 0.05); },
  ghost_dash: () => { noise(0.35, 0.18, "bandpass", 1600, 400, 2); tone(500, 0.35, "sine", 0.06, 260); },
  /** Jeritan arwah — ratapan naik-turun berlapis (seperti hantu menjerit) */
  ghost_wail: () => {
    [[420, 780], [560, 980], [700, 1240]].forEach(([a, b], i) => { tone(a!, 0.45, "sine", 0.07, b!, i * 0.02); tone(b!, 0.9, "sine", 0.06, a! * 0.8, 0.45 + i * 0.02); });
    noise(1.2, 0.12, "bandpass", 1200, 500, 3); tone(70, 1.0, "sine", 0.2, 40);
  },
  /** Kutukan Darah — dengung gelap + detak jantung + ratapan */
  ghost_curse: () => {
    tone(55, 2.2, "sawtooth", 0.06, 41); tone(58, 2.2, "sine", 0.18, 44);
    [0, 0.22, 0.75, 0.97].forEach((d) => tone(62, 0.18, "sine", 0.3, 40, d));
    tone(660, 1.4, "sine", 0.05, 330, 0.3); tone(699, 1.4, "sine", 0.04, 349, 0.35); noise(1.6, 0.1, "bandpass", 800, 300, 3);
  },
  ghost_blood_burst: () => { tone(70, 1.0, "sine", 0.45, 28); noise(0.7, 0.3, "lowpass", 1200, 100, 1); noise(0.4, 0.14, "bandpass", 600, 200, 4, 0.05); tone(392, 1.0, "sine", 0.05, 196, 0.1); },
  // ALI — pedang Zulfikar & pasir gurun
  // ===== HERO BARU Rukkhadevata (Dendro): kretek pepohonan, desir daun, denting kristal Irminsul =====
  rukkha_atk: () => { noise(0.2, 0.09, "bandpass", 2200, 5200, 1.4); crackle(3, 0.08, 0.1, 600, 1300); tone(1568, 0.28, "sine", 0.028, 2093); },
  rukkha_hit: () => { noise(0.1, 0.1, "bandpass", 1400, 700, 2); crackle(2, 0.05, 0.12, 500, 1100); tone(1175, 0.18, "sine", 0.03, 1568); },
  rukkha_creak: () => { creak(0.5, 0.22, 170, 420); crackle(6, 0.4, 0.12, 400, 1200); },
  rukkha_root: () => { tone(68, 0.55, "sine", 0.4, 36); noise(0.32, 0.22, "lowpass", 900, 120, 1); crackle(12, 0.35, 0.14, 350, 1500); noise(0.45, 0.06, "highpass", 4200, 7000, 1, 0.08); },
  // REVISI audio MEGAH Rukkhadevata: paduan suara (sine+triangle sedikit detune), petikan harpa naik, gong bumi rendah
  rukkha_e: () => {
    [[523, 0], [659, 0.04], [784, 0.08]].forEach(([f, d]) => { tone(f!, 1.6, "sine", 0.04, f! * 1.001, d!); tone(f! * 1.006, 1.6, "triangle", 0.022, f! * 1.004, d! + 0.02); tone(f! * 0.5, 1.5, "sine", 0.03, f! * 0.5, d!); });
    [1047, 1175, 1319, 1568, 1760, 2093].forEach((f, i) => tone(f, 0.55, "triangle", 0.035, f, 0.05 + i * 0.055));
    noise(1.1, 0.07, "bandpass", 2800, 6200, 1.2); creak(0.7, 0.12, 140, 300, 0.05); crackle(10, 0.7, 0.08, 400, 1400, 0.05);
    tone(65, 1.2, "sine", 0.3, 49); noise(0.6, 0.1, "lowpass", 400, 90, 1);
  },
  rukkha_chain: () => { tone(1319, 0.3, "triangle", 0.045, 1760); tone(1976, 0.22, "sine", 0.025, 2637, 0.03); crackle(5, 0.12, 0.12, 500, 1600); },
  rukkha_needle: () => { [2637, 2349, 1976].forEach((f, i) => tone(f, 0.45, "sine", 0.03, f * 0.5, i * 0.07)); noise(0.5, 0.07, "highpass", 3800, 1800, 1); },
  rukkha_q: () => {
    // gong bumi + gemuruh akar
    tone(49, 3.0, "sine", 0.4, 41); tone(98, 2.4, "sine", 0.14, 82, 0.05); noise(1.4, 0.16, "lowpass", 600, 80, 1);
    creak(2.3, 0.16, 90, 260); creak(1.6, 0.1, 210, 120, 0.5); crackle(26, 2.4, 0.09, 300, 1600);
    // paduan suara suci dua akor (C mayor → F mayor add9) dengan detune lembut = efek "choir"
    [[262, 330, 392, 523], [349, 440, 523, 784]].forEach((ch, c) => ch.forEach((f, i) => {
      const d = 0.25 + c * 1.3 + i * 0.03;
      tone(f, 1.7, "sine", 0.045, f, d); tone(f * 1.005, 1.7, "triangle", 0.025, f * 1.005, d + 0.015); tone(f * 0.995, 1.7, "sine", 0.025, f * 0.995, d + 0.03);
    }));
    // harpa: arpeggio naik lalu turun
    [523, 659, 784, 1047, 1319, 1568, 2093, 1568, 1319, 1047].forEach((f, i) => tone(f, 0.7, "triangle", 0.035, f, 0.3 + i * 0.09));
    // kilau kristal Irminsul di puncak
    [2637, 3136, 3520].forEach((f, i) => tone(f, 1.2, "sine", 0.02, f * 1.002, 1.5 + i * 0.08));
    noise(3.0, 0.06, "bandpass", 1800, 5200, 0.9, 0.2);
  },
  rukkha_chime: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.8, "triangle", 0.035, f, i * 0.06)); noise(0.6, 0.04, "highpass", 5000, 8000, 1, 0.1); },
  rukkha_grove: () => { [[523, 527], [659, 664], [784, 789]].forEach(([a, b], i) => { tone(a!, 2.0, "sine", 0.035, a!, i * 0.15); tone(b!, 2.0, "sine", 0.03, b!, i * 0.15 + 0.02); }); noise(2.0, 0.05, "bandpass", 1500, 3800, 0.8); },
  // ===== REVISI Rukkhadevata: padang rumput tumbuh (desir rumput + kicau lonceng) & reaksi Lunar Bloom (denting bulan + air)
  rukkha_grass: () => { noise(1.4, 0.09, "bandpass", 2600, 5200, 0.7); crackle(14, 1.2, 0.08, 800, 2200); [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.2, "sine", 0.035, f * 1.003, i * 0.12)); tone(110, 0.9, "sine", 0.18, 130); },
  lunar_bloom: () => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 1.1, "sine", 0.04, f * 0.998, i * 0.04)); noise(0.5, 0.12, "bandpass", 1200, 400, 2, 0.02); tone(196, 0.8, "triangle", 0.12, 147, 0.05); },
  // ===== HERO BARU Firman (Air): gemericik air, halaman grimoire, rantai berat, desis water jet =====
  firman_shot: () => { noise(0.16, 0.12, "bandpass", 1600, 3600, 2); tone(880, 0.14, "sine", 0.04, 1320); tone(330, 0.12, "sine", 0.05, 520); },
  firman_hit: () => { noise(0.14, 0.12, "bandpass", 900, 400, 2.5); tone(520, 0.12, "sine", 0.04, 260); },
  firman_spout: () => { tone(70, 0.6, "sine", 0.38, 140); noise(0.8, 0.22, "bandpass", 700, 2400, 0.8); noise(0.5, 0.08, "highpass", 4000, 6500, 1, 0.12); },
  firman_chain: () => { for (let i = 0; i < 6; i++) { tone(1900 - i * 120, 0.12, "triangle", 0.03, 1500 - i * 100, i * 0.05); noise(0.08, 0.08, "highpass", 3500, 2500, 1, i * 0.05); } tone(65, 0.7, "sine", 0.3, 40, 0.3); noise(0.6, 0.14, "bandpass", 500, 1600, 1, 0.25); },
  firman_page: () => { for (let i = 0; i < 5; i++) noise(0.12, 0.08, "bandpass", 2400 + i * 300, 1200, 1.5, i * 0.07); [311, 370, 466, 554].forEach((f, i) => tone(f, 1.8, "sine", 0.05, f * 0.94, 0.3 + i * 0.1)); tone(55, 2.0, "sawtooth", 0.05, 46, 0.3); [1865, 2217, 2489].forEach((f, i) => tone(f, 0.5, "sine", 0.02, f * 1.5, 0.5 + i * 0.15)); },
  firman_draw: () => { tone(2400, 0.5, "triangle", 0.04, 1600); noise(0.6, 0.14, "bandpass", 3000, 900, 1.2); tone(98, 0.8, "sine", 0.25, 62, 0.1); noise(0.5, 0.1, "bandpass", 800, 2400, 1, 0.2); },
  // HERO BARU Xbalaque (Pyro): tinju berat, deru api, retakan tanah, meteor & ledakan nuke
  xbal_punch: () => { noise(0.12, 0.22, "lowpass", 900, 300, 1, 0); tone(140, 0.12, "sine", 0.2, 60); noise(0.18, 0.08, "bandpass", 2400, 900, 1.2, 0.02); },
  xbal_heavy: () => { tone(110, 0.25, "sine", 0.3, 45); noise(0.3, 0.24, "lowpass", 1200, 250, 1); noise(0.4, 0.1, "bandpass", 1800, 600, 1.4, 0.04); },
  xbal_aura: () => { noise(0.9, 0.2, "lowpass", 400, 2200, 1.2); tone(70, 1.0, "sawtooth", 0.06, 140); tone(55, 1.0, "sine", 0.26, 90, 0.05); noise(0.7, 0.1, "bandpass", 2600, 1200, 1, 0.3); },
  xbal_beam: () => { tone(220, 0.6, "sawtooth", 0.05, 660); noise(1.6, 0.18, "bandpass", 700, 1500, 0.9, 0.5); tone(58, 1.4, "sine", 0.24, 44, 0.5); noise(1.3, 0.08, "highpass", 3200, 4800, 0.8, 0.55); },
  xbal_crack: () => { noise(0.35, 0.28, "lowpass", 2600, 300, 1); tone(80, 0.4, "sine", 0.28, 38); noise(0.25, 0.12, "bandpass", 3600, 1400, 2, 0.05); },
  xbal_boom: () => { tone(72, 0.7, "sine", 0.34, 30); noise(0.8, 0.3, "lowpass", 1600, 160, 1); noise(0.6, 0.12, "bandpass", 900, 300, 1, 0.08); },
  xbal_launch: () => { tone(60, 0.5, "sine", 0.3, 120); noise(1.1, 0.22, "bandpass", 300, 3200, 0.9); noise(0.9, 0.08, "highpass", 4000, 7000, 0.8, 0.2); },
  xbal_meteor: () => { noise(2.0, 0.2, "lowpass", 300, 1400, 1.1); tone(48, 2.0, "sawtooth", 0.05, 70); tone(40, 2.0, "sine", 0.26, 55); noise(1.6, 0.1, "bandpass", 2200, 700, 1, 0.4); },
  // REVISI: audio api khusus Xbalaque — desis kilat api saat mengejar, raungan kobaran api saat terbang,
  // siulan meteor menukik, dan gemuruh inferno panjang setelah ledakan meteor.
  xbal_dash: () => { noise(0.28, 0.2, "bandpass", 900, 3800, 1.1); crackle(6, 0.25, 0.08, 1200, 3200); tone(180, 0.2, "sine", 0.08, 90); },
  xbal_flame: () => { noise(2.4, 0.22, "lowpass", 260, 900, 0.8); noise(2.2, 0.12, "bandpass", 520, 1400, 0.7, 0.1); crackle(40, 2.3, 0.1, 700, 2600, 0.1); tone(46, 2.4, "sawtooth", 0.04, 62); tone(38, 2.4, "sine", 0.2, 50); },
  xbal_dive: () => { tone(1400, 1.2, "sine", 0.06, 180); noise(1.3, 0.24, "bandpass", 3200, 300, 1.2); noise(1.2, 0.16, "lowpass", 400, 1600, 0.8); crackle(20, 1.2, 0.09, 900, 2400); },
  xbal_inferno: () => { tone(34, 3.2, "sine", 0.4, 22, 0.05); noise(3.4, 0.26, "lowpass", 900, 70, 0.8, 0.1); crackle(70, 3.3, 0.12, 500, 2200, 0.2); noise(2.6, 0.1, "bandpass", 1800, 500, 0.9, 0.4); tone(70, 1.4, "triangle", 0.14, 28, 0.3); },
  xbal_nuke: () => { tone(52, 1.6, "sine", 0.42, 22); noise(2.2, 0.34, "lowpass", 2400, 90, 0.9); noise(1.6, 0.14, "bandpass", 700, 160, 1, 0.12); tone(90, 0.9, "triangle", 0.12, 30, 0.05); },
  // HERO BARU Berserker Heracles: ayunan berat, daging tertebas, hantaman tanah, raungan buas, tangkisan, amukan, Nine Lives, God Hand
  herc_swing: () => { noise(0.3, 0.26, "bandpass", 420, 1400, 0.9); noise(0.22, 0.12, "lowpass", 900, 260, 1, 0.04); tone(70, 0.22, "sine", 0.12, 45); },
  herc_flesh: () => { noise(0.18, 0.3, "lowpass", 1300, 260, 1.2); tone(95, 0.16, "sine", 0.3, 40); noise(0.14, 0.12, "bandpass", 2400, 900, 2.2, 0.02); crackle(4, 0.12, 0.06, 300, 900, 0.03); },
  herc_slam: () => { tone(48, 0.9, "sine", 0.48, 24); noise(1.0, 0.36, "lowpass", 1800, 90, 0.9); crackle(22, 0.9, 0.12, 200, 1100, 0.05); noise(0.5, 0.14, "bandpass", 600, 200, 1, 0.08); },
  herc_roar: () => { tone(82, 1.1, "sawtooth", 0.1, 58); tone(123, 1.0, "sawtooth", 0.06, 88, 0.03); noise(1.1, 0.22, "bandpass", 520, 300, 1.4); noise(0.9, 0.1, "lowpass", 300, 120, 1, 0.1); tone(41, 1.2, "sine", 0.26, 33); },
  herc_guard: () => { tone(220, 0.25, "square", 0.04, 140); noise(0.3, 0.16, "bandpass", 1200, 500, 1.6); tone(60, 0.4, "sine", 0.2, 45); },
  herc_counter: () => { tone(1800, 0.12, "square", 0.05, 600); noise(0.25, 0.3, "bandpass", 2600, 800, 2); tone(110, 0.3, "sine", 0.3, 50, 0.02); },
  herc_rage: () => { tone(36, 1.4, "sawtooth", 0.08, 54); noise(1.3, 0.2, "lowpass", 260, 1200, 0.8); crackle(26, 1.2, 0.08, 400, 1500, 0.15); tone(30, 1.4, "sine", 0.3, 40); },
  herc_nine: () => { tone(66, 0.7, "sawtooth", 0.1, 44); noise(0.8, 0.24, "bandpass", 300, 1800, 0.9); tone(33, 0.9, "sine", 0.32, 26); },
  herc_nine_fin: () => { tone(30, 2.0, "sine", 0.5, 18, 0.02); noise(2.2, 0.36, "lowpass", 2600, 60, 0.8); crackle(50, 2.0, 0.14, 180, 1200, 0.1); noise(1.4, 0.14, "bandpass", 900, 220, 1, 0.2); },
  // REVISI Berserker voice & SFX baru
  herc_mad: () => { beastRoar(1.5, 0.16, 92, 64); noise(0.5, 0.12, "lowpass", 600, 120, 1, 0.1); },
  herc_bellow: () => { beastRoar(0.5, 0.12, 110, 90); beastRoar(1.7, 0.18, 88, 58, 0.45); tone(32, 2.0, "sine", 0.3, 22, 0.4); },
  herc_war: () => { beastRoar(0.8, 0.15, 100, 74); noise(0.7, 0.18, "lowpass", 900, 140, 0.9, 0.25); },
  herc_ram: () => { tone(44, 1.0, "sine", 0.55, 22); noise(0.9, 0.42, "lowpass", 2200, 80, 0.9); crackle(30, 0.8, 0.14, 180, 1200, 0.02); noise(0.3, 0.2, "bandpass", 3000, 700, 1.4); tone(90, 0.4, "square", 0.08, 40); },
  herc_blink: () => { noise(0.16, 0.22, "bandpass", 3200, 700, 1.8); noise(0.12, 0.12, "highpass", 5000, 8000, 1, 0.02); tone(140, 0.12, "sine", 0.18, 60); },
  herc_revive: () => { tone(55, 1.8, "sine", 0.34, 110); tone(220, 1.6, "triangle", 0.06, 440, 0.2); noise(1.6, 0.18, "lowpass", 300, 2000, 0.8, 0.1); tone(330, 1.2, "sine", 0.05, 660, 0.5); },
  // REVISI Ultimate Enkidu: rantai kecil saling menganyam → badan rantai raksasa ditempa → ujung tombak menyatu
  // REVISI v40 Firman Shadow of Vanitas: tebasan bayangan, kedipan teleport, tusukan, benang slime, aura, barier raksasa, nuklir
  shadow_slash: () => { noise(0.2, 0.26, "bandpass", 2600, 600, 1.6); noise(0.16, 0.1, "lowpass", 900, 200, 1, 0.03); tone(150, 0.16, "sine", 0.12, 60); },
  shadow_heavy: () => { noise(0.32, 0.32, "bandpass", 1800, 300, 1.2); tone(70, 0.45, "sine", 0.34, 30); noise(0.22, 0.2, "lowpass", 1200, 180, 1, 0.04); crackle(6, 0.15, 0.06, 300, 900, 0.03); },
  shadow_blink: () => { noise(0.1, 0.22, "highpass", 4200, 9000, 1.4); tone(1400, 0.08, "sine", 0.05, 300); noise(0.14, 0.12, "bandpass", 900, 3000, 2, 0.04); },
  shadow_stab: () => { noise(0.12, 0.28, "bandpass", 3400, 900, 2.2); tone(210, 0.12, "sine", 0.16, 70, 0.02); noise(0.12, 0.12, "lowpass", 1100, 260, 1, 0.03); },
  /** REVISI v41: benang LASER biru memancar ke segala arah — desing laser tipis bertumpuk + dengung listrik */
  shadow_thread: () => {
    for (let i = 0; i < 7; i++) voice({ f: 1800 + i * 260, f2: 5200 + i * 300, dur: 0.38, type: "sine", vol: 0.035, ff: 9000, att: 0.005, rel: 0.3, delay: i * 0.035 });
    voice({ f: 3200, f2: 900, dur: 0.6, type: "sawtooth", vol: 0.03, filt: "bandpass", ff: 3000, ff2: 1500, q: 3, att: 0.01, rel: 0.45, delay: 0.05 });
    nz({ dur: 0.7, vol: 0.12, type: "highpass", f: 4200, f2: 7000, q: 0.8, att: 0.01, rel: 0.5, trem: 40, depth: 0.5 });
    voice({ f: 92, f2: 70, dur: 0.7, type: "sawtooth", vol: 0.08, ff: 500, drive: 2, att: 0.01, rel: 0.5 });
    zap(6, 0.4, 0.06);
  },
  shadow_pierce: () => { crackle(80, 0.35, 0.09, 1500, 5200); noise(0.4, 0.24, "bandpass", 2400, 700, 1.4); tone(80, 0.4, "sine", 0.24, 40, 0.02); noise(0.3, 0.14, "lowpass", 1300, 200, 1, 0.05); },
  shadow_sovereign: () => { tone(46, 1.4, "sawtooth", 0.07, 38); tone(92, 1.2, "sine", 0.1, 69, 0.05); noise(1.3, 0.16, "lowpass", 260, 900, 0.8); tone(740, 1.0, "sine", 0.03, 555, 0.2); },
  /** REVISI v63 — "I AM...": barier ±3,4 dtk MENGALIR MULUS (dulu terasa "nyendat-nyendat"): semua tremolo cepat,
   *  detak jantung beruntun, ping kristal acak & desis listrik putus-putus DIHAPUS. Kini satu gelombang suara yang
   *  terus membesar: dengung bumi + akor kristal berdetune (kilau dari ketukan detune, bukan potongan volume) +
   *  arus cahaya naik + paduan suara gelap 3 tingkat yang masuk perlahan; 0,8 dtk terakhir hisapan udara memuncak.
   *  Ekor 0,35 dtk MELEBUR ke DUAR (crossfade) → tidak ada jeda hening sepersekian detik sebelum ledakan.
   *  Mengikuti durasi kubah (const D = FIRMAN_SHADOW.ult.dome). */
  shadow_barrier: () => {
    const D = FIRMAN_SHADOW.ult.dome, k = D / 3, X = 0.35;
    // dengung bumi & tekanan udara — naik pelan, napas lambat sangat halus (0,5 Hz, kedalaman kecil)
    voice({ f: 31, f2: 47, dur: D + X, type: "sawtooth", vol: 0.16, ff: 160, ff2: 1000, drive: 2.5, att: 1.0, rel: X + 0.1, trem: 0.5, trem2: 0.9, depth: 0.1 });
    voice({ f: 39, f2: 55, dur: D + X, type: "sine", vol: 0.28, att: 0.9, rel: X + 0.1 });
    voice({ f: 62, f2: 92, dur: D + X, type: "triangle", vol: 0.06, ff: 700, att: 1.1, rel: X + 0.1 });
    // dinding kristal: akor kaca berpasangan (detune ±6 sen) → berkilau lembut tanpa terputus
    [523, 659, 784, 988, 1175].forEach((f, i) => {
      voice({ f, f2: f * 1.26, dur: D + X - 0.05, type: "triangle", vol: 0.016, ff: 6500, att: 1.0 + i * 0.15, rel: X + 0.15, det: -6 });
      voice({ f, f2: f * 1.26, dur: D + X - 0.05, type: "sine", vol: 0.012, att: 1.1 + i * 0.15, rel: X + 0.15, det: 7 });
    });
    voice({ f: 3136, f2: 3520, dur: D + X - 0.4, type: "sine", vol: 0.012, att: 1.6, rel: X + 0.2, delay: 0.4, det: 4 });
    voice({ f: 3136, f2: 3520, dur: D + X - 0.4, type: "sine", vol: 0.012, att: 1.6, rel: X + 0.2, delay: 0.4, det: -4 });
    // arus cahaya merambat dari lantai ke puncak (desau naik kontinu)
    nz({ dur: D + X - 0.2, vol: 0.11, type: "bandpass", f: 500, f2: 2600, q: 1.6, att: 1.2, rel: X + 0.2, delay: 0.2 });
    nz({ dur: D + X - 0.6, vol: 0.05, type: "highpass", f: 3500, f2: 8000, q: 0.7, att: 1.4, rel: X + 0.2, delay: 0.6 });
    // paduan suara gelap memanjat 3 tingkat (masuk perlahan, saling menyambung)
    [[147, 0.0], [175, 0.9 * k], [208, 1.8 * k]].forEach(([f, d]) => {
      [1, 1.5, 2].forEach((m, j) => voice({ f: f! * m, f2: f! * m * 1.06, dur: D + X - d!, type: "sawtooth", vol: 0.024 - j * 0.005, filt: "bandpass", ff: 800 + j * 400, q: 2.0, att: 0.9, rel: X + 0.15, det: j % 2 ? 7 : -7, delay: d! }));
    });
    // MEMUNCAK: hisapan udara & lengkingan naik yang memuncak di D lalu melebur ke DUAR
    voice({ f: 140, f2: 2200, dur: 0.8 + X, type: "sawtooth", vol: 0.08, ff: 600, ff2: 7000, drive: 1.6, att: 0.8, rel: X, delay: D - 0.8 });
    voice({ f: 55, f2: 240, dur: 0.8 + X, type: "sine", vol: 0.3, att: 0.8, rel: X, delay: D - 0.8 });
    nz({ dur: 1.2 + X, vol: 0.42, type: "lowpass", f: 180, f2: 10000, q: 1.0, att: 1.15, rel: X, delay: D - 1.2 });
  },
  /** REVISI v63 — "...ATOMIC" MENGIKUTI PANJANG LEDAKAN (blast + tail + ±1,8 dtk memudar): kilau putih → hantaman SUB →
   *  gelombang kedua → dengung kolom cahaya "sreeeng" yang menyala kontinu SELAMA kolom bertahan → saat kolom MENGECIL
   *  nadanya naik & menipis, desau udara tersedot ke berkas → kilau berkas tipis memudar halus saat kamera kembali.
   *  Dengung "baling-baling" bertremolo (wub-wub, terasa putus-putus) DIHAPUS, diganti gemuruh halus. */
  shadow_nuke: () => {
    const B = FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail, H = Math.min(2.8, B * 0.55), END = B + 1.8;
    // kilau cahaya menyebar: nada kaca tinggi yang mekar + desis terang
    [1320, 1760, 2640].forEach((f, i) => voice({ f, f2: f * 0.5, dur: 1.6, type: "sine", vol: 0.05 - i * 0.012, att: 0.01, rel: 1.4 }));
    nz({ dur: 1.4, vol: 0.3, type: "bandpass", f: 4200, f2: 1600, q: 0.7, att: 0.03, rel: 1.2 }); // REVISI v64: desis kilau dilembutkan
    // hantaman awal: satu retakan tegas + bodi
    noise(0.12, 0.7, "highpass", 1200, 8000, 0.6);
    voice({ f: 95, f2: 28, dur: 0.6, type: "square", vol: 0.4, ff: 900, ff2: 90, drive: 7, att: 0.002, rel: 0.55 });
    // SUB utama — DOOOM berat panjang
    voice({ f: 60, f2: 16, dur: 3.9, type: "sine", vol: 1.0, ff: 300, att: 0.004, rel: 3.6 });
    voice({ f: 47, f2: 18, dur: 3.2, type: "sawtooth", vol: 0.34, ff: 1300, ff2: 50, drive: 6, att: 0.005, rel: 3.0 });
    nz({ dur: 3.8, vol: 0.7, type: "lowpass", f: 4200, f2: 40, q: 0.8, att: 0.004, rel: 3.6 });
    // gelombang kedua TERTUNDA (datang dari tepi barier)
    voice({ f: 52, f2: 20, dur: 2.6, type: "sine", vol: 0.6, ff: 260, att: 0.02, rel: 2.4, delay: 0.45 });
    noise(0.35, 0.45, "lowpass", 3200, 200, 0.8, 0.45);
    // desau angin cahaya menyapu keluar (pusaran angin di tanah)
    nz({ dur: 2.6, vol: 0.28, type: "bandpass", f: 4800, f2: 360, q: 1.0, delay: 0.15, att: 0.25, rel: 2.0 });
    nz({ dur: H + 0.8, vol: 0.12, type: "bandpass", f: 700, f2: 420, q: 0.9, delay: 0.3, att: 0.6, rel: 1.2 });
    // gemuruh bergulung & kristal barier berjatuhan
    thunderRoll(0.4, 3.0, 0.55);
    for (let i = 0; i < 10; i++) { const d = 0.1 + Math.random() * 1.6, f = 2400 + Math.random() * 3000; tone(f, 0.25, "sine", 0.018, f * 0.96, d); }
    crackle(24, 2.2, 0.06, 160, 1200, 0.3);
    // "SREEEENGGGG": dengung kolom cahaya KONTINU selama kolom menyala, nadanya naik & menipis saat kolom mengecil
    // REVISI v64: tetap nyaring & megah tapi DILEMBUTKAN (bukan dikecilkan): gergaji tajam → segitiga + sinus
    //  berlapis (chorus detune), filter lebih hangat, ditambah pad oktaf bawah & kilau harmonik sinus yang berkilau
    [1046, 1568, 2093].forEach((f, i) => {
      const v0 = 0.05 - i * 0.011, dt2 = i % 2 ? 9 : -9;
      voice({ f, f2: f * 1.06, dur: H, type: "triangle", vol: v0, ff: 2200, ff2: 3400, att: 0.12, rel: 0.2, det: dt2, delay: 0.05 });
      voice({ f, f2: f * 1.06, dur: H, type: "sine", vol: v0 * 0.9, att: 0.1, rel: 0.2, det: -dt2 * 0.6, delay: 0.05 });
      voice({ f: f * 1.06, f2: f * 1.5, dur: B - H + 0.6, type: "triangle", vol: v0, ff: 3400, ff2: 5200, att: 0.2, rel: 1.0, det: dt2, delay: 0.05 + H - 0.14 });
      voice({ f: f * 1.06, f2: f * 1.5, dur: B - H + 0.6, type: "sine", vol: v0 * 0.9, att: 0.2, rel: 1.0, det: -dt2 * 0.6, delay: 0.05 + H - 0.14 });
    });
    // pad hangat oktaf bawah (badan suara "sreeng" jadi penuh & lembut)
    voice({ f: 523, f2: 555, dur: H, type: "sine", vol: 0.07, att: 0.25, rel: 0.3, det: 6, delay: 0.05 });
    voice({ f: 523, f2: 555, dur: H, type: "sine", vol: 0.07, att: 0.25, rel: 0.3, det: -6, delay: 0.05 });
    voice({ f: 555, f2: 785, dur: B - H + 0.6, type: "sine", vol: 0.06, att: 0.3, rel: 1.0, delay: 0.05 + H - 0.14 });
    // kilau harmonik tinggi (berkilau halus, bukan desis)
    [3136, 4186].forEach((f, i) => voice({ f, f2: f * 1.04, dur: B, type: "sine", vol: 0.014 - i * 0.004, att: 0.4, rel: 1.2, det: i ? 7 : -7, delay: 0.1 }));
    nz({ dur: B, vol: 0.16, type: "bandpass", f: 2200, f2: 3400, q: 1.2, att: 0.15, rel: 1.2, delay: 0.05 });
    // gemuruh halus di bawah kolom (menggantikan dengung baling-baling bertremolo), meredup saat kolom mengecil
    voice({ f: 82, f2: 70, dur: B + 0.4, type: "triangle", vol: 0.16, ff: 520, ff2: 260, att: 1.1, rel: B - H + 0.4, delay: 0.5 });
    voice({ f: 41, f2: 35, dur: B + 0.4, type: "sine", vol: 0.2, att: 1.2, rel: B - H + 0.4, delay: 0.5 });
    // MENGECIL: udara tersedot ke berkas (desau naik) → "ting" lembut saat jadi berkas tipis
    nz({ dur: B - H + 0.2, vol: 0.16, type: "bandpass", f: 400, f2: 3200, q: 1.4, att: (B - H) * 0.8, rel: 0.4, delay: H });
    voice({ f: 2637, f2: 2637, dur: 1.4, type: "sine", vol: 0.03, att: 0.02, rel: 1.3, delay: B - 0.05 });
    // berkas cahaya tipis memudar halus sampai kamera kembali ke Shadow
    voice({ f: 2093, f2: 2350, dur: END - B + 0.3, type: "sine", vol: 0.022, att: 0.3, rel: END - B, delay: B - 0.3, det: 5 });
    voice({ f: 2093, f2: 2350, dur: END - B + 0.3, type: "sine", vol: 0.022, att: 0.3, rel: END - B, delay: B - 0.3, det: -5 });
    nz({ dur: END - B + 0.3, vol: 0.05, type: "highpass", f: 6000, f2: 9000, q: 0.7, att: 0.3, rel: END - B, delay: B - 0.3 });
  },
  /** REVISI v41 — C Abyssal Bloodthorn: genangan slime hitam menggelegak di tanah */
  shadow_spike_pool: () => {
    for (let i = 0; i < 10; i++) { const d = Math.random() * 0.45, f = 140 + Math.random() * 260; tone(f, 0.07, "sine", 0.08, f * 2.4, d); }
    nz({ dur: 0.55, vol: 0.24, type: "lowpass", f: 90, f2: 420, q: 1.2, att: 0.35, rel: 0.1 });
    voice({ f: 40, f2: 58, dur: 0.55, type: "sawtooth", vol: 0.12, ff: 260, ff2: 700, drive: 3, att: 0.3, rel: 0.1 });
    crackle(10, 0.45, 0.06, 200, 700);
  },
  /** duri menusuk tinggi: hantaman tanah + puluhan "SHNK" tajam + cipratan basah */
  shadow_spike: () => {
    noise(0.1, 0.45, "highpass", 1400, 6000, 0.8);
    voice({ f: 62, f2: 26, dur: 1.2, type: "sine", vol: 0.6, ff: 400, att: 0.003, rel: 1.0 });
    voice({ f: 90, f2: 40, dur: 0.6, type: "sawtooth", vol: 0.16, ff: 1200, ff2: 150, drive: 5, att: 0.004, rel: 0.5 });
    for (let i = 0; i < 12; i++) { const d = Math.random() * 0.22, f = 1800 + Math.random() * 2600; noise(0.09, 0.16, "bandpass", f, f * 0.5, 2.5, d); }
    for (let i = 0; i < 6; i++) noise(0.18, 0.14, "lowpass", 1400, 300, 1.4, 0.05 + Math.random() * 0.4);
    nz({ dur: 1.1, vol: 0.26, type: "lowpass", f: 1400, f2: 80, q: 0.8, att: 0.005, rel: 0.9 });
  },
  shadow_spike2: () => {
    voice({ f: 70, f2: 34, dur: 0.8, type: "sine", vol: 0.4, ff: 400, att: 0.003, rel: 0.6 });
    for (let i = 0; i < 8; i++) { const d = Math.random() * 0.18, f = 1500 + Math.random() * 2200; noise(0.08, 0.12, "bandpass", f, f * 0.5, 2.5, d); }
    for (let i = 0; i < 4; i++) noise(0.15, 0.1, "lowpass", 1200, 300, 1.4, 0.04 + Math.random() * 0.3);
  },
  enk_weave: () => { crackle(40, 1.4, 0.1, 1800, 5200); noise(1.4, 0.1, "highpass", 4200, 6400, 1, 0.1); tone(660, 1.2, "sine", 0.04, 990, 0.2); },
  enk_forge: () => { tone(88, 1.4, "sawtooth", 0.06, 132); noise(1.3, 0.16, "bandpass", 700, 1800, 1, 0.05); tone(440, 1.2, "sine", 0.06, 880, 0.2); crackle(20, 1.1, 0.08, 1200, 3600, 0.2); },
  enk_tip: () => { tone(1320, 0.9, "sine", 0.06, 1760); tone(990, 1.0, "triangle", 0.05, 1320, 0.1); noise(0.9, 0.12, "highpass", 5000, 8000, 1, 0.1); tone(66, 0.9, "sine", 0.3, 44, 0.2); },
  firman_sword: () => { noise(0.18, 0.2, "bandpass", 2600, 1200, 1.4); noise(0.2, 0.1, "bandpass", 1100, 2600, 2, 0.05); tone(1500, 0.08, "triangle", 0.03, 900); },
  firman_sword_heavy: () => { noise(0.3, 0.26, "bandpass", 2200, 700, 1.2); tone(80, 0.5, "sine", 0.35, 40, 0.04); noise(0.5, 0.18, "bandpass", 700, 2200, 0.9, 0.06); },
  firman_jet: () => { tone(1760, 0.45, "sine", 0.03, 3520); noise(2.2, 0.16, "highpass", 5200, 7400, 0.8, 0.45); noise(2.0, 0.12, "bandpass", 1800, 3200, 1.5, 0.45); tone(62, 1.8, "sine", 0.22, 48, 0.45); },
  firman_pierce: () => { tone(3000, 0.1, "square", 0.03, 1200); noise(0.4, 0.28, "bandpass", 1500, 500, 1.5); tone(70, 0.6, "sine", 0.4, 30); },
  ali_slash: () => { noise(0.24, 0.26, "bandpass", 900, 2800, 1.4); tone(200, 0.2, "triangle", 0.1, 90); tone(1400, 0.12, "sine", 0.03, 2000); },
  ali_heavy: () => { tone(75, 0.7, "sine", 0.45, 32); noise(0.5, 0.3, "lowpass", 800, 90, 1); noise(0.6, 0.12, "bandpass", 2400, 600, 1.2, 0.08); },
  ali_shield: () => { noise(0.9, 0.24, "bandpass", 600, 2400, 0.8); noise(0.7, 0.12, "highpass", 3000, 5000, 1, 0.1); tone(98, 0.8, "triangle", 0.15, 82); },
  ali_roar: () => { [147, 220].forEach((f, i) => tone(f, 1.2, "sawtooth", 0.09 / (i + 1), f * 1.02)); tone(73, 1.1, "sine", 0.3, 55); [0, 0.18, 0.36].forEach((d) => tone(80, 0.3, "sine", 0.3, 45, d)); noise(0.8, 0.14, "bandpass", 900, 400, 2); },
  // ODA — Tanegashima bermesiu BERAT (bass menggelegar) & Iai dimensi
  oda_volley: () => { for (let i = 0; i < 4; i++) { tone(90, 0.35, "sine", 0.32, 38, i * 0.07); noise(0.09, 0.2, "lowpass", 2400, 400, 1, i * 0.07); } noise(1.0, 0.1, "lowpass", 600, 150, 1, 0.3); },
  oda_blast: () => { tone(60, 0.9, "sine", 0.55, 26); tone(120, 0.4, "triangle", 0.2, 45); noise(0.16, 0.38, "lowpass", 3200, 500, 1); noise(0.9, 0.16, "lowpass", 700, 100, 1, 0.08); },
  oda_iai: () => { tone(2200, 0.06, "triangle", 0.06, 1800); noise(0.12, 0.3, "bandpass", 3000, 900, 1.2, 0.08); tone(110, 0.5, "sine", 0.3, 40, 0.1); noise(0.6, 0.16, "bandpass", 500, 200, 3, 0.18); },
  oda_rift: () => { tone(70, 0.6, "sine", 0.35, 30); noise(0.4, 0.22, "lowpass", 900, 120, 1); tone(233, 0.5, "sawtooth", 0.04, 110); },
  honnoji: () => { tone(49, 3.0, "sawtooth", 0.08, 41); tone(41, 3.0, "sine", 0.35, 33); [0, 0.5, 1.0, 1.5].forEach((d) => tone(65, 0.5, "sine", 0.32, 40, d)); noise(2.8, 0.14, "lowpass", 500, 90, 1); tone(311, 2.4, "sine", 0.04, 294, 0.3); },
};

// ================================================================
// REVISI ANTI KRESEK v11: SFX DI-RENDER SEKALI KE BUFFER.
// Dulu tiap bunyi membangun 3–30 oscillator/filter/gain langsung di audio thread. Saat pertarungan ramai
// (arena Oda: tembakan, api, taiko beruntun) audio thread kehabisan waktu → buffer kosong → bunyi "kresek".
// Sekarang tiap SFX di-render SEKALI (OfflineAudioContext, 2 variasi) lalu diputar sebagai 1 node sampel saja.
// Pemutaran langsung hanya dipakai sampai render-nya selesai (beberapa ms, sekali per bunyi).
// ================================================================
const PRIORITY_SFX = new Set(["shadow_barrier", "shadow_nuke", "shadow_spike"]);
/** REVISI v63: selama bunyi ulti Shadow (barier → DUAR) diputar, render SFX lain di latar DITUNDA → CPU audio HP
 *  tidak berebut dengan pemutaran ulti (salah satu sumber suara barier "nyendat"). */
let ultQuietUntil = 0;
const ultQuiet = () => !!ctx && ctx.currentTime < ultQuietUntil;
const sfxCache = new Map<string, AudioBuffer[]>();
const sfxBusy = new Set<string>();
let sfxBus: GainNode | null = null;
function sfxLen(name: string) { return Math.max(0.5, (SOUND_LEN[name] ?? 0.55) + 0.25); }
function renderSfx(name: string): void {
  if (!ctx || sfxCache.has(name) || sfxBusy.has(name)) return;
  if (!PRIORITY_SFX.has(name) && ultQuiet()) return;
  const fn = SOUNDS[name]; if (!fn) return;
  const W = window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
  const Off = W.OfflineAudioContext ?? W.webkitOfflineAudioContext;
  if (!Off) return;
  sfxBusy.add(name);
  const sr = ctx.sampleRate, len = Math.ceil(sfxLen(name) * sr);
  const jobs: Promise<AudioBuffer | null>[] = [];
  // REVISI v53: bunyi panjang ulti cukup 1 variasi (render 2× lebih cepat)
  const nVar = PRIORITY_SFX.has(name) ? 1 : 2;
  for (let v = 0; v < nVar; v++) {
    let off: OfflineAudioContext;
    try { off = new Off(1, len, sr); } catch { break; }
    // tukar konteks global SECARA SINKRON (fungsi SOUNDS sinkron) → tidak ada balapan dengan bunyi lain
    const pc: AudioContext | null = ctx, pm: GainNode | null = master;
    try {
      const g = off.createGain(); g.gain.value = 1; g.connect(off.destination);
      ctx = off as unknown as AudioContext; master = g; fn();
    } catch { /* lewati */ } finally { ctx = pc; master = pm; }
    jobs.push(off.startRendering().then((b) => {
      // ekor 25 ms dipudarkan → tidak ada "klik" di ujung sampel
      const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(sr * 0.025));
      for (let k = 0; k < n; k++) d[d.length - 1 - k]! *= k / n;
      return b;
    }).catch(() => null));
  }
  void Promise.all(jobs).then((bs) => {
    const ok = bs.filter((b): b is AudioBuffer => !!b);
    if (ok.length) sfxCache.set(name, ok);
    sfxBusy.delete(name);
  });
}
/** REVISI v53: siapkan (render ke buffer) bunyi tertentu SEKARANG — dipanggil saat Shadow mulai bertarung supaya
 *  barier & DUAR ulti tidak pernah disintesis langsung di tengah ulti (sumber suara tersendat & frame "ceket"). */
export function prepareSfx(names: string[]) {
  for (const n of names) renderSfx(n);
}
/** Render semua SFX pelan-pelan di latar (1 bunyi / 120 ms) supaya tidak ada lonjakan CPU. */
function prewarmSfx() {
  // REVISI v53: bunyi ulti Shadow dirender PALING AWAL
  const names = [...PRIORITY_SFX, ...Object.keys(SOUNDS).filter((n) => !PRIORITY_SFX.has(n))];
  let k = 0;
  // REVISI ANTI KRESEK v12: tunda pra-render SFX selama musik sedang di-render (CPU audio tidak dipakai dua proses berat
  //  sekaligus saat masuk arena), dan jarak antar-render 200 ms.
  const tick = () => { if (k >= names.length) return; if (rendering.size > 0 || ultQuiet()) { setTimeout(tick, 400); return; } renderSfx(names[k++]!); setTimeout(tick, 200); };
  setTimeout(tick, 800);
}
export function play(name: string) {
  if (!ctx || ctx.state !== "running" || !master) return;
  const now = ctx.currentTime;
  if (now - (last[name] ?? -1) < 0.06) return;
  // maksimal 6 SFX baru per frame layar (~16 ms) & batas suara aktif → audio thread tidak kewalahan
  const fr = Math.floor(performance.now() / 16);
  if (fr !== sfxFrameT) { sfxFrameT = fr; sfxFrame = 0; }
  const bufs = sfxCache.get(name);
  // REVISI v42: DOOOM disiapkan (di-render ke buffer) saat barier mulai → 3 dtk kemudian ledakan berbunyi TEPAT waktu, utuh
  if (name === "shadow_barrier") renderSfx("shadow_nuke");
  if (name === "shadow_barrier" || name === "shadow_nuke") ultQuietUntil = Math.max(ultQuietUntil, now + (SOUND_LEN[name] ?? 4));
  // sampel jauh lebih ringan dari synth langsung → boleh lebih banyak suara bersamaan
  // REVISI v41: bunyi PUNCAK (barier & DOOOM ulti Firman, duri) tidak boleh terbuang oleh batas suara
  if (!PRIORITY_SFX.has(name) && (sfxFrame >= 6 || liveVoices >= (bufs ? MAX_VOICES + 10 : MAX_VOICES))) return;
  sfxFrame++;
  last[name] = now;
  liveVoices++;
  setTimeout(() => { liveVoices = Math.max(0, liveVoices - 1); }, (SOUND_LEN[name] ?? 0.45) * 1000);
  if (bufs) {
    if (!sfxBus) { sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master); }
    const src = ctx.createBufferSource();
    src.buffer = bufs[Math.floor(Math.random() * bufs.length)]!;
    src.playbackRate.value = PRIORITY_SFX.has(name) ? 1 : 0.97 + Math.random() * 0.06;   // variasi kecil supaya tidak monoton
    src.connect(sfxBus);
    src.start(now + 0.005);
    return;
  }
  SOUNDS[name]?.();
  renderSfx(name);
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// ================================================================
// REVISI v7: MUSIK PROSEDURAL BERSTRUKTUR (0 KB)
// 5 tema chapter + 5 tema World Boss KHUSUS (melodi, akor, bass, ostinato & perkusi sendiri — bukan ambien + drum).
// Semua nada di rentang yang terdengar di speaker HP (bass ≥ ~80 Hz + harmonik), volume musik di bawah efek suara.
// ================================================================
/** REVISI v9: instrumen khas Nusantara (gamelan saron, bonang, suling) & Jepang (koto, shakuhachi). */
/** REVISI LOBBY: + harpa Celtic, tin whistle, santur Persia & ney (seruling buluh Timur Tengah). */
type Inst = "pad" | "choir" | "bell" | "pluck" | "oud" | "lead" | "erhu" | "brass" | "flute" | "gamelan" | "bonang" | "suling" | "koto" | "shaku" | "suona" | "guzheng" | "lyre" | "strings" | "harp" | "whistle" | "santur" | "ney" | "qanun" | "neyS" | "voc" | "kaman" | "oudT" | "oudS";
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
  drums: { k?: string; s?: string; h?: string; t?: string; d?: string; timp?: string; db?: string; rq?: string; df?: string };
  /** Isian perkusi di birama terakhir tiap 4 birama. */
  fill?: { k?: string; s?: string; t?: string; d?: string; timp?: string; db?: string; rq?: string; df?: string };
  /** REVISI v21: darbuka LEMBUT (sufi) — doum hangat & tek redup, tidak menusuk telinga. */
  soft?: boolean;
  /** REVISI v21: besar gema ruang di lobby (default 0.24). */
  wet?: number;
  /** Gong di awal birama tiap N birama. */
  gongEvery?: number;
}
const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteMidi(tok: string) {
  // REVISI v20: "q" = setengah-mol (¼ nada turun) untuk maqam Arab asli (bayati, saba, rast) — mis. "Eq5"
  const m = /^([A-G])(#|b|q)?(\d)$/.exec(tok);
  if (!m) return -1;
  return 12 * (Number(m[3]) + 1) + NOTE[m[1]!]! + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : m[2] === "q" ? -0.5 : 0);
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
const Am = [45, 60, 64, 69], Fq = [41, 60, 65, 69], Gq = [43, 62, 67, 71], Emq = [40, 59, 64, 67];
const Dh = [50, 62, 66, 69], Ebh = [51, 63, 67, 70], Cmh = [48, 60, 63, 67], Bbh = [46, 62, 65, 70];
const Cmu = [48, 60, 63, 67], Abu = [44, 60, 63, 68], Ebu = [51, 63, 67, 70], Bbu = [46, 62, 65, 70], Fmu = [41, 60, 65, 68], Gu = [43, 62, 67, 71];
// REVISI v9: laras pelog (pendekatan E-F-G-B-C) untuk Nusantara & tangga nada "in" (D-Eb-G-A-Bb) untuk Jepang
const Np1 = [52, 64, 67, 71], Np2 = [48, 64, 67, 72], Np3 = [45, 60, 64, 69], Np4 = [53, 65, 69, 72];
const Jd = [50, 62, 65, 69], Jbb = [46, 62, 65, 70], Jg = [43, 62, 67, 70], Ja = [45, 60, 64, 69], Jeb = [51, 63, 67, 70];
// REVISI: Qin megah (D pentatonik istana) & Uruk kuno (C frigia-dominan)
const Qd = [50, 62, 66, 69], Qb = [47, 59, 62, 66], Qg = [43, 59, 62, 67], Qa = [45, 57, 64, 69];
const Uc = [48, 60, 64, 67], Udb = [49, 61, 65, 68], Ubbm = [46, 61, 65, 70], Ufm = [41, 60, 65, 68];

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
    lead: "erhu", leadVol: 0.05, arp: "0-2-1-3-", arpInst: "guzheng", arpVol: 0.034, pad: "pad", padVol: 0.014,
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
  // Lantai 50 · Qin Shi Huang — REVISI MEGAH: "Kaisar Pertama". D pentatonik istana (gong-diao), SUONA kekaisaran
  //  memimpin fanfare, GUZHENG menyapu arpeggio, korus rendah seperti pasukan terakota, genderang perang dagu
  //  bersahutan & gong perunggu tiap 2 birama.
  {
    bpm: 112, chords: [Qd, Qb, Qg, Qa, Qd, Qg, Qa, Qd], bass: "0..0.00.", bassType: "sawtooth", bassVol: 0.062,
    melody: ["D5 . . . A4 . D5 E5", "F#5 . . . E5 . D5 B4", "D5 . E5 . A5 . B5 A5", "F#5 . . . E5 . . .",
             "A5 . B5 . D6 . B5 A5", "F#5 . A5 . E5 . D5 .", "B4 . D5 . E5 . F#5 E5", "D5 . . . A4 . D5 ."],
    lead: "suona", leadVol: 0.05, arp: "01230123", arpInst: "guzheng", arpVol: 0.03, pad: "choir", padVol: 0.024,
    drums: { t: "X..x.xX.", k: "x...x...", s: "....x..." }, fill: { t: "X.x.XxXx", s: "....x.xx" }, gongEvery: 2,
  },
  // Lantai 60 · Cyrus the Great — hijaz megah, brass kerajaan, oud & darbuka cepat
  {
    bpm: 136, chords: [Dh, Ebh, Dh, Cmh, Bbh, Cmh, Ebh, Dh], bass: "0..0.0..", bassType: "sawtooth", bassVol: 0.06,
    melody: ["D5 . Eb5 F#5 G5 . A5 .", "Bb5 . A5 . G5 . F#5 .", "G5 . F#5 . Eb5 . D5 .", "C5 . Eb5 . D5 . . .",
             "A5 . Bb5 . A5 . G5 .", "F5 . Eb5 . D5 . C5 .", "Eb5 . D5 . C5 . Bb4 .", "A4 . . . D5 . . ."],
    lead: "brass", leadVol: 0.055, arp: "0-1-2-1-", arpInst: "oud", arpVol: 0.03, pad: "pad", padVol: 0.014,
    drums: { d: "D.TTD.T.", k: "x...x...", s: "....x..." }, fill: { d: "D.TTDTTT", t: "....x.xx" },
  },
  // Lantai 61 · Gilgamesh — REVISI "URUK KUNO": C frigia-dominan (tangga nada Timur Dekat kuno), LIRA UR memetik
  //  arpeggio, fanfare brass kerajaan, korus kuil ziggurat, genderang bingkai (frame drum) & timpani, gong tiap 4 birama.
  {
    bpm: 120, chords: [Uc, Udb, Ubbm, Uc, Ufm, Udb, Ubbm, Uc], bass: "0..0.0.0", bassType: "sawtooth", bassVol: 0.06,
    melody: ["C5 . Db5 . E5 . G5 .", "Ab5 . G5 . F5 . E5 .", "F5 . . E5 Db5 . C5 .", "C5 . . . G4 . C5 .",
             "G5 . Ab5 . Bb5 . C6 .", "Db6 . C6 . Bb5 . Ab5 .", "G5 . F5 . E5 . Db5 .", "C5 . . . - . . ."],
    lead: "brass", leadVol: 0.055, arp: "01231321", arpInst: "lyre", arpVol: 0.03, pad: "choir", padVol: 0.026,
    drums: { timp: "X..x.X..", d: "D.TTD.T.", k: "x...x..." }, fill: { timp: "X.x.XxXx", d: "D.TTDTTT" }, gongEvery: 4,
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
  if (inst === "voc") {
    // REVISI v20: VOKAL MERDU (mawwal perempuan "aah"): 2 gelombang → formant vokal a→o, luncuran nada, ornamen
    //  nada atas di awal nada panjang, vibrato yang tumbuh perlahan & napas halus. Hanya dipakai lagu lobby (offline render).
    const end = t + dur + 0.4;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4600; lp.Q.value = 0.4;
    env(g, t, vol, Math.min(0.1, dur * 0.3), Math.max(0.08, dur * 0.92), 0.32);
    const sum = ctx.createGain(); sum.gain.value = 1.15; sum.connect(lp).connect(g).connect(bus);
    const src = ctx.createGain(); src.gain.value = 1;
    for (const [a, b, q, gv] of [[820, 600, 7, 1], [1180, 1000, 9, 0.6], [2850, 2700, 14, 0.34], [3900, 3800, 18, 0.12]] as const) {
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = q;
      bp.frequency.setValueAtTime(a, t); bp.frequency.linearRampToValueAtTime(b, t + Math.max(0.25, dur));
      const gg = ctx.createGain(); gg.gain.value = gv; src.connect(bp).connect(gg).connect(sum);
    }
    const dry = ctx.createGain(); dry.gain.value = 0.05; src.connect(dry).connect(sum);   // sedikit "badan" suara
    for (const [type, mul, gv] of [["sawtooth", 1, 0.9], ["triangle", 1.0025, 0.7]] as const) {
      const og = ctx.createGain(); og.gain.value = gv; og.connect(src);
      const o = osc(og, type, f * mul, t, end);
      if (dur > 0.7) { o.frequency.setValueAtTime(f * mul * 1.1225, t); o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.13); }
      else { o.frequency.setValueAtTime(f * mul * 0.975, t); o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.06); }
      vibrato(o, t, end, 5.3, dur > 0.5 ? 26 : 12, Math.min(0.4, dur * 0.5));
    }
    if (noiseBuf) {   // napas
      const nz = ctx.createBufferSource(); nz.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = 0.9;
      const ng = ctx.createGain(); env(ng, t, vol * 0.05, 0.05, Math.max(0.06, dur * 0.6), 0.2);
      nz.connect(bp).connect(ng).connect(bus); nz.start(t, Math.random() * 0.5); nz.stop(end);
    }
    return;
  }
  if (inst === "kaman") {
    // REVISI v20: biola Arab (kamanjah): 2 gesekan detune, badan kayu, luncuran & vibrato lebar khas takht
    const end = t + dur + 0.3;
    const bp = ctx.createBiquadFilter(); bp.type = "peaking"; bp.frequency.value = 1700; bp.gain.value = 5; bp.Q.value = 0.9;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3600; lp.Q.value = 0.6;
    env(g, t, vol, Math.min(0.07, dur * 0.3), Math.max(0.08, dur * 0.9), 0.25); bp.connect(lp).connect(g).connect(bus);
    for (const dt of [-5, 5]) {
      const o = osc(bp, "sawtooth", f, t, end, dt);
      o.frequency.setValueAtTime(f * 0.982, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      vibrato(o, t, end, 6, dur > 0.5 ? 20 : 8, Math.min(0.25, dur * 0.4));
    }
    return;
  }
  if (inst === "oudS") {
    // REVISI v21: OUD LEMBUT (sufi) — petikan hangat bulat (segitiga + sinus), tanpa gerigi sawtooth yang tajam
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
    fl.frequency.setValueAtTime(2200, t); fl.frequency.exponentialRampToValueAtTime(420, t + 0.5);
    env(g, t, vol, 0.004, 0.02, 0.75); fl.connect(g).connect(bus);
    const o = osc(fl, "triangle", f, t, t + 1.1);
    o.frequency.setValueAtTime(f * 0.99, t); o.frequency.linearRampToValueAtTime(f, t + 0.025);
    const g2 = ctx.createGain(); g2.gain.value = 0.35; g2.connect(fl); osc(g2, "sine", f * 2.005, t, t + 0.6);
    return;
  }
  if (inst === "oudT") {
    // REVISI v20: oud lead dengan risha tremolo — nada panjang dipetik berulang cepat, makin lembut di ujung
    const reps = dur > 0.5 ? Math.min(14, Math.floor(dur / 0.085)) : 1;
    g.gain.value = 1; g.connect(bus);
    for (let r = 0; r < reps; r++) {
      const tt = t + r * 0.085, v = vol * (r === 0 ? 1 : 0.55 - 0.25 * (r / reps));
      const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
      fl.frequency.setValueAtTime(3000, tt); fl.frequency.exponentialRampToValueAtTime(560, tt + 0.3);
      const pg = ctx.createGain(); env(pg, tt, v, 0.003, 0.01, r === reps - 1 ? 0.5 : 0.14); fl.connect(pg).connect(g);
      const o = osc(fl, "sawtooth", f, tt, tt + (r === reps - 1 ? 0.6 : 0.2));
      if (r === 0) { o.frequency.setValueAtTime(f * 0.985, tt); o.frequency.linearRampToValueAtTime(f, tt + 0.03); }
      const g2 = ctx.createGain(); env(g2, tt, v * 0.25, 0.003, 0.01, 0.12); g2.connect(g); osc(g2, "triangle", f * 2, tt, tt + 0.16);
    }
    return;
  }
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
  } else if (inst === "suona") {
    // SUONA: terompet ganda kekaisaran Tiongkok — sengau, lantang, sendokan nada di awal & vibrato lebar
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(4200, f * 3); bp.Q.value = 0.9;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3600;
    env(g, t, vol, 0.03, dur * 0.92, 0.14); bp.connect(lp).connect(g).connect(bus);
    const o = osc(bp, "sawtooth", f, t, t + dur + 0.2); osc(bp, "square", f, t, t + dur + 0.2, 7);
    o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    if (dur > 0.3) vibrato(o, t, t + dur + 0.2, 6.5, 22, 0.15);
  } else if (inst === "guzheng") {
    // GUZHENG: kecapi 21 senar — petikan cerah, gema panjang, sedikit tekukan nada naik (ciri khas)
    const sus = Math.min(2.2, 1.0 + dur * 0.6);
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(6500, t); fl.frequency.exponentialRampToValueAtTime(1300, t + sus * 0.6);
    env(g, t, vol, 0.002, 0.01, sus); fl.connect(g).connect(bus);
    const o = osc(fl, "triangle", f, t, t + sus);
    o.frequency.setValueAtTime(f * 0.985, t); o.frequency.linearRampToValueAtTime(f, t + 0.05);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.3, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + sus * 0.4); g2.connect(fl); osc(g2, "sine", f * 2, t, t + sus * 0.45);
  } else if (inst === "lyre") {
    // LIRA UR (Mesopotamia kuno): senar usus dipetik — hangat, sedikit berdengung, gema sedang
    const sus = Math.min(1.8, 0.9 + dur * 0.5);
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(4200, t); fl.frequency.exponentialRampToValueAtTime(800, t + sus * 0.5);
    const body = ctx.createBiquadFilter(); body.type = "peaking"; body.frequency.value = 260; body.Q.value = 1; body.gain.value = 4;
    env(g, t, vol, 0.003, 0.01, sus); fl.connect(body).connect(g).connect(bus);
    osc(fl, "sawtooth", f, t, t + sus, -4); osc(fl, "triangle", f, t, t + sus, 4);
  } else if (inst === "strings") {
    // SEKSI GESEK hangat (lobby): serangan lembut, dua osilator sedikit berbeda nada
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 1700; fl.Q.value = 0.5;
    env(g, t, vol, Math.min(0.35, dur * 0.3), dur * 0.85, 0.45); fl.connect(g).connect(bus);
    const o = osc(fl, "sawtooth", f, t, t + dur + 0.5, -7); osc(fl, "sawtooth", f, t, t + dur + 0.5, 7);
    if (dur > 0.6) vibrato(o, t, t + dur + 0.5, 5, 6, 0.3);
  } else if (inst === "harp") {
    // HARPA CELTIC: senar kawat dipetik — transien terang, gema panjang yang meredup lembut, sedikit harmonik oktaf
    const sus = Math.min(2.6, 1.4 + dur * 0.6);
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(5200, t); fl.frequency.exponentialRampToValueAtTime(900, t + sus * 0.7);
    env(g, t, vol, 0.002, 0.01, sus); fl.connect(g).connect(bus);
    osc(fl, "triangle", f, t, t + sus); osc(fl, "sine", f, t, t + sus, 3);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.22, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + sus * 0.35); g2.connect(fl); osc(g2, "sine", f * 2, t, t + sus * 0.4);
  } else if (inst === "whistle") {
    // TIN WHISTLE: nada murni tinggi, "chiff" napas di awal, vibrato cepat pada nada panjang, sedikit ornamen naik
    env(g, t, vol, 0.025, dur * 0.9, 0.12); g.connect(bus);
    const o = osc(g, "sine", f, t, t + dur + 0.2);
    o.frequency.setValueAtTime(f * 1.03, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    if (dur > 0.4) vibrato(o, t, t + dur + 0.2, 6.2, 11, 0.18);
    const g2 = ctx.createGain(); g2.gain.value = 0.12; g2.connect(g); osc(g2, "triangle", f * 2, t, t + dur + 0.2);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(9000, f * 3); bp.Q.value = 2.5;
      const ng = ctx.createGain(); env(ng, t, vol * 0.3, 0.01, 0.03, 0.06);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + 0.15);
    }
  } else if (inst === "santur") {
    // SANTUR PERSIA: senar dipukul palu kecil — dua senar sedikit beda nada (berkilau), serangan sangat cepat, dengung logam
    const sus = Math.min(2.0, 1.1 + dur * 0.4);
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(7000, t); fl.frequency.exponentialRampToValueAtTime(1600, t + sus * 0.5);
    env(g, t, vol, 0.0015, 0.01, sus); fl.connect(g).connect(bus);
    osc(fl, "sawtooth", f, t, t + sus, -6); osc(fl, "triangle", f, t, t + sus, 6);
    const g2 = ctx.createGain(); env(g2, t, vol * 0.25, 0.001, 0.01, 0.25); g2.connect(bus); osc(g2, "sine", f * 3.01, t, t + 0.3);
  } else if (inst === "ney") {
    // NEY: seruling buluh — sangat bernapas, serangan pelan, sendokan nada & vibrato lebar khas maqam/dastgah
    env(g, t, vol, 0.12, dur * 0.9, 0.3); g.connect(bus);
    const o = osc(g, "sine", f, t, t + dur + 0.35);
    o.frequency.setValueAtTime(f * 0.955, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.16);
    if (dur > 0.35) vibrato(o, t, t + dur + 0.35, 5, 20, 0.3);
    const g2 = ctx.createGain(); g2.gain.value = 0.14; g2.connect(g); osc(g2, "triangle", f * 2, t, t + dur + 0.35);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * 1.6; bp.Q.value = 1.2;
      const ng = ctx.createGain(); env(ng, t, vol * 0.55, 0.1, Math.max(0.12, dur * 0.7), 0.25);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.5);
    }
  } else if (inst === "qanun") {
    // REVISI v5 QANUN (kecapi Arab 3 senar per nada): petikan jernih & berkilau, gema panjang. Nada panjang dimainkan
    //  dengan TREMOLO (rish) yang meredup — ciri khas qanun — tanpa desis/derau sama sekali.
    const sus = Math.min(2.2, 1.1 + dur * 0.5);
    const pluckQ = (t0: number, v: number) => {
      const gq = ctx!.createGain(), fl = ctx!.createBiquadFilter(); fl.type = "lowpass";
      fl.frequency.setValueAtTime(6200, t0); fl.frequency.exponentialRampToValueAtTime(1400, t0 + sus * 0.5);
      env(gq, t0, v, 0.002, 0.01, sus); fl.connect(gq).connect(bus);
      osc(fl, "triangle", f, t0, t0 + sus, -4); osc(fl, "triangle", f, t0, t0 + sus, 5); osc(fl, "sine", f * 2, t0, t0 + sus * 0.5, 2);
    };
    pluckQ(t, vol);
    if (dur > 0.7) { const n2 = Math.min(7, Math.floor((dur - 0.15) / 0.11)); for (let k = 1; k <= n2; k++) pluckQ(t + k * 0.11, vol * (0.55 - k * 0.05)); }
  } else if (inst === "neyS") {
    // REVISI v5 NEY LEMBUT (lobby): nada bulat & merdu — desah napas hanya sekilas di awal (tidak "gersak"), vibrato
    //  pelan yang masuk perlahan, sendokan nada halus khas maqam.
    env(g, t, vol, 0.1, dur * 0.9, 0.35); g.connect(bus);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = Math.min(5000, f * 4); lp.connect(g);
    const o = osc(lp, "sine", f, t, t + dur + 0.4);
    o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14);
    if (dur > 0.35) vibrato(o, t, t + dur + 0.4, 4.6, 14, 0.35);
    const g2 = ctx.createGain(); g2.gain.value = 0.18; g2.connect(lp); osc(g2, "triangle", f * 2, t, t + dur + 0.4);
    const g3 = ctx.createGain(); g3.gain.value = 0.06; g3.connect(lp); osc(g3, "sine", f * 3, t, t + dur + 0.4);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(6000, f * 2); bp.Q.value = 5;
      const ng = ctx.createGain(); env(ng, t, vol * 0.1, 0.03, 0.04, 0.1);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + 0.2);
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
  // REVISI v20: DARBUKA JERNIH untuk lagu lobby — doum bulat & dalam, tek nyaring berdering, ka lebih lembut, slap;
  //  riq (rebana bergemerincing). Ketukan dimainkan 16 langkah per birama → pola maqsum/saidi/baladi terdengar jelas.
  else if (kind === "DM") { thump(bus, t, 118, 66, 0.3 * a, 0.42); thump(bus, t, 236, 132, 0.06 * a, 0.16, "triangle"); noiseHit(bus, t, "lowpass", 420, 0.7, 0.07 * a, 0.05); }
  // REVISI v23 (ANTI "CEK-CEK" MENUSUK SPEAKER HP): tek & ka dulu berpusat 3,6–4,3 kHz + lapisan desis 7,5 kHz dengan
  //  serangan 3 ms → tepat di frekuensi paling nyaring speaker HP (terdengar tajam/pecah). Kini pusat 2,3–2,7 kHz,
  //  tanpa lapisan desis tinggi, volume diturunkan & dering kayu lebih rendah → tetap renyah tapi bulat.
  else if (kind === "TK") { noiseHit(bus, t, "bandpass", 2700, 1.1, 0.11 * a, 0.06); thump(bus, t, 900, 780, 0.03 * a, 0.07, "triangle"); }
  else if (kind === "KA") { noiseHit(bus, t, "bandpass", 2300, 1.0, 0.065 * a, 0.05); thump(bus, t, 760, 680, 0.015 * a, 0.05, "triangle"); }
  else if (kind === "SL") { noiseHit(bus, t, "bandpass", 1500, 0.9, 0.13 * a, 0.09); thump(bus, t, 320, 220, 0.06 * a, 0.08, "triangle"); }
  // REVISI v21: darbuka & daf LEMBUT untuk lagu sufi — serangan lebih bulat, frekuensi tek diturunkan, volume kecil
  else if (kind === "dm") { thump(bus, t, 104, 62, 0.2 * a, 0.5); thump(bus, t, 208, 124, 0.03 * a, 0.18, "triangle"); }
  else if (kind === "tk") { noiseHit(bus, t, "bandpass", 2900, 1.8, 0.06 * a, 0.06); thump(bus, t, 1250, 1100, 0.018 * a, 0.06, "triangle"); }
  else if (kind === "ka") { noiseHit(bus, t, "bandpass", 2500, 1.6, 0.035 * a, 0.05); }
  else if (kind === "df") { thump(bus, t, 86, 58, 0.15 * a, 0.6); noiseHit(bus, t, "lowpass", 700, 0.6, 0.035 * a, 0.12, 300); }
  // REVISI v23: gemerincing riq dulu 6,5–8,2 kHz (desis tajam di speaker HP) → 4,6–5,4 kHz, lebih pelan
  else if (kind === "RQ") { noiseHit(bus, t, "bandpass", 5400, 2.4, 0.03 * a, 0.11); noiseHit(bus, t + 0.009, "bandpass", 4600, 1.6, 0.014 * a, 0.08); if (acc) thump(bus, t, 420, 300, 0.035, 0.06, "triangle"); }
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
/** Lobby: jumlah langkah awal tanpa perkusi (intro lembut). 0 = normal. */
let introMuteSteps = 0;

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
const MAX_CACHE = 3;   // REVISI ANTI KRESEK: buffer MONO & maks 32 dtk → memori ~6 MB per lagu (dulu ~18 MB stereo)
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
  if (loopBars * 8 * sd > 32) loopBars = bars;              // batas memori: maks ~32 dtk per lagu
  const steps = loopBars * 8, len = steps * sd, loopN = Math.round(len * sr);
  let off: OfflineAudioContext;
  try { off = new Off(1, loopN + Math.ceil(TAIL * sr), sr); } catch { return Promise.resolve(null); }
  const prevCtx = ctx, prevCache = melodyCache;
  try {
    ctx = off as unknown as AudioContext; melodyCache = th.melody.map(parseBar);
    const bus = off.createGain(); bus.gain.value = 1; bus.connect(off.destination);
    for (let s = 0; s < steps; s++) scheduleStep(th, bus, s * sd + 0.001, s);
  } catch { ctx = prevCtx; melodyCache = prevCache; return Promise.resolve(null); }
  finally { ctx = prevCtx; melodyCache = prevCache; }
  const p = off.startRendering().then((full) => {
    if (!ctx) return null;
    const out = ctx.createBuffer(1, loopN, sr);
    { const src = full.getChannelData(0), dst = out.getChannelData(0);
      dst.set(src.subarray(0, loopN));
      for (let i = loopN; i < src.length; i++) dst[(i - loopN) % loopN] = dst[(i - loopN) % loopN]! + src[i]!; }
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
  const lanes: (keyof Theme["drums"])[] = ["k", "s", "h", "t", "d", "timp", "df"];
  if (step < introMuteSteps) return;   // lobby: intro tanpa perkusi
  // REVISI v20: lajur darbuka (db) & riq (rq) 16 langkah: D doum · T tek · k ka · S slap / x gemerincing · X aksen
  for (const ln of ["db", "rq"] as const) {
    const pat = (lastOf4 && th.fill?.[ln]) || th.drums[ln];
    if (!pat) continue;
    for (let h = 0; h < 2; h++) {
      const c = pat[i * 2 + h]; if (!c || c === "." || c === " ") continue;
      const tt = t + h * sd * 0.5;
      if (ln === "rq") drum(bus, "RQ", tt, c === "X");
      else if (th.soft) drum(bus, c === "D" ? "dm" : c === "T" ? "tk" : "ka", tt, false);
      else drum(bus, c === "D" ? "DM" : c === "T" ? "TK" : c === "S" ? "SL" : "KA", tt, false);
    }
  }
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
  void renderTheme(th, key).then((r) => { if (r) swapToBuffer(key, r); else startLiveSeq(key); });
  // REVISI ANTI KRESEK: sequencer langsung (berat) TIDAK lagi berjalan bersamaan dengan proses render. Ia hanya
  //  dipakai sebagai cadangan bila render gagal atau belum selesai setelah 1.5 dtk (HP sangat lambat).
  // REVISI v11: cadangan baru setelah 5 dtk — di HP lambat sequencer langsung + render bersamaan = kresek di awal arena.
  // REVISI ANTI KRESEK v12: dulu kondisi ini salah (||) → saat render belum selesai setelah 5 dtk, sequencer langsung
  //  TETAP dinyalakan bersamaan dengan render (penyebab kresek saat pertama masuk arena berat seperti Oda Nobunaga).
  //  Kini cadangan hanya dipakai bila render benar-benar gagal (tidak sedang render & tidak ada di cache).
  setTimeout(() => { if (!rendering.has(key) && !renderCache.has(key)) startLiveSeq(key); }, 5000);
}
function startLiveSeq(key: string) {
  if (!ctx || !musicBus || musicKey !== key || musicSrc || musicTimer) return;
  musicNext = Math.max(musicNext, ctx.currentTime + 0.1);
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

// ================================================================
// REVISI LOBBY v2: 10 LAGU TEMA (Celtic · Arabian · Chinese · Japanese · Persian — masing-masing 2 lagu)
// Semua lagu lobby BERBEDA dari musik pertempuran (tema chapter & World Boss di atas tidak dipakai di lobby).
// Tiap lagu: intro tanpa perkusi → melodi utama → pengulangan dengan variasi oktaf, plus gema ruang (delay
// berumpan-balik) agar terdengar luas. Lagu di-render SEKALI (OfflineAudioContext, mono) → beban CPU ~nol.
// Lagu bisa dipilih di Pengaturan (atau ACAK), dan tiap budaya mengganti pemandangan latar lobby.
// ================================================================
const Lc = {
  Dm: [50, 62, 65, 69], C: [48, 60, 64, 67], Am: [45, 60, 64, 69], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Gh: [43, 62, 67, 71],
  Em: [52, 64, 67, 71], Cw: [48, 64, 67, 72], D: [50, 62, 66, 69], Dsus: [50, 62, 67, 69], Gm: [43, 62, 67, 70], Cm: [48, 60, 63, 67],
  Eb: [51, 63, 67, 70], Bb: [46, 62, 65, 70], E: [52, 64, 68, 71], Bm: [47, 59, 62, 66], A: [45, 57, 64, 69], Db: [49, 61, 65, 68],
  Fm: [41, 60, 65, 68], Ab: [44, 60, 63, 68], Cmaj: [48, 60, 64, 67],
};
// REVISI v5: akor tambahan untuk maqam hijaz pada G & nahawand pada D
const Lg = { G: [43, 59, 62, 67], Ab: [44, 60, 63, 68], A7: [45, 61, 64, 69], Bbm: [46, 61, 65, 70], F2: [41, 60, 65, 69], E: [52, 64, 68, 71] };
/** REVISI v5: 6 lagu lobby bernuansa Timur Tengah & Babilonia — 16 birama per putaran × 3 putaran (± 2–3 menit),
 *  instrumen jernih & merdu (qanun, ney lembut, oud, lira, santur, gesek & paduan suara), tanpa desis "pasir". */
/** REVISI v20: akor "bordun" kwint (tanpa terts) untuk maqam ber-¼ nada (bayati, saba, rast) → tidak bentrok dengan Eq/Bq. */
const Ld = { Dd: [50, 57, 62, 69], Gd: [43, 55, 62, 67], Cd: [48, 55, 60, 67], Bbd: [46, 53, 58, 65], Ad: [45, 57, 60, 69], Fd: [41, 53, 60, 65],
  Eh: [52, 64, 68, 71], Fh: [53, 65, 69, 72] };
/** REVISI v22: 8 lagu lobby darbuka ceria. SEMUA berdurasi sama persis (LOBBY_TRACK_SECONDS = 3:00):
 *  jumlah birama tiap lagu disesuaikan dengan tempo-nya (tempo dibulatkan sedikit agar pas 180 dtk). */
const LOBBY_THEMES: Theme[] = [
  // 0 · DESERT · DARBUKA (request) — Caravan of the Darbuka (D hijaz, irama maqsum): darbuka & riq berderap,
  //     ostinato oud, qanun & ney bersahutan melintasi bukit pasir di bawah bintang
  { bpm: 104, chords: [Lc.D, Lc.D, Lc.Eb, Lc.D, Lc.Gm, Lc.Cm, Lc.D, Lc.D, Lc.Bb, Lc.Eb, Lc.D, Lc.Gm, Lc.Cm, Lc.Eb, Lc.D, Lc.D], bass: "0..0.0..", bassType: "triangle", bassVol: 0.055,
    melody: ["D5 . Eb5 F#5 G5 . F#5 Eb5", "D5 . . . A4 . D5 .", "Eb5 . F#5 . G5 . A5 Bb5", "A5 . G5 F#5 Eb5 . D5 .",
             "G5 . A5 Bb5 C6 . Bb5 A5", "G5 . Eb5 . C5 . Eb5 .", "F#5 . G5 A5 G5 F#5 Eb5 .", "D5 . . . - . . .",
             "Bb5 . A5 . Bb5 C6 D6 .", "C6 . Bb5 . G5 . Eb5 .", "F#5 G5 A5 . D6 . A5 .", "Bb5 . A5 G5 . . D5 .",
             "C6 . Bb5 A5 G5 . Eb5 .", "G5 . Bb5 . Eb6 . D6 C6", "Bb5 A5 G5 F#5 Eb5 . F#5 .", "D5 . . . - . D5 ."],
    lead: "qanun", leadVol: 0.058, arp: "0.10.12.", arpInst: "oud", arpVol: 0.026, pad: "strings", padVol: 0.012,
    drums: { db: "D.T.k.T.D.k.T.k.", rq: "x.x.X.x.x.x.X.x.", k: "x...x..." }, fill: { db: "D.TkTkTkD.TkTkTT", rq: "x.x.X.x.XxXxX.X." } },
  // 1 · DESERT · DARBUKA — Bazaar of Uruk (A hijaz kar, irama maqsum cepat): oud & qanun berlari, riq bergemerincing,
  //     darbuka berderap seperti keramaian pasar — REVISI: tidak lagi pelan ala Sufi
  { bpm: 112, chords: [Lc.A, Lc.A, Lc.Dm, Lc.A, Lc.Gm, Lc.Dm, Lc.A, Lc.A, Lc.F, Lc.Gm, Lc.A, Lc.Dm, Lc.Gm, Lc.Bb, Lc.A, Lc.A], bass: "0.00.0.0", bassType: "triangle", bassVol: 0.055,
    melody: ["A4 Bb4 C#5 . D5 . C#5 Bb4", "A4 . . E5 . . A4 .", "D5 E5 F5 . A5 . F5 E5", "E5 F5 E5 D5 C#5 . A4 .",
             "Bb4 . D5 . G5 F5 E5 D5", "F5 . E5 D5 . . A4 .", "C#5 D5 E5 F5 E5 D5 C#5 .", "A4 . . . - . E5 .",
             "F5 . A5 . C6 . A5 F5", "G5 . Bb5 . D6 . Bb5 G5", "A5 Bb5 A5 G5 F5 E5 C#5 .", "D5 . F5 . A5 . . .",
             "G5 F5 E5 . D5 . Bb4 .", "D5 . F5 . Bb5 . A5 G5", "F5 E5 D5 C#5 Bb4 . C#5 .", "A4 . . . - . A4 ."],
    lead: "oud", leadVol: 0.06, arp: "0.1.2.1.", arpInst: "qanun", arpVol: 0.02, pad: "strings", padVol: 0.01,
    drums: { db: "D.T.k.T.D.kkT.k.", rq: "x.x.X.x.x.x.X.xx", k: "x...x..." }, fill: { db: "D.TkTkTkD.TkTkTT", rq: "x.x.X.x.XxXxX.X." } },
  // REVISI v23: lagu 2–6 DITULIS ULANG TOTAL — dulu kelimanya memakai kontur melodi, irama maqsum & susunan yang sama
  //  dengan Caravan/Bazaar (hanya digeser nada dasarnya) sehingga terdengar "mirip-mirip". Kini tiap lagu punya tangga
  //  nada, irama darbuka, tempo, instrumen pemimpin & motif melodi sendiri. Semua komposisi orisinal.
  // 2 · Lantern Souk Shuffle (D miksolidia, irama SAIDI 116 BPM): seruling memantul dengan nada berulang, santur menyahut
  { bpm: 116, chords: [Lc.D, Lc.D, Lc.C, Lc.D, Lc.G, Lc.C, Lc.D, Lc.D, Lc.D, Lc.G, Lc.C, Lc.D, Lc.C, Lc.G, Lc.C, Lc.D], bass: "0..00.1.", bassType: "triangle", bassVol: 0.055,
    melody: ["D5 D5 F#5 . A5 . G5 F#5", "E5 . C5 . D5 . - .", "A5 A5 B5 . C6 . B5 A5", "G5 . E5 . F#5 . - .",
             "D6 . C6 B5 A5 . B5 C6", "B5 A5 G5 . A5 . - .", "F#5 G5 A5 F#5 E5 . C5 .", "D5 . . . - . A4 .",
             "D5 E5 F#5 . D5 E5 F#5 .", "G5 A5 B5 . G5 A5 B5 .", "C6 . A5 . B5 . G5 .", "A5 . . F#5 . . D5 .",
             "C6 C6 B5 A5 B5 B5 A5 G5", "A5 A5 G5 F#5 G5 . E5 .", "F#5 . E5 . C5 . E5 .", "D5 . . . - . . ."],
    lead: "flute", leadVol: 0.055, arp: "01.21.3.", arpInst: "santur", arpVol: 0.02, pad: "strings", padVol: 0.011,
    drums: { db: "D.T..DD.T.k.T.k.", rq: "x...X...x...X.x." }, fill: { db: "D.T..DD.TkTkTkTk", rq: "x.x.X.x.XxXxX.X." } },
  // 3 · Euphrates Boat Ride (F mayor, irama MALFUF 3+3+2, 122 BPM): santur mengalir seperti riak, qanun berkilau
  { bpm: 122, chords: [Lc.F, Lc.F, Lc.Bb, Lc.F, Lc.Dm, Lc.Bb, Lc.C, Lc.F, Lc.Dm, Lc.Bb, Lc.F, Lc.C, Lc.Dm, Lc.Gm, Lc.C, Lc.F], bass: "0..1..0.", bassType: "triangle", bassVol: 0.05,
    melody: ["C5 F5 A5 . G5 F5 E5 F5", "G5 . C5 . . . - .", "Bb4 D5 F5 . E5 D5 C5 D5", "C5 . A4 . . . - .",
             "A5 . C6 . Bb5 A5 G5 A5", "F5 . D5 . G5 . - .", "E5 F5 G5 A5 Bb5 . G5 .", "F5 . . . - . C5 .",
             "D6 . C6 . A5 . F5 .", "Bb5 . A5 . G5 . E5 .", "F5 G5 A5 . C6 . A5 .", "G5 . . . - . . .",
             "A5 Bb5 C6 . A5 F5 D5 F5", "G5 A5 Bb5 . G5 E5 C5 E5", "F5 . A5 . G5 . E5 .", "F5 . . . - . . ."],
    lead: "santur", leadVol: 0.06, arp: "0-2-1-2-", arpInst: "qanun", arpVol: 0.018, pad: "strings", padVol: 0.012,
    drums: { db: "D..T..T.D..T..T.", rq: "x..x..x.X..x..x." }, fill: { db: "D..T..T.DkTkTkTT", rq: "x..x..x.XxXxX.X." } },
  // 4 · Camel Race Gallop (E kurd, irama AYOUB 128 BPM): oud berderap seperti unta berlomba, nada kembar memacu
  { bpm: 128, chords: [Lc.Em, Lc.Em, Lc.F, Lc.Em, Lc.Am, Lc.Dm, Lc.F, Lc.Em, Lc.G, Lc.F, Lc.Dm, Lc.Em, Lc.Am, Lc.G, Lc.F, Lc.Em], bass: "0.0.0.1.", bassType: "triangle", bassVol: 0.055,
    melody: ["E5 E5 F5 E5 G5 . F5 E5", "D5 . E5 . - . B4 .", "E5 E5 F5 E5 A5 . G5 F5", "E5 . . . - . . .",
             "C6 . B5 A5 B5 . A5 G5", "A5 . G5 F5 G5 . F5 E5", "F5 G5 A5 G5 F5 E5 D5 F5", "E5 . . . - . E5 .",
             "B5 B5 C6 B5 A5 . G5 .", "A5 A5 B5 A5 G5 . F5 .", "G5 . F5 . E5 . D5 .", "E5 . - . E5 F5 G5 .",
             "A5 . E5 . A5 . C6 .", "B5 . G5 . B5 . D6 .", "C6 B5 A5 G5 F5 E5 F5 G5", "E5 . . . - . . ."],
    lead: "oud", leadVol: 0.062, arp: "0.0.1.0.", arpInst: "qanun", arpVol: 0.016, pad: "strings", padVol: 0.009,
    drums: { db: "D..TD.T.D..TD.T.", rq: "x..xX.x.x..xX.x.", k: "x...x..." }, fill: { db: "D..TD.T.TkTkTkTT", rq: "x..xX.x.XxXxXxX." } },
  // 5 · Ziggurat Moon Dance (B minor, irama BALADI 98 BPM): biola kaman bernyanyi panjang, oud menari di bawahnya
  { bpm: 98, chords: [Lc.Bm, Lc.Bm, Lc.D, Lc.A, Lc.G, Lc.Em, Lc.A, Lc.Bm, Lc.Bm, Lc.Em, Lc.D, Lc.A, Lc.G, Lc.D, Lc.A, Lc.Bm], bass: "0.0..1..", bassType: "triangle", bassVol: 0.06,
    melody: ["F#5 . . E5 F#5 . D5 .", "B4 . . . C#5 D5 E5 .", "F#5 . A5 . G5 F#5 E5 D5", "E5 . . . - . . .",
             "D5 . . C#5 D5 . B4 .", "G4 . . . A4 B4 C#5 .", "D5 . F#5 . E5 D5 C#5 A4", "B4 . . . - . . .",
             "B5 . A5 . F#5 . D5 .", "G5 . F#5 . E5 . C#5 .", "D5 E5 F#5 G5 A5 . F#5 .", "E5 . . . - . . .",
             "B5 A5 G5 F#5 G5 . E5 .", "A5 G5 F#5 E5 F#5 . D5 .", "C#5 D5 E5 . C#5 . A4 .", "B4 . . . - . . ."],
    lead: "kaman", leadVol: 0.05, arp: "0.1.0.2.", arpInst: "oud", arpVol: 0.024, pad: "strings", padVol: 0.012,
    drums: { db: "D.D...T.D...T.k.", rq: "x...X.x.x...X.x." }, fill: { db: "D.D...T.DkTkTkTk", rq: "x...X.x.XxXxX.X." } },
  // 6 · Ishtar Gate Carnival (G miksolidia, irama WAHDA cepat 132 BPM): seruling & santur bersahutan, lompatan nada riang
  { bpm: 132, chords: [Lc.G, Lc.G, Lc.C, Lc.G, Lc.F, Lc.G, Lc.F, Lc.G, Lc.G, Lc.C, Lc.G, Lc.F, Lc.C, Lc.F, Lc.Dsus, Lc.G], bass: "0.10.10.", bassType: "triangle", bassVol: 0.05,
    melody: ["G5 . D5 . G5 A5 B5 .", "A5 G5 F5 . D5 . - .", "C6 . G5 . C6 D6 E6 .", "D6 C6 B5 . G5 . - .",
             "F5 . A5 . C6 . A5 F5", "G5 . B5 . D6 . B5 G5", "A5 B5 C6 B5 A5 G5 F5 A5", "G5 . . . - . D5 .",
             "B5 B5 . A5 G5 . A5 .", "C6 C6 . B5 A5 . B5 .", "D6 . C6 . B5 . A5 .", "G5 . F5 . D5 . . .",
             "E5 F5 G5 . C6 . G5 .", "F5 G5 A5 . D6 . A5 .", "B5 A5 G5 F5 E5 . F5 .", "G5 . . . - . . ."],
    lead: "flute", leadVol: 0.055, arp: "02120212", arpInst: "santur", arpVol: 0.017, pad: "strings", padVol: 0.01,
    drums: { db: "D.TkT.k.D.TkT.k.", rq: "x.x.X.x.x.x.X.xx", k: "x.......x......." }, fill: { db: "D.TkTkTkD.TkTkTT", rq: "x.x.X.x.XxXxX.X." } },
  // 7 · PENGGANTI ORISINAL untuk "Whirling of Leaves and Petals" (dipakai HANYA bila file rekaman berlisensi
  //      belum ada di public/music/). Komposisi baru: D mayor-lidia ceria, seruling melompat-lompat seperti daun
  //      tertiup angin, santur berkilau, darbuka & riq ringan — BUKAN salinan melodi lagu mana pun.
  { bpm: 116, chords: [Lc.D, Lc.D, Lc.G, Lc.A, Lc.Bm, Lc.G, Lc.A, Lc.D, Lc.G, Lc.A, Lc.Bm, Lc.D, Lc.Em, Lc.G, Lc.A, Lc.D], bass: "0..0..0.", bassType: "triangle", bassVol: 0.05,
    melody: ["F#5 A5 . D6 . A5 F#5 .", "E5 F#5 A5 . B5 . A5 .", "G5 B5 . D6 . C#6 B5 .", "A5 . E5 . C#5 . E5 .",
             "F#5 . B5 . D6 . C#6 B5", "B5 A5 G5 . D5 . G5 .", "A5 B5 C#6 . E6 . C#6 .", "D6 . . . - . A5 .",
             "B5 . D6 . G6 . D6 B5", "C#6 . E6 . A5 . C#6 .", "D6 C#6 B5 . F#5 . B5 .", "A5 . F#5 . D5 . . .",
             "G5 . B5 . E6 . B5 G5", "D6 . B5 . G5 . B5 .", "C#6 B5 A5 G5 F#5 . E5 .", "D5 . . . - . . ."],
    lead: "flute", leadVol: 0.058, arp: "0-1-2-1-", arpInst: "santur", arpVol: 0.02, pad: "strings", padVol: 0.012,
    drums: { db: "D...T.k.D.k.T...", rq: "x.x.X.x.x.x.X.x." }, fill: { db: "D.TkT.k.D.TkTkTT" } },
];
// ================================================================ REVISI v20: PEMUTAR LOBBY "STREAMING" (ganti lagu INSTAN)
// Dulu satu lagu (2–3 menit) di-render UTUH dulu sebelum mulai berbunyi → di HP butuh beberapa detik tiap pindah lagu.
// Sekarang lagu di-render per POTONGAN pendek (2 birama → 4 → 8 birama) dan dijadwalkan bersambung tepat di ketukannya.
// Potongan pertama semua lagu disiapkan di latar saat lobby terbuka, jadi menekan lagu berikut/sebelumnya langsung berbunyi.
// Sistem suara ini linear (synth + gema delay), sehingga ekor gema tiap potongan yang saling menimpa = hasil render utuh.
const LOBBY_SR = 32000;          // render 32 kHz (cukup untuk musik ini) → memori buffer hemat di HP
const CHUNK_TAIL = 3.5;          // ekor gema per potongan (ditumpuk ke potongan berikutnya)
const AHEAD = 24; // seconds of scheduled audio kept ahead so weak phones do not fall behind chunk rendering
function lobbyBars(i: number) { const th = LOBBY_THEMES[i]!; return Math.max(16, Math.round(th.bpm * LOBBY_TRACK_SECONDS / 240)); }
/** tempo efektif: jumlah birama × 240 / tempo = tepat LOBBY_TRACK_SECONDS untuk SEMUA lagu */
function lobbyBpm(i: number) { return lobbyBars(i) * 240 / LOBBY_TRACK_SECONDS; }
function chunkEnd(b0: number, nBars: number) { return Math.min(nBars, b0 + (b0 === 0 ? 2 : b0 < 6 ? 4 : 8)); }
const firstChunk = new Map<number, AudioBuffer>();
const firstChunkBusy = new Map<number, Promise<AudioBuffer | null>>();
function renderLobbyChunk(i: number, b0: number, b1: number): Promise<AudioBuffer | null> {
  const W = window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
  const Off = W.OfflineAudioContext ?? W.webkitOfflineAudioContext;
  if (!ctx || !Off) return Promise.resolve(null);
  const base0 = LOBBY_THEMES[i]!, nBars = lobbyBars(i);
  const th: Theme = { ...base0, bpm: lobbyBpm(i) };
  const sd = 60 / th.bpm / 2, cyc = th.chords.length;
  const len = (b1 - b0) * 8 * sd + CHUNK_TAIL;
  let off: OfflineAudioContext;
  try { off = new Off(1, Math.ceil(len * LOBBY_SR), LOBBY_SR); } catch { try { off = new Off(1, Math.ceil(len * ctx.sampleRate), ctx.sampleRate); } catch { return Promise.resolve(null); } }
  const prevCtx = ctx, prevCache = melodyCache;
  try {
    ctx = off as unknown as AudioContext; introMuteSteps = 32;   // 4 birama intro tanpa perkusi
    const bus = off.createGain();
    // GEMA RUANG: dua delay berumpan-balik + lowpass → kesan aula/lembah yang luas tanpa convolver (ringan)
    const dry = off.createGain(); dry.gain.value = 0.86; bus.connect(dry).connect(off.destination);
    const wet = off.createGain(); wet.gain.value = th.wet ?? 0.24; wet.connect(off.destination);
    for (const [dt, fb] of [[0.29, 0.34], [0.43, 0.28]] as const) {
      const d = off.createDelay(1); d.delayTime.value = dt;
      const f = off.createGain(); f.gain.value = fb;
      const lp = off.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
      bus.connect(d); d.connect(lp).connect(f).connect(d); lp.connect(wet);
    }
    const base = th.melody.map(parseBar);
    // putaran terakhir: separuh akhir naik 1 oktaf (bila tidak terlalu tinggi) → klimaks sebelum lagu memudar
    const half = th.melody.length / 2;
    const lift = th.melody.map((b, bi) => {
      const bar = parseBar(b), top = Math.max(0, ...bar.map((x) => x[1]));
      return bi >= half && top + 12 <= 93 ? bar.map(([st, n, l]) => [st, n + 12, l] as [number, number, number]) : bar;
    });
    const liftFrom = Math.max(cyc, Math.floor((nBars - 1) / cyc) * cyc);
    for (let s2 = b0 * 8; s2 < b1 * 8; s2++) {
      const barAbs = Math.floor(s2 / 8), tt = (s2 - b0 * 8) * sd + 0.001;
      melodyCache = barAbs >= liftFrom ? lift : base;
      scheduleStep(th, bus, tt, s2);
      // putaran ke-2 dst: seksi gesek menggandakan nada panjang melodi 1 oktaf di bawah → lebih penuh & merdu
      if (barAbs >= cyc && th.lead !== "strings" && th.lead !== "kaman") {
        const bar = barAbs % cyc, ii = s2 % 8;
        for (const [st, n, l] of base[bar] ?? []) if (st === ii && l >= 2) playInst(bus, "strings", n - 12, tt, sd * l, th.leadVol * 0.32);
      }
    }
  } catch { return Promise.resolve(null); }
  finally { ctx = prevCtx; melodyCache = prevCache; introMuteSteps = 0; }
  return off.startRendering().catch(() => null);
}
function getFirstChunk(i: number): Promise<AudioBuffer | null> {
  const hit = firstChunk.get(i); if (hit) return Promise.resolve(hit);
  const busy = firstChunkBusy.get(i); if (busy) return busy;
  const p = renderLobbyChunk(i, 0, chunkEnd(0, lobbyBars(i))).then((b) => { if (b && lobbyOn) firstChunk.set(i, b); return b; })
    .finally(() => { firstChunkBusy.delete(i); });
  firstChunkBusy.set(i, p);
  return p;
}
interface LobbyPlay { i: number; gen: number; t0: number; next: number; nBars: number; barDur: number; g: GainNode; srcs: AudioBufferSourceNode[]; busy: boolean; done: boolean; dur: number }
/** REVISI: rekaman audio milik pemain (public/music/…) — diunduh & di-decode sekali, null = file tidak ada */
const fileBuf = new Map<string, Promise<AudioBuffer | null>>();
function loadTrackFile(url: string): Promise<AudioBuffer | null> {
  let p = fileBuf.get(url);
  if (!p) {
    const c = ctx;
    p = !c ? Promise.resolve(null) : fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab && ab.byteLength > 1024 ? c.decodeAudioData(ab) : null)).catch(() => null);
    fileBuf.set(url, p);
  }
  return p;
}
let lobbyBus: GainNode | null = null;
let lobbyCur: LobbyPlay | null = null;
let lobbyPump: ReturnType<typeof setInterval> | null = null;
let lobbyOn = false;
let lobbyGen = 0;
let lobbyName = "";
function fixedTrack() { const f = useSettings.getState().lobbyTrack; return f >= 0 && f < LOBBY_TRACK_COUNT ? f : -1; }
function pickNextLobby(cur: number) {
  const f = fixedTrack(); if (f >= 0) return f;
  let n = Math.floor(Math.random() * (LOBBY_TRACK_COUNT - 1));
  if (n >= cur) n++;
  return n;
}
/** Umumkan lagu yang dipilih → HUD menampilkan judulnya & Game mengganti latar lobby sesuai budayanya. */
function announce(i: number) { useLobby.setState({ track: i, scene: sceneOfTrack(i) }); }
function stopPlay(pl: LobbyPlay | null, fade: number) {
  if (!pl) return;
  pl.done = true;
  if (!ctx) return;
  const t = ctx.currentTime, g = pl.g;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.linearRampToValueAtTime(0.0001, t + fade);
  for (const s2 of pl.srcs) { try { s2.stop(t + fade + 0.05); } catch { /* belum/sudah berhenti */ } }
  setTimeout(() => { try { g.disconnect(); } catch { /* sudah terputus */ } }, fade * 1000 + 300);
}
function scheduleChunk(pl: LobbyPlay, buf: AudioBuffer, b0: number) {
  if (!ctx || pl.done) return;
  const at = pl.t0 + b0 * pl.barDur, now = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = buf; src.connect(pl.g);
  if (at >= now + 0.01) src.start(at);
  else { const offs = now + 0.02 - at; if (offs < buf.duration) src.start(now + 0.02, offs); else return; }
  pl.srcs.push(src);
  src.onended = () => { const k = pl.srcs.indexOf(src); if (k >= 0) pl.srcs.splice(k, 1); };
}
/** Siapkan potongan berikutnya bila sisa audio terjadwal < AHEAD detik; deteksi akhir lagu → lagu berikutnya. */
function pumpLobby() {
  const pl = lobbyCur;
  if (!ctx || !pl || pl.done || !lobbyOn) return;
  const now = ctx.currentTime;
  if (pl.next >= pl.nBars) {
    if (now > pl.t0 + pl.dur + 1.2) {
      pl.done = true; useLobby.setState({ playing: false });
      const gen = pl.gen, nxt = pickNextLobby(pl.i);
      setTimeout(() => { if (lobbyOn && gen === lobbyGen) playLobbyIndex(nxt, gen); }, 900);
    }
    return;
  }
  if (pl.busy || pl.t0 + pl.next * pl.barDur - now > AHEAD) return;
  pl.busy = true;
  const b0 = pl.next, b1 = chunkEnd(b0, pl.nBars);
  void renderLobbyChunk(pl.i, b0, b1).then((buf) => {
    pl.busy = false;
    if (!buf || pl.done || lobbyCur !== pl) return;
    scheduleChunk(pl, buf, b0); pl.next = b1;
    pumpLobby();
  });
}
function playLobbyIndex(i: number, gen: number) {
  if (!lobbyOn || gen !== lobbyGen || !ctx || !lobbyBus) return;
  announce(i);
  stopPlay(lobbyCur, 0.35); lobbyCur = null;
  const file = LOBBY_TRACK_INFO[i]!.file;
  if (file) {
    useLobby.setState({ playing: false });
    void loadTrackFile(file).then((buf) => {
      if (!lobbyOn || gen !== lobbyGen || !ctx || !lobbyBus) return;
      if (!buf) { useLobby.setState({ fileMissing: true }); playSynth(); return; }
      useLobby.setState({ fileMissing: false });
      const t0 = ctx.currentTime + 0.05, g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(1, t0 + 1.2);
      g.gain.setValueAtTime(1, Math.max(t0 + 1.3, t0 + buf.duration - 3)); g.gain.linearRampToValueAtTime(0.0001, t0 + buf.duration);
      g.connect(lobbyBus);
      const pl: LobbyPlay = { i, gen, t0, next: 1, nBars: 1, barDur: buf.duration, g, srcs: [], busy: false, done: false, dur: buf.duration - 1.2 };
      lobbyCur = pl; lobbyName = LOBBY_TRACK_INFO[i]!.name;
      scheduleChunk(pl, buf, 0);
      useLobby.setState({ playing: true });
    });
    return;
  }
  playSynth();
  function playSynth() {
  if (!ctx) return;
  const nBars = lobbyBars(i), barDur = 240 / lobbyBpm(i);
  const start = (buf: AudioBuffer | null) => {
    if (!buf || !lobbyOn || gen !== lobbyGen || !ctx || !lobbyBus) return;
    const t0 = ctx.currentTime + 0.05;
    const g = ctx.createGain();
    // masuk lembut (1 birama) & keluar memudar di 2 birama terakhir — durasi SAMA untuk semua lagu
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(1, t0 + Math.min(2, barDur));
    g.gain.setValueAtTime(1, t0 + (nBars - 2) * barDur); g.gain.linearRampToValueAtTime(0.0001, t0 + LOBBY_TRACK_SECONDS + 1.2);
    g.connect(lobbyBus);
    const pl: LobbyPlay = { i, gen, t0, next: chunkEnd(0, nBars), nBars, barDur, g, srcs: [], busy: false, done: false, dur: LOBBY_TRACK_SECONDS };
    lobbyCur = pl; lobbyName = LOBBY_TRACK_INFO[i]!.name;
    scheduleChunk(pl, buf, 0);
    useLobby.setState({ playing: true });
    pumpLobby();
  };
  const hit = firstChunk.get(i);
  if (hit) start(hit);
  else { useLobby.setState({ playing: false }); void getFirstChunk(i).then(start); }
  }
}
export function startLobbyMusic() {
  initAudio();
  if (!ctx || !master || !musicEnabled) return;
  if (ctx.state === "suspended") void ctx.resume();
  if (lobbyOn && lobbyBus) {
    lobbyBus.gain.cancelScheduledValues(ctx.currentTime);
    lobbyBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.4);
    return;
  }
  lobbyOn = true;
  const gen = ++lobbyGen;
  lobbyBus = ctx.createGain();
  lobbyBus.gain.setValueAtTime(0.0001, ctx.currentTime);
  lobbyBus.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.2);
  lobbyBus.connect(master);
  if (!lobbyPump) lobbyPump = setInterval(pumpLobby, 250);
  const f = fixedTrack();
  playLobbyIndex(f >= 0 ? f : useLobby.getState().track, gen);
}
/** Putar lagu lobby tertentu sekarang juga (dari Pengaturan / tombol lagu di lobby). */
export function playLobbyTrack(i: number) {
  const idx = ((i % LOBBY_TRACK_COUNT) + LOBBY_TRACK_COUNT) % LOBBY_TRACK_COUNT;
  if (!lobbyOn) { announce(idx); startLobbyMusic(); return; }
  lobbyGen++;
  playLobbyIndex(idx, lobbyGen);
}
/** Lagu berikut (+1) / sebelumnya (-1). */
export function skipLobbyTrack(dir: 1 | -1) { playLobbyTrack(useLobby.getState().track + dir); }
export function stopLobbyMusic(fade = 0.8) {
  if (!lobbyOn) return;
  lobbyOn = false; lobbyGen++;
  const bus = lobbyBus, f = Math.max(0.05, fade);
  stopPlay(lobbyCur, f); lobbyCur = null;
  if (lobbyPump) { clearInterval(lobbyPump); lobbyPump = null; }
  firstChunk.clear();   // bebaskan memori untuk gameplay HD; disiapkan ulang saat kembali ke lobby
  lobbyBus = null;
  useLobby.setState({ playing: false });
  if (!ctx || !bus) return;
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
  bus.gain.linearRampToValueAtTime(0.0001, t + f);
  setTimeout(() => { try { bus.disconnect(); } catch { /* sudah terputus */ } }, f * 1000 + 300);
}
export function isLobbyMusicPlaying() {
  return lobbyOn && !!ctx && ctx.state === "running";
}
/** Judul lagu lobby yang sedang diputar ("" bila tidak ada). */
export function lobbyTrackName() { return lobbyOn ? lobbyName : ""; }
// ================================================================ REVISI v31: SUASANA KOTA URUK (AMBIENCE)
// Lapisan suara latar saat Jelajah Uruk: angin gurun, aliran Sungai Eufrat, gumam & langkah warga, keramaian pasar
// (dentang tembaga, ketuk peti, seruan pedagang jauh) dan jangkrik malam. Semua PROSEDURAL — tiap lapisan di-render
// SEKALI ke buffer loop pendek (24 kHz, mono, sambungan di-crossfade) lalu diputar berulang → beban CPU ~nol.
// Volume tiap lapisan dicampur halus dari posisi pemain (dekat sungai / pasar / kerumunan) & jam kota.
interface UrukAmb { out: GainNode; g: Record<AmbKey, GainNode>; srcs: AudioBufferSourceNode[]; want: Record<AmbKey, number>; offT: number }
type AmbKey = "wind" | "river" | "crowd" | "market" | "night";
const AMB_SR = 24000;
// REVISI v34: jangkrik 0.1 → 0.045 (latar pelan, tidak mengganggu eksplorasi)
const AMB_LEVEL: Record<AmbKey, number> = { wind: 0.16, river: 0.26, crowd: 0.24, market: 0.17, night: 0.045 };
let amb: UrukAmb | null = null;
function ambRand(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
/** buffer loop: fn mengisi `len + fade` sampel; ekor di-crossfade ke awal → loop tanpa "klik" */
function ambLoop(c: AudioContext, sec: number, fn: (d: Float32Array, sr: number) => void) {
  const len = Math.floor(sec * AMB_SR), F = Math.floor(0.25 * AMB_SR);
  const raw = new Float32Array(len + F);
  fn(raw, AMB_SR);
  let peak = 0;
  for (let i = 0; i < raw.length; i++) peak = Math.max(peak, Math.abs(raw[i]!));
  const k = peak > 0 ? 0.9 / peak : 1;
  const b = c.createBuffer(1, len, AMB_SR), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = raw[i]! * k;
  for (let i = 0; i < F; i++) { const u = i / F; d[i] = (raw[i]! * u + raw[len + i]! * (1 - u)) * k; }
  return b;
}
function buildUrukAmb(c: AudioContext, dest: AudioNode): UrukAmb {
  const out = c.createGain(); out.gain.value = 1; out.connect(dest);
  const srcs: AudioBufferSourceNode[] = [];
  const g = {} as Record<AmbKey, GainNode>;
  const chain = (key: AmbKey, buf: AudioBuffer, filters: BiquadFilterNode[]) => {
    const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
    const gn = c.createGain(); gn.gain.value = 0;
    let n: AudioNode = s; for (const f of filters) { n.connect(f); n = f; }
    n.connect(gn); gn.connect(out); s.start(c.currentTime + Math.random() * 0.05);
    srcs.push(s); g[key] = gn;
  };
  const bq = (type: BiquadFilterType, f: number, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  // 1 · angin gurun: noise cokelat + hembusan (siklus bulat dalam loop)
  const windB = ambLoop(c, 7.2, (d, sr) => {
    const r = ambRand(11); let y = 0; const L = 7.2 * sr;
    for (let i = 0; i < d.length; i++) {
      y = y * 0.985 + (r() * 2 - 1) * 0.06;
      const u = (i % L) / L, gust = 0.55 + 0.3 * Math.sin(u * Math.PI * 2 * 2) + 0.15 * Math.sin(u * Math.PI * 2 * 5 + 1);
      d[i] = y * gust;
    }
  });
  chain("wind", windB, [bq("lowpass", 620), bq("highpass", 60)]);
  // 2 · sungai: desis air + gelembung kecil (sinus naik cepat, meluruh)
  const riverB = ambLoop(c, 6.1, (d, sr) => {
    const r = ambRand(23); let lp = 0;
    for (let i = 0; i < d.length; i++) { lp = lp * 0.6 + (r() * 2 - 1) * 0.4; d[i] = lp * 0.5; }
    for (let b = 0; b < 46; b++) {
      const s0 = Math.floor(r() * (d.length - sr * 0.08)), f0 = 380 + r() * 700, dur = 0.02 + r() * 0.05, a = 0.25 + r() * 0.35;
      let ph = 0;
      for (let j = 0; j < dur * sr; j++) { const u = j / (dur * sr); ph += (2 * Math.PI * f0 * (1 + u * 0.9)) / sr; d[s0 + j]! += Math.sin(ph) * a * Math.sin(Math.PI * u) * (1 - u); }
    }
  });
  chain("river", riverB, [bq("bandpass", 950, 0.5), bq("lowpass", 2600)]);
  // 3 · gumam warga + langkah sandal di jalan bata
  const crowdB = ambLoop(c, 8.3, (d, sr) => {
    const r = ambRand(37);
    for (let v = 0; v < 9; v++) {
      const f0 = 105 + r() * 150; let t0 = r() * 0.6;
      while (t0 < d.length / sr - 0.3) {
        const syl = 0.09 + r() * 0.2, s0 = Math.floor(t0 * sr), n = Math.floor(syl * sr), pitch = f0 * (0.92 + r() * 0.2), amp = 0.12 + r() * 0.14;
        let ph = 0;
        for (let j = 0; j < n && s0 + j < d.length; j++) {
          const u = j / n, e = Math.sin(Math.PI * u) ** 1.5; ph += (2 * Math.PI * pitch * (1 + 0.04 * Math.sin(u * 6))) / sr;
          d[s0 + j]! += (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.3 * Math.sin(3 * ph + 0.4) + 0.18 * Math.sin(5 * ph)) * e * amp;
        }
        t0 += syl + (r() < 0.25 ? 0.4 + r() * 0.9 : 0.02 + r() * 0.08);
      }
    }
    for (let t0 = 0.1; t0 < d.length / sr - 0.1; t0 += 0.22 + r() * 0.35) {
      const s0 = Math.floor(t0 * sr), n = Math.floor(0.06 * sr), f = 70 + r() * 50, a = 0.25 + r() * 0.25;
      for (let j = 0; j < n; j++) { const u = j / n; d[s0 + j]! += (Math.sin((2 * Math.PI * f * j) / sr) * 0.8 + (r() * 2 - 1) * 0.35) * a * (1 - u) ** 3; }
    }
  });
  chain("crowd", crowdB, [bq("bandpass", 620, 0.55), bq("lowpass", 1900)]);
  // 4 · pasar: dentang tembaga, ketuk peti kayu, seruan pedagang di kejauhan
  const marketB = ambLoop(c, 9.4, (d, sr) => {
    const r = ambRand(53);
    for (let k = 0; k < 9; k++) {
      const s0 = Math.floor(r() * (d.length - sr * 0.6)), base = 1700 + r() * 900, a = 0.18 + r() * 0.2;
      for (let j = 0; j < 0.55 * sr; j++) { const tt = j / sr, e = Math.exp(-tt * 9); d[s0 + j]! += (Math.sin(2 * Math.PI * base * tt) + 0.6 * Math.sin(2 * Math.PI * base * 2.76 * tt) + 0.35 * Math.sin(2 * Math.PI * base * 5.4 * tt)) * e * a; }
    }
    for (let k = 0; k < 7; k++) {
      const s0 = Math.floor(r() * (d.length - sr * 0.1)), f = 220 + r() * 160, a = 0.3 + r() * 0.2;
      for (let j = 0; j < 0.08 * sr; j++) { const tt = j / sr; d[s0 + j]! += (Math.sin(2 * Math.PI * f * tt) + (r() * 2 - 1) * 0.5) * Math.exp(-tt * 55) * a; }
    }
    for (let k = 0; k < 3; k++) {
      const s0 = Math.floor(r() * (d.length - sr * 1.3)), f0 = 190 + r() * 110, dur = 0.8 + r() * 0.4, a = 0.12;
      let ph = 0;
      for (let j = 0; j < dur * sr; j++) { const u = j / (dur * sr), f = f0 * (1 + 0.18 * Math.sin(u * Math.PI) - 0.1 * u); ph += (2 * Math.PI * f) / sr; const e = Math.min(1, u * 8) * (1 - u) ** 1.2; d[s0 + j]! += (Math.sin(ph) + 0.6 * Math.sin(2 * ph) + 0.4 * Math.sin(3 * ph) + 0.25 * Math.sin(4 * ph)) * e * a; }
    }
  });
  chain("market", marketB, [bq("highpass", 160), bq("lowpass", 5200)]);
  // 5 · jangkrik malam — REVISI v34 (TIDAK MENUSUK TELINGA): dulu 3 sinus murni 4.1–4.9 kHz berbunyi rapat & keras
  //  (nada "bip" tajam). Kini paduan alami dari kejauhan: 7 jangkrik pada jarak berbeda (amplitudo 0.25–1), nada
  //  3.0–3.9 kHz sedikit turun di tiap kerik, amplop kerik lembut (sin²), jeda istirahat acak, + desis halus angin
  //  malam & katak jauh 600 Hz sesekali. Disaring low-pass 4.6 kHz & dicampur pelan.
  const nightB = ambLoop(c, 11.7, (d, sr) => {
    const r = ambRand(71);
    const T = d.length / sr;
    for (let c2 = 0; c2 < 7; c2++) {
      const dist = 0.25 + r() * 0.75,
        f = 3000 + r() * 900,
        rate = 0.05 + r() * 0.02; // jarak antar-pulsa dalam satu kerik
      let t0 = r() * 1.2;
      while (t0 < T - 0.6) {
        const s0 = Math.floor(t0 * sr),
          pulses = 2 + Math.floor(r() * 3),
          a = 0.05 * dist * (0.7 + r() * 0.3),
          pl = 0.022 + r() * 0.01;
        for (let p = 0; p < pulses; p++) {
          const n = Math.floor(pl * sr);
          let ph = 0;
          for (let j = 0; j < n; j++) {
            const i2 = s0 + Math.floor(p * rate * sr) + j;
            if (i2 >= d.length) break;
            const u = j / n,
              e = Math.sin(Math.PI * u) ** 2;
            ph += (2 * Math.PI * f * (1 - 0.03 * u)) / sr;
            d[i2]! += (Math.sin(ph) + 0.18 * Math.sin(2 * ph)) * e * a;
          }
        }
        // istirahat: kadang singkat, kadang panjang (tidak berirama mesin)
        t0 += 0.6 + r() * 1.1 + (r() < 0.25 ? 1.2 + r() * 2 : 0);
      }
    }
    // katak jauh: dengkur rendah lembut 2–3 kali dalam satu loop
    for (let k = 0; k < 3; k++) {
      const s0 = Math.floor((0.5 + r() * (T - 1.5)) * sr),
        n = Math.floor(0.18 * sr),
        f = 520 + r() * 160;
      for (let j = 0; j < n && s0 + j < d.length; j++) {
        const u = j / n,
          e = Math.sin(Math.PI * u) * (0.6 + 0.4 * Math.sin(u * 40));
        d[s0 + j]! += Math.sin((2 * Math.PI * f * j) / sr) * e * 0.035;
      }
    }
    // desis lembut malam (mengisi celah, menutup "bip" tunggal)
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      lp = lp * 0.9 + (r() * 2 - 1) * 0.1;
      d[i]! += lp * 0.025;
    }
  });
  chain("night", nightB, [bq("highpass", 380), bq("lowpass", 4600, 0.5)]);
  return { out, g, srcs, want: { wind: 0, river: 0, crowd: 0, market: 0, night: 0 }, offT: 0 };
}
/** Panggil tiap frame dari loop game. on = sedang Jelajah Uruk; nilai lain 0..1 (dekat sungai, keramaian, pasar, malam, di dalam rumah). */
export function updateUrukAmbience(on: boolean, river = 0, crowd = 0, market = 0, night = 0, indoor = 0, dt = 1 / 60) {
  if (!ctx || !master) return;
  if (!on && !amb) return;
  if (on && !amb) {
    try { amb = buildUrukAmb(ctx, master); } catch { amb = null; return; }
  }
  const A = amb!;
  const out = 1 - indoor * 0.78;
  const w: Record<AmbKey, number> = on
    ? {
        wind: (0.45 + 0.35 * night) * out,
        river: river * out,
        crowd: crowd * (1 - night * 0.7) * out,
        market: market * (1 - night * 0.85) * out,
        night: night * (1 - crowd * 0.5) * out,
      }
    : { wind: 0, river: 0, crowd: 0, market: 0, night: 0 };
  const now = ctx.currentTime;
  for (const k of Object.keys(w) as AmbKey[]) {
    const v = Math.min(1, Math.max(0, w[k])) * AMB_LEVEL[k];
    if (Math.abs(v - A.want[k]) > 0.004) { A.want[k] = v; A.g[k].gain.setTargetAtTime(v, now, 0.7); }
  }
  // lama tidak menjelajah → node dilepas (hemat CPU & memori)
  A.offT = on ? 0 : A.offT + dt;
  if (A.offT > 4) {
    for (const s of A.srcs) { try { s.stop(); } catch { /* sudah berhenti */ } s.disconnect(); }
    A.out.disconnect();
    amb = null;
  }
}