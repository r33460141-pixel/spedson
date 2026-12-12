import { describe, expect, it } from "vitest";
import { lightsLit, nearestLampIndices, nextRenderTier, RENDER_SCALES } from "@/game/render-performance";

describe("render budget", () => {
  it("lowers resolution only after a sustained slow window", () => {
    expect(nextRenderTier(0, 40, 3)).toBe(0);
    expect(nextRenderTier(0, 40, 4)).toBe(1);
    expect(nextRenderTier(2, 40, 4)).toBe(2);
    expect(RENDER_SCALES[2]).toBe(.72);
  });
  it("requires a longer fast window before recovering resolution", () => {
    expect(nextRenderTier(1, 18, 11)).toBe(1);
    expect(nextRenderTier(1, 18, 12)).toBe(0);
    expect(nextRenderTier(1, 26, 12)).toBe(1);
  });
  it("preserves the on, dark, and flickering lighting phases", () => {
    expect(lightsLit("on", 3)).toBe(true);
    expect(lightsLit("dark", 3)).toBe(false);
    expect(lightsLit("flicker", 0)).toBe(true);
    expect(lightsLit("flicker", 1 / 14)).toBe(false);
    expect(lightsLit("flicker", 2 / 14)).toBe(true);
  });
  it("chooses only the nearest lamps to the player", () => {
    expect(nearestLampIndices([{ x: 0, z: 0 }, { x: 10, z: 10 }, { x: 2, z: 0 }, { x: 4, z: 0 }], 1, 0, 2)).toEqual([0, 2]);
  });
});