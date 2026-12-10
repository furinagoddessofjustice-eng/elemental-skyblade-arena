// src/game/auth-save.ts
export interface PlayerAccount {
  email: string;
  name: string;
  highestWave: number;
  currentWave: number;
  kills: number;
  lastPlayed: string;
}

const STORAGE_KEY = "skyfrost_players";
const KING_KEY = "skyfrost_gilgamesh_unlocked";

/** Gilgamesh (Sovereign) terbuka permanen setelah Trial of Humanity (Lantai 101) dimenangkan. */
export function isKingUnlocked(): boolean {
  try { return localStorage.getItem(KING_KEY) === "1"; } catch { return false; }
}
export function unlockKing() {
  try { localStorage.setItem(KING_KEY, "1"); } catch { /* penyimpanan tidak tersedia */ }
}
const ACTIVE_KEY = "skyfrost_active_player";

export function getStoredAccounts(): Record<string, PlayerAccount> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getActivePlayer(): PlayerAccount | null {
  try {
    const email = localStorage.getItem(ACTIVE_KEY);
    if (!email) return null;
    const accounts = getStoredAccounts();
    return accounts[email.toLowerCase()] ?? null;
  } catch {
    return null;
  }
}

export function loginOrRegister(email: string): PlayerAccount {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = getStoredAccounts();
  const now = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

  if (accounts[cleanEmail]) {
    accounts[cleanEmail].lastPlayed = now;
  } else {
    accounts[cleanEmail] = {
      email: cleanEmail,
      name: cleanEmail.split("@")[0] || "Hero",
      highestWave: 1,
      currentWave: 1,
      kills: 0,
      lastPlayed: now,
    };
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  localStorage.setItem(ACTIVE_KEY, cleanEmail);
  return accounts[cleanEmail];
}

export function logoutPlayer() {
  localStorage.removeItem(ACTIVE_KEY);
}

export function saveProgress(wave: number, kills: number) {
  const active = getActivePlayer();
  if (!active) return;
  const accounts = getStoredAccounts();
  const acc = accounts[active.email];
  if (!acc) return;

  acc.currentWave = wave;
  if (wave > acc.highestWave) acc.highestWave = wave;
  acc.kills = Math.max(acc.kills, kills);
  acc.lastPlayed = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
}