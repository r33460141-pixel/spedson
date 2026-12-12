export const RENDER_SCALES = [1, .85, .72] as const;

// Separate thresholds and a long recovery window avoid resolution oscillation.
export function nextRenderTier(tier: number, averageMs: number, stableSeconds: number) {
  if (averageMs > 35 && stableSeconds >= 4) return Math.min(tier + 1, RENDER_SCALES.length - 1);
  if (averageMs < 20 && stableSeconds >= 12) return Math.max(0, tier - 1);
  return tier;
}

export function lightsLit(state: "on" | "flicker" | "dark", seconds: number) {
  return state === "on" || (state === "flicker" && Math.floor(seconds * 14) % 2 === 0);
}

export function nearestLampIndices(lamps: readonly { x: number; z: number }[], x: number, z: number, count: number) {
  return lamps.map((lamp, index) => ({ index, distance: (lamp.x - x) ** 2 + (lamp.z - z) ** 2 }))
    .sort((a, b) => a.distance - b.distance).slice(0, count).map(lamp => lamp.index);
}