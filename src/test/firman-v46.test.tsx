// REVISI v46 — Firman: ledakan ulti 1 dtk lebih singkat, dialog NPC Uruk tidak lagi menempel di layar
import { describe, expect, it, vi, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { FIRMAN_SHADOW } from "../game/rules";
import { useBriefTalk } from "../game/PracticeHud";

afterEach(() => vi.useRealTimers());

describe("REVISI v46: ulti Firman", () => {
  it("ledakan pasca-DUAR 4,0 dtk (REVISI v58)", () => {
    expect(FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail).toBeCloseTo(5.2, 5); // REVISI v63: 4,0 → 5,2 dtk
  });
});

describe("REVISI v46: dialog NPC Uruk", () => {
  it("dialog hilang begitu pemain menjauh (teks kosong)", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ t }) => useBriefTalk(t), { initialProps: { t: 'SIDURI: "Selamat datang."' } });
    expect(result.current?.on).toBe(true);
    act(() => { vi.advanceTimersByTime(300); });
    rerender({ t: "" });
    expect(result.current?.on).toBe(false);
    act(() => { vi.advanceTimersByTime(600); });
    expect(result.current).toBeNull();
  });
  it("kalimat berganti dari pembicara yang sama tidak membuat dialog lama nyangkut", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ t }) => useBriefTalk(t), { initialProps: { t: 'PEDAGANG: "Kurma segar!"' } });
    act(() => { vi.advanceTimersByTime(500); });
    rerender({ t: 'PEDAGANG: "Ikan dari Eufrat!"' });
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current).toBeNull();
  });
  it("dialog tetap hilang sendiri walau pemain berdiri diam di dekat NPC", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useBriefTalk('GILGAMESH: "Hm."'));
    expect(result.current?.on).toBe(true);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(result.current).toBeNull();
  });
});