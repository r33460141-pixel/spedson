import { beforeEach, expect, it } from "vitest";
import { loadHomeModeHidden, saveHomeModeHidden, togglesHomeMode } from "@/game/home-mode";

beforeEach(() => localStorage.clear());
const b = { code: "KeyB", repeat: false, ctrlKey: false, metaKey: false, altKey: false };

it("starts visible until B hides the game mode selector", () => {
  expect(loadHomeModeHidden(localStorage)).toBe(false);
  expect(togglesHomeMode(b, false)).toBe(true);
  saveHomeModeHidden(localStorage, true);
  expect(loadHomeModeHidden(localStorage)).toBe(true);
});
it("keeps the hidden preference on refresh until B toggles it back", () => {
  saveHomeModeHidden(localStorage, true);
  const afterRefresh = loadHomeModeHidden(localStorage);
  expect(afterRefresh).toBe(true);
  saveHomeModeHidden(localStorage, !afterRefresh);
  expect(loadHomeModeHidden(localStorage)).toBe(false);
});
it("does not repeatedly toggle while B is held or typed into a field", () => {
  expect(togglesHomeMode({ ...b, repeat: true }, false)).toBe(false);
  expect(togglesHomeMode(b, true)).toBe(false);
  expect(togglesHomeMode({ ...b, code: "KeyV" }, false)).toBe(false);
  expect(togglesHomeMode({ ...b, ctrlKey: true }, false)).toBe(false);
});