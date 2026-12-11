import { describe, expect, it } from "vitest";
import { KEY_LENGTH, LOCKER_SLIT_HEIGHTS, isLockerOpening } from "@/backrooms/prop-details";

describe("uploaded prop details", () => {
  it("doubles the previous .065 metre key length", () => {
    expect(KEY_LENGTH).toBeCloseTo(.065 * 2, 6);
  });
  it("opens exactly three horizontal viewing slits at standing eye height", () => {
    expect(LOCKER_SLIT_HEIGHTS).toHaveLength(3);
    for (const height of [1.45, 1.55, 1.65]) {
      expect(isLockerOpening(0, height, .325)).toBe(true);
      expect(isLockerOpening(.29, height, .325)).toBe(true);
      expect(isLockerOpening(.31, height, .325)).toBe(false);
      expect(isLockerOpening(0, height + .03, .325)).toBe(false);
      expect(isLockerOpening(0, height, -.325)).toBe(false);
    }
  });
});