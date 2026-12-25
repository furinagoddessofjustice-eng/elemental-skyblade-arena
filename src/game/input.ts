import type { Input } from "./engine";

export const input: Input = { mx: 0, my: 0, camYaw: 0, attack: false, skill: false, skill2: false, skill3: false, skill4: false, skill5: false, burst: false, dash: false, switchTo: -1 };
/** REVISI v44: `pinch` = zoom pilihan pemain (cubit 2 jari / roda mouse), 0.22 (sangat dekat) … 1.8 (jauh) */
export const cam = { yaw: 0, pitch: 0.38, zoom: 1, pinch: 1 };
export const PINCH_MIN = 0.22,
  PINCH_MAX = 1.8;
export const joy = { x: 0, y: 0 };
export const keys = new Set<string>();
export const held = { mouse: false, key: false, touch: false, flyUp: false, flyDown: false };