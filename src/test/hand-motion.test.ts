import { expect, it } from "vitest";
import { HAND_BOB_PX, stepHandMotion } from "@/game/hand-motion";

const rest = { phase: 0, amount: 0, y: 0 };
it("bobs only a tiny amount while walking and running", () => {
  for (const distance of [0.05, 0.15]) {
    let motion = rest;
    const offsets: number[] = [];
    for (let i = 0; i < 120; i++) {
      motion = stepHandMotion(motion, distance, true, true, 1 / 60);
      offsets.push(motion.y);
    }
    expect(Math.max(...offsets)).toBeGreaterThan(2);
    expect(Math.min(...offsets)).toBeLessThan(-2);
    expect(offsets.every(y => Math.abs(y) <= HAND_BOB_PX)).toBe(true);
  }
});
it("running advances the same bob faster, without enlarging it", () => {
  expect(stepHandMotion(rest, 0.15, true, true, 0.05).phase)
    .toBeCloseTo(stepHandMotion(rest, 0.05, true, true, 0.05).phase * 3);
});
it("stays still when idle, airborne or paused and settles after stopping", () => {
  expect(stepHandMotion(rest, 0, true, true, 0.05).y).toBe(0);
  expect(stepHandMotion(rest, 0.15, false, true, 0.05).y).toBe(0);
  expect(stepHandMotion(rest, 0.15, true, false, 0.05).y).toBe(0);
  let motion = { phase: Math.PI / 2, amount: 1, y: HAND_BOB_PX };
  for (let i = 0; i < 120; i++) motion = stepHandMotion(motion, 0, true, true, 1 / 60);
  expect(Math.abs(motion.y)).toBeLessThan(0.001);
});