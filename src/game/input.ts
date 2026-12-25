import type { Input } from "./engine";

export const input: Input = { mx: 0, my: 0, camYaw: 0, attack: false, skill: false, skill2: false, skill3: false, skill4: false, skill5: false, burst: false, dash: false, switchTo: -1 };
export const cam = { yaw: 0, pitch: 0.38, zoom: 1 };
export const joy = { x: 0, y: 0 };
export const keys = new Set<string>();
export const held = { mouse: false, key: false, touch: false, flyUp: false, flyDown: false };