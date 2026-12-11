// Presentation only: never changes the camera or player physics.
export const HAND_BOB_PX = 2.5;
export const HAND_STRIDE = 1.8;
export type HandMotion = { phase: number; amount: number; y: number };
export function stepHandMotion(state: HandMotion, distance: number, grounded: boolean, active: boolean, delta: number): HandMotion {
  const dt = Math.max(0, Math.min(delta, 0.05));
  const moving = active && grounded && distance > 0.0001;
  const phase = state.phase + (moving ? distance * Math.PI * 2 / HAND_STRIDE : 0);
  const amount = state.amount + ((moving ? 1 : 0) - state.amount) * (1 - Math.exp(-12 * dt));
  return { phase, amount, y: Math.sin(phase) * HAND_BOB_PX * amount };
}